const db = require('../database/db');

class ProductionGenre {
  // Create a new production genre
  static async create(genreData, userId) {
    genreData.created_at = new Date();
    genreData.updated_at = new Date();
    
    const dbGenre = {
      code: genreData.code || null,
      name: genreData.name,
      name_en: genreData.nameEn || null,
      created_by: userId,
      created_at: genreData.created_at,
      updated_at: genreData.updated_at,
      updated_by: userId
    };

    try {
      const result = await db.pool.query(
        `INSERT INTO __production_genre(code, name, name_en, created_by, created_at, updated_at, updated_by) 
         VALUES($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
        [
          dbGenre.code, dbGenre.name, dbGenre.name_en,
          dbGenre.created_by, dbGenre.created_at, dbGenre.updated_at, dbGenre.updated_by
        ]
      );
      
      const genre = result.rows[0];
      return {
        ...genre,
        nameEn: genre.name_en,
        createdBy: genre.created_by,
        createdAt: genre.created_at,
        updatedAt: genre.updated_at,
        updatedBy: genre.updated_by
      };
    } catch (error) {
      if (error.code === '23505') { // Unique constraint violation
        if (error.constraint === '__production_genre_code_key') {
          throw new Error('Production genre with this code already exists');
        }
        if (error.constraint === '__production_genre_name_key') {
          throw new Error('Production genre with this name already exists');
        }
      }
      throw error;
    }
  }

  // Get all production genres with pagination and filtering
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
        `SELECT COUNT(*) as total FROM __production_genre ${whereClause}`,
        queryParams
      );
      const total = parseInt(countResult.rows[0].total);

      // Get genres
      const result = await db.pool.query(
        `SELECT pg.*, 
                u1.username as created_by_username,
                u2.username as updated_by_username
         FROM __production_genre pg 
         LEFT JOIN __user u1 ON pg.created_by = u1.id 
         LEFT JOIN __user u2 ON pg.updated_by = u2.id 
         ${whereClause} 
         ORDER BY ${sortColumn} ${order} 
         LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`,
        [...queryParams, limit, offset]
      );

      const genres = result.rows.map(row => ({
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
        genres,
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

  // Get production genre by ID
  static async findById(id) {
    try {
      const result = await db.pool.query(
        `SELECT pg.*, 
                u1.username as created_by_username,
                u2.username as updated_by_username
         FROM __production_genre pg 
         LEFT JOIN __user u1 ON pg.created_by = u1.id 
         LEFT JOIN __user u2 ON pg.updated_by = u2.id 
         WHERE pg.id = $1`,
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

  // Get production genre by code
  static async findByCode(code) {
    try {
      const result = await db.pool.query(
        `SELECT pg.*, 
                u1.username as created_by_username,
                u2.username as updated_by_username
         FROM __production_genre pg 
         LEFT JOIN __user u1 ON pg.created_by = u1.id 
         LEFT JOIN __user u2 ON pg.updated_by = u2.id 
         WHERE pg.code = $1`,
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

  // Update production genre
  static async update(id, genreData, userId) {
    const genre = await this.findById(id);
    if (!genre) {
      throw new Error('Production genre not found');
    }

    genreData.updated_at = new Date();
    
    const dbGenre = {};
    if (genreData.code !== undefined) dbGenre.code = genreData.code;
    if (genreData.name !== undefined) dbGenre.name = genreData.name;
    if (genreData.nameEn !== undefined) dbGenre.name_en = genreData.nameEn;
    dbGenre.updated_at = genreData.updated_at;
    dbGenre.updated_by = userId;

    try {
      if (Object.keys(dbGenre).length > 0) {
        const fields = Object.keys(dbGenre);
        const values = Object.values(dbGenre);
        const setClause = fields.map((field, i) => `${field} = $${i + 1}`).join(', ');

        await db.pool.query(
          `UPDATE __production_genre SET ${setClause} WHERE id = $${fields.length + 1}`,
          [...values, id]
        );
      }

      return this.findById(id);
    } catch (error) {
      if (error.code === '23505') { // Unique constraint violation
        if (error.constraint === '__production_genre_code_key') {
          throw new Error('Production genre with this code already exists');
        }
        if (error.constraint === '__production_genre_name_key') {
          throw new Error('Production genre with this name already exists');
        }
      }
      throw error;
    }
  }

  // Delete production genre
  static async delete(id) {
    try {      // Check if genre is used in any productions
      const usageCheck = await db.pool.query(
        'SELECT COUNT(*) as count FROM __production WHERE genre_id = $1',
        [id]
      );

      if (parseInt(usageCheck.rows[0].count) > 0) {
        throw new Error('Cannot delete production genre: it is used in existing productions');
      }

      const result = await db.pool.query(
        'DELETE FROM __production_genre WHERE id = $1 RETURNING *',
        [id]
      );

      return result.rows.length > 0;
    } catch (error) {
      if (error.message.includes('Cannot delete production genre')) {
        throw error;
      }
      throw error;
    }
  }

  // Check if production genre exists
  static async exists(id) {
    try {
      const result = await db.pool.query(
        'SELECT 1 FROM __production_genre WHERE id = $1',
        [id]
      );
      return result.rows.length > 0;
    } catch (error) {
      throw error;
    }
  }

  // Get production genres for dropdown/select (id and name only)
  static async getForDropdown(language = 'ro') {
    try {
      const nameField = language === 'en' ? 'name_en' : 'name';
      const result = await db.pool.query(
        `SELECT id, code, ${nameField} as name 
         FROM __production_genre 
         WHERE ${nameField} IS NOT NULL 
         ORDER BY ${nameField} ASC`
      );

      return result.rows;
    } catch (error) {
      throw error;
    }
  }
}

module.exports = ProductionGenre;
