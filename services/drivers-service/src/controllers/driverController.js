const driverService = require('../services/driverService');

async function create(req, res, next) {
  try {
    const { vehicleTypeId, vehicleName, licensePlate, lat, lng } = req.body;
    const driver = await driverService.create(req.user.userId, { vehicleTypeId, vehicleName, licensePlate, lat, lng });
    res.status(201).json(driver);
  } catch (err) {
    next(err);
  }
}

async function getMe(req, res, next) {
  try {
    const driver = await driverService.getByUserId(req.user.userId);
    res.json(driver);
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const driver = await driverService.getById(req.params.id);
    res.json(driver);
  } catch (err) {
    next(err);
  }
}

async function updateMe(req, res, next) {
  try {
    const driver = await driverService.update(req.user.userId, req.body);
    res.json(driver);
  } catch (err) {
    next(err);
  }
}

async function updateLocation(req, res, next) {
  try {
    const { id } = req.params;
    const { lat, lng } = req.body;
    const driver = await driverService.updateLocation(id, lat, lng);
    res.json(driver);
  } catch (err) {
    next(err);
  }
}

async function listAvailable(req, res, next) {
  try {
    const { vehicleTypeId, limit } = req.query;
    const drivers = await driverService.listAvailable(vehicleTypeId, limit ? parseInt(limit, 10) : 50);
    res.json({ data: drivers });
  } catch (err) {
    next(err);
  }
}

module.exports = { create, getMe, getById, updateMe, updateLocation, listAvailable };
