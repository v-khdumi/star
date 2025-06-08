const pool = require('../database/pool');

class Authority {
  constructor(data) {
    this.id = data.id;
    this.name = data.name;
    this.description = data.description;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  // Create new authority
  static async create(authorityData) {
    const { name, description } = authorityData;
    
    if (!name) {
      throw new Error('Authority name is required');
    }

    const query = `
      INSERT INTO __authority (name, description)
      VALUES ($1, $2)
      RETURNING *
    `;
    
    const result = await pool.query(query, [name, description]);
    return new Authority(result.rows[0]);
  }

  // Find all authorities with pagination
  static async findAll(page = 1, limit = 10) {
    const offset = (page - 1) * limit;
    
    const countQuery = 'SELECT COUNT(*) FROM __authority';
    const countResult = await pool.query(countQuery);
    const total = parseInt(countResult.rows[0].count);
      const query = `
      SELECT * FROM __authority
      ORDER BY name ASC
      LIMIT $1 OFFSET $2
    `;
    
    const result = await pool.query(query, [limit, offset]);
    const authorities = result.rows.map(row => new Authority(row));
    
    return {
      authorities,
      pagination: {
        current_page: page,
        per_page: limit,
        total_items: total,
        total_pages: Math.ceil(total / limit)
      }
    };
  }

  // Find authority by ID
  static async findById(id) {
    const query = 'SELECT * FROM __authority WHERE id = $1';
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return new Authority(result.rows[0]);
  }

  // Find authority by name
  static async findByName(name) {
    const query = 'SELECT * FROM __authority WHERE name = $1';
    const result = await pool.query(query, [name]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return new Authority(result.rows[0]);
  }

  // Search authorities by name
  static async search(searchTerm, page = 1, limit = 10) {
    const offset = (page - 1) * limit;
      const countQuery = `
      SELECT COUNT(*) FROM __authority 
      WHERE name ILIKE $1 OR description ILIKE $1
    `;
    const countResult = await pool.query(countQuery, [`%${searchTerm}%`]);
    const total = parseInt(countResult.rows[0].count);
    
    const query = `
      SELECT * FROM __authority
      WHERE name ILIKE $1 OR description ILIKE $1
      ORDER BY name ASC
      LIMIT $2 OFFSET $3
    `;
    
    const result = await pool.query(query, [`%${searchTerm}%`, limit, offset]);
    const authorities = result.rows.map(row => new Authority(row));
    
    return {
      authorities,
      pagination: {
        current_page: page,
        per_page: limit,
        total_items: total,
        total_pages: Math.ceil(total / limit)
      }
    };
  }

  // Update authority
  static async update(id, updateData) {
    const authority = await this.findById(id);
    if (!authority) {
      return null;
    }

    const { name, description } = updateData;
    
    const query = `
      UPDATE __authority 
      SET name = COALESCE($1, name),
          description = COALESCE($2, description),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $3
      RETURNING *
    `;
    
    const result = await pool.query(query, [name, description, id]);
    return new Authority(result.rows[0]);
  }

  // Delete authority
  static async delete(id) {    // Check if authority is being used by any users
    const usageQuery = 'SELECT COUNT(*) FROM __user_authority WHERE authority_id = $1';
    const usageResult = await pool.query(usageQuery, [id]);
    
    if (parseInt(usageResult.rows[0].count) > 0) {
      throw new Error('Cannot delete authority: it is being used by users');
    }

    const query = 'DELETE FROM __authority WHERE id = $1 RETURNING *';
    const result = await pool.query(query, [id]);
    
    return result.rows.length > 0;
  }

  // Get users with this authority
  static async getUsers(authorityId, page = 1, limit = 10) {
    const offset = (page - 1) * limit;
      const countQuery = `
      SELECT COUNT(*) FROM __user_authority ua
      JOIN __user u ON ua.user_id = u.id
      WHERE ua.authority_id = $1
    `;
    const countResult = await pool.query(countQuery, [authorityId]);
    const total = parseInt(countResult.rows[0].count);
    
    const query = `
      SELECT u.*, ua.granted_at FROM __user_authority ua
      JOIN __user u ON ua.user_id = u.id
      WHERE ua.authority_id = $1
      ORDER BY ua.granted_at DESC
      LIMIT $2 OFFSET $3
    `;
    
    const result = await pool.query(query, [authorityId, limit, offset]);
    
    return {
      users: result.rows,
      pagination: {
        current_page: page,
        per_page: limit,
        total_items: total,
        total_pages: Math.ceil(total / limit)
      }
    };
  }

  // Batch operations
  static async batchUpdate(authorityIds, updates) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      const results = [];
      for (const id of authorityIds) {
        const result = await this.update(id, updates);
        if (result) {
          results.push(result);
        }
      }
      
      await client.query('COMMIT');
      return results;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async batchDelete(authorityIds) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
        // Check for usage
      for (const id of authorityIds) {
        const usageQuery = 'SELECT COUNT(*) FROM __user_authority WHERE authority_id = $1';
        const usageResult = await client.query(usageQuery, [id]);
        
        if (parseInt(usageResult.rows[0].count) > 0) {
          throw new Error(`Cannot delete authority ${id}: it is being used by users`);
        }
      }
      
      const query = 'DELETE FROM __authority WHERE id = ANY($1) RETURNING id';
      const result = await client.query(query, [authorityIds]);
      
      await client.query('COMMIT');
      return result.rows.length;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Get authority statistics
  static async getStatistics() {    const query = `
      SELECT 
        COUNT(*) as total_authorities,
        COUNT(CASE WHEN created_at >= CURRENT_DATE - INTERVAL '30 days' THEN 1 END) as recent_authorities,
        (SELECT COUNT(DISTINCT authority_id) FROM __user_authority) as used_authorities,
        (SELECT COUNT(*) FROM __user_authority) as total_assignments
      FROM __authority
    `;
    
    const result = await pool.query(query);
    return result.rows[0];
  }
}

module.exports = Authority;
