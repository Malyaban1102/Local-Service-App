const db = require('../config/database');

class Review {
  static async create(data) {
    const { customer_id, service_provider_id, booking_id, rating, comment } = data;

    const [result] = await db.execute(
      `INSERT INTO reviews 
       (customer_id, service_provider_id, booking_id, rating, comment, created_at)
       VALUES (?, ?, ?, ?, ?, NOW())`,
      [customer_id, service_provider_id, booking_id, rating, comment]
    );

    return result.insertId;
  }

  static async findByProviderId(providerId, page = 1, limit = 20) {
    const offset = (page - 1) * limit;
    
    const [rows] = await db.execute(
      `SELECT r.*, u.name as customer_name
       FROM reviews r
       JOIN users u ON r.customer_id = u.id
       WHERE r.service_provider_id = ?
       ORDER BY r.created_at DESC
       LIMIT ? OFFSET ?`,
      [providerId, limit, offset]
    );

    const [[{ total }]] = await db.execute(
      'SELECT COUNT(*) as total FROM reviews WHERE service_provider_id = ?',
      [providerId]
    );

    return { reviews: rows, total, page, totalPages: Math.ceil(total / limit) };
  }

  static async checkExists(bookingId) {
    const [rows] = await db.execute(
      'SELECT id FROM reviews WHERE booking_id = ?',
      [bookingId]
    );
    return rows.length > 0;
  }
}

module.exports = Review;