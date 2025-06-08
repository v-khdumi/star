const db = require('../database/db');

class ProductionCategory {
  // Create a new production category
  static async create(categoryData, userId) {
    categoryData.created_at = new Date();
    categoryData.updated_at = new Date();
    
    const dbCategory = {
      name: categoryData.name,
      name_en: categoryData.nameEn || null,
      created_by: userId,
      created_at: categoryData.created_at,
      updated_at: categoryData.updated_at,
      updated_by: userId
    };

    try {
      const result = await db.pool.query(
        `INSERT INTO __production_category(name, name_en, created_by, created_at, updated_at, updated_by) 
         VALUES($1, $2, $3, $4, $5, $6) RETURNING *`,
        [
          dbCategory.name, dbCategory.name_en,
          dbCategory.created_by, dbCategory.created_at, dbCategory.updated_at, dbCategory.updated_by
        ]
      );
      
      const category = result.rows[0];
      return {
        ...category,
        nameEn: category.name_en,
        createdBy: category.created_by,
        createdAt: category.created_at,
        updatedAt: category.updated_at,
        updatedBy: category.updated_by
      };
    } catch (error) {
      if (error.code === '23505') { // Unique constraint violation
        if (error.constraint === '__production_category_name_key') {
          throw new Error('Production category with this name already exists');
        }
      }
      throw error;
    }
  }

  // Get all production categories with pagination and filtering
  static async findAll(options = {}) {
    const {
      page = 1,
      limit = 50,
      sortBy = 'name',
      sortOrder = 'ASC',
      search = ''
    } = options;

    const offset = (page - 1) * limit;
    let whereClause = '';
    let queryParams = [];
    let paramCount = 0;

    if (search) {
      paramCount++;
      whereClause = `WHERE (LOWER(name) LIKE LOWER($${paramCount}) OR LOWER(name_en) LIKE LOWER($${paramCount}))`;
      queryParams.push(`%${search}%`);
    }

    // Validate sort column
    const validSortColumns = ['id', 'name', 'name_en', 'created_at', 'updated_at'];
    const sortColumn = validSortColumns.includes(sortBy) ? sortBy : 'name';
    const order = sortOrder.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    try {
      // Get total count
      const countResult = await db.pool.query(
        `SELECT COUNT(*) as total FROM __production_category ${whereClause}`,
        queryParams
      );
      const total = parseInt(countResult.rows[0].total);      // Get categories
      const result = await db.pool.query(
        `SELECT pc.*, 
                u1.username as created_by_username,
                u2.username as updated_by_username
         FROM __production_category pc 
         LEFT JOIN __user u1 ON pc.created_by = u1.id 
         LEFT JOIN __user u2 ON pc.updated_by = u2.id 
         ${whereClause} 
         ORDER BY ${sortColumn} ${order} 
         LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`,
        [...queryParams, limit, offset]
      );

      const categories = result.rows.map(row => ({
        id: row.id,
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
        categories,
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

  // Get production category by ID
  static async findById(id) {
    try {
      const result = await db.pool.query(        `SELECT pc.*, 
                u1.username as created_by_username,
                u2.username as updated_by_username
         FROM __production_category pc 
         LEFT JOIN __user u1 ON pc.created_by = u1.id 
         LEFT JOIN __user u2 ON pc.updated_by = u2.id 
         WHERE pc.id = $1`,
        [id]
      );

      if (result.rows.length === 0) {
        return null;
      }

      const row = result.rows[0];
      return {
        id: row.id,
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

  // Update production category
  static async update(id, categoryData, userId) {
    const category = await this.findById(id);
    if (!category) {
      throw new Error('Production category not found');
    }

    categoryData.updated_at = new Date();
    
    const dbCategory = {};
    if (categoryData.name !== undefined) dbCategory.name = categoryData.name;
    if (categoryData.nameEn !== undefined) dbCategory.name_en = categoryData.nameEn;
    dbCategory.updated_at = categoryData.updated_at;
    dbCategory.updated_by = userId;

    try {
      if (Object.keys(dbCategory).length > 0) {
        const fields = Object.keys(dbCategory);
        const values = Object.values(dbCategory);
        const setClause = fields.map((field, i) => `${field} = $${i + 1}`).join(', ');

        await db.pool.query(
          `UPDATE __production_category SET ${setClause} WHERE id = $${fields.length + 1}`,
          [...values, id]
        );
      }

      return this.findById(id);
    } catch (error) {
      if (error.code === '23505') { // Unique constraint violation
        if (error.constraint === '__production_category_name_key') {
          throw new Error('Production category with this name already exists');
        }
      }
      throw error;
    }
  }

  // Delete production category
  static async delete(id) {
    try {      // Check if category is used in any productions
      const usageCheck = await db.pool.query(
        'SELECT COUNT(*) as count FROM __production WHERE category_id = $1',
        [id]
      );

      if (parseInt(usageCheck.rows[0].count) > 0) {
        throw new Error('Cannot delete production category: it is used in existing productions');
      }

      const result = await db.pool.query(
        'DELETE FROM __production_category WHERE id = $1 RETURNING *',
        [id]
      );

      return result.rows.length > 0;
    } catch (error) {
      if (error.message.includes('Cannot delete production category')) {
        throw error;
      }
      throw error;
    }
  }

  // Check if production category exists
  static async exists(id) {
    try {
      const result = await db.pool.query(
        'SELECT 1 FROM __production_category WHERE id = $1',
        [id]
      );
      return result.rows.length > 0;
    } catch (error) {
      throw error;
    }
  }

  // Get production categories for dropdown/select (id and name only)
  static async getForDropdown(language = 'ro') {
    try {
      const nameField = language === 'en' ? 'name_en' : 'name';
      const result = await db.pool.query(
        `SELECT id, ${nameField} as name 
         FROM __production_category 
         WHERE ${nameField} IS NOT NULL 
         ORDER BY ${nameField} ASC`
      );

      return result.rows;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = ProductionCategory;
