const db = require('../database/db');

class Work {
  // Get work by ID
  static async findById(id) {
    return db.findById('__work', id);
  }
    // Create a new work
  static async create(workData) {
    // Set created_at and updated_at timestamps
    workData.created_at = new Date();
    workData.updated_at = new Date();
    
    // Convert to proper column names for PostgreSQL (snake_case)
    const dbWork = {
      title: workData.title,
      original_title: workData.originalTitle || null,
      language: workData.language || null,
      publication_year: workData.publicationYear || null,
      genre: workData.type || workData.genre || null,
      description: workData.description || null,
      created_by: workData.createdBy,
      created_at: workData.created_at,
      updated_at: workData.updated_at,
      updated_by: workData.createdBy // Set initial updatedBy to createdBy
    };

    // Begin transaction
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      
      // Insert work record
      const workResult = await client.query(
        `INSERT INTO __work(
          title, original_title, language, publication_year, genre, 
          description, created_by, created_at, updated_at, updated_by
        ) VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
        [
          dbWork.title, dbWork.original_title, dbWork.language,
          dbWork.publication_year, dbWork.genre, dbWork.description,
          dbWork.created_by, dbWork.created_at, dbWork.updated_at,
          dbWork.updated_by
        ]
      );
      
      const work = workResult.rows[0];
        // Insert authors
      if (workData.authors && workData.authors.length > 0) {
        for (const author of workData.authors) {
          await client.query(
            'INSERT INTO __work_authors_NOT_IN_OLD_SCHEMA(work_id, person_id, role, created_at) VALUES($1, $2, $3, $4)',
            [work.id, author.personId, author.role || null, new Date()]
          );
        }
      }
      
      // Insert external links
      if (workData.externalLinks && workData.externalLinks.length > 0) {
        for (const link of workData.externalLinks) {
          await client.query(
            'INSERT INTO __work_external_links_NOT_IN_OLD_SCHEMA(work_id, title, url, created_at) VALUES($1, $2, $3, $4)',
            [work.id, link.title || null, link.url, new Date()]
          );
        }
      }

      // Insert images
      if (workData.images && workData.images.length > 0) {
        for (const image of workData.images) {
          await client.query(
            'INSERT INTO __work_images_NOT_IN_OLD_SCHEMA(work_id, image_url, caption, source, created_at) VALUES($1, $2, $3, $4, $5)',
            [work.id, image.url, image.caption || null, image.source || null, new Date()]
          );
        }
      }
      
      await client.query('COMMIT');
      
      // Return the work with related data
      return this.findByIdWithRelated(work.id);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Get work with related data (authors, external links, images)
  static async findByIdWithRelated(id) {
    // Get the work
    const work = await db.findById('__work', id);
    if (!work) {
      return null;
    }    // Get authors
    const authorsQuery = await db.query(
      `SELECT wa.*, p.first_name, p.last_name
       FROM __work_authors_NOT_IN_OLD_SCHEMA wa 
       JOIN __person p ON wa.person_id = p.id 
       WHERE wa.work_id = $1`,
      [id]
    );
      // Get external links
    const linksQuery = await db.query(
      'SELECT * FROM __work_external_links_NOT_IN_OLD_SCHEMA WHERE work_id = $1',
      [id]
    );

    // Get images
    const imagesQuery = await db.query(
      'SELECT * FROM __work_images_NOT_IN_OLD_SCHEMA WHERE work_id = $1',
      [id]
    );
    
    // Format the authors data
    const authors = authorsQuery.rows.map(row => ({
      personId: row.person_id,
      name: `${row.first_name} ${row.last_name}`,
      role: row.role
    }));

    // Format the images data
    const images = imagesQuery.rows.map(row => ({
      id: row.id,
      url: row.image_url,
      caption: row.caption,
      source: row.source
    }));
    
    // Return the formatted work data
    return {
      ...work,
      authors,
      images,
      externalLinks: linksQuery.rows
    };
  }

  // Update work
  static async update(id, workData, userId) {
    // Update timestamp
    workData.updated_at = new Date();
      // Set proper column names for PostgreSQL
    const dbWork = {};
    if (workData.title !== undefined) dbWork.title = workData.title;
    if (workData.originalTitle !== undefined) dbWork.original_title = workData.originalTitle;
    if (workData.language !== undefined) dbWork.language = workData.language;
    if (workData.publicationYear !== undefined) dbWork.publication_year = workData.publicationYear;
    if (workData.type !== undefined || workData.genre !== undefined) dbWork.genre = workData.type || workData.genre;    if (workData.description !== undefined) dbWork.description = workData.description;
    dbWork.updated_at = workData.updated_at;
    dbWork.updated_by = userId;

    // Begin transaction
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      
      // Update work record if there are fields to update
      if (Object.keys(dbWork).length > 0) {
        const fields = Object.keys(dbWork);
        const values = Object.values(dbWork);
        const setClause = fields.map((field, i) => `${field} = $${i + 1}`).join(', ');
        
        await client.query(
          `UPDATE __work SET ${setClause} WHERE id = $${fields.length + 1}`,
          [...values, id]
        );
      }
        // Update authors if provided
      if (workData.authors !== undefined) {
        // Delete existing authors
        await client.query('DELETE FROM __work_authors_NOT_IN_OLD_SCHEMA WHERE work_id = $1', [id]);
        
        // Insert new authors
        if (workData.authors && workData.authors.length > 0) {
          for (const author of workData.authors) {
            await client.query(
              'INSERT INTO __work_authors_NOT_IN_OLD_SCHEMA(work_id, person_id, role, created_at) VALUES($1, $2, $3, $4)',
              [id, author.personId, author.role || null, new Date()]
            );
          }
        }
      }
        // Update external links if provided
      if (workData.externalLinks !== undefined) {
        // Delete existing links
        await client.query('DELETE FROM __work_external_links_NOT_IN_OLD_SCHEMA WHERE work_id = $1', [id]);
        
        // Insert new links
        if (workData.externalLinks && workData.externalLinks.length > 0) {
          for (const link of workData.externalLinks) {
            await client.query(
              'INSERT INTO __work_external_links_NOT_IN_OLD_SCHEMA(work_id, title, url, created_at) VALUES($1, $2, $3, $4)',
              [id, link.title || null, link.url, new Date()]
            );
          }
        }      }      // Update images if provided
      if (workData.images !== undefined) {
        // Delete existing images
        await client.query('DELETE FROM __work_images_NOT_IN_OLD_SCHEMA WHERE work_id = $1', [id]);
        // Insert new images
        if (workData.images && workData.images.length > 0) {
          for (const image of workData.images) {
            await client.query(
              'INSERT INTO __work_images_NOT_IN_OLD_SCHEMA(work_id, image_url, caption, source, created_at) VALUES($1, $2, $3, $4, $5)',
              [id, image.url, image.caption || null, image.source || null, new Date()]
            );
          }
        }
      }
      
      await client.query('COMMIT');
      
      // Return the updated work with related data
      return this.findByIdWithRelated(id);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Get all works with optional filtering and pagination
  static async findAll(filters = {}, page = 1, limit = 10) {
    const offset = (page - 1) * limit;
    
    // Build where clauses and params
    let whereClause = '';
    const queryParams = [];
    let paramIndex = 1;
      // Title filter
    if (filters.title) {
      whereClause = `WHERE (title ILIKE $${paramIndex} OR original_title ILIKE $${paramIndex})`;
      queryParams.push(`%${filters.title}%`);
      paramIndex++;
    }
    
    // Genre filter
    if (filters.type || filters.genre) {
      const genreClause = `genre = $${paramIndex}`;
      whereClause = whereClause ? `${whereClause} AND ${genreClause}` : `WHERE ${genreClause}`;
      queryParams.push(filters.type || filters.genre);
      paramIndex++;
    }
      // Publication year filter
    if (filters.publicationYear) {
      const yearClause = `publication_year = $${paramIndex}`;
      whereClause = whereClause ? `${whereClause} AND ${yearClause}` : `WHERE ${yearClause}`;
      queryParams.push(filters.publicationYear);
      paramIndex++;
    }
    
    // Author filter
    if (filters.author) {
      const authorClause = `id IN (SELECT work_id FROM __work_authors_NOT_IN_OLD_SCHEMA wa 
                                   JOIN __person p ON wa.person_id = p.id 
                                   WHERE p.first_name ILIKE $${paramIndex} OR 
                                         p.last_name ILIKE $${paramIndex})`;
      whereClause = whereClause ? `${whereClause} AND ${authorClause}` : `WHERE ${authorClause}`;
      queryParams.push(`%${filters.author}%`);
      paramIndex++;
    }
    
    // Build the query
    let query = `SELECT * FROM __work ${whereClause}`;
    query += ` ORDER BY title ASC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    queryParams.push(limit, offset);
    
    // Execute query
    const result = await db.query(query, queryParams);
    
    // Get total count for pagination
    const countQuery = `SELECT COUNT(*) FROM __work ${whereClause}`;
    const countResult = await db.query(countQuery, whereClause ? queryParams.slice(0, -2) : []);
    const total = parseInt(countResult.rows[0].count);
      // Get basic author info for each work
    const works = await Promise.all(result.rows.map(async work => {
      const authorsQuery = await db.query(
        `SELECT wa.role, p.id, p.first_name, p.last_name 
         FROM __work_authors_NOT_IN_OLD_SCHEMA wa 
         JOIN __person p ON wa.person_id = p.id 
         WHERE wa.work_id = $1
         LIMIT 5`,  // Limit to avoid large joins
        [work.id]
      );
      
      const authors = authorsQuery.rows.map(row => ({
        personId: row.id,
        name: `${row.first_name} ${row.last_name}`,
        role: row.role
      }));
      
      return {
        ...work,
        authors
      };
    }));
    
    return {
      works,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  // Returnează numărul total de lucrări
  static async count() {
    const result = await db.query('SELECT COUNT(*) FROM __work');
    return parseInt(result.rows[0].count);
  }
  // Get recent works
  static async getRecent() {
    const result = await db.query(
      `SELECT w.*, (
         SELECT json_agg(json_build_object('personId', p.id, 'name', p.first_name || ' ' || p.last_name))
         FROM __work_authors_NOT_IN_OLD_SCHEMA wa
         JOIN __person p ON wa.person_id = p.id
         WHERE wa.work_id = w.id
       ) AS authors
       FROM __work w
       ORDER BY w.updated_at DESC NULLS LAST, w.created_at DESC NULLS LAST
       LIMIT 5`
    );
    
    return result.rows.map(row => ({
      id: row.id,
      title: row.title,
      updatedAt: row.updated_at,
      authors: row.authors || []
    }));
  }

  // Delete work
  static async delete(id) {
    // Begin transaction
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
        // Delete related data (should cascade, but just to be safe)
      await client.query('DELETE FROM __work_authors_NOT_IN_OLD_SCHEMA WHERE work_id = $1', [id]);
      await client.query('DELETE FROM __work_external_links_NOT_IN_OLD_SCHEMA WHERE work_id = $1', [id]);
      await client.query('DELETE FROM __work_images_NOT_IN_OLD_SCHEMA WHERE work_id = $1', [id]);
      
      // Delete work
      const result = await client.query('DELETE FROM __work WHERE id = $1 RETURNING *', [id]);
      
      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

module.exports = Work;
