const db = require('../config/database');

class ServiceProvider {
  static async create(userId, data) {
    const {
      category, experience_years, hourly_rate, description,
      address, city, state, pincode, latitude, longitude, availability
    } = data;

    const [result] = await db.execute(
      `INSERT INTO service_providers 
       (user_id, category, experience_years, hourly_rate, description, 
        address, city, state, pincode, latitude, longitude, availability, 
        status, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', NOW(), NOW())`,
      [userId, category, experience_years, hourly_rate, description,
       address, city, state, pincode, latitude, longitude, 
       JSON.stringify(availability || {})]
    );

    return result.insertId;
  }

  static async findByUserId(userId) {
    const [rows] = await db.execute(
      `SELECT sp.*, u.name, u.email, u.phone,
       AVG(r.rating) as avg_rating, COUNT(DISTINCT r.id) as review_count
       FROM service_providers sp
       JOIN users u ON sp.user_id = u.id
       LEFT JOIN reviews r ON sp.id = r.service_provider_id
       WHERE sp.user_id = ?
       GROUP BY sp.id`,
      [userId]
    );
    return rows[0];
  }

  static async findById(id) {
    const [rows] = await db.execute(
      `SELECT sp.*, u.name, u.email, u.phone,
       AVG(r.rating) as avg_rating, COUNT(DISTINCT r.id) as review_count
       FROM service_providers sp
       JOIN users u ON sp.user_id = u.id
       LEFT JOIN reviews r ON sp.id = r.service_provider_id
       WHERE sp.id = ?
       GROUP BY sp.id`,
      [id]
    );
    return rows[0];
  }

  static async searchNearby({ latitude, longitude, radius = 10, category, page = 1, limit = 20 }) {
    const offset = (page - 1) * limit;
    
    // Haversine formula for distance calculation
    const query = `
      SELECT sp.*, u.name, u.email, u.phone,
      AVG(r.rating) as avg_rating, COUNT(DISTINCT r.id) as review_count,
      (6371 * acos(cos(radians(?)) * cos(radians(sp.latitude)) * 
       cos(radians(sp.longitude) - radians(?)) + 
       sin(radians(?)) * sin(radians(sp.latitude)))) AS distance
      FROM service_providers sp
      JOIN users u ON sp.user_id = u.id
      LEFT JOIN reviews r ON sp.id = r.service_provider_id
      WHERE sp.status = 'approved' AND u.is_active = 1
      ${category ? 'AND sp.category = ?' : ''}
      GROUP BY sp.id
      HAVING distance <= ?
      ORDER BY distance ASC
      LIMIT ? OFFSET ?
    `;

    const params = category 
      ? [latitude, longitude, latitude, category, radius, limit, offset]
      : [latitude, longitude, latitude, radius, limit, offset];

    const [rows] = await db.execute(query, params);
    
    // Get total count
    const countQuery = `
      SELECT COUNT(DISTINCT sp.id) as total
      FROM service_providers sp
      JOIN users u ON sp.user_id = u.id
      WHERE sp.status = 'approved' AND u.is_active = 1
      ${category ? 'AND sp.category = ?' : ''}
      AND (6371 * acos(cos(radians(?)) * cos(radians(sp.latitude)) * 
           cos(radians(sp.longitude) - radians(?)) + 
           sin(radians(?)) * sin(radians(sp.latitude)))) <= ?
    `;

    const countParams = category
      ? [category, latitude, longitude, latitude, radius]
      : [latitude, longitude, latitude, radius];

    const [[{ total }]] = await db.execute(countQuery, countParams);

    return { providers: rows, total, page, totalPages: Math.ceil(total / limit) };
  }

  static async updateStatus(id, status) {
    await db.execute(
      'UPDATE service_providers SET status = ?, updated_at = NOW() WHERE id = ?',
      [status, id]
    );
  }

  static async update(id, data) {
    const fields = Object.keys(data).map(key => `${key} = ?`).join(', ');
    const values = [...Object.values(data), id];
    
    await db.execute(
      `UPDATE service_providers SET ${fields}, updated_at = NOW() WHERE id = ?`,
      values
    );
  }
}

module.exports = ServiceProvider;