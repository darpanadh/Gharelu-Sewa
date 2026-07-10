const express = require('express');
const router = express.Router();
const controller = require('../controllers/reviewController');
const authenticateToken = require('../middlewares/auth');
const roleGuard = require('../middlewares/roleGuard');

// Public: view a professional's reviews
router.get('/professional/:professionalId', controller.getReviewsForProfessional);

// Authenticated customer actions
router.post('/', authenticateToken, roleGuard(['CUSTOMER']), controller.createReview);

module.exports = router;
