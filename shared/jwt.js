/**
 * JWT issuance and verification. Used by Auth service to issue;
 * other services use verifyAccess to validate incoming JWTs.
 */
const jwt = require('jsonwebtoken');
const { UnauthorizedError } = require('./errors');

/**
 * @param {object} payload - { userId, role, email? }
 * @param {string} secret
 * @param {string} expiresIn - e.g. '15m', '7d'
 * @returns {string} token
 */
function sign(payload, secret, expiresIn) {
  return jwt.sign(payload, secret, { expiresIn });
}

/**
 * Verify access token and return payload (userId, role).
 * @param {string} token
 * @param {string} secret - JWT_ACCESS_SECRET
 * @returns {{ userId: string, role: string }}
 */
function verifyAccess(token, secret) {
  if (!token) throw new UnauthorizedError('Missing token');
  try {
    const decoded = jwt.verify(token, secret);
    if (!decoded.userId || !decoded.role) throw new UnauthorizedError('Invalid token payload');
    return { userId: decoded.userId, role: decoded.role };
  } catch (err) {
    if (err.name === 'TokenExpiredError') throw new UnauthorizedError('Token expired');
    if (err.name === 'JsonWebTokenError') throw new UnauthorizedError('Invalid token');
    throw err;
  }
}

/**
 * Verify refresh token and return payload (userId, tokenId).
 * @param {string} token
 * @param {string} secret - JWT_REFRESH_SECRET
 * @returns {{ userId: string, tokenId: string }}
 */
function verifyRefresh(token, secret) {
  if (!token) throw new UnauthorizedError('Missing refresh token');
  try {
    const decoded = jwt.verify(token, secret);
    if (!decoded.userId) throw new UnauthorizedError('Invalid refresh token');
    return { userId: decoded.userId, tokenId: decoded.tokenId };
  } catch (err) {
    if (err.name === 'TokenExpiredError') throw new UnauthorizedError('Refresh token expired');
    if (err.name === 'JsonWebTokenError') throw new UnauthorizedError('Invalid refresh token');
    throw err;
  }
}

module.exports = { sign, verifyAccess, verifyRefresh };
