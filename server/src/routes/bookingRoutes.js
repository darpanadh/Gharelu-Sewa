const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const authenticateToken = require('../middlewares/auth');
const roleGuard = require('../middlewares/roleGuard');

// All booking routes require authentication
router.use(authenticateToken);

// Order matters: static paths before the dynamic ":id" param
router.post('/', roleGuard(['CUSTOMER']), bookingController.createBooking);
router.get('/mine', bookingController.getMyBookings);
router.get('/', roleGuard(['ADMIN']), bookingController.getAllBookings);
router.get('/:id', bookingController.getBookingById);
router.patch('/:id/status', bookingController.transitionBookingStatus);
router.patch('/:id/assign', roleGuard(['ADMIN']), bookingController.assignProfessional);

module.exports = router;
