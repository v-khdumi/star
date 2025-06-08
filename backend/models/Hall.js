const db = require('../database/db');

class Hall {
  static async create(data) {
    const { name, institutionId, capacity, description, location } = data;
    const query = `
      INSERT INTO __hall (name, institution_id, capacity, description, location, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
      RETURNING *
    `;
    const result = await db.query(query, [name, institutionId || null, capacity || null, description || null, location || null]);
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
    
    if (filters.institutionId) {
      const connector = whereClause ? ' AND' : 'WHERE';
      whereClause += `${connector} institution_id = $${valueIndex}`;
      values.push(filters.institutionId);
      valueIndex++;
    }

    // Build ORDER BY clause
    let orderBy = 'ORDER BY name ASC';
    if (sort === 'nameDesc') orderBy = 'ORDER BY name DESC';
    if (sort === 'capacityAsc') orderBy = 'ORDER BY capacity ASC NULLS LAST';
    if (sort === 'capacityDesc') orderBy = 'ORDER BY capacity DESC NULLS LAST';
    if (sort === 'createdAsc') orderBy = 'ORDER BY created_at ASC';
    if (sort === 'createdDesc') orderBy = 'ORDER BY created_at DESC';

    const offset = (page - 1) * limit;
      const query = `
      SELECT h.*, i.name as institution_name 
      FROM __hall h
      LEFT JOIN __institution i ON h.institution_id = i.id
      ${whereClause} 
      ${orderBy} 
      LIMIT $${valueIndex} OFFSET $${valueIndex + 1}
    `;
    values.push(limit, offset);

    const result = await db.query(query, values);

    // Get total count
    const countQuery = `SELECT COUNT(*) FROM __hall h ${whereClause}`;
    const countValues = values.slice(0, valueIndex - 2); // Remove limit and offset
    const countResult = await db.query(countQuery, countValues);
    const total = parseInt(countResult.rows[0].count, 10);

    return {
      halls: result.rows,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }
  static async findById(id) {
    const query = `
      SELECT h.*, i.name as institution_name 
      FROM __hall h
      LEFT JOIN __institution i ON h.institution_id = i.id
      WHERE h.id = $1
    `;
    const result = await db.query(query, [id]);
    return result.rows[0];
  }

  static async updateById(id, data) {
    const { name, institutionId, capacity, description, location } = data;
    const query = `
      UPDATE __hall 
      SET name = $1, institution_id = $2, capacity = $3, description = $4, location = $5, updated_at = NOW()
      WHERE id = $6
      RETURNING *
    `;
    const result = await db.query(query, [name, institutionId, capacity, description, location, id]);
    return result.rows[0];
  }

  static async deleteById(id) {
    const query = 'DELETE FROM __hall WHERE id = $1 RETURNING *';
    const result = await db.query(query, [id]);
    return result.rows[0];
  }

  static async count() {
    const query = 'SELECT COUNT(*) FROM __hall';
    const result = await db.query(query);
    return parseInt(result.rows[0].count, 10);
  }
}

module.exports = Hall;
