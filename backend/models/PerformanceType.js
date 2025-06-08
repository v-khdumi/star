const db = require('../database/db');

class PerformanceType {  static async create(data) {
    const { name, description } = data;
    const query = `
      INSERT INTO __performance_type (name, description, created_at, updated_at)
      VALUES ($1, $2, NOW(), NOW())
      RETURNING *
    `;
    const result = await db.query(query, [name, description || null]);
    return result.rows[0];
  }

  static async findAll(filters = {}, page = 1, limit = 10, sort = 'nameAsc') {
    let whereClause = '';
    let values = [];
    let valueIndex = 1;

    // Build WHERE clause based on filters
    if (filters.name) {
      whereClause += `WHERE LOWER(name) LIKE $${valueIndex}`;
      values.push(`%${filters.name.toLowerCase()}%`);
      valueIndex++;
    }

    // Build ORDER BY clause
    let orderBy = 'ORDER BY name ASC';
    if (sort === 'nameDesc') orderBy = 'ORDER BY name DESC';
    if (sort === 'createdAsc') orderBy = 'ORDER BY created_at ASC';
    if (sort === 'createdDesc') orderBy = 'ORDER BY created_at DESC';

    const offset = (page - 1) * limit;
      const query = `
      SELECT * FROM __performance_type 
      ${whereClause} 
      ${orderBy} 
      LIMIT $${valueIndex} OFFSET $${valueIndex + 1}
    `;
    values.push(limit, offset);

    const result = await db.query(query, values);

    // Get total count
    const countQuery = `SELECT COUNT(*) FROM __performance_type ${whereClause}`;
    const countValues = values.slice(0, valueIndex - 2); // Remove limit and offset
    const countResult = await db.query(countQuery, countValues);
    const total = parseInt(countResult.rows[0].count, 10);

    return {
      performanceTypes: result.rows,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }
  static async findById(id) {
    const query = 'SELECT * FROM __performance_type WHERE id = $1';
    const result = await db.query(query, [id]);
    return result.rows[0];
  }

  static async updateById(id, data) {
    const { name, description } = data;
    const query = `
      UPDATE __performance_type 
      SET name = $1, description = $2, updated_at = NOW()
      WHERE id = $3
      RETURNING *
    `;
    const result = await db.query(query, [name, description, id]);
    return result.rows[0];
  }

  static async deleteById(id) {
    const query = 'DELETE FROM __performance_type WHERE id = $1 RETURNING *';
    const result = await db.query(query, [id]);
    return result.rows[0];
  }

  static async count() {
    const query = 'SELECT COUNT(*) FROM __performance_type';
    const result = await db.query(query);
    return parseInt(result.rows[0].count, 10);
  }
}

module.exports = PerformanceType;
