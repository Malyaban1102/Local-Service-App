const express = require('express');
const BookingController = require('../controllers/bookingController');
const { authenticate, authorize } = require('../middlewares/auth');
const { validate, schemas } = require('../middlewares/validation');
const { USER_ROLES } = require('../config/constants');

const router = express.Router();

router.use(authenticate);

router.post(
  '/',
  authorize(USER_ROLES.CUSTOMER),
  validate(schemas.booking),
  BookingController.createBooking
);

router.get('/', BookingController.getBookings);
router.get('/:id', BookingController.getBookingById);

router.patch('/:id/status', BookingController.updateBookingStatus);

router.post(
  '/reviews',
  authorize(USER_ROLES.CUSTOMER),
  validate(schemas.review),
  BookingController.createReview
);

router.get('/providers/:id/reviews', BookingController.getProviderReviews);

module.exports = router;