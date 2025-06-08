const db = require('../database/db');

class Language {
  static async create(data) {
    const { name, code, nativeName } = data;
    const query = `
      INSERT INTO __language (name, code, native_name, created_at, updated_at)
      VALUES ($1, $2, $3, NOW(), NOW())
      RETURNING *
    `;
    const result = await db.query(query, [name, code || null, nativeName || null]);
    return result.rows[0];
  }

  static async findAll(filters = {}, page = 1, limit = 10, sort = 'nameAsc') {
    let whereClause = '';
    let values = [];
    let valueIndex = 1;

    // Build WHERE clause based on filters
    if (filters.name) {
      whereClause += `WHERE LOWER(name) LIKE $${valueIndex} OR LOWER(native_name) LIKE $${valueIndex}`;
      values.push(`%${filters.name.toLowerCase()}%`);
      valueIndex++;
    }

    // Build ORDER BY clause
    let orderBy = 'ORDER BY name ASC';
    if (sort === 'nameDesc') orderBy = 'ORDER BY name DESC';
    if (sort === 'codeAsc') orderBy = 'ORDER BY code ASC';
    if (sort === 'codeDesc') orderBy = 'ORDER BY code DESC';

    const offset = (page - 1) * limit;
    
    const query = `
      SELECT * FROM __language 
      ${whereClause} 
      ${orderBy} 
      LIMIT $${valueIndex} OFFSET $${valueIndex + 1}
    `;
    values.push(limit, offset);

    const result = await db.query(query, values);

    // Get total count
    const countQuery = `SELECT COUNT(*) FROM __language ${whereClause}`;
    const countValues = values.slice(0, valueIndex - 2); // Remove limit and offset
    const countResult = await db.query(countQuery, countValues);
    const total = parseInt(countResult.rows[0].count, 10);

    return {
      languages: result.rows,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  static async findById(id) {
    const query = 'SELECT * FROM __language WHERE id = $1';
    const result = await db.query(query, [id]);
    return result.rows[0];
  }

  static async updateById(id, data) {
    const { name, code, nativeName } = data;
    const query = `
      UPDATE __language 
      SET name = $1, code = $2, native_name = $3, updated_at = NOW()
      WHERE id = $4
      RETURNING *
    `;
    const result = await db.query(query, [name, code, nativeName, id]);
    return result.rows[0];
  }

  static async deleteById(id) {
    const query = 'DELETE FROM __language WHERE id = $1 RETURNING *';
    const result = await db.query(query, [id]);
    return result.rows[0];
  }

  static async count() {
    const query = 'SELECT COUNT(*) FROM __language';
    const result = await db.query(query);
    return parseInt(result.rows[0].count, 10);
  }
}

module.exports = Language;
