const router = require('express').Router();
const { authMiddleware, requireRole } = require('@ride-service/shared');
const driverController = require('../controllers/driverController');

router.post('/', authMiddleware, requireRole('driver'), driverController.create);
router.get('/me', authMiddleware, requireRole('driver'), driverController.getMe);
router.get('/available', authMiddleware, driverController.listAvailable);
router.get('/:id', authMiddleware, driverController.getById);
router.patch('/me', authMiddleware, requireRole('driver'), driverController.updateMe);
router.patch('/:id/location', authMiddleware, requireRole('driver'), driverController.updateLocation);

module.exports = router;
