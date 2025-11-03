const db = require('../config/database');

class Booking {
  static async create(customerId, data) {
    const { service_provider_id, scheduled_date, scheduled_time, description, address } = data;

    const [result] = await db.execute(
      `INSERT INTO bookings 
       (customer_id, service_provider_id, scheduled_date, scheduled_time, 
        description, address, status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'pending', NOW(), NOW())`,
      [customerId, service_provider_id, scheduled_date, scheduled_time, description, address]
    );

    return result.insertId;
  }

  static async findById(id) {
    const [rows] = await db.execute(
      `SELECT b.*, 
       c.name as customer_name, c.phone as customer_phone,
       sp.category, sp.hourly_rate,
       u.name as provider_name, u.phone as provider_phone
       FROM bookings b
       JOIN users c ON b.customer_id = c.id
       JOIN service_providers sp ON b.service_provider_id = sp.id
       JOIN users u ON sp.user_id = u.id
       WHERE b.id = ?`,
      [id]
    );
    return rows[0];
  }

  static async findByCustomerId(customerId, page = 1, limit = 20) {
    const offset = (page - 1) * limit;
    
    const [rows] = await db.execute(
      `SELECT b.*, sp.category, u.name as provider_name
       FROM bookings b
       JOIN service_providers sp ON b.service_provider_id = sp.id
       JOIN users u ON sp.user_id = u.id
       WHERE b.customer_id = ?
       ORDER BY b.created_at DESC
       LIMIT ? OFFSET ?`,
      [customerId, limit, offset]
    );

    const [[{ total }]] = await db.execute(
      'SELECT COUNT(*) as total FROM bookings WHERE customer_id = ?',
      [customerId]
    );

    return { bookings: rows, total, page, totalPages: Math.ceil(total / limit) };
  }

  static async findByProviderId(providerId, page = 1, limit = 20) {
    const offset = (page - 1) * limit;
    
    const [rows] = await db.execute(
      `SELECT b.*, u.name as customer_name, u.phone as customer_phone
       FROM bookings b
       JOIN users u ON b.customer_id = u.id
       WHERE b.service_provider_id = ?
       ORDER BY b.created_at DESC
       LIMIT ? OFFSET ?`,
      [providerId, limit, offset]
    );

    const [[{ total }]] = await db.execute(
      'SELECT COUNT(*) as total FROM bookings WHERE service_provider_id = ?',
      [providerId]
    );

    return { bookings: rows, total, page, totalPages: Math.ceil(total / limit) };
  }

  static async updateStatus(id, status) {
    await db.execute(
      'UPDATE bookings SET status = ?, updated_at = NOW() WHERE id = ?',
      [status, id]
    );
  }

  static async checkConflict(providerId, date, time) {
    const [rows] = await db.execute(
      `SELECT id FROM bookings 
       WHERE service_provider_id = ? 
       AND scheduled_date = ? 
       AND scheduled_time = ?
       AND status NOT IN ('cancelled', 'completed')`,
      [providerId, date, time]
    );
    return rows.length > 0;
  }
}

module.exports = Booking;