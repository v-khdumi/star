const pool = require('../database/pool');

class ProductionArticle {
  constructor(data) {
    this.id = data.id;
    this.production_id = data.production_id;
    this.article_id = data.article_id;
    this.title = data.title;
    this.content = data.content;
    this.summary = data.summary;
    this.author = data.author;
    this.publication_date = data.publication_date;
    this.publication_source = data.publication_source;
    this.external_url = data.external_url;
    this.article_type = data.article_type; // e.g., 'review', 'interview', 'news', 'preview'
    this.language = data.language;
    this.is_featured = data.is_featured;
    this.rank = data.rank;
    this.created_at = data.created_at;
    this.updated_at = data.updated_at;
  }

  static async create(articleData) {
    const client = await pool.connect();
    try {
      const query = `
        INSERT INTO __production_article (
          production_id, article_id, title, content, summary, author, 
          publication_date, publication_source, external_url, article_type, 
          language, is_featured, rank
        ) 
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) 
        RETURNING *
      `;
      
      const values = [
        articleData.production_id,
        articleData.article_id,
        articleData.title,
        articleData.content,
        articleData.summary,
        articleData.author,
        articleData.publication_date,
        articleData.publication_source,
        articleData.external_url,
        articleData.article_type || 'news',
        articleData.language || 'ro',
        articleData.is_featured || false,
        articleData.rank || 0
      ];
      
      const result = await client.query(query, values);
      return new ProductionArticle(result.rows[0]);
    } finally {
      client.release();
    }
  }

  static async findById(id) {
    const client = await pool.connect();
    try {
      const query = `
        SELECT pa.*, p.title as production_title
        FROM __production_article pa
        LEFT JOIN __production p ON pa.production_id = p.id
        WHERE pa.id = $1
      `;
      
      const result = await client.query(query, [id]);
      return result.rows.length > 0 ? new ProductionArticle(result.rows[0]) : null;
    } finally {
      client.release();
    }
  }

  static async findByProductionId(productionId, options = {}) {
    const client = await pool.connect();
    try {
      const { 
        limit = 50, 
        offset = 0, 
        article_type,
        featured_only = false,
        language 
      } = options;
      
      let query = `
        SELECT pa.*, p.title as production_title
        FROM __production_article pa
        LEFT JOIN __production p ON pa.production_id = p.id
        WHERE pa.production_id = $1
      `;
      
      const values = [productionId];
      
      if (article_type) {
        values.push(article_type);
        query += ` AND pa.article_type = $${values.length}`;
      }
      
      if (featured_only) {
        query += ' AND pa.is_featured = true';
      }
      
      if (language) {
        values.push(language);
        query += ` AND pa.language = $${values.length}`;
      }
      
      query += ' ORDER BY pa.rank ASC, pa.publication_date DESC, pa.created_at DESC';
      query += ` LIMIT $${values.length + 1} OFFSET $${values.length + 2}`;
      values.push(limit, offset);
      
      const result = await client.query(query, values);
      return result.rows.map(row => new ProductionArticle(row));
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
        article_type,
        featured_only = false,
        language,
        search,
        author 
      } = options;
      
      let query = `
        SELECT pa.*, p.title as production_title
        FROM __production_article pa
        LEFT JOIN __production p ON pa.production_id = p.id
        WHERE 1=1
      `;
      
      const values = [];
      
      if (article_type) {
        values.push(article_type);
        query += ` AND pa.article_type = $${values.length}`;
      }
      
      if (featured_only) {
        query += ' AND pa.is_featured = true';
      }
      
      if (language) {
        values.push(language);
        query += ` AND pa.language = $${values.length}`;
      }
      
      if (author) {
        values.push(`%${author}%`);
        query += ` AND pa.author ILIKE $${values.length}`;
      }
      
      if (search) {
        values.push(`%${search}%`);
        query += ` AND (pa.title ILIKE $${values.length} OR pa.content ILIKE $${values.length} OR pa.summary ILIKE $${values.length} OR p.title ILIKE $${values.length})`;
      }
      
      query += ' ORDER BY pa.rank ASC, pa.publication_date DESC, pa.created_at DESC';
      query += ` LIMIT $${values.length + 1} OFFSET $${values.length + 2}`;
      values.push(limit, offset);
      
      const result = await client.query(query, values);
      return result.rows.map(row => new ProductionArticle(row));
    } finally {
      client.release();
    }
  }

  static async update(id, articleData) {
    const client = await pool.connect();
    try {
      const setClause = [];
      const values = [];
      
      const updatableFields = [
        'article_id', 'title', 'content', 'summary', 'author', 
        'publication_date', 'publication_source', 'external_url', 
        'article_type', 'language', 'is_featured', 'rank'
      ];
      
      updatableFields.forEach(field => {
        if (articleData[field] !== undefined) {
          values.push(articleData[field]);
          setClause.push(`${field} = $${values.length}`);
        }
      });
      
      if (setClause.length === 0) {
        throw new Error('No fields to update');
      }
      
      values.push(id);
      const query = `
        UPDATE __production_article 
        SET ${setClause.join(', ')}, updated_at = NOW()
        WHERE id = $${values.length}
        RETURNING *
      `;
      
      const result = await client.query(query, values);
      return result.rows.length > 0 ? new ProductionArticle(result.rows[0]) : null;
    } finally {
      client.release();
    }
  }

  static async delete(id) {
    const client = await pool.connect();
    try {
      const query = 'DELETE FROM __production_article WHERE id = $1 RETURNING *';
      const result = await client.query(query, [id]);
      return result.rows.length > 0;
    } finally {
      client.release();
    }
  }

  static async updateRanking(productionId, articleRankings) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      
      for (const { id, rank } of articleRankings) {
        await client.query(
          'UPDATE __production_article SET rank = $1, updated_at = NOW() WHERE id = $2 AND production_id = $3',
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
        UPDATE __production_article 
        SET is_featured = $1, updated_at = NOW()
        WHERE id = $2
        RETURNING *
      `;
      
      const result = await client.query(query, [isFeatured, id]);
      return result.rows.length > 0 ? new ProductionArticle(result.rows[0]) : null;
    } finally {
      client.release();
    }
  }

  static async deleteByProductionId(productionId) {
    const client = await pool.connect();
    try {
      const query = 'DELETE FROM __production_article WHERE production_id = $1 RETURNING *';
      const result = await client.query(query, [productionId]);
      return result.rows.length;
    } finally {
      client.release();
    }
  }

  static async count(options = {}) {
    const client = await pool.connect();
    try {
      const { 
        article_type, 
        featured_only = false, 
        production_id, 
        language, 
        author 
      } = options;
      
      let query = 'SELECT COUNT(*) FROM __production_article WHERE 1=1';
      const values = [];
      
      if (production_id) {
        values.push(production_id);
        query += ` AND production_id = $${values.length}`;
      }
      
      if (article_type) {
        values.push(article_type);
        query += ` AND article_type = $${values.length}`;
      }
      
      if (featured_only) {
        query += ' AND is_featured = true';
      }
      
      if (language) {
        values.push(language);
        query += ` AND language = $${values.length}`;
      }
      
      if (author) {
        values.push(`%${author}%`);
        query += ` AND author ILIKE $${values.length}`;
      }
      
      const result = await client.query(query, values);
      return parseInt(result.rows[0].count);
    } finally {
      client.release();
    }
  }

  static async getByType(articleType, options = {}) {
    const client = await pool.connect();
    try {
      const { limit = 50, offset = 0, featured_only = false } = options;
      
      let query = `
        SELECT pa.*, p.title as production_title
        FROM __production_article pa
        LEFT JOIN __production p ON pa.production_id = p.id
        WHERE pa.article_type = $1
      `;
      
      const values = [articleType];
      
      if (featured_only) {
        query += ' AND pa.is_featured = true';
      }
      
      query += ' ORDER BY pa.publication_date DESC, pa.created_at DESC';
      query += ` LIMIT $${values.length + 1} OFFSET $${values.length + 2}`;
      values.push(limit, offset);
      
      const result = await client.query(query, values);
      return result.rows.map(row => new ProductionArticle(row));
    } finally {
      client.release();
    }
  }

  static async getArticleTypes() {
    const client = await pool.connect();
    try {
      const query = `
        SELECT article_type, COUNT(*) as count
        FROM __production_article
        GROUP BY article_type
        ORDER BY count DESC, article_type ASC
      `;
      
      const result = await client.query(query);
      return result.rows;
    } finally {
      client.release();
    }
  }
}

module.exports = ProductionArticle;
