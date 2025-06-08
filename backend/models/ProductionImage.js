const db = require('../database/db');
const fs = require('fs').promises;
const path = require('path');

class ProductionImage {
  // Create a new production image
  static async create(imageData, userId) {
    imageData.created_at = new Date();
    imageData.updated_at = new Date();
    
    const dbImage = {
      production_id: imageData.productionId,
      image_url: imageData.imageUrl,
      title: imageData.title || null,
      description: imageData.description || null,
      position: imageData.position || null,
      rank: imageData.rank || 0,
      created_by: userId,
      created_at: imageData.created_at,
      updated_at: imageData.updated_at,
      updated_by: userId
    };

    try {
      const result = await db.pool.query(
        `INSERT INTO __production_image(production_id, image_url, title, description, position, rank, created_by, created_at, updated_at, updated_by) 
         VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
        [
          dbImage.production_id, dbImage.image_url, dbImage.title, dbImage.description,
          dbImage.position, dbImage.rank, dbImage.created_by, dbImage.created_at, 
          dbImage.updated_at, dbImage.updated_by
        ]
      );
      
      const image = result.rows[0];
      return {
        ...image,
        productionId: image.production_id,
        imageUrl: image.image_url,
        createdBy: image.created_by,
        createdAt: image.created_at,
        updatedAt: image.updated_at,
        updatedBy: image.updated_by
      };
    } catch (error) {
      if (error.code === '23503') { // Foreign key constraint violation
        if (error.constraint === '__production_image_production_id_fkey') {
          throw new Error('Production not found');
        }
      }
      throw error;
    }
  }

  // Get all production images with pagination and filtering
  static async findAll(options = {}) {
    const {
      page = 1,
      limit = 50,
      sortBy = 'rank',
      sortOrder = 'ASC',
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
      conditions.push(`(LOWER(pi.title) LIKE LOWER($${paramCount}) OR LOWER(pi.description) LIKE LOWER($${paramCount}))`);
      queryParams.push(`%${search}%`);
    }
    
    if (productionId) {
      paramCount++;
      conditions.push(`pi.production_id = $${paramCount}`);
      queryParams.push(productionId);
    }
    
    if (conditions.length > 0) {
      whereClause = `WHERE ${conditions.join(' AND ')}`;
    }

    // Validate sort column
    const validSortColumns = ['id', 'title', 'description', 'position', 'rank', 'created_at', 'updated_at'];
    const sortColumn = validSortColumns.includes(sortBy) ? `pi.${sortBy}` : 'pi.rank';
    const order = sortOrder.toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

    try {
      // Get total count
      const countResult = await db.pool.query(
        `SELECT COUNT(*) as total FROM __production_image pi ${whereClause}`,
        queryParams
      );
      const total = parseInt(countResult.rows[0].total);

      // Get images
      const result = await db.pool.query(
        `SELECT pi.*, 
                p.title as production_title,
                u1.username as created_by_username,
                u2.username as updated_by_username
         FROM __production_image pi 
         LEFT JOIN productions p ON pi.production_id = p.id
         LEFT JOIN __user u1 ON pi.created_by = u1.id 
         LEFT JOIN __user u2 ON pi.updated_by = u2.id 
         ${whereClause} 
         ORDER BY ${sortColumn} ${order}, pi.id ASC
         LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`,
        [...queryParams, limit, offset]
      );

      const images = result.rows.map(row => ({
        id: row.id,
        productionId: row.production_id,
        productionTitle: row.production_title,
        imageUrl: row.image_url,
        title: row.title,
        description: row.description,
        position: row.position,
        rank: row.rank,
        createdBy: row.created_by,
        createdByUsername: row.created_by_username,
        createdAt: row.created_at,
        updatedBy: row.updated_by,
        updatedByUsername: row.updated_by_username,
        updatedAt: row.updated_at
      }));

      return {
        images,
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
  // Get production image by ID
  static async findById(id) {
    try {
      const result = await db.pool.query(
        `SELECT pi.*, 
                p.title as production_title,
                u1.username as created_by_username,
                u2.username as updated_by_username
         FROM __production_image pi 
         LEFT JOIN __production p ON pi.production_id = p.id
         LEFT JOIN __user u1 ON pi.created_by = u1.id
         LEFT JOIN __user u2 ON pi.updated_by = u2.id 
         WHERE pi.id = $1`,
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
        imageUrl: row.image_url,
        title: row.title,
        description: row.description,
        position: row.position,
        rank: row.rank,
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

  // Get production images by production ID
  static async findByProductionId(productionId) {
    try {
      const result = await db.pool.query(
        `SELECT pi.*, 
                u1.username as created_by_username,
                u2.username as updated_by_username
         FROM __production_image pi 
         LEFT JOIN __user u1 ON pi.created_by = u1.id 
         LEFT JOIN __user u2 ON pi.updated_by = u2.id 
         WHERE pi.production_id = $1
         ORDER BY pi.rank ASC, pi.id ASC`,
        [productionId]
      );

      return result.rows.map(row => ({
        id: row.id,
        productionId: row.production_id,
        imageUrl: row.image_url,
        title: row.title,
        description: row.description,
        position: row.position,
        rank: row.rank,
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

  // Update production image
  static async update(id, imageData, userId) {
    const image = await this.findById(id);
    if (!image) {
      throw new Error('Production image not found');
    }

    imageData.updated_at = new Date();
    
    const dbImage = {};
    if (imageData.productionId !== undefined) dbImage.production_id = imageData.productionId;
    if (imageData.imageUrl !== undefined) dbImage.image_url = imageData.imageUrl;
    if (imageData.title !== undefined) dbImage.title = imageData.title;
    if (imageData.description !== undefined) dbImage.description = imageData.description;
    if (imageData.position !== undefined) dbImage.position = imageData.position;
    if (imageData.rank !== undefined) dbImage.rank = imageData.rank;
    dbImage.updated_at = imageData.updated_at;
    dbImage.updated_by = userId;

    try {
      if (Object.keys(dbImage).length > 0) {
        const fields = Object.keys(dbImage);
        const values = Object.values(dbImage);
        const setClause = fields.map((field, i) => `${field} = $${i + 1}`).join(', ');

        await db.pool.query(
          `UPDATE __production_image SET ${setClause} WHERE id = $${fields.length + 1}`,
          [...values, id]
        );
      }

      return this.findById(id);
    } catch (error) {
      if (error.code === '23503') { // Foreign key constraint violation
        if (error.constraint === '__production_image_production_id_fkey') {
          throw new Error('Production not found');
        }
      }
      throw error;
    }
  }

  // Delete production image
  static async delete(id) {
    try {
      // Get image info before deletion for file cleanup
      const image = await this.findById(id);
      if (!image) {
        return false;
      }

      const result = await db.pool.query(
        'DELETE FROM __production_image WHERE id = $1 RETURNING *',
        [id]
      );

      // Try to delete the actual file if it exists and is a local file
      if (image.imageUrl && !image.imageUrl.startsWith('http')) {
        try {
          const fullPath = path.join(process.cwd(), 'uploads', path.basename(image.imageUrl));
          await fs.unlink(fullPath);
        } catch (fileError) {
          console.warn('Could not delete image file:', fileError.message);
          // Don't fail the database operation if file deletion fails
        }
      }

      return result.rows.length > 0;
    } catch (error) {
      throw error;
    }
  }

  // Check if production image exists
  static async exists(id) {
    try {
      const result = await db.pool.query(
        'SELECT 1 FROM __production_image WHERE id = $1',
        [id]
      );
      return result.rows.length > 0;
    } catch (error) {
      throw error;
    }
  }

  // Delete all images for a production
  static async deleteByProductionId(productionId) {
    try {
      // Get all images for cleanup
      const images = await this.findByProductionId(productionId);
      
      const result = await db.pool.query(
        'DELETE FROM __production_image WHERE production_id = $1 RETURNING id',
        [productionId]
      );

      // Try to delete actual files
      for (const image of images) {
        if (image.imageUrl && !image.imageUrl.startsWith('http')) {
          try {
            const fullPath = path.join(process.cwd(), 'uploads', path.basename(image.imageUrl));
            await fs.unlink(fullPath);
          } catch (fileError) {
            console.warn('Could not delete image file:', fileError.message);
          }
        }
      }

      return result.rows.length;
    } catch (error) {
      throw error;
    }
  }

  // Update image ranks/order
  static async updateRanks(imageRanks, userId) {
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');

      for (const { id, rank } of imageRanks) {
        await client.query(
          'UPDATE __production_image SET rank = $1, updated_at = $2, updated_by = $3 WHERE id = $4',
          [rank, new Date(), userId, id]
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
}

module.exports = ProductionImage;
