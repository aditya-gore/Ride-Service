const axios = require('axios');
const mongoose = require('mongoose');
const Ride = require('../models/Ride');
const VehicleType = require('../models/VehicleType');
const Payment = require('../models/Payment');
const { config, osrm: osrmClient } = require('@ride-service/shared');
const { BadRequestError, NotFoundError, ForbiddenError, ConflictError } = require('@ride-service/shared');
const NearestByDistanceStrategy = require('../strategies/NearestByDistanceStrategy');
const NearestByETAStrategy = require('../strategies/NearestByETAStrategy');
const VehicleTypeFareStrategy = require('../strategies/VehicleTypeFareStrategy');
const { sendNotificationMessage } = require('./sqsClient');

const DRIVERS_SERVICE_URL = config.services.drivers;
const OSRM_BASE = config.osrm.baseUrl;

const matchingStrategy = process.env.DRIVER_MATCHING_STRATEGY === 'eta' ? new NearestByETAStrategy() : new NearestByDistanceStrategy();
const fareStrategy = new VehicleTypeFareStrategy();

async function getRoute(fromLon, fromLat, toLon, toLat) {
  const { distanceMeters, durationSeconds } = await osrmClient.getRoute(fromLon, fromLat, toLon, toLat, OSRM_BASE);
  return { distanceMeters, durationSeconds };
}

async function getAvailableDrivers(vehicleTypeId) {
  const url = `${DRIVERS_SERVICE_URL}/drivers/available${vehicleTypeId ? `?vehicleTypeId=${vehicleTypeId}` : ''}`;
  const res = await axios.get(url, { timeout: 5000 });
  return res.data.data || [];
}

async function requestRide(riderId, { pickupLat, pickupLng, dropoffLat, dropoffLng, vehicleTypeId }) {
  if (!pickupLat || !pickupLng || !dropoffLat || !dropoffLng || !vehicleTypeId) {
    throw new BadRequestError('pickupLat, pickupLng, dropoffLat, dropoffLng and vehicleTypeId are required');
  }
  const vt = await VehicleType.findById(vehicleTypeId);
  if (!vt) throw new BadRequestError('Invalid vehicleTypeId');

  const [tripRoute, candidates] = await Promise.all([
    osrmClient.getRoute(pickupLng, pickupLat, dropoffLng, dropoffLat, OSRM_BASE),
    getAvailableDrivers(vehicleTypeId),
  ]);

  const pickup = { lat: pickupLat, lng: pickupLng };
  const context = { getRoute: (flon, flat, tlon, tlat) => getRoute(flon, flat, tlon, tlat) };
  const selected = await matchingStrategy.selectDriver(candidates, pickup, context);
  if (!selected) throw new ConflictError('No available drivers');

  const fareAmount = fareStrategy.calculate(
    { baseFare: vt.baseFare, perKm: vt.perKm, perMinute: vt.perMinute },
    tripRoute.distanceMeters,
    tripRoute.durationSeconds
  );

  const ride = await Ride.create({
    riderId,
    driverId: selected.id,
    vehicleTypeId,
    pickup: { type: 'Point', coordinates: [pickupLng, pickupLat] },
    dropoff: { type: 'Point', coordinates: [dropoffLng, dropoffLat] },
    status: 'matched',
    distanceMeters: tripRoute.distanceMeters,
    durationSeconds: tripRoute.durationSeconds,
    fareAmount,
    paymentStatus: 'pending',
  });

  await sendNotificationMessage({
    type: 'ride_matched',
    rideId: ride._id.toString(),
    riderId,
    driverId: selected.id,
    fareAmount,
    distanceMeters: tripRoute.distanceMeters,
    durationSeconds: tripRoute.durationSeconds,
    vehicleTypeName: vt.name,
    pickup: { lat: pickupLat, lng: pickupLng },
    dropoff: { lat: dropoffLat, lng: dropoffLng },
  });

  return toRideResponse(ride);
}

async function getById(id, userId, role) {
  const ride = await Ride.findById(id);
  if (!ride) throw new NotFoundError('Ride not found');
  if (role !== 'admin' && ride.riderId !== userId && ride.driverId !== userId) {
    throw new ForbiddenError('Not allowed to view this ride');
  }
  return toRideResponse(ride);
}

async function acceptRide(rideId, driverId) {
  const ride = await Ride.findById(rideId);
  if (!ride) throw new NotFoundError('Ride not found');
  if (ride.driverId !== driverId) throw new ForbiddenError('Not the assigned driver');
  if (ride.status !== 'matched') throw new ConflictError('Ride cannot be accepted in current state');
  ride.status = 'accepted';
  await ride.save();
  const vtAccepted = await VehicleType.findById(ride.vehicleTypeId).lean();
  await sendNotificationMessage({
    type: 'ride_accepted',
    rideId: ride._id.toString(),
    riderId: ride.riderId,
    driverId: ride.driverId,
    vehicleTypeName: vtAccepted?.name || 'Ride',
    pickup: ride.pickup?.coordinates ? { lat: ride.pickup.coordinates[1], lng: ride.pickup.coordinates[0] } : null,
    dropoff: ride.dropoff?.coordinates ? { lat: ride.dropoff.coordinates[1], lng: ride.dropoff.coordinates[0] } : null,
  });
  return toRideResponse(ride);
}

async function startRide(rideId, driverId) {
  const ride = await Ride.findById(rideId);
  if (!ride) throw new NotFoundError('Ride not found');
  if (ride.driverId !== driverId) throw new ForbiddenError('Not the assigned driver');
  if (ride.status !== 'accepted') throw new ConflictError('Ride can only be started after acceptance');
  ride.status = 'in_progress';
  await ride.save();
  return toRideResponse(ride);
}

async function completeRide(rideId, driverId) {
  const ride = await Ride.findById(rideId);
  if (!ride) throw new NotFoundError('Ride not found');
  if (ride.driverId !== driverId) throw new ForbiddenError('Not the assigned driver');
  if (ride.status !== 'in_progress') throw new ConflictError('Ride can only be completed when in progress');

  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    ride.status = 'completed';
    ride.paymentStatus = 'completed';
    await ride.save({ session });
    await Payment.create([{ rideId: ride._id, amount: ride.fareAmount, status: 'completed' }], { session });
    await session.commitTransaction();
  } catch (err) {
    await session.abortTransaction();
    throw err;
  } finally {
    session.endSession();
  }

  const vtCompleted = await VehicleType.findById(ride.vehicleTypeId).lean();
  await sendNotificationMessage({
    type: 'ride_completed',
    rideId: ride._id.toString(),
    riderId: ride.riderId,
    driverId: ride.driverId,
    fareAmount: ride.fareAmount,
    distanceMeters: ride.distanceMeters,
    durationSeconds: ride.durationSeconds,
    vehicleTypeName: vtCompleted?.name || 'Ride',
    pickup: ride.pickup?.coordinates ? { lat: ride.pickup.coordinates[1], lng: ride.pickup.coordinates[0] } : null,
    dropoff: ride.dropoff?.coordinates ? { lat: ride.dropoff.coordinates[1], lng: ride.dropoff.coordinates[0] } : null,
  });
  return toRideResponse(ride);
}

async function listForUser(userId, role, filters = {}) {
  const q = {};
  if (role === 'rider') q.riderId = userId;
  else if (role === 'driver') q.driverId = userId;
  if (filters.status) q.status = filters.status;
  const rides = await Ride.find(q).sort({ createdAt: -1 }).limit(50).lean();
  return rides.map((r) => toRideResponse(r));
}

function toRideResponse(doc) {
  const r = doc.toObject ? doc.toObject() : doc;
  const pickup = r.pickup?.coordinates ? { lat: r.pickup.coordinates[1], lng: r.pickup.coordinates[0] } : null;
  const dropoff = r.dropoff?.coordinates ? { lat: r.dropoff.coordinates[1], lng: r.dropoff.coordinates[0] } : null;
  return {
    id: r._id.toString(),
    riderId: r.riderId,
    driverId: r.driverId,
    vehicleTypeId: r.vehicleTypeId,
    pickup,
    dropoff,
    status: r.status,
    distanceMeters: r.distanceMeters,
    durationSeconds: r.durationSeconds,
    fareAmount: r.fareAmount,
    paymentStatus: r.paymentStatus,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

module.exports = { requestRide, getById, acceptRide, startRide, completeRide, listForUser };
