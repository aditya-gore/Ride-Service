const Driver = require('../models/Driver');
const { create, getByUserId, getById, update, updateLocation, listAvailable } = require('./driverService');

const mockToResponse = jest.fn((doc) => ({
  id: doc._id?.toString?.() || 'd1',
  userId: doc.userId,
  vehicleTypeId: doc.vehicleTypeId,
  location: doc.location,
  isAvailable: doc.isAvailable,
}));

jest.mock('../models/Driver', () => ({
  findOne: jest.fn(),
  findById: jest.fn(),
  find: jest.fn(),
  create: jest.fn(),
  toResponse: (doc) => mockToResponse(doc),
}));

describe('driverService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockToResponse.mockImplementation((doc) => ({
      id: (doc._id && doc._id.toString && doc._id.toString()) || 'd1',
      userId: doc.userId,
      vehicleTypeId: doc.vehicleTypeId,
      vehicleName: doc.vehicleName,
      licensePlate: doc.licensePlate,
      location: doc.location?.coordinates ? { lat: doc.location.coordinates[1], lng: doc.location.coordinates[0] } : null,
      isAvailable: doc.isAvailable,
      createdAt: doc.createdAt,
      updatedAt: doc.updatedAt,
    }));
  });

  describe('create', () => {
    it('creates driver with location', async () => {
      Driver.findOne.mockResolvedValue(null);
      const created = {
        _id: { toString: () => 'd1' },
        userId: 'u1',
        vehicleTypeId: 'vt1',
        location: { coordinates: [0, 0] },
        isAvailable: true,
      };
      Driver.create.mockResolvedValue(created);

      const result = await create('u1', { vehicleTypeId: 'vt1', lat: 1, lng: 2 });
      expect(Driver.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'u1',
          vehicleTypeId: 'vt1',
          location: { type: 'Point', coordinates: [2, 1] },
          isAvailable: true,
        })
      );
    });

    it('throws when userId or vehicleTypeId missing', async () => {
      await expect(create(null, { vehicleTypeId: 'vt1' })).rejects.toThrow('userId and vehicleTypeId are required');
    });

    it('throws ConflictError when driver already exists for user', async () => {
      Driver.findOne.mockResolvedValue({ userId: 'u1' });
      await expect(create('u1', { vehicleTypeId: 'vt1' })).rejects.toThrow('Driver profile already exists');
    });
  });

  describe('getByUserId', () => {
    it('returns driver when found', async () => {
      const doc = { _id: { toString: () => 'd1' }, userId: 'u1', vehicleTypeId: 'vt1', location: { coordinates: [0, 0] }, isAvailable: true };
      Driver.findOne.mockResolvedValue(doc);
      const result = await getByUserId('u1');
      expect(result.userId).toBe('u1');
    });

    it('throws NotFoundError when not found', async () => {
      Driver.findOne.mockResolvedValue(null);
      await expect(getByUserId('u1')).rejects.toThrow('Driver not found');
    });
  });

  describe('getById', () => {
    it('returns driver when found', async () => {
      const doc = { _id: { toString: () => 'd1' }, userId: 'u1', vehicleTypeId: 'vt1', location: { coordinates: [0, 0] }, isAvailable: true };
      Driver.findById.mockResolvedValue(doc);
      await getById('d1');
      expect(Driver.findById).toHaveBeenCalledWith('d1');
    });

    it('throws NotFoundError when not found', async () => {
      Driver.findById.mockResolvedValue(null);
      await expect(getById('none')).rejects.toThrow('Driver not found');
    });
  });

  describe('update', () => {
    it('updates allowed fields', async () => {
      const doc = {
        userId: 'u1',
        vehicleTypeId: 'vt1',
        vehicleName: 'Old',
        licensePlate: 'LP',
        isAvailable: true,
        location: { coordinates: [0, 0] },
        save: jest.fn().mockResolvedValue(undefined),
      };
      Driver.findOne.mockResolvedValue(doc);
      await update('u1', { vehicleName: 'New', lat: 1, lng: 2 });
      expect(doc.vehicleName).toBe('New');
      expect(doc.location).toEqual({ type: 'Point', coordinates: [2, 1] });
      expect(doc.save).toHaveBeenCalled();
    });

    it('throws NotFoundError when driver not found', async () => {
      Driver.findOne.mockResolvedValue(null);
      await expect(update('u1', { vehicleName: 'X' })).rejects.toThrow('Driver not found');
    });
  });

  describe('updateLocation', () => {
    it('updates driver location', async () => {
      const doc = {
        _id: 'd1',
        location: { coordinates: [0, 0] },
        save: jest.fn().mockResolvedValue(undefined),
      };
      Driver.findById.mockResolvedValue(doc);
      await updateLocation('d1', 1, 2);
      expect(doc.location).toEqual({ type: 'Point', coordinates: [2, 1] });
    });

    it('throws NotFoundError when driver not found', async () => {
      Driver.findById.mockResolvedValue(null);
      await expect(updateLocation('none', 0, 0)).rejects.toThrow('Driver not found');
    });
  });

  describe('listAvailable', () => {
    it('returns list of available drivers with optional vehicleTypeId filter', async () => {
      const drivers = [
        { _id: { toString: () => 'd1' }, userId: 'u1', vehicleTypeId: 'vt1', location: { coordinates: [1, 2] } },
      ];
      Driver.find.mockReturnValue({
        limit: jest.fn().mockReturnValue({ lean: jest.fn().mockResolvedValue(drivers) }),
      });
      const result = await listAvailable('vt1', 50);
      expect(Driver.find).toHaveBeenCalledWith({ isAvailable: true, vehicleTypeId: 'vt1' });
      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({ id: 'd1', userId: 'u1', vehicleTypeId: 'vt1' });
    });
  });
});
