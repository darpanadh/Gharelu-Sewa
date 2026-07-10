const express = require('express');
const router = express.Router();
const categoryController = require('../controllers/categoryController');
const authenticateToken = require('../middlewares/auth');
const roleGuard = require('../middlewares/roleGuard');

// Public route to view categories
router.get('/', categoryController.getCategories);

// Admin-only CRUD routes
router.post('/', authenticateToken, roleGuard(['ADMIN']), categoryController.createCategory);
router.patch('/:id', authenticateToken, roleGuard(['ADMIN']), categoryController.updateCategory);

module.exports = router;
