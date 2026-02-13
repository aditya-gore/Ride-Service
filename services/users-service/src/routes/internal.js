const router = require('express').Router();
const { config, UnauthorizedError } = require('@ride-service/shared');
const userService = require('../services/userService');

function internalAuth(req, res, next) {
  const secret = req.headers['x-internal-secret'];
  if (!config.internalApiSecret || secret !== config.internalApiSecret) {
    return next(new UnauthorizedError('Invalid internal request'));
  }
  next();
}

router.get('/users/:id', internalAuth, async (req, res, next) => {
  try {
    const user = await userService.getById(req.params.id);
    res.json({ id: user.id, email: user.email, name: user.name });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
