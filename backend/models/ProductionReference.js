const db = require('../database/db');

class ProductionReference {
  // Create a new production reference
  static async create(referenceData, userId) {
    referenceData.created_at = new Date();
    referenceData.updated_at = new Date();
    
    const dbReference = {
      production_id: referenceData.productionId,
      link: referenceData.link,
      title: referenceData.title || null,
      description: referenceData.description || null,
      created_by: userId,
      created_at: referenceData.created_at,
      updated_at: referenceData.updated_at,
      updated_by: userId
    };

    try {
      const result = await db.pool.query(
        `INSERT INTO __production_reference(production_id, link, title, description, created_by, created_at, updated_at, updated_by) 
         VALUES($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`,
        [
          dbReference.production_id, dbReference.link, dbReference.title, dbReference.description,
          dbReference.created_by, dbReference.created_at, dbReference.updated_at, dbReference.updated_by
        ]
      );
      
      const reference = result.rows[0];
      return {
        ...reference,
        productionId: reference.production_id,
        createdBy: reference.created_by,
        createdAt: reference.created_at,
        updatedAt: reference.updated_at,
        updatedBy: reference.updated_by
      };
    } catch (error) {
      if (error.code === '23503') { // Foreign key constraint violation
        if (error.constraint === '__production_reference_production_id_fkey') {
          throw new Error('Production not found');
        }
      }
      throw error;
    }
  }

  // Get all production references with pagination and filtering
  static async findAll(options = {}) {
    const {
      page = 1,
      limit = 50,
      sortBy = 'created_at',
      sortOrder = 'DESC',
      search = '',
      productionId = null
    } = options;

    const offset = (page - 1) * limit;
    let whereClause = '';
    let queryParams = [];
    let paramCount = 0;

    const conditions = [];
    
    if (search) {
      paramCount++;
      conditions.push(`(LOWER(pr.title) LIKE LOWER($${paramCount}) OR LOWER(pr.description) LIKE LOWER($${paramCount}) OR LOWER(pr.link) LIKE LOWER($${paramCount}))`);
      queryParams.push(`%${search}%`);
    }
    
    if (productionId) {
      paramCount++;
      conditions.push(`pr.production_id = $${paramCount}`);
      queryParams.push(productionId);
    }
    
    if (conditions.length > 0) {
      whereClause = `WHERE ${conditions.join(' AND ')}`;
    }

    // Validate sort column
    const validSortColumns = ['id', 'link', 'title', 'description', 'created_at', 'updated_at'];
    const sortColumn = validSortColumns.includes(sortBy) ? `pr.${sortBy}` : 'pr.created_at';
    const order = sortOrder.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    try {
      // Get total count
      const countResult = await db.pool.query(
        `SELECT COUNT(*) as total FROM __production_reference pr ${whereClause}`,
        queryParams
      );
      const total = parseInt(countResult.rows[0].total);

      // Get references
      const result = await db.pool.query(
        `SELECT pr.*, 
                p.title as production_title,
                u1.username as created_by_username,         u2.username as updated_by_username
         FROM __production_reference pr 
         LEFT JOIN __production p ON pr.production_id = p.id
         LEFT JOIN __user u1 ON pr.created_by = u1.id 
         LEFT JOIN __user u2 ON pr.updated_by = u2.id 
         ${whereClause}
         ORDER BY ${sortColumn} ${order} 
         LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`,
        [...queryParams, limit, offset]
      );

      const references = result.rows.map(row => ({
        id: row.id,
        productionId: row.production_id,
        productionTitle: row.production_title,
        link: row.link,
        title: row.title,
        description: row.description,
        createdBy: row.created_by,
        createdByUsername: row.created_by_username,
        createdAt: row.created_at,
        updatedBy: row.updated_by,
        updatedByUsername: row.updated_by_username,
        updatedAt: row.updated_at
      }));

      return {
        references,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      };
    } catch (error) {
      throw error;
    }
  }

  // Get production reference by ID
  static async findById(id) {
    try {
      const result = await db.pool.query(
        `SELECT pr.*, 
                p.title as production_title,                u1.username as created_by_username,
                u2.username as updated_by_username
         FROM __production_reference pr 
         LEFT JOIN __production p ON pr.production_id = p.id
         LEFT JOIN __user u1 ON pr.created_by = u1.id 
         LEFT JOIN __user u2 ON pr.updated_by = u2.id 
         WHERE pr.id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return null;
      }

      const row = result.rows[0];
      return {
        id: row.id,
        productionId: row.production_id,
        productionTitle: row.production_title,
        link: row.link,
        title: row.title,
        description: row.description,
        createdBy: row.created_by,
        createdByUsername: row.created_by_username,
        createdAt: row.created_at,
        updatedBy: row.updated_by,
        updatedByUsername: row.updated_by_username,
        updatedAt: row.updated_at
      };
    } catch (error) {
      throw error;
    }
  }

  // Get production references by production ID
  static async findByProductionId(productionId) {
    try {
      const result = await db.pool.query(
        `SELECT pr.*, 
                u1.username as created_by_username,
                u2.username as updated_by_username         FROM __production_reference pr 
         LEFT JOIN __user u1 ON pr.created_by = u1.id 
         LEFT JOIN __user u2 ON pr.updated_by = u2.id 
         WHERE pr.production_id = $1
         ORDER BY pr.created_at DESC`,
        [productionId]
      );

      return result.rows.map(row => ({
        id: row.id,
        productionId: row.production_id,
        link: row.link,
        title: row.title,
        description: row.description,
        createdBy: row.created_by,
        createdByUsername: row.created_by_username,
        createdAt: row.created_at,
        updatedBy: row.updated_by,
        updatedByUsername: row.updated_by_username,
        updatedAt: row.updated_at
      }));
    } catch (error) {
      throw error;
    }
  }

  // Update production reference
  static async update(id, referenceData, userId) {
    const reference = await this.findById(id);
    if (!reference) {
      throw new Error('Production reference not found');
    }

    referenceData.updated_at = new Date();
    
    const dbReference = {};
    if (referenceData.productionId !== undefined) dbReference.production_id = referenceData.productionId;
    if (referenceData.link !== undefined) dbReference.link = referenceData.link;
    if (referenceData.title !== undefined) dbReference.title = referenceData.title;
    if (referenceData.description !== undefined) dbReference.description = referenceData.description;
    dbReference.updated_at = referenceData.updated_at;
    dbReference.updated_by = userId;

    try {
      if (Object.keys(dbReference).length > 0) {
        const fields = Object.keys(dbReference);
        const values = Object.values(dbReference);
        const setClause = fields.map((field, i) => `${field} = $${i + 1}`).join(', ');

        await db.pool.query(
          `UPDATE __production_reference SET ${setClause} WHERE id = $${fields.length + 1}`,
          [...values, id]
        );
      }

      return this.findById(id);
    } catch (error) {
      if (error.code === '23503') { // Foreign key constraint violation
        if (error.constraint === '__production_reference_production_id_fkey') {
          throw new Error('Production not found');
        }
      }
      throw error;
    }
  }

  // Delete production reference
  static async delete(id) {
    try {
      const result = await db.pool.query(
        'DELETE FROM __production_reference WHERE id = $1 RETURNING *',
        [id]
      );

      return result.rows.length > 0;
    } catch (error) {
      throw error;
    }
  }

  // Check if production reference exists
  static async exists(id) {
    try {
      const result = await db.pool.query(
        'SELECT 1 FROM __production_reference WHERE id = $1',
        [id]
      );
      return result.rows.length > 0;
    } catch (error) {
      throw error;
    }
  }

  // Delete all references for a production
  static async deleteByProductionId(productionId) {
    try {
      const result = await db.pool.query(
        'DELETE FROM __production_reference WHERE production_id = $1 RETURNING id',
        [productionId]
      );

      return result.rows.length;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = ProductionReference;
