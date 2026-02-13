const mongoose = require('mongoose');

const vehicleTypeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    baseFare: { type: Number, required: true, min: 0 },
    perKm: { type: Number, required: true, min: 0 },
    perMinute: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('VehicleType', vehicleTypeSchema);
