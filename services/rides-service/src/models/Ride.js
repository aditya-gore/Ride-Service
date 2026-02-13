const mongoose = require('mongoose');

const STATUSES = ['requested', 'matched', 'accepted', 'in_progress', 'completed', 'cancelled'];

const rideSchema = new mongoose.Schema(
  {
    riderId: { type: String, required: true },
    driverId: { type: String },
    vehicleTypeId: { type: String, required: true },
    pickup: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true },
      address: { type: String },
    },
    dropoff: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], required: true },
      address: { type: String },
    },
    status: { type: String, required: true, enum: STATUSES, default: 'requested' },
    distanceMeters: { type: Number },
    durationSeconds: { type: Number },
    fareAmount: { type: Number },
    paymentStatus: { type: String, enum: ['pending', 'completed', 'failed'], default: 'pending' },
  },
  { timestamps: true }
);

rideSchema.index({ riderId: 1 });
rideSchema.index({ driverId: 1 });
rideSchema.index({ status: 1 });

module.exports = mongoose.model('Ride', rideSchema);
module.exports.STATUSES = STATUSES;
