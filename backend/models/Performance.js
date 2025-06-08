const db = require('../database/db');

class Performance {
  static async create(data) {
    const { productionId, hallId, performanceTypeId, date, time, duration, description, ticketPrice, availableSeats } = data;
    const query = `
      INSERT INTO __performance (production_id, hall_id, performance_type_id, date, time, duration, description, ticket_price, available_seats, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW())
      RETURNING *
    `;
    const result = await db.query(query, [
      productionId, 
      hallId || null, 
      performanceTypeId || null, 
      date, 
      time || null, 
      duration || null, 
      description || null, 
      ticketPrice || null, 
      availableSeats || null
    ]);
    return result.rows[0];
  }
  static async findAll(filters = {}, page = 1, limit = 10, sort = 'dateAsc') {
    let whereClause = '';
    let values = [];
    let valueIndex = 1;

    // Build WHERE clause based on filters
    if (filters.productionId) {
      whereClause += `WHERE p.production_id = $${valueIndex}`;
      values.push(filters.productionId);
      valueIndex++;
    }
    
    if (filters.hallId) {
      const connector = whereClause ? ' AND' : 'WHERE';
      whereClause += `${connector} p.hall_id = $${valueIndex}`;
      values.push(filters.hallId);
      valueIndex++;
    }
    
    if (filters.date) {
      const connector = whereClause ? ' AND' : 'WHERE';
      whereClause += `${connector} p.date = $${valueIndex}`;
      values.push(filters.date);
      valueIndex++;
    }

    // Filter by institution (through production relationship)
    if (filters.institutionId) {
      const connector = whereClause ? ' AND' : 'WHERE';
      whereClause += `${connector} pr.institution_id = $${valueIndex}`;
      values.push(filters.institutionId);
      valueIndex++;
    }

    // Build ORDER BY clause
    let orderBy = 'ORDER BY p.date ASC, p.time ASC';
    if (sort === 'dateDesc') orderBy = 'ORDER BY p.date DESC, p.time DESC';
    if (sort === 'createdAsc') orderBy = 'ORDER BY p.created_at ASC';
    if (sort === 'createdDesc') orderBy = 'ORDER BY p.created_at DESC';

    const offset = (page - 1) * limit;      const query = `
      SELECT p.*, 
             pr.title as production_title,
             pr.institution_id as production_institution_id,
             h.name as hall_name,
             pt.name as performance_type_name,
             i.name as institution_name
      FROM __performance p
      LEFT JOIN __production pr ON p.production_id = pr.id
      LEFT JOIN __hall h ON p.hall_id = h.id
      LEFT JOIN __performance_type pt ON p.performance_type_id = pt.id
      LEFT JOIN __institution i ON h.institution_id = i.id
      ${whereClause} 
      ${orderBy} 
      LIMIT $${valueIndex} OFFSET $${valueIndex + 1}
    `;
    values.push(limit, offset);

    const result = await db.query(query, values);    // Get total count - need to include production join for institution filter
    const countQuery = `
      SELECT COUNT(*) 
      FROM __performance p 
      LEFT JOIN __production pr ON p.production_id = pr.id 
      ${whereClause}
    `;
    const countValues = values.slice(0, valueIndex - 2); // Remove limit and offset
    const countResult = await db.query(countQuery, countValues);
    const total = parseInt(countResult.rows[0].count, 10);

    return {
      performances: result.rows,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  static async findById(id) {    const query = `
      SELECT p.*, 
             pr.title as production_title,
             h.name as hall_name,
             pt.name as performance_type_name,
             i.name as institution_name
      FROM __performance p
      LEFT JOIN __production pr ON p.production_id = pr.id
      LEFT JOIN __hall h ON p.hall_id = h.id
      LEFT JOIN __performance_type pt ON p.performance_type_id = pt.id
      LEFT JOIN __institution i ON h.institution_id = i.id
      WHERE p.id = $1
    `;
    const result = await db.query(query, [id]);
    return result.rows[0];
  }

  static async updateById(id, data) {
    const { productionId, hallId, performanceTypeId, date, time, duration, description, ticketPrice, availableSeats } = data;    const query = `
      UPDATE __performance 
      SET production_id = $1, hall_id = $2, performance_type_id = $3, date = $4, time = $5, 
          duration = $6, description = $7, ticket_price = $8, available_seats = $9, updated_at = NOW()
      WHERE id = $10
      RETURNING *
    `;
    const result = await db.query(query, [
      productionId, hallId, performanceTypeId, date, time, duration, description, ticketPrice, availableSeats, id
    ]);
    return result.rows[0];
  }

  static async deleteById(id) {
    const query = 'DELETE FROM __performance WHERE id = $1 RETURNING *';
    const result = await db.query(query, [id]);
    return result.rows[0];
  }
  static async count() {
    const query = 'SELECT COUNT(*) FROM __performance';
    const result = await db.query(query);
    return parseInt(result.rows[0].count, 10);
  }
}

module.exports = Performance;
