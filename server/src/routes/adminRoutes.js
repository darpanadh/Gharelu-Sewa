const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const authenticateToken = require('../middlewares/auth');
const roleGuard = require('../middlewares/roleGuard');

// Apply auth + admin guard to all admin routes
router.use(authenticateToken);
router.use(roleGuard(['ADMIN']));

router.get('/professionals/pending', adminController.getPendingProfessionals);
router.patch('/professionals/:id/verify', adminController.verifyProfessional);
router.get('/metrics', adminController.getMetrics);
router.get('/users', adminController.getUsers);
router.patch('/users/:id/suspend', adminController.toggleSuspendUser);

module.exports = router;
