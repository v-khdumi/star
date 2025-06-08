const pool = require('../database/pool');

class ProductionVideo {
  constructor(data) {
    this.id = data.id;
    this.production_id = data.production_id;
    this.video_id = data.video_id;
    this.video_url = data.video_url;
    this.title = data.title;
    this.description = data.description;
    this.thumbnail_url = data.thumbnail_url;
    this.duration = data.duration;
    this.video_type = data.video_type; // e.g., 'youtube', 'vimeo', 'direct', 'embed'
    this.embed_code = data.embed_code;
    this.rank = data.rank;
    this.is_featured = data.is_featured;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  static async create(videoData) {
    const client = await pool.connect();
    try {
      const query = `
        INSERT INTO __production_video (
          production_id, video_id, video_url, title, description, 
          thumbnail_url, duration, video_type, embed_code, rank, is_featured
        ) 
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) 
        RETURNING *
      `;
      
      const values = [
        videoData.production_id,
        videoData.video_id,
        videoData.video_url,
        videoData.title,
        videoData.description,
        videoData.thumbnail_url,
        videoData.duration,
        videoData.video_type || 'direct',
        videoData.embed_code,
        videoData.rank || 0,
        videoData.is_featured || false
      ];
      
      const result = await client.query(query, values);
      return new ProductionVideo(result.rows[0]);
    } finally {
      client.release();
    }
  }

  static async findById(id) {
    const client = await pool.connect();
    try {
      const query = `
        SELECT pv.*, p.title as production_title
        FROM __production_video pv
        LEFT JOIN productions p ON pv.production_id = p.id
        WHERE pv.id = $1
      `;
      
      const result = await client.query(query, [id]);
      return result.rows.length > 0 ? new ProductionVideo(result.rows[0]) : null;
    } finally {
      client.release();
    }
  }

  static async findByProductionId(productionId, options = {}) {
    const client = await pool.connect();
    try {
      const { limit = 50, offset = 0, featured_only = false } = options;
      
      let query = `
        SELECT pv.*, p.title as production_title
        FROM __production_video pv
        LEFT JOIN productions p ON pv.production_id = p.id
        WHERE pv.production_id = $1
      `;
      
      const values = [productionId];
      
      if (featured_only) {
        query += ' AND pv.is_featured = true';
      }
      
      query += ' ORDER BY pv.rank ASC, pv.created_at DESC';
      query += ` LIMIT $${values.length + 1} OFFSET $${values.length + 2}`;
      values.push(limit, offset);
      
      const result = await client.query(query, values);
      return result.rows.map(row => new ProductionVideo(row));
    } finally {
      client.release();
    }
  }

  static async findAll(options = {}) {
    const client = await pool.connect();
    try {
      const { 
        limit = 50, 
        offset = 0, 
        video_type,
        featured_only = false,
        search 
      } = options;
      
      let query = `
        SELECT pv.*, p.title as production_title
        FROM __production_video pv
        LEFT JOIN productions p ON pv.production_id = p.id
        WHERE 1=1
      `;
      
      const values = [];
      
      if (video_type) {
        values.push(video_type);
        query += ` AND pv.video_type = $${values.length}`;
      }
      
      if (featured_only) {
        query += ' AND pv.is_featured = true';
      }
      
      if (search) {
        values.push(`%${search}%`);
        query += ` AND (pv.title ILIKE $${values.length} OR pv.description ILIKE $${values.length} OR p.title ILIKE $${values.length})`;
      }
      
      query += ' ORDER BY pv.rank ASC, pv.created_at DESC';
      query += ` LIMIT $${values.length + 1} OFFSET $${values.length + 2}`;
      values.push(limit, offset);
      
      const result = await client.query(query, values);
      return result.rows.map(row => new ProductionVideo(row));
    } finally {
      client.release();
    }
  }

  static async update(id, videoData) {
    const client = await pool.connect();
    try {
      const setClause = [];
      const values = [];
      
      const updatableFields = [
        'video_id', 'video_url', 'title', 'description', 'thumbnail_url',
        'duration', 'video_type', 'embed_code', 'rank', 'is_featured'
      ];
      
      updatableFields.forEach(field => {
        if (videoData[field] !== undefined) {
          values.push(videoData[field]);
          setClause.push(`${field} = $${values.length}`);
        }
      });
      
      if (setClause.length === 0) {
        throw new Error('No fields to update');
      }
      
      values.push(id);
      const query = `
        UPDATE __production_video 
        SET ${setClause.join(', ')}, updated_at = NOW()
        WHERE id = $${values.length}
        RETURNING *
      `;
      
      const result = await client.query(query, values);
      return result.rows.length > 0 ? new ProductionVideo(result.rows[0]) : null;
    } finally {
      client.release();
    }
  }

  static async delete(id) {
    const client = await pool.connect();
    try {
      const query = 'DELETE FROM __production_video WHERE id = $1 RETURNING *';
      const result = await client.query(query, [id]);
      return result.rows.length > 0;
    } finally {
      client.release();
    }
  }

  static async updateRanking(productionId, videoRankings) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      
      for (const { id, rank } of videoRankings) {
        await client.query(
          'UPDATE __production_video SET rank = $1, updated_at = NOW() WHERE id = $2 AND production_id = $3',
          [rank, id, productionId]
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

  static async setFeatured(id, isFeatured = true) {
    const client = await pool.connect();
    try {
      const query = `
        UPDATE __production_video 
        SET is_featured = $1, updated_at = NOW()
        WHERE id = $2
        RETURNING *
      `;
      
      const result = await client.query(query, [isFeatured, id]);
      return result.rows.length > 0 ? new ProductionVideo(result.rows[0]) : null;
    } finally {
      client.release();
    }
  }

  static async deleteByProductionId(productionId) {
    const client = await pool.connect();
    try {
      const query = 'DELETE FROM __production_video WHERE production_id = $1 RETURNING *';
      const result = await client.query(query, [productionId]);
      return result.rows.length;
    } finally {
      client.release();
    }
  }

  static async count(options = {}) {
    const client = await pool.connect();
    try {
      const { video_type, featured_only = false, production_id } = options;
      
      let query = 'SELECT COUNT(*) FROM __production_video WHERE 1=1';
      const values = [];
      
      if (production_id) {
        values.push(production_id);
        query += ` AND production_id = $${values.length}`;
      }
      
      if (video_type) {
        values.push(video_type);
        query += ` AND video_type = $${values.length}`;
      }
      
      if (featured_only) {
        query += ' AND is_featured = true';
      }
      
      const result = await client.query(query, values);
      return parseInt(result.rows[0].count);
    } finally {
      client.release();
    }
  }

  // Helper method to extract video ID from common video URLs
  static extractVideoInfo(url) {
    const videoInfo = {
      video_id: null,
      video_type: 'direct',
      thumbnail_url: null
    };

    // YouTube URL patterns
    const youtubeRegex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
    const youtubeMatch = url.match(youtubeRegex);
    
    if (youtubeMatch) {
      videoInfo.video_id = youtubeMatch[1];
      videoInfo.video_type = 'youtube';
      videoInfo.thumbnail_url = `https://img.youtube.com/vi/${youtubeMatch[1]}/maxresdefault.jpg`;
      return videoInfo;
    }

    // Vimeo URL patterns
    const vimeoRegex = /(?:vimeo\.com\/)([0-9]+)/;
    const vimeoMatch = url.match(vimeoRegex);
    
    if (vimeoMatch) {
      videoInfo.video_id = vimeoMatch[1];
      videoInfo.video_type = 'vimeo';
      return videoInfo;
    }

    return videoInfo;
  }
}

module.exports = ProductionVideo;
