const VehicleType = require('../models/VehicleType');
const { NotFoundError, BadRequestError } = require('@ride-service/shared');

async function list(req, res, next) {
  try {
    const types = await VehicleType.find().lean();
    res.json({
      data: types.map((t) => ({
        id: t._id.toString(),
        name: t.name,
        baseFare: t.baseFare,
        perKm: t.perKm,
        perMinute: t.perMinute,
      })),
    });
  } catch (err) {
    next(err);
  }
}

async function getById(req, res, next) {
  try {
    const vt = await VehicleType.findById(req.params.id);
    if (!vt) throw new NotFoundError('Vehicle type not found');
    res.json({
      id: vt._id.toString(),
      name: vt.name,
      baseFare: vt.baseFare,
      perKm: vt.perKm,
      perMinute: vt.perMinute,
    });
  } catch (err) {
    next(err);
  }
}

async function create(req, res, next) {
  try {
    const { name, baseFare, perKm, perMinute } = req.body;
    if (!name || baseFare == null || perKm == null || perMinute == null) {
      throw new BadRequestError('name, baseFare, perKm and perMinute are required');
    }
    const vt = await VehicleType.create({ name, baseFare, perKm, perMinute });
    res.status(201).json({
      id: vt._id.toString(),
      name: vt.name,
      baseFare: vt.baseFare,
      perKm: vt.perKm,
      perMinute: vt.perMinute,
    });
  } catch (err) {
    next(err);
  }
}

async function update(req, res, next) {
  try {
    const vt = await VehicleType.findById(req.params.id);
    if (!vt) throw new NotFoundError('Vehicle type not found');
    const { name, baseFare, perKm, perMinute } = req.body;
    if (name != null) vt.name = name;
    if (baseFare != null) vt.baseFare = baseFare;
    if (perKm != null) vt.perKm = perKm;
    if (perMinute != null) vt.perMinute = perMinute;
    await vt.save();
    res.json({
      id: vt._id.toString(),
      name: vt.name,
      baseFare: vt.baseFare,
      perKm: vt.perKm,
      perMinute: vt.perMinute,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { list, getById, create, update };
