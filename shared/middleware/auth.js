/**
 * Express middleware: validate JWT and attach req.user = { userId, role }.
 * Requires Authorization: Bearer <access_token>.
 */
const { verifyAccess } = require('../jwt');
const config = require('../config');

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  try {
    const payload = verifyAccess(token, config.jwt.accessSecret);
    req.user = payload;
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Optional: require one of the given roles.
 * Use after authMiddleware: requireRole('driver'), requireRole('admin', 'driver')
 */
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) return next(new (require('../errors').UnauthorizedError)('Unauthorized'));
    if (allowedRoles.includes(req.user.role)) return next();
    next(new (require('../errors').ForbiddenError)('Insufficient role'));
  };
}

module.exports = { authMiddleware, requireRole };
