const express = require('express');
const router = express.Router();
const wardController = require('../controllers/wardController');
const authenticateToken = require('../middlewares/auth');
const roleGuard = require('../middlewares/roleGuard');

// Public route to view wards
router.get('/', wardController.getWards);

// Admin-only CRUD routes
router.post('/', authenticateToken, roleGuard(['ADMIN']), wardController.createWard);
router.patch('/:id', authenticateToken, roleGuard(['ADMIN']), wardController.updateWard);

module.exports = router;
