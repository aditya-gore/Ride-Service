/**
 * Seed vehicle types in rides_db. Run with: node scripts/seed-vehicle-types.js
 * Requires MONGODB_URI and rides_db. Run after MongoDB and at least once before requesting rides.
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const RIDES_DB = 'rides_db';
const uri = MONGODB_URI.replace(/\/?$/, `/${RIDES_DB}`);

const vehicleTypes = [
  { name: 'Economy', baseFare: 2, perKm: 1.5, perMinute: 0.3 },
  { name: 'Premium', baseFare: 4, perKm: 2.5, perMinute: 0.5 },
  { name: 'XL', baseFare: 5, perKm: 3, perMinute: 0.6 },
];

async function seed() {
  await mongoose.connect(uri);
  const coll = mongoose.connection.collection('vehicletypes');
  for (const vt of vehicleTypes) {
    await coll.updateOne(
      { name: vt.name },
      { $set: { ...vt, updatedAt: new Date() } },
      { upsert: true }
    );
  }
  console.log('Vehicle types seeded:', vehicleTypes.map((v) => v.name).join(', '));
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
