const pool = require('../database/pool');

class WorkCategory {
  constructor(data) {
    this.id = data.id;
    this.name = data.name;
    this.name_en = data.name_en;
    this.description = data.description;
    this.is_active = data.is_active;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  // Create new work category
  static async create(categoryData) {
    const { name, name_en, description, is_active = true } = categoryData;
    
    if (!name) {
      throw new Error('Category name is required');
    }

    const query = `
      INSERT INTO __work_category (name, name_en, description, is_active)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;
    
    const result = await pool.query(query, [name, name_en, description, is_active]);
    return new WorkCategory(result.rows[0]);
  }

  // Find all work categories with pagination and filters
  static async findAll(filters = {}, page = 1, limit = 10) {
    const offset = (page - 1) * limit;
    
    let whereConditions = ['1=1'];
    let queryParams = [];
    let paramCount = 0;
    
    if (filters.is_active !== undefined) {
      paramCount++;
      whereConditions.push(`is_active = $${paramCount}`);
      queryParams.push(filters.is_active);
    }
    
    const whereClause = whereConditions.join(' AND ');
    
    const countQuery = `
      SELECT COUNT(*) FROM __work_category
      WHERE ${whereClause}
    `;
    const countResult = await pool.query(countQuery, queryParams);
    const total = parseInt(countResult.rows[0].count);
    
    const query = `
      SELECT * FROM __work_category
      WHERE ${whereClause}
      ORDER BY name ASC
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `;
    
    queryParams.push(limit, offset);
    const result = await pool.query(query, queryParams);
    const categories = result.rows.map(row => new WorkCategory(row));
    
    return {
      categories,
      pagination: {
        current_page: page,
        per_page: limit,
        total_items: total,
        total_pages: Math.ceil(total / limit)
      }
    };
  }

  // Find category by ID
  static async findById(id) {
    const query = 'SELECT * FROM __work_category WHERE id = $1';
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return new WorkCategory(result.rows[0]);
  }

  // Find category by name
  static async findByName(name) {
    const query = 'SELECT * FROM __work_category WHERE name = $1';
    const result = await pool.query(query, [name]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return new WorkCategory(result.rows[0]);
  }

  // Search categories
  static async search(searchTerm, page = 1, limit = 10) {
    const offset = (page - 1) * limit;
    
    const countQuery = `
      SELECT COUNT(*) FROM __work_category 
      WHERE (name ILIKE $1 OR name_en ILIKE $1 OR description ILIKE $1)
      AND is_active = true
    `;
    const countResult = await pool.query(countQuery, [`%${searchTerm}%`]);
    const total = parseInt(countResult.rows[0].count);
    
    const query = `
      SELECT * FROM __work_category
      WHERE (name ILIKE $1 OR name_en ILIKE $1 OR description ILIKE $1)
      AND is_active = true
      ORDER BY name ASC
      LIMIT $2 OFFSET $3
    `;
    
    const result = await pool.query(query, [`%${searchTerm}%`, limit, offset]);
    const categories = result.rows.map(row => new WorkCategory(row));
    
    return {
      categories,
      pagination: {
        current_page: page,
        per_page: limit,
        total_items: total,
        total_pages: Math.ceil(total / limit)
      }
    };
  }

  // Get active categories
  static async getActive() {
    const query = `
      SELECT * FROM __work_category 
      WHERE is_active = true 
      ORDER BY name ASC
    `;
    
    const result = await pool.query(query);
    return result.rows.map(row => new WorkCategory(row));
  }

  // Update category
  static async update(id, updateData) {
    const category = await this.findById(id);
    if (!category) {
      return null;
    }

    const { name, name_en, description, is_active } = updateData;
    
    const query = `
      UPDATE __work_category 
      SET name = COALESCE($1, name),
          name_en = COALESCE($2, name_en),
          description = COALESCE($3, description),
          is_active = COALESCE($4, is_active),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $5
      RETURNING *
    `;
    
    const result = await pool.query(query, [name, name_en, description, is_active, id]);
    return new WorkCategory(result.rows[0]);
  }

  // Delete category
  static async delete(id) {
    // Check if category is being used by any works
    const usageQuery = 'SELECT COUNT(*) FROM __work WHERE category_id = $1';
    const usageResult = await pool.query(usageQuery, [id]);
    
    if (parseInt(usageResult.rows[0].count) > 0) {
      throw new Error('Cannot delete work category: it is being used by works');
    }

    const query = 'DELETE FROM __work_category WHERE id = $1 RETURNING *';
    const result = await pool.query(query, [id]);
    
    return result.rows.length > 0;
  }

  // Soft delete (deactivate)
  static async deactivate(id) {
    const query = `
      UPDATE __work_category 
      SET is_active = false, updated_at = CURRENT_TIMESTAMP 
      WHERE id = $1 
      RETURNING *
    `;
    
    const result = await pool.query(query, [id]);
    return result.rows.length > 0 ? new WorkCategory(result.rows[0]) : null;
  }

  // Activate category
  static async activate(id) {
    const query = `
      UPDATE __work_category 
      SET is_active = true, updated_at = CURRENT_TIMESTAMP 
      WHERE id = $1 
      RETURNING *
    `;
    
    const result = await pool.query(query, [id]);
    return result.rows.length > 0 ? new WorkCategory(result.rows[0]) : null;
  }

  // Get works using this category
  static async getWorks(categoryId, page = 1, limit = 10) {
    const offset = (page - 1) * limit;
    
    const countQuery = `
      SELECT COUNT(*) FROM __work w
      WHERE w.category_id = $1
    `;
    const countResult = await pool.query(countQuery, [categoryId]);
    const total = parseInt(countResult.rows[0].count);
    
    const query = `
      SELECT w.* FROM __work w
      WHERE w.category_id = $1
      ORDER BY w.created_at DESC
      LIMIT $2 OFFSET $3
    `;
    
    const result = await pool.query(query, [categoryId, limit, offset]);
    
    return {
      works: result.rows,
      pagination: {
        current_page: page,
        per_page: limit,
        total_items: total,
        total_pages: Math.ceil(total / limit)
      }
    };
  }

  // Batch operations
  static async batchUpdate(categoryIds, updates) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      const results = [];
      for (const id of categoryIds) {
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

  static async batchDeactivate(categoryIds) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Check for usage
      for (const id of categoryIds) {
        const usageQuery = 'SELECT COUNT(*) FROM __work WHERE category_id = $1';
        const usageResult = await client.query(usageQuery, [id]);
        
        if (parseInt(usageResult.rows[0].count) > 0) {
          // Just deactivate instead of delete if in use
          await client.query(
            'UPDATE __work_category SET is_active = false, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
            [id]
          );
        }
      }
      
      await client.query('COMMIT');
      return categoryIds.length;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async batchDelete(categoryIds) {
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');
      
      // Check for usage
      for (const id of categoryIds) {
        const usageQuery = 'SELECT COUNT(*) FROM __work WHERE category_id = $1';
        const usageResult = await client.query(usageQuery, [id]);
        
        if (parseInt(usageResult.rows[0].count) > 0) {
          throw new Error(`Cannot delete work category ${id}: it is being used by works`);
        }
      }
      
      const query = 'DELETE FROM __work_category WHERE id = ANY($1) RETURNING id';
      const result = await client.query(query, [categoryIds]);
      
      await client.query('COMMIT');
      return result.rows.length;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Get statistics
  static async getStatistics() {
    const query = `
      SELECT 
        COUNT(*) as total_categories,
        COUNT(CASE WHEN is_active = true THEN 1 END) as active_categories,
        COUNT(CASE WHEN created_at >= CURRENT_DATE - INTERVAL '30 days' THEN 1 END) as recent_categories,
        (SELECT COUNT(DISTINCT category_id) FROM __work WHERE category_id IS NOT NULL) as used_categories,
        (SELECT COUNT(*) FROM __work WHERE category_id IS NOT NULL) as total_works_with_category
      FROM __work_category
    `;
    
    const result = await pool.query(query);
    return result.rows[0];
  }
}

module.exports = WorkCategory;
