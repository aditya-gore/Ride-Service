const Driver = require('../models/Driver');
const { NotFoundError, BadRequestError, ConflictError } = require('@ride-service/shared');

async function create(userId, { vehicleTypeId, vehicleName, licensePlate, lat, lng }) {
  if (!userId || !vehicleTypeId) throw new BadRequestError('userId and vehicleTypeId are required');
  const existing = await Driver.findOne({ userId });
  if (existing) throw new ConflictError('Driver profile already exists for this user');
  const location = lat != null && lng != null ? { type: 'Point', coordinates: [lng, lat] } : { type: 'Point', coordinates: [0, 0] };
  const driver = await Driver.create({
    userId,
    vehicleTypeId,
    vehicleName: vehicleName || '',
    licensePlate: licensePlate || '',
    location,
    isAvailable: true,
  });
  return Driver.toResponse(driver);
}

async function getByUserId(userId) {
  const driver = await Driver.findOne({ userId });
  if (!driver) throw new NotFoundError('Driver not found');
  return Driver.toResponse(driver);
}

async function getById(id) {
  const driver = await Driver.findById(id);
  if (!driver) throw new NotFoundError('Driver not found');
  return Driver.toResponse(driver);
}

async function update(userId, updates) {
  const driver = await Driver.findOne({ userId });
  if (!driver) throw new NotFoundError('Driver not found');
  if (updates.vehicleTypeId != null) driver.vehicleTypeId = updates.vehicleTypeId;
  if (updates.vehicleName != null) driver.vehicleName = updates.vehicleName;
  if (updates.licensePlate != null) driver.licensePlate = updates.licensePlate;
  if (updates.isAvailable != null) driver.isAvailable = updates.isAvailable;
  if (updates.lat != null && updates.lng != null) {
    driver.location = { type: 'Point', coordinates: [updates.lng, updates.lat] };
  }
  await driver.save();
  return Driver.toResponse(driver);
}

async function updateLocation(driverId, lat, lng) {
  const driver = await Driver.findById(driverId);
  if (!driver) throw new NotFoundError('Driver not found');
  driver.location = { type: 'Point', coordinates: [lng, lat] };
  await driver.save();
  return Driver.toResponse(driver);
}

async function listAvailable(vehicleTypeId, limit = 50) {
  const filter = { isAvailable: true };
  if (vehicleTypeId) filter.vehicleTypeId = vehicleTypeId;
  const drivers = await Driver.find(filter).limit(limit).lean();
  return drivers.map((d) => ({
    id: d._id.toString(),
    userId: d.userId,
    vehicleTypeId: d.vehicleTypeId,
    location: d.location?.coordinates ? { lat: d.location.coordinates[1], lng: d.location.coordinates[0] } : null,
  }));
}

module.exports = { create, getByUserId, getById, update, updateLocation, listAvailable };
