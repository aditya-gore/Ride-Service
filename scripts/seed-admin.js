/**
 * Seed an admin user in users_db and auth_db.
 * Run from repo root: npm run seed:admin
 * Optional env: ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME (defaults below).
 */
require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@ride-service.local';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'Admin123!';
const ADMIN_NAME = process.env.ADMIN_NAME || 'Admin';
const BCRYPT_ROUNDS = 10;

const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    role: { type: String, required: true, enum: ['rider', 'driver', 'admin'] },
  },
  { timestamps: true }
);

const credentialSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
  },
  { timestamps: true }
);

async function seed() {
  const conn = await mongoose.connect(MONGODB_URI);
  const usersDb = conn.connection.useDb('users_db');
  const authDb = conn.connection.useDb('auth_db');

  const User = usersDb.model('User', userSchema);
  const Credential = authDb.model('Credential', credentialSchema);

  const email = ADMIN_EMAIL.toLowerCase().trim();
  let user = await User.findOne({ email });
  if (user) {
    user.role = 'admin';
    await user.save();
    console.log('Existing user updated to admin:', email);
  } else {
    user = await User.create({ email, name: ADMIN_NAME, role: 'admin' });
    console.log('Admin user created:', email);
  }

  const userId = user._id.toString();
  const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, BCRYPT_ROUNDS);
  await Credential.updateOne(
    { userId },
    { $set: { email, passwordHash, updatedAt: new Date() } },
    { upsert: true }
  );
  console.log('Auth credential set for:', email);

  await conn.disconnect();
  console.log('Done. Login with', email, 'and your ADMIN_PASSWORD.');
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
