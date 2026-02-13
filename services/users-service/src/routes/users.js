const router = require('express').Router();
const { authMiddleware, requireRole } = require('@ride-service/shared');
const userController = require('../controllers/userController');

router.post('/', userController.create);
router.get('/admin', authMiddleware, requireRole('admin'), userController.list);
router.get('/:id', authMiddleware, userController.getById);
router.patch('/:id', authMiddleware, userController.update);

module.exports = router;
