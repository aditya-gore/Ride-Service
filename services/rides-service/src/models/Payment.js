const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    rideId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride', required: true },
    amount: { type: Number, required: true },
    status: { type: String, enum: ['completed', 'failed'], default: 'completed' },
  },
  { timestamps: true }
);

paymentSchema.index({ rideId: 1 });

module.exports = mongoose.model('Payment', paymentSchema);
