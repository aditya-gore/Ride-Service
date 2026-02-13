const mongoose = require('mongoose');

const credentialSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
  },
  { timestamps: true }
);

credentialSchema.index({ email: 1 });
credentialSchema.index({ userId: 1 });

module.exports = mongoose.model('Credential', credentialSchema);
