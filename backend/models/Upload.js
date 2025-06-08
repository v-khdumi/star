const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const pool = require('../database/pool');

class Upload {
  constructor(data) {
    this.id = data.id;
    this.filename = data.filename;
    this.original_name = data.original_name;
    this.mime_type = data.mime_type;
    this.size = data.size;
    this.file_path = data.file_path;
    this.upload_type = data.upload_type;
    this.entity_type = data.entity_type;
    this.entity_id = data.entity_id;
    this.uploaded_by = data.uploaded_by;
    this.is_active = data.is_active;
    this.metadata = data.metadata;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  // Configure multer storage
  static configureStorage(destination = '__upload') {
    const storage = multer.diskStorage({
      destination: async (req, file, cb) => {
        const uploadPath = path.join(__dirname, '..', destination);
        try {
          await fs.mkdir(uploadPath, { recursive: true });
          cb(null, uploadPath);
        } catch (error) {
          cb(error);
        }
      },
      filename: (req, file, cb) => {
        // Generate unique filename
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const extension = path.extname(file.originalname);
        cb(null, file.fieldname + '-' + uniqueSuffix + extension);
      }
    });

    const fileFilter = (req, file, cb) => {
      // Allow images, documents, videos, and audio files
      const allowedTypes = [
        'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp',
        'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'text/plain', 'text/csv',
        'video/mp4', 'video/avi', 'video/mov', 'video/wmv',
        'audio/mp3', 'audio/wav', 'audio/aac', 'audio/ogg'
      ];

      if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error('Invalid file type. Only images, documents, videos, and audio files are allowed.'));
      }
    };

    return multer({
      storage,
      fileFilter,
      limits: {
        fileSize: 50 * 1024 * 1024 // 50MB limit
      }
    });
  }

  // Create upload record
  static async create(uploadData) {
    const {
      filename,
      original_name,
      mime_type,
      size,
      file_path,
      upload_type = 'general',
      entity_type,
      entity_id,
      uploaded_by,
      metadata = {}
    } = uploadData;

    if (!filename || !file_path) {
      throw new Error('Filename and file path are required');
    }

    const query = `
      INSERT INTO __upload (filename, original_name, mime_type, size, file_path, upload_type, entity_type, entity_id, uploaded_by, metadata)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `;

    const result = await pool.query(query, [
      filename, original_name, mime_type, size, file_path, upload_type, entity_type, entity_id, uploaded_by, JSON.stringify(metadata)
    ]);

    return new Upload(result.rows[0]);
  }

  // Find all __upload with filters
  static async findAll(filters = {}, page = 1, limit = 10) {
    const offset = (page - 1) * limit;
    
    let whereConditions = ['1=1'];
    let queryParams = [];
    let paramCount = 0;
    
    if (filters.upload_type) {
      paramCount++;
      whereConditions.push(`upload_type = $${paramCount}`);
      queryParams.push(filters.upload_type);
    }
    
    if (filters.entity_type) {
      paramCount++;
      whereConditions.push(`entity_type = $${paramCount}`);
      queryParams.push(filters.entity_type);
    }
    
    if (filters.entity_id) {
      paramCount++;
      whereConditions.push(`entity_id = $${paramCount}`);
      queryParams.push(filters.entity_id);
    }
    
    if (filters.uploaded_by) {
      paramCount++;
      whereConditions.push(`uploaded_by = $${paramCount}`);
      queryParams.push(filters.uploaded_by);
    }
    
    if (filters.mime_type) {
      paramCount++;
      whereConditions.push(`mime_type LIKE $${paramCount}`);
      queryParams.push(`${filters.mime_type}%`);
    }
    
    if (filters.is_active !== undefined) {
      paramCount++;
      whereConditions.push(`is_active = $${paramCount}`);
      queryParams.push(filters.is_active);
    }
    
    const whereClause = whereConditions.join(' AND ');
    
    const countQuery = `
      SELECT COUNT(*) FROM __upload
      WHERE ${whereClause}
    `;
    const countResult = await pool.query(countQuery, queryParams);
    const total = parseInt(countResult.rows[0].count);
    
    const query = `
      SELECT u.*, 
             users.username as uploader_name
      FROM __upload u
      LEFT JOIN users ON u.uploaded_by = users.id
      WHERE ${whereClause}
      ORDER BY u.created_at DESC
      LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}
    `;
    
    queryParams.push(limit, offset);
    const result = await pool.query(query, queryParams);
    const __upload = result.rows.map(row => new Upload(row));
    
    return {
      __upload,
      pagination: {
        current_page: page,
        per_page: limit,
        total_items: total,
        total_pages: Math.ceil(total / limit)
      }
    };
  }

  // Find upload by ID
  static async findById(id) {
    const query = `
      SELECT u.*, 
             users.username as uploader_name
      FROM __upload u
      LEFT JOIN users ON u.uploaded_by = users.id
      WHERE u.id = $1
    `;
    const result = await pool.query(query, [id]);
    
    if (result.rows.length === 0) {
      return null;
    }
    
    return new Upload(result.rows[0]);
  }

  // Find __upload by entity
  static async findByEntity(entityType, entityId) {
    const query = `
      SELECT u.*, 
             users.username as uploader_name
      FROM __upload u
      LEFT JOIN users ON u.uploaded_by = users.id
      WHERE u.entity_type = $1 AND u.entity_id = $2 AND u.is_active = true
      ORDER BY u.created_at DESC
    `;
    
    const result = await pool.query(query, [entityType, entityId]);
    return result.rows.map(row => new Upload(row));
  }

  // Find upload by filename
  static async findByFilename(filename) {
    const query = `
      SELECT * FROM __upload 
      WHERE filename = $1
    `;

    const result = await pool.query(query, [filename]);
    
    if (result.rows.length === 0) {
      return null;
    }

    return new Upload(result.rows[0]);
  }

  // Update upload
  static async update(id, updateData) {
    const upload = await this.findById(id);
    if (!upload) {
      return null;
    }

    const { metadata, is_active } = updateData;
    
    const query = `
      UPDATE __upload 
      SET metadata = COALESCE($1, metadata),
          is_active = COALESCE($2, is_active),
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $3
      RETURNING *
    `;
    
    const result = await pool.query(query, [
      metadata ? JSON.stringify(metadata) : null,
      is_active,
      id
    ]);
    
    return new Upload(result.rows[0]);
  }

  // Delete upload (and file)
  static async delete(id) {
    const upload = await this.findById(id);
    if (!upload) {
      return false;
    }

    // Delete file from filesystem
    try {
      await fs.unlink(upload.file_path);
    } catch (error) {
      console.warn('Could not delete file:', error.message);
    }

    const query = 'DELETE FROM __upload WHERE id = $1 RETURNING *';
    const result = await pool.query(query, [id]);
    
    return result.rows.length > 0;
  }

  // Soft delete (deactivate)
  static async deactivate(id) {
    const query = `
      UPDATE __upload 
      SET is_active = false, updated_at = CURRENT_TIMESTAMP 
      WHERE id = $1 
      RETURNING *
    `;
    
    const result = await pool.query(query, [id]);
    return result.rows.length > 0 ? new Upload(result.rows[0]) : null;
  }

  // Get file statistics
  static async getStatistics() {
    const query = `
      SELECT 
        COUNT(*) as total___upload,
        COUNT(CASE WHEN is_active = true THEN 1 END) as active___upload,
        SUM(size) as total_size,
        COUNT(DISTINCT upload_type) as upload_types,
        COUNT(DISTINCT entity_type) as entity_types,
        COUNT(CASE WHEN created_at >= CURRENT_DATE - INTERVAL '30 days' THEN 1 END) as recent___upload,
        AVG(size) as average_size
      FROM __upload
    `;
    
    const result = await pool.query(query);
    const stats = result.rows[0];
    
    // Convert sizes to readable format
    stats.total_size_mb = Math.round(stats.total_size / (1024 * 1024) * 100) / 100;
    stats.average_size_mb = Math.round(stats.average_size / (1024 * 1024) * 100) / 100;
    
    return stats;
  }

  // Get upload types
  static async getUploadTypes() {
    const query = `
      SELECT upload_type, COUNT(*) as count
      FROM __upload 
      WHERE is_active = true
      GROUP BY upload_type
      ORDER BY count DESC
    `;
    
    const result = await pool.query(query);
    return result.rows;
  }

  // Clean up old/inactive __upload
  static async cleanup(daysOld = 30) {
    const query = `
      SELECT file_path FROM __upload
      WHERE (is_active = false AND updated_at < CURRENT_DATE - INTERVAL '${daysOld} days')
      OR (entity_id IS NULL AND created_at < CURRENT_DATE - INTERVAL '7 days')
    `;
    
    const result = await pool.query(query);
    let deletedFiles = 0;
    
    for (const row of result.rows) {
      try {
        await fs.unlink(row.file_path);
        deletedFiles++;
      } catch (error) {
        console.warn('Could not delete file:', row.file_path, error.message);
      }
    }
    
    // Remove records from database
    const deleteQuery = `
      DELETE FROM __upload
      WHERE (is_active = false AND updated_at < CURRENT_DATE - INTERVAL '${daysOld} days')
      OR (entity_id IS NULL AND created_at < CURRENT_DATE - INTERVAL '7 days')
    `;
    
    const deleteResult = await pool.query(deleteQuery);
    
    return {
      deleted_files: deletedFiles,
      deleted_records: deleteResult.rowCount
    };
  }
}

module.exports = Upload;
