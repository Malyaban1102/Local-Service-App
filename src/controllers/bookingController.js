const Booking = require('../models/Booking');
const ServiceProvider = require('../models/ServiceProvider');
const Review = require('../models/Review');
const { AppError } = require('../middlewares/errorHandler');
const { BOOKING_STATUS } = require('../config/constants');

class BookingController {
  static async createBooking(req, res, next) {
    try {
      const customerId = req.user.id;

      // Verify service provider exists and is approved
      const provider = await ServiceProvider.findById(req.body.service_provider_id);
      if (!provider || provider.status !== 'approved') {
        throw new AppError('Service provider not available', 400);
      }

      // Check for scheduling conflicts
      const hasConflict = await Booking.checkConflict(
        req.body.service_provider_id,
        req.body.scheduled_date,
        req.body.scheduled_time
      );

      if (hasConflict) {
        throw new AppError('Time slot not available', 409);
      }

      const bookingId = await Booking.create(customerId, req.body);

      res.status(201).json({
        success: true,
        message: 'Booking created successfully',
        data: { bookingId }
      });
    } catch (error) {
      next(error);
    }
  }

  static async getBookings(req, res, next) {
    try {
      const userId = req.user.id;
      const role = req.user.role;
      const { page, limit } = req.query;

      let result;
      if (role === 'customer') {
        result = await Booking.findByCustomerId(
          userId,
          parseInt(page) || 1,
          parseInt(limit) || 20
        );
      } else if (role === 'service_provider') {
        const provider = await ServiceProvider.findByUserId(userId);
        if (!provider) {
          throw new AppError('Service provider profile not found', 404);
        }
        result = await Booking.findByProviderId(
          provider.id,
          parseInt(page) || 1,
          parseInt(limit) || 20
        );
      }

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }

  static async getBookingById(req, res, next) {
    try {
      const { id } = req.params;
      const booking = await Booking.findById(id);

      if (!booking) {
        throw new AppError('Booking not found', 404);
      }

      // Authorization check
      const userId = req.user.id;
      const role = req.user.role;

      if (role === 'customer' && booking.customer_id !== userId) {
        throw new AppError('Unauthorized access', 403);
      }

      if (role === 'service_provider') {
        const provider = await ServiceProvider.findByUserId(userId);
        if (booking.service_provider_id !== provider?.id) {
          throw new AppError('Unauthorized access', 403);
        }
      }

      res.json({
        success: true,
        data: { booking }
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateBookingStatus(req, res, next) {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const userId = req.user.id;
      const role = req.user.role;

      if (!Object.values(BOOKING_STATUS).includes(status)) {
        throw new AppError('Invalid status', 400);
      }

      const booking = await Booking.findById(id);
      if (!booking) {
        throw new AppError('Booking not found', 404);
      }

      // Authorization and business logic
      if (role === 'customer') {
        if (booking.customer_id !== userId) {
          throw new AppError('Unauthorized access', 403);
        }
        if (status !== BOOKING_STATUS.CANCELLED) {
          throw new AppError('Customers can only cancel bookings', 400);
        }
      }

      if (role === 'service_provider') {
        const provider = await ServiceProvider.findByUserId(userId);
        if (booking.service_provider_id !== provider?.id) {
          throw new AppError('Unauthorized access', 403);
        }
      }

      await Booking.updateStatus(id, status);

      res.json({
        success: true,
        message: 'Booking status updated successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  static async createReview(req, res, next) {
    try {
      const customerId = req.user.id;
      const { booking_id, rating, comment } = req.body;

      // Verify booking
      const booking = await Booking.findById(booking_id);
      if (!booking) {
        throw new AppError('Booking not found', 404);
      }

      if (booking.customer_id !== customerId) {
        throw new AppError('Unauthorized access', 403);
      }

      if (booking.status !== BOOKING_STATUS.COMPLETED) {
        throw new AppError('Can only review completed bookings', 400);
      }

      // Check if review already exists
      const reviewExists = await Review.checkExists(booking_id);
      if (reviewExists) {
        throw new AppError('Review already submitted', 409);
      }

      const reviewId = await Review.create({
        customer_id: customerId,
        service_provider_id: booking.service_provider_id,
        booking_id,
        rating,
        comment
      });

      res.status(201).json({
        success: true,
        message: 'Review submitted successfully',
        data: { reviewId }
      });
    } catch (error) {
      next(error);
    }
  }

  static async getProviderReviews(req, res, next) {
    try {
      const { id } = req.params;
      const { page, limit } = req.query;

      const result = await Review.findByProviderId(
        id,
        parseInt(page) || 1,
        parseInt(limit) || 20
      );

      res.json({
        success: true,
        data: result
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = BookingController;