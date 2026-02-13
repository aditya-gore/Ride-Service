const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const axios = require('axios');
const Credential = require('../models/Credential');
const RefreshToken = require('../models/RefreshToken');
const { config, jwt: jwtLib } = require('@ride-service/shared');
const { BadRequestError, UnauthorizedError } = require('@ride-service/shared');

const USERS_SERVICE_URL = config.services.users;
const ROUNDS = 10;

async function createUserInUsersService({ email, name, role }) {
  const res = await axios.post(`${USERS_SERVICE_URL}/users`, { email, name, role }, { timeout: 5000 });
  return res.data;
}

async function getUserFromUsersService(userId) {
  const res = await axios.get(`${USERS_SERVICE_URL}/users/${userId}`, { timeout: 5000 });
  return res.data;
}

async function register({ email, password, name, role }) {
  if (!email || !password || !name || !role) {
    throw new BadRequestError('email, password, name and role are required');
  }
  const allowedRoles = ['rider', 'driver'];
  if (!allowedRoles.includes(role)) {
    throw new BadRequestError('role must be rider or driver');
  }
  const existing = await Credential.findOne({ email: email.toLowerCase() });
  if (existing) throw new BadRequestError('Email already registered');

  const passwordHash = await bcrypt.hash(password, ROUNDS);
  const user = await createUserInUsersService({ email, name, role });
  await Credential.create({ userId: user.id, email: user.email, passwordHash });

  return issueTokens(user.id, user.role);
}

async function login({ email, password }) {
  if (!email || !password) throw new BadRequestError('email and password are required');
  const cred = await Credential.findOne({ email: email.toLowerCase() });
  if (!cred) throw new UnauthorizedError('Invalid email or password');
  const valid = await bcrypt.compare(password, cred.passwordHash);
  if (!valid) throw new UnauthorizedError('Invalid email or password');

  const user = await getUserFromUsersService(cred.userId);
  return issueTokens(user.id, user.role);
}

function issueTokens(userId, role) {
  const accessToken = jwtLib.sign(
    { userId, role },
    config.jwt.accessSecret,
    config.jwt.accessExpiry
  );
  const refreshTokenId = crypto.randomBytes(24).toString('hex');
  const refreshToken = jwtLib.sign(
    { userId, tokenId: refreshTokenId },
    config.jwt.refreshSecret,
    config.jwt.refreshExpiry
  );
  const expiresAt = new Date();
  const match = config.jwt.refreshExpiry.match(/^(\d+)([dm])$/);
  if (match) {
    const num = parseInt(match[1], 10);
    if (match[2] === 'd') expiresAt.setDate(expiresAt.getDate() + num);
    else if (match[2] === 'm') expiresAt.setMinutes(expiresAt.getMinutes() + num);
  } else {
    expiresAt.setDate(expiresAt.getDate() + 7);
  }
  RefreshToken.create({ tokenId: refreshTokenId, userId, expiresAt }).catch(() => {});

  return {
    accessToken,
    refreshToken,
    expiresIn: config.jwt.accessExpiry,
  };
}

async function refresh(refreshTokenValue) {
  const decoded = jwtLib.verifyRefresh(refreshTokenValue, config.jwt.refreshSecret);
  const tokenId = decoded.tokenId;
  const stored = await RefreshToken.findOne({ tokenId, userId: decoded.userId });
  if (!stored || stored.expiresAt < new Date()) {
    throw new UnauthorizedError('Refresh token invalid or expired');
  }
  const user = await getUserFromUsersService(decoded.userId);
  await RefreshToken.deleteOne({ tokenId: decoded.tokenId });
  return issueTokens(user.id, user.role);
}

module.exports = { register, login, refresh };
