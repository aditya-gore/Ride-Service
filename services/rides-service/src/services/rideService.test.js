const axios = require('axios');
const mongoose = require('mongoose');
const Ride = require('../models/Ride');
const VehicleType = require('../models/VehicleType');
const Payment = require('../models/Payment');
const { osrm: osrmClient } = require('@ride-service/shared');
const { sendNotificationMessage } = require('./sqsClient');
const {
  requestRide,
  getById,
  acceptRide,
  startRide,
  completeRide,
  listForUser,
} = require('./rideService');

jest.mock('axios');
jest.mock('mongoose', () => ({
  ...jest.requireActual('mongoose'),
  startSession: jest.fn(),
}));
jest.mock('../models/Ride');
jest.mock('../models/VehicleType');
jest.mock('../models/Payment');
jest.mock('@ride-service/shared', () => ({
  ...jest.requireActual('@ride-service/shared'),
  config: {
    services: { drivers: 'http://drivers' },
    osrm: { baseUrl: 'http://osrm' },
  },
  osrm: { getRoute: jest.fn() },
}));
jest.mock('./sqsClient', () => ({ sendNotificationMessage: jest.fn().mockResolvedValue(undefined) }));

describe('rideService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('requestRide', () => {
    it('creates ride and returns response when drivers available', async () => {
      const vt = { _id: 'vt1', name: 'Economy', baseFare: 5, perKm: 2, perMinute: 0.5 };
      VehicleType.findById.mockResolvedValue(vt);
      osrmClient.getRoute.mockResolvedValue({ distanceMeters: 5000, durationSeconds: 600 });
      axios.get.mockResolvedValue({ data: { data: [{ id: 'd1', location: { lat: 1, lng: 0 } }] } });
      const createdRide = {
        _id: { toString: () => 'r1' },
        riderId: 'u1',
        driverId: 'd1',
        vehicleTypeId: 'vt1',
        pickup: { coordinates: [0, 0] },
        dropoff: { coordinates: [1, 1] },
        status: 'matched',
        distanceMeters: 5000,
        durationSeconds: 600,
        fareAmount: 15,
        paymentStatus: 'pending',
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      Ride.create.mockResolvedValue(createdRide);

      const result = await requestRide('u1', {
        pickupLat: 1,
        pickupLng: 1,
        dropoffLat: 2,
        dropoffLng: 2,
        vehicleTypeId: 'vt1',
      });

      expect(result).toMatchObject({ id: 'r1', status: 'matched' });
      expect(sendNotificationMessage).toHaveBeenCalledWith(expect.objectContaining({ type: 'ride_matched', riderId: 'u1', driverId: 'd1' }));
    });

    it('throws when required params missing', async () => {
      await expect(
        requestRide('u1', { pickupLat: 0, pickupLng: 0, dropoffLat: 1, dropoffLng: 1 })
      ).rejects.toThrow('pickupLat, pickupLng, dropoffLat, dropoffLng and vehicleTypeId are required');
    });

    it('throws when vehicleTypeId invalid', async () => {
      VehicleType.findById.mockResolvedValue(null);
      await expect(
        requestRide('u1', { pickupLat: 1, pickupLng: 1, dropoffLat: 2, dropoffLng: 2, vehicleTypeId: 'bad' })
      ).rejects.toThrow('Invalid vehicleTypeId');
    });

    it('throws when no available drivers', async () => {
      VehicleType.findById.mockResolvedValue({ _id: 'vt1', baseFare: 5, perKm: 1, perMinute: 0 });
      osrmClient.getRoute.mockResolvedValue({ distanceMeters: 1000, durationSeconds: 120 });
      axios.get.mockResolvedValue({ data: { data: [] } });

      await expect(
        requestRide('u1', { pickupLat: 1, pickupLng: 1, dropoffLat: 2, dropoffLng: 2, vehicleTypeId: 'vt1' })
      ).rejects.toThrow('No available drivers');
    });
  });

  describe('getById', () => {
    it('returns ride when user is rider or driver or admin', async () => {
      const doc = {
        _id: { toString: () => 'r1' },
        riderId: 'u1',
        driverId: 'd1',
        status: 'matched',
        pickup: { coordinates: [0, 0] },
        dropoff: { coordinates: [1, 1] },
      };
      Ride.findById.mockResolvedValue(doc);
      const result = await getById('r1', 'u1', 'rider');
      expect(result.id).toBe('r1');
    });

    it('throws NotFoundError when ride not found', async () => {
      Ride.findById.mockResolvedValue(null);
      await expect(getById('none', 'u1', 'rider')).rejects.toThrow('Ride not found');
    });

    it('throws ForbiddenError when user is not rider/driver/admin for this ride', async () => {
      Ride.findById.mockResolvedValue({ riderId: 'u1', driverId: 'd1' });
      await expect(getById('r1', 'other-user', 'rider')).rejects.toThrow('Not allowed to view this ride');
    });
  });

  describe('acceptRide', () => {
    it('updates status to accepted and sends notification', async () => {
      const ride = {
        _id: { toString: () => 'r1' },
        riderId: 'u1',
        driverId: 'd1',
        status: 'matched',
        pickup: { coordinates: [0, 0] },
        dropoff: { coordinates: [1, 1] },
        vehicleTypeId: 'vt1',
        save: jest.fn().mockResolvedValue(undefined),
      };
      Ride.findById.mockResolvedValue(ride);
      VehicleType.findById.mockReturnValue({ lean: jest.fn().mockResolvedValue({ name: 'Economy' }) });

      const result = await acceptRide('r1', 'd1');
      expect(ride.status).toBe('accepted');
      expect(sendNotificationMessage).toHaveBeenCalledWith(expect.objectContaining({ type: 'ride_accepted' }));
    });

    it('throws when not the assigned driver', async () => {
      Ride.findById.mockResolvedValue({ driverId: 'd1', status: 'matched' });
      await expect(acceptRide('r1', 'other-driver')).rejects.toThrow('Not the assigned driver');
    });

    it('throws when status is not matched', async () => {
      Ride.findById.mockResolvedValue({ driverId: 'd1', status: 'accepted' });
      await expect(acceptRide('r1', 'd1')).rejects.toThrow('Ride cannot be accepted');
    });
  });

  describe('startRide', () => {
    it('updates status to in_progress', async () => {
      const ride = {
        _id: { toString: () => 'r1' },
        riderId: 'u1',
        driverId: 'd1',
        status: 'accepted',
        save: jest.fn().mockResolvedValue(undefined),
        pickup: { coordinates: [0, 0] },
        dropoff: { coordinates: [1, 1] },
      };
      Ride.findById.mockResolvedValue(ride);
      await startRide('r1', 'd1');
      expect(ride.status).toBe('in_progress');
    });

    it('throws when status is not accepted', async () => {
      Ride.findById.mockResolvedValue({ driverId: 'd1', status: 'matched' });
      await expect(startRide('r1', 'd1')).rejects.toThrow('Ride can only be started after acceptance');
    });
  });

  describe('completeRide', () => {
    it('completes ride and creates payment in transaction', async () => {
      const ride = {
        _id: 'r1',
        riderId: 'u1',
        driverId: 'd1',
        status: 'in_progress',
        fareAmount: 25,
        pickup: { coordinates: [0, 0] },
        dropoff: { coordinates: [1, 1] },
        vehicleTypeId: 'vt1',
        save: jest.fn().mockResolvedValue(undefined),
      };
      const session = { startTransaction: jest.fn(), commitTransaction: jest.fn(), abortTransaction: jest.fn(), endSession: jest.fn() };
      mongoose.startSession.mockResolvedValue(session);
      Ride.findById.mockResolvedValue(ride);
      VehicleType.findById.mockReturnValue({ lean: jest.fn().mockResolvedValue({ name: 'Economy' }) });
      Payment.create.mockResolvedValue([]);

      await completeRide('r1', 'd1');
      expect(ride.status).toBe('completed');
      expect(ride.paymentStatus).toBe('completed');
      expect(Payment.create).toHaveBeenCalled();
      expect(session.commitTransaction).toHaveBeenCalled();
    });

    it('throws when status is not in_progress', async () => {
      Ride.findById.mockResolvedValue({ driverId: 'd1', status: 'accepted' });
      await expect(completeRide('r1', 'd1')).rejects.toThrow('Ride can only be completed when in progress');
    });
  });

  describe('listForUser', () => {
    it('returns rides for rider', async () => {
      const rides = [{ _id: { toString: () => 'r1' }, riderId: 'u1', driverId: 'd1', status: 'completed', pickup: { coordinates: [0, 0] }, dropoff: { coordinates: [1, 1] } }];
      Ride.find.mockReturnValue({
        sort: jest.fn().mockReturnValue({
          limit: jest.fn().mockReturnValue({ lean: jest.fn().mockResolvedValue(rides) }),
        }),
      });
      const result = await listForUser('u1', 'rider');
      expect(Ride.find).toHaveBeenCalledWith({ riderId: 'u1' });
      expect(result).toHaveLength(1);
    });
  });
});
