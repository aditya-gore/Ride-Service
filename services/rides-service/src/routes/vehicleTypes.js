const router = require('express').Router();
const { authMiddleware, requireRole } = require('@ride-service/shared');
const vehicleTypeController = require('../controllers/vehicleTypeController');

router.get('/', vehicleTypeController.list);
router.post('/', authMiddleware, requireRole('admin'), vehicleTypeController.create);
router.get('/:id', vehicleTypeController.getById);
router.patch('/:id', authMiddleware, requireRole('admin'), vehicleTypeController.update);

module.exports = router;
