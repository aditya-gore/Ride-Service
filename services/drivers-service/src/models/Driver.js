const mongoose = require('mongoose');

const driverSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true },
    vehicleTypeId: { type: String, required: true },
    vehicleName: { type: String, trim: true },
    licensePlate: { type: String, trim: true },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true }, // [lng, lat]
    },
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true }
);

driverSchema.index({ userId: 1 });
driverSchema.index({ isAvailable: 1 });
driverSchema.index({ location: '2dsphere' });

function toResponse(doc) {
  const d = doc.toObject ? doc.toObject() : doc;
  const [lng, lat] = d.location?.coordinates || [];
  return {
    id: d._id.toString(),
    userId: d.userId,
    vehicleTypeId: d.vehicleTypeId,
    vehicleName: d.vehicleName,
    licensePlate: d.licensePlate,
    location: lat != null && lng != null ? { lat, lng } : null,
    isAvailable: d.isAvailable,
    createdAt: d.createdAt,
    updatedAt: d.updatedAt,
  };
}

module.exports = mongoose.model('Driver', driverSchema);
module.exports.toResponse = toResponse;
