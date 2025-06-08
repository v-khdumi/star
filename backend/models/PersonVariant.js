const pool = require('../database/pool');

class PersonVariant {
  constructor(data) {
    this.id = data.id;
    this.person_id = data.person_id;
    this.first_name = data.first_name;
    this.last_name = data.last_name;
    this.variant_type = data.variant_type;
    this.rank = data.rank;
    this.is_active = data.is_active;
    this.notes = data.notes;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
    
    // Person details if joined
    this.person_name = data.person_name;
    this.person_first_name = data.person_first_name;
    this.person_last_name = data.person_last_name;
  }

  // Create new person variant
  static async create(variantData) {
    const { 
      person_id, 
      first_name, 
      last_name, 
      variant_type = 'alias',
      rank, 
      is_active = true,
      notes 
    } = variantData;
    
    if (!person_id || (!first_name && !last_name)) {
      throw new Error('Person ID and at least one name (first or last) are required');
    }    // Verify person exists
    const personCheck = await pool.query('SELECT id FROM __person WHERE id = $1', [person_id]);
    if (personCheck.rows.length === 0) {
      throw new Error('Person not found');
    }

    const query = `
      INSERT INTO __person_variant (person_id, first_name, last_name, variant_type, rank, is_active, notes)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING *
    `;
    
    const result = await pool.query(query, [person_id, first_name, last_name, variant_type, rank, is_active, notes]);
    return new PersonVariant(result.rows[0]);
  }

  // Find all person variants with pagination and filters
  static async findAll(filters = {}, page = 1, limit = 10) {
    const offset = (page - 1) * limit;
    
    let whereConditions = ['1=1'];
    let queryParams = [];
    let paramCount = 0;
    
    if (filters.person_id) {
      paramCount++;
      whereConditions.push(`pv.person_id = $${paramCount}`);
      queryParams.push(filters.person_id);
    }
    
    if (filters.variant_type) {
      paramCount++;
      whereConditions.push(`pv.variant_type = $${paramCount}`);
      queryParams.push(filters.variant_type);
    }
    
    if (filters.is_active !== undefined) {
      paramCount++;
      whereConditions.push(`pv.is_active = $${paramCount}`);
      queryParams.push(filters.is_active);
    }
    
    const whereClause = whereConditions.join(' AND ');
    
    const countQuery = `
      SELECT COUNT(*) FROM __person_variant pv
      WHERE ${whereClause}
    `;
    const countResult = await pool.query(countQuery, queryParams);
    const total = parseInt(countResult.rows[0].count);
    
    const query = `
      SELECT pv.*, 
             p.first_name as person_first_name,
             p.last_name as person_last_name,
             CONCAT(p.first_name, ' ', p.last_name) as person_name
      FROM __person_variant pv
      LEFT JOIN __person p ON pv.person_id = p.id
      WHERE ${whereClause}
      ORDER BY pv.person_id ASC, pv.rank ASC, pv.created_at DESC
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `;
    
    queryParams.push(limit, offset);
    const result = await pool.query(query, queryParams);
    const variants = result.rows.map(row => new PersonVariant(row));
    
    return {
      variants,
      pagination: {
        current_page: page,
        per_page: limit,
        total_items: total,
        total_pages: Math.ceil(total / limit)
      }
    };
  }

  // Find variant by ID
  static async findById(id) {
    const query = `
      SELECT pv.*, 
             p.first_name as person_first_name,
             p.last_name as person_last_name,
             CONCAT(p.first_name, ' ', p.last_name) as person_name
      FROM __person_variant pv
      LEFT JOIN __person p ON pv.person_id = p.id
      WHERE pv.id = $1
    `;
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return new PersonVariant(result.rows[0]);
  }

  // Find variants by person ID
  static async findByPersonId(personId, activeOnly = false) {
    let query = `
      SELECT pv.*, 
             p.first_name as person_first_name,
             p.last_name as person_last_name,
             CONCAT(p.first_name, ' ', p.last_name) as person_name
      FROM __person_variant pv
      LEFT JOIN __person p ON pv.person_id = p.id
      WHERE pv.person_id = $1
    `;
    
    const queryParams = [personId];
    
    if (activeOnly) {
      query += ' AND pv.is_active = true';
    }
    
    query += ' ORDER BY pv.rank ASC, pv.created_at DESC';
    
    const result = await pool.query(query, queryParams);
    return result.rows.map(row => new PersonVariant(row));
  }

  // Find variants by type
  static async findByType(variantType, page = 1, limit = 10) {
    const offset = (page - 1) * limit;
    
    const countQuery = `
      SELECT COUNT(*) FROM __person_variant 
      WHERE variant_type = $1 AND is_active = true
    `;
    const countResult = await pool.query(countQuery, [variantType]);
    const total = parseInt(countResult.rows[0].count);
    
    const query = `
      SELECT pv.*, 
             p.first_name as person_first_name,
             p.last_name as person_last_name,
             CONCAT(p.first_name, ' ', p.last_name) as person_name
      FROM __person_variant pv
      LEFT JOIN __person p ON pv.person_id = p.id
      WHERE pv.variant_type = $1 AND pv.is_active = true
      ORDER BY pv.rank ASC, pv.created_at DESC
      LIMIT $2 OFFSET $3
    `;
    
    const result = await pool.query(query, [variantType, limit, offset]);
    const variants = result.rows.map(row => new PersonVariant(row));
    
    return {
      variants,
      pagination: {
        current_page: page,
        per_page: limit,
        total_items: total,
        total_pages: Math.ceil(total / limit)
      }
    };
  }

  // Search variants
  static async search(searchTerm, page = 1, limit = 10) {
    const offset = (page - 1) * limit;
    
    const countQuery = `
      SELECT COUNT(*) FROM __person_variant pv
      LEFT JOIN __person p ON pv.person_id = p.id
      WHERE (pv.first_name ILIKE $1 OR pv.last_name ILIKE $1 OR pv.notes ILIKE $1
             OR p.first_name ILIKE $1 OR p.last_name ILIKE $1)
      AND pv.is_active = true
    `;
    const countResult = await pool.query(countQuery, [`%${searchTerm}%`]);
    const total = parseInt(countResult.rows[0].count);
    
    const query = `
      SELECT pv.*, 
             p.first_name as person_first_name,
             p.last_name as person_last_name,
             CONCAT(p.first_name, ' ', p.last_name) as person_name
      FROM __person_variant pv
      LEFT JOIN __person p ON pv.person_id = p.id
      WHERE (pv.first_name ILIKE $1 OR pv.last_name ILIKE $1 OR pv.notes ILIKE $1
             OR p.first_name ILIKE $1 OR p.last_name ILIKE $1)
      AND pv.is_active = true
      ORDER BY pv.rank ASC, pv.created_at DESC
      LIMIT $2 OFFSET $3
    `;
    
    const result = await pool.query(query, [`%${searchTerm}%`, limit, offset]);
    const variants = result.rows.map(row => new PersonVariant(row));
    
    return {
      variants,
      pagination: {
        current_page: page,
        per_page: limit,
        total_items: total,
        total_pages: Math.ceil(total / limit)
      }
    };
  }

  // Update variant
  static async update(id, updateData) {
    const variant = await this.findById(id);
    if (!variant) {
      return null;
    }

    const { person_id, first_name, last_name, variant_type, rank, is_active, notes } = updateData;
    
    // Verify person exists if person_id is being updated
    if (person_id && person_id !== variant.person_id) {
      const personCheck = await pool.query('SELECT id FROM __person WHERE id = $1', [person_id]);
      if (personCheck.rows.length === 0) {
        throw new Error('Person not found');
      }
    }
    
    const query = `
      UPDATE __person_variant 
      SET person_id = COALESCE($1, person_id),
          first_name = COALESCE($2, first_name),
          last_name = COALESCE($3, last_name),
          variant_type = COALESCE($4, variant_type),
          rank = COALESCE($5, rank),
          is_active = COALESCE($6, is_active),
          notes = COALESCE($7, notes),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $8
      RETURNING *
    `;
    
    const result = await pool.query(query, [person_id, first_name, last_name, variant_type, rank, is_active, notes, id]);
    return new PersonVariant(result.rows[0]);
  }

  // Update rank for multiple variants
  static async updateRanks(rankUpdates) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      for (const { id, rank } of rankUpdates) {
        await client.query(
          'UPDATE __person_variant SET rank = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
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

  // Delete variant
  static async delete(id) {
    const query = 'DELETE FROM __person_variant WHERE id = $1 RETURNING *';
    const result = await pool.query(query, [id]);
    
    return result.rows.length > 0;
  }

  // Batch operations
  static async batchUpdate(variantIds, updates) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      const results = [];
      for (const id of variantIds) {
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

  static async batchDelete(variantIds) {
    const query = 'DELETE FROM __person_variant WHERE id = ANY($1) RETURNING id';
    const result = await pool.query(query, [variantIds]);
    
    return result.rows.length;
  }

  // Get variant types
  static async getVariantTypes() {
    const query = `
      SELECT variant_type, COUNT(*) as count
      FROM __person_variant 
      WHERE is_active = true
      GROUP BY variant_type
      ORDER BY count DESC
    `;
    
    const result = await pool.query(query);
    return result.rows;
  }

  // Get statistics
  static async getStatistics() {
    const query = `
      SELECT 
        COUNT(*) as total_variants,
        COUNT(CASE WHEN is_active = true THEN 1 END) as active_variants,
        COUNT(DISTINCT person_id) as persons_with_variants,
        COUNT(DISTINCT variant_type) as variant_types,
        COUNT(CASE WHEN created_at >= CURRENT_DATE - INTERVAL '30 days' THEN 1 END) as recent_variants
      FROM __person_variant
    `;
    
    const result = await pool.query(query);
    return result.rows[0];
  }
}

module.exports = PersonVariant;
