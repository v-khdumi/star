const db = require('../database/db');

class ProductionType {
  // Create a new production type
  static async create(typeData, userId) {
    typeData.created_at = new Date();
    typeData.updated_at = new Date();
    
    const dbType = {
      code: typeData.code || null,
      name: typeData.name,
      name_en: typeData.nameEn || null,
      created_by: userId,
      created_at: typeData.created_at,
      updated_at: typeData.updated_at,
      updated_by: userId
    };

    try {
      const result = await db.pool.query(
        `INSERT INTO __production_type(code, name, name_en, created_by, created_at, updated_at, updated_by) 
         VALUES($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
        [
          dbType.code, dbType.name, dbType.name_en,
          dbType.created_by, dbType.created_at, dbType.updated_at, dbType.updated_by
        ]
      );
      
      const type = result.rows[0];
      return {
        ...type,
        nameEn: type.name_en,
        createdBy: type.created_by,
        createdAt: type.created_at,
        updatedAt: type.updated_at,
        updatedBy: type.updated_by
      };
    } catch (error) {
      if (error.code === '23505') { // Unique constraint violation
        if (error.constraint === '__production_type_code_key') {
          throw new Error('Production type with this code already exists');
        }
        if (error.constraint === '__production_type_name_key') {
          throw new Error('Production type with this name already exists');
        }
      }
      throw error;
    }
  }

  // Get all production types with pagination and filtering
  static async findAll(options = {}) {
    const {
      page = 1,
      limit = 50,
      sortBy = 'name',
      sortOrder = 'ASC',
      search = '',
      code = ''
    } = options;

    const offset = (page - 1) * limit;
    let whereClause = '';
    let queryParams = [];
    let paramCount = 0;

    const conditions = [];
    
    if (search) {
      paramCount++;
      conditions.push(`(LOWER(name) LIKE LOWER($${paramCount}) OR LOWER(name_en) LIKE LOWER($${paramCount}))`);
      queryParams.push(`%${search}%`);
    }
    
    if (code) {
      paramCount++;
      conditions.push(`LOWER(code) LIKE LOWER($${paramCount})`);
      queryParams.push(`%${code}%`);
    }
    
    if (conditions.length > 0) {
      whereClause = `WHERE ${conditions.join(' AND ')}`;
    }

    // Validate sort column
    const validSortColumns = ['id', 'code', 'name', 'name_en', 'created_at', 'updated_at'];
    const sortColumn = validSortColumns.includes(sortBy) ? sortBy : 'name';
    const order = sortOrder.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    try {
      // Get total count
      const countResult = await db.pool.query(
        `SELECT COUNT(*) as total FROM __production_type ${whereClause}`,
        queryParams
      );
      const total = parseInt(countResult.rows[0].total);

      // Get types
      const result = await db.pool.query(        `SELECT pt.*, 
                u1.username as created_by_username,
                u2.username as updated_by_username
         FROM __production_type pt 
         LEFT JOIN __user u1 ON pt.created_by = u1.id 
         LEFT JOIN __user u2 ON pt.updated_by = u2.id 
         ${whereClause} 
         ORDER BY ${sortColumn} ${order} 
         LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`,
        [...queryParams, limit, offset]
      );

      const types = result.rows.map(row => ({
        id: row.id,
        code: row.code,
        name: row.name,
        nameEn: row.name_en,
        createdBy: row.created_by,
        createdByUsername: row.created_by_username,
        createdAt: row.created_at,
        updatedBy: row.updated_by,
        updatedByUsername: row.updated_by_username,
        updatedAt: row.updated_at
      }));

      return {
        types,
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

  // Get production type by ID
  static async findById(id) {
    try {      const result = await db.pool.query(
        `SELECT pt.*, 
                u1.username as created_by_username,
                u2.username as updated_by_username
         FROM __production_type pt 
         LEFT JOIN __user u1 ON pt.created_by = u1.id 
         LEFT JOIN __user u2 ON pt.updated_by = u2.id 
         WHERE pt.id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return null;
      }

      const row = result.rows[0];
      return {
        id: row.id,
        code: row.code,
        name: row.name,
        nameEn: row.name_en,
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

  // Get production type by code
  static async findByCode(code) {
    try {      const result = await db.pool.query(
        `SELECT pt.*, 
                u1.username as created_by_username,
                u2.username as updated_by_username
         FROM __production_type pt 
         LEFT JOIN __user u1 ON pt.created_by = u1.id 
         LEFT JOIN __user u2 ON pt.updated_by = u2.id 
         WHERE pt.code = $1`,
        [code]
      );

      if (result.rows.length === 0) {
        return null;
      }

      const row = result.rows[0];
      return {
        id: row.id,
        code: row.code,
        name: row.name,
        nameEn: row.name_en,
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

  // Update production type
  static async update(id, typeData, userId) {
    const type = await this.findById(id);
    if (!type) {
      throw new Error('Production type not found');
    }

    typeData.updated_at = new Date();
    
    const dbType = {};
    if (typeData.code !== undefined) dbType.code = typeData.code;
    if (typeData.name !== undefined) dbType.name = typeData.name;
    if (typeData.nameEn !== undefined) dbType.name_en = typeData.nameEn;
    dbType.updated_at = typeData.updated_at;
    dbType.updated_by = userId;

    try {
      if (Object.keys(dbType).length > 0) {
        const fields = Object.keys(dbType);
        const values = Object.values(dbType);
        const setClause = fields.map((field, i) => `${field} = $${i + 1}`).join(', ');

        await db.pool.query(
          `UPDATE __production_type SET ${setClause} WHERE id = $${fields.length + 1}`,
          [...values, id]
        );
      }

      return this.findById(id);
    } catch (error) {
      if (error.code === '23505') { // Unique constraint violation
        if (error.constraint === '__production_type_code_key') {
          throw new Error('Production type with this code already exists');
        }
        if (error.constraint === '__production_type_name_key') {
          throw new Error('Production type with this name already exists');
        }
      }
      throw error;
    }
  }

  // Delete production type
  static async delete(id) {
    try {      // Check if type is used in any productions
      const usageCheck = await db.pool.query(
        'SELECT COUNT(*) as count FROM __production WHERE type_id = $1',
        [id]
      );

      if (parseInt(usageCheck.rows[0].count) > 0) {
        throw new Error('Cannot delete production type: it is used in existing productions');
      }

      const result = await db.pool.query(
        'DELETE FROM __production_type WHERE id = $1 RETURNING *',
        [id]
      );

      return result.rows.length > 0;
    } catch (error) {
      if (error.message.includes('Cannot delete production type')) {
        throw error;
      }
      throw error;
    }
  }

  // Check if production type exists
  static async exists(id) {
    try {
      const result = await db.pool.query(
        'SELECT 1 FROM __production_type WHERE id = $1',
        [id]
      );
      return result.rows.length > 0;
    } catch (error) {
      throw error;
    }
  }

  // Get production types for dropdown/select (id and name only)
  static async getForDropdown(language = 'ro') {
    try {
      const nameField = language === 'en' ? 'name_en' : 'name';
      const result = await db.pool.query(
        `SELECT id, code, ${nameField} as name 
         FROM __production_type 
         WHERE ${nameField} IS NOT NULL 
         ORDER BY ${nameField} ASC`
      );

      return result.rows;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = ProductionType;
