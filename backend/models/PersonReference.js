const pool = require('../database/pool');

class PersonReference {
  constructor(data) {
    this.id = data.id;
    this.person_id = data.person_id;
    this.title = data.title;
    this.url = data.url;
    this.reference_type = data.reference_type;
    this.description = data.description;
    this.rank = data.rank;
    this.is_active = data.is_active;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
    
    // Person details if joined
    this.person_name = data.person_name;
    this.person_first_name = data.person_first_name;
    this.person_last_name = data.person_last_name;
  }

  // Create new person reference
  static async create(referenceData) {
    const { person_id, title, url, reference_type, description, rank, is_active = true } = referenceData;
    
    if (!person_id || !url) {
      throw new Error('Person ID and URL are required');
    }    // Verify person exists
    const personCheck = await pool.query('SELECT id FROM __person WHERE id = $1', [person_id]);
    if (personCheck.rows.length === 0) {
      throw new Error('Person not found');
    }

    const query = `
      INSERT INTO __person_reference (person_id, title, url, reference_type, description, rank, is_active)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;
    
    const result = await pool.query(query, [person_id, title, url, reference_type, description, rank, is_active]);
    return new PersonReference(result.rows[0]);
  }

  // Find all person references with pagination and filters
  static async findAll(filters = {}, page = 1, limit = 10) {
    const offset = (page - 1) * limit;
    
    let whereConditions = ['1=1'];
    let queryParams = [];
    let paramCount = 0;
    
    if (filters.person_id) {
      paramCount++;
      whereConditions.push(`pr.person_id = $${paramCount}`);
      queryParams.push(filters.person_id);
    }
    
    if (filters.reference_type) {
      paramCount++;
      whereConditions.push(`pr.reference_type = $${paramCount}`);
      queryParams.push(filters.reference_type);
    }
    
    if (filters.is_active !== undefined) {
      paramCount++;
      whereConditions.push(`pr.is_active = $${paramCount}`);
      queryParams.push(filters.is_active);
    }
    
    const whereClause = whereConditions.join(' AND ');
      const countQuery = `
      SELECT COUNT(*) FROM __person_reference pr
      WHERE ${whereClause}
    `;
    const countResult = await pool.query(countQuery, queryParams);
    const total = parseInt(countResult.rows[0].count);
    
    const query = `
      SELECT pr.*, 
             p.first_name as person_first_name,
             p.last_name as person_last_name,
             CONCAT(p.first_name, ' ', p.last_name) as person_name
      FROM __person_reference pr
      LEFT JOIN __person p ON pr.person_id = p.id
      WHERE ${whereClause}
      ORDER BY pr.person_id ASC, pr.rank ASC, pr.created_at DESC
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `;
    
    queryParams.push(limit, offset);
    const result = await pool.query(query, queryParams);
    const references = result.rows.map(row => new PersonReference(row));
    
    return {
      references,
      pagination: {
        current_page: page,
        per_page: limit,
        total_items: total,
        total_pages: Math.ceil(total / limit)
      }
    };
  }
  // Find reference by ID
  static async findById(id) {
    const query = `
      SELECT pr.*, 
             p.first_name as person_first_name,
             p.last_name as person_last_name,
             CONCAT(p.first_name, ' ', p.last_name) as person_name
      FROM __person_reference pr
      LEFT JOIN __person p ON pr.person_id = p.id
      WHERE pr.id = $1
    `;
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return new PersonReference(result.rows[0]);
  }
  // Find references by person ID
  static async findByPersonId(personId, activeOnly = false) {
    let query = `
      SELECT pr.*, 
             p.first_name as person_first_name,
             p.last_name as person_last_name,
             CONCAT(p.first_name, ' ', p.last_name) as person_name
      FROM __person_reference pr
      LEFT JOIN __person p ON pr.person_id = p.id
      WHERE pr.person_id = $1
    `;
    
    const queryParams = [personId];
    
    if (activeOnly) {
      query += ' AND pr.is_active = true';
    }
    
    query += ' ORDER BY pr.rank ASC, pr.created_at DESC';
    
    const result = await pool.query(query, queryParams);
    return result.rows.map(row => new PersonReference(row));
  }

  // Find references by type
  static async findByType(referenceType, page = 1, limit = 10) {
    const offset = (page - 1) * limit;
      const countQuery = `
      SELECT COUNT(*) FROM __person_reference 
      WHERE reference_type = $1 AND is_active = true
    `;
    const countResult = await pool.query(countQuery, [referenceType]);
    const total = parseInt(countResult.rows[0].count);
    
    const query = `
      SELECT pr.*, 
             p.first_name as person_first_name,
             p.last_name as person_last_name,
             CONCAT(p.first_name, ' ', p.last_name) as person_name
      FROM __person_reference pr
      LEFT JOIN __person p ON pr.person_id = p.id
      WHERE pr.reference_type = $1 AND pr.is_active = true
      ORDER BY pr.rank ASC, pr.created_at DESC
      LIMIT $2 OFFSET $3
    `;
    
    const result = await pool.query(query, [referenceType, limit, offset]);
    const references = result.rows.map(row => new PersonReference(row));
    
    return {
      references,
      pagination: {
        current_page: page,
        per_page: limit,
        total_items: total,
        total_pages: Math.ceil(total / limit)
      }
    };
  }

  // Search references
  static async search(searchTerm, page = 1, limit = 10) {
    const offset = (page - 1) * limit;
      const countQuery = `
      SELECT COUNT(*) FROM __person_reference pr
      LEFT JOIN __person p ON pr.person_id = p.id
      WHERE (pr.title ILIKE $1 OR pr.description ILIKE $1 OR pr.url ILIKE $1 
             OR p.first_name ILIKE $1 OR p.last_name ILIKE $1)
      AND pr.is_active = true
    `;
    const countResult = await pool.query(countQuery, [`%${searchTerm}%`]);
    const total = parseInt(countResult.rows[0].count);
    
    const query = `      SELECT pr.*, 
             p.first_name as person_first_name,
             p.last_name as person_last_name,
             CONCAT(p.first_name, ' ', p.last_name) as person_name
      FROM __person_reference pr
      LEFT JOIN __person p ON pr.person_id = p.id
      WHERE (pr.title ILIKE $1 OR pr.description ILIKE $1 OR pr.url ILIKE $1 
             OR p.first_name ILIKE $1 OR p.last_name ILIKE $1)
      AND pr.is_active = true
      ORDER BY pr.rank ASC, pr.created_at DESC
      LIMIT $2 OFFSET $3
    `;
    
    const result = await pool.query(query, [`%${searchTerm}%`, limit, offset]);
    const references = result.rows.map(row => new PersonReference(row));
    
    return {
      references,
      pagination: {
        current_page: page,
        per_page: limit,
        total_items: total,
        total_pages: Math.ceil(total / limit)
      }
    };
  }

  // Update reference
  static async update(id, updateData) {
    const reference = await this.findById(id);
    if (!reference) {
      return null;
    }

    const { person_id, title, url, reference_type, description, rank, is_active } = updateData;
      // Verify person exists if person_id is being updated
    if (person_id && person_id !== reference.person_id) {
      const personCheck = await pool.query('SELECT id FROM __person WHERE id = $1', [person_id]);
      if (personCheck.rows.length === 0) {
        throw new Error('Person not found');
      }
    }
    
    const query = `
      UPDATE __person_reference 
      SET person_id = COALESCE($1, person_id),
          title = COALESCE($2, title),
          url = COALESCE($3, url),
          reference_type = COALESCE($4, reference_type),
          description = COALESCE($5, description),
          rank = COALESCE($6, rank),
          is_active = COALESCE($7, is_active),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $8
      RETURNING *
    `;
    
    const result = await pool.query(query, [person_id, title, url, reference_type, description, rank, is_active, id]);
    return new PersonReference(result.rows[0]);
  }

  // Update rank for multiple references
  static async updateRanks(rankUpdates) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      for (const { id, rank } of rankUpdates) {        await client.query(
          'UPDATE __person_reference SET rank = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
          [rank, id]
        );
      }
      
      await client.query('COMMIT');
      return true;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
  // Delete reference
  static async delete(id) {
    const query = 'DELETE FROM __person_reference WHERE id = $1 RETURNING *';
    const result = await pool.query(query, [id]);
    
    return result.rows.length > 0;
  }

  // Batch operations
  static async batchUpdate(referenceIds, updates) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      const results = [];
      for (const id of referenceIds) {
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
  static async batchDelete(referenceIds) {
    const query = 'DELETE FROM __person_reference WHERE id = ANY($1) RETURNING id';
    const result = await pool.query(query, [referenceIds]);
    
    return result.rows.length;
  }
  // Get reference types
  static async getReferenceTypes() {
    const query = `
      SELECT reference_type, COUNT(*) as count
      FROM __person_reference 
      WHERE is_active = true
      GROUP BY reference_type
      ORDER BY count DESC
    `;
    
    const result = await pool.query(query);
    return result.rows;
  }
  // Get statistics
  static async getStatistics() {
    const query = `
      SELECT 
        COUNT(*) as total_references,
        COUNT(CASE WHEN is_active = true THEN 1 END) as active_references,
        COUNT(DISTINCT person_id) as persons_with_references,
        COUNT(DISTINCT reference_type) as reference_types,
        COUNT(CASE WHEN created_at >= CURRENT_DATE - INTERVAL '30 days' THEN 1 END) as recent_references
      FROM __person_reference
    `;
    
    const result = await pool.query(query);
    return result.rows[0];
  }
}

module.exports = PersonReference;
