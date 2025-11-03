const ServiceProvider = require('../models/ServiceProvider');
const User = require('../models/User');
const Booking = require('../models/Booking');
const { AppError } = require('../middlewares/errorHandler');
const db = require('../config/database');

class AdminController {
  static async getPendingProviders(req, res, next) {
    try {
      const { page = 1, limit = 20 } = req.query;
      const offset = (page - 1) * limit;

      const [providers] = await db.execute(
        `SELECT sp.*, u.name, u.email, u.phone
         FROM service_providers sp
         JOIN users u ON sp.user_id = u.id
         WHERE sp.status = 'pending'
         ORDER BY sp.created_at DESC
         LIMIT ? OFFSET ?`,
        [parseInt(limit), offset]
      );

      const [[{ total }]] = await db.execute(
        "SELECT COUNT(*) as total FROM service_providers WHERE status = 'pending'"
      );

      res.json({
        success: true,
        data: {
          providers,
          total,
          page: parseInt(page),
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      next(error);
    }
  }

  static async approveProvider(req, res, next) {
    try {
      const { id } = req.params;
      
      const provider = await ServiceProvider.findById(id);
      if (!provider) {
        throw new AppError('Service provider not found', 404);
      }

      await ServiceProvider.updateStatus(id, 'approved');

      res.json({
        success: true,
        message: 'Service provider approved successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  static async rejectProvider(req, res, next) {
    try {
      const { id } = req.params;
      const { reason } = req.body;

      const provider = await ServiceProvider.findById(id);
      if (!provider) {
        throw new AppError('Service provider not found', 404);
      }

      await ServiceProvider.updateStatus(id, 'rejected');

      // TODO: Send notification/email with rejection reason

      res.json({
        success: true,
        message: 'Service provider rejected successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  static async suspendProvider(req, res, next) {
    try {
      const { id } = req.params;
      const { reason } = req.body;

      const provider = await ServiceProvider.findById(id);
      if (!provider) {
        throw new AppError('Service provider not found', 404);
      }

      await ServiceProvider.updateStatus(id, 'suspended');

      res.json({
        success: true,
        message: 'Service provider suspended successfully'
      });
    } catch (error) {
      next(error);
    }
  }

  static async getDashboardStats(req, res, next) {
    try {
      const [[stats]] = await db.execute(`
        SELECT 
          (SELECT COUNT(*) FROM users WHERE role = 'customer') as total_customers,
          (SELECT COUNT(*) FROM service_providers WHERE status = 'approved') as total_providers,
          (SELECT COUNT(*) FROM service_providers WHERE status = 'pending') as pending_providers,
          (SELECT COUNT(*) FROM bookings) as total_bookings,
          (SELECT COUNT(*) FROM bookings WHERE status = 'completed') as completed_bookings
      `);

      res.json({
        success: true,
        data: { stats }
      });
    } catch (error) {
      next(error);
    }
  }

  static async getAllUsers(req, res, next) {
    try {
      const { page = 1, limit = 20, role } = req.query;
      const offset = (page - 1) * limit;

      const whereClause = role ? 'WHERE role = ?' : '';
      const params = role ? [role, parseInt(limit), offset] : [parseInt(limit), offset];

      const [users] = await db.execute(
        `SELECT id, email, name, phone, role, is_active, created_at, last_login
         FROM users
         ${whereClause}
         ORDER BY created_at DESC
         LIMIT ? OFFSET ?`,
        params
      );

      const countParams = role ? [role] : [];
      const [[{ total }]] = await db.execute(
        `SELECT COUNT(*) as total FROM users ${whereClause}`,
        countParams
      );

      res.json({
        success: true,
        data: {
          users,
          total,
          page: parseInt(page),
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = AdminController;