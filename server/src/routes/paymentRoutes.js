const express = require('express');
const router = express.Router();
const controller = require('../controllers/paymentController');
const authenticateToken = require('../middlewares/auth');
const roleGuard = require('../middlewares/roleGuard');

// Gateway callback (no auth — simulates external redirect from eSewa)
router.get('/esewa/callback', controller.esewaCallback);
router.post('/esewa/callback', controller.esewaCallback);

// Authenticated
router.post('/', authenticateToken, roleGuard(['CUSTOMER']), controller.initiatePayment);
router.get('/booking/:bookingId', authenticateToken, controller.getPaymentForBooking);

module.exports = router;
