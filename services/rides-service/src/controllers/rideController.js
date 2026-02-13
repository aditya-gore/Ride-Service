const axios = require('axios');
const { config, ForbiddenError } = require('@ride-service/shared');
const rideService = require('../services/rideService');

async function getDriverIdByUserId(authHeader) {
  try {
    const res = await axios.get(`${config.services.drivers}/drivers/me`, {
      headers: { Authorization: authHeader },
      timeout: 5000,
    });
    if (res.data && res.data.id) return res.data.id;
  } catch (e) {}
  throw new ForbiddenError('Driver profile not found');
}

async function request(req, res, next) {
  try {
    const { pickupLat, pickupLng, dropoffLat, dropoffLng, vehicleTypeId } = req.body;
    const ride = await rideService.requestRide(req.user.userId, {
      pickupLat,
      pickupLng,
      dropoffLat,
      dropoffLng,
      vehicleTypeId,
    });
    res.status(201).json(ride);
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const ride = await rideService.getById(req.params.id, req.user.userId, req.user.role);
    res.json(ride);
  } catch (err) {
    next(err);
  }
}

async function list(req, res, next) {
  try {
    const { status } = req.query;
    const rides = await rideService.listForUser(req.user.userId, req.user.role, { status });
    res.json({ data: rides });
  } catch (err) {
    next(err);
  }
}

async function accept(req, res, next) {
  try {
    const driverId = await getDriverIdByUserId(req.headers.authorization);
    const ride = await rideService.acceptRide(req.params.id, driverId);
    res.json(ride);
  } catch (err) {
    next(err);
  }
}

async function start(req, res, next) {
  try {
    const driverId = await getDriverIdByUserId(req.headers.authorization);
    const ride = await rideService.startRide(req.params.id, driverId);
    res.json(ride);
  } catch (err) {
    next(err);
  }
}

async function complete(req, res, next) {
  try {
    const driverId = await getDriverIdByUserId(req.headers.authorization);
    const ride = await rideService.completeRide(req.params.id, driverId);
    res.json(ride);
  } catch (err) {
    next(err);
  }
}

module.exports = { request, getById, list, accept, start, complete };
