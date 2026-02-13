const router = require('express').Router();
const { authMiddleware, requireRole } = require('@ride-service/shared');
const rideController = require('../controllers/rideController');

router.post('/', authMiddleware, requireRole('rider'), rideController.request);
router.get('/', authMiddleware, rideController.list);
router.get('/:id', authMiddleware, rideController.getById);
router.patch('/:id/accept', authMiddleware, requireRole('driver'), rideController.accept);
router.patch('/:id/start', authMiddleware, requireRole('driver'), rideController.start);
router.patch('/:id/complete', authMiddleware, requireRole('driver'), rideController.complete);

module.exports = router;
