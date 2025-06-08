const db = require('../database/db');

class Cast {
  static async create(data) {
    const { productionId, personId, role, order, description } = data;
    const query = `
      INSERT INTO __cast (production_id, person_id, role, "order", description, created_at, updated_at)
      VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
      RETURNING *
    `;
    const result = await db.query(query, [productionId, personId, role, order, description || null]);
    return result.rows[0];
  }

  static async findAll(filters = {}, page = 1, limit = 20, sort = 'orderAsc') {
    let whereClause = '';
    let values = [];
    let valueIndex = 1;

    if (filters.productionId) {
      whereClause += `WHERE c.production_id = $${valueIndex}`;
      values.push(filters.productionId);
      valueIndex++;
    }
    if (filters.personId) {
      const connector = whereClause ? ' AND' : 'WHERE';
      whereClause += `${connector} c.person_id = $${valueIndex}`;
      values.push(filters.personId);
      valueIndex++;
    }

    let orderBy = 'ORDER BY c."order" ASC NULLS LAST';
    if (sort === 'orderDesc') orderBy = 'ORDER BY c."order" DESC NULLS LAST';

    const offset = (page - 1) * limit;    const query = `      SELECT c.*, p.first_name, p.last_name, pr.title as production_title
      FROM __cast c
      LEFT JOIN __person p ON c.person_id = p.id
      LEFT JOIN __production pr ON c.production_id = pr.id
      ${whereClause}
      ${orderBy}
      LIMIT $${valueIndex} OFFSET $${valueIndex + 1}
    `;
    values.push(limit, offset);

    const result = await db.query(query, values);

    // Get total count
    const countQuery = `SELECT COUNT(*) FROM __cast c ${whereClause}`;
    const countValues = values.slice(0, valueIndex - 2);
    const countResult = await db.query(countQuery, countValues);
    const total = parseInt(countResult.rows[0].count, 10);

    return {
      cast: result.rows,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  static async findById(id) {    const query = `
      SELECT c.*, p.first_name, p.last_name, pr.title as production_title      FROM __cast c
      LEFT JOIN __person p ON c.person_id = p.id
      LEFT JOIN __production pr ON c.production_id = pr.id
      WHERE c.id = $1
    `;
    const result = await db.query(query, [id]);
    return result.rows[0];
  }

  static async updateById(id, data) {
    const { role, order, description } = data;
    const query = `
      UPDATE __cast 
      SET role = $1, "order" = $2, description = $3, updated_at = NOW()
      WHERE id = $4
      RETURNING *
    `;
    const result = await db.query(query, [role, order, description, id]);
    return result.rows[0];
  }

  static async deleteById(id) {
    const query = 'DELETE FROM __cast WHERE id = $1 RETURNING *';
    const result = await db.query(query, [id]);
    return result.rows[0];
  }

  static async count() {
    const query = 'SELECT COUNT(*) FROM __cast';
    const result = await db.query(query);
    return parseInt(result.rows[0].count, 10);
  }
}

module.exports = Cast;
