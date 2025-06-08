const db = require('../database/db');

class Production {
  // Get production by ID
  static async findById(id) {
    return db.findById('__production', id);
  }
  
  // Create a new production
  static async create(productionData) {
    // Set created_at and updated_at timestamps
    productionData.created_at = new Date();
    productionData.updated_at = new Date();
    
    // Format premiere_date and end_date if provided
    let premiereDate = null;
    let endDate = null;
    
    if (productionData.premiereDate) {
      premiereDate = new Date(productionData.premiereDate);
    }
    
    if (productionData.endDate) {
      endDate = new Date(productionData.endDate);
    }
      // Convert camelCase to snake_case for PostgreSQL
    const dbProduction = {
      title: productionData.title,
      title_ro: productionData.titleRo || null,
      title_en: productionData.titleEn || null,
      work_id: productionData.workId || null,
      institution_id: productionData.institutionId || null,
      parent_id: productionData.parentId || null,
      premiere_date: premiereDate,
      premiere_year: premiereDate ? premiereDate.getFullYear() : null,
      premiere_month: premiereDate ? (premiereDate.getMonth() + 1) : null,
      end_date: endDate,
      show_date: productionData.showDate ? new Date(productionData.showDate) : null,
      language: productionData.language || null,
      description: productionData.description || null,
      description_en: productionData.descriptionEn || null,
      notes: productionData.notes || null,
      notes_en: productionData.notesEn || null,
      reference: productionData.reference || null,
      name_original: productionData.nameOriginal || null,
      name_ro: productionData.nameRo || null,
      acts: productionData.acts || null,
      hours: productionData.hours || null,
      minutes: productionData.minutes || null,
      rank: productionData.rank || 1,
      poster_url: productionData.posterUrl || null,
      venue: productionData.venue || null,
      sala_premierei: productionData.salaPremierei || null,
      city: productionData.city || null,
      country: productionData.country || null,
      created_by: productionData.createdBy,
      created_at: productionData.created_at,
      updated_at: productionData.updated_at,
      updated_by: productionData.createdBy // Set initial updatedBy to createdBy
    };

    // Begin transaction
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
        // Insert production record
      const productionResult = await client.query(
        `INSERT INTO __production(
          title, title_ro, title_en, work_id, institution_id, parent_id,
          premiere_date, premiere_year, premiere_month, end_date, show_date,
          language, description, description_en, notes, notes_en, reference,
          name_original, name_ro, acts, hours, minutes, rank, poster_url,
          venue, sala_premierei, city, country, created_by, created_at, 
          updated_at, updated_by
        ) VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29, $30, $31, $32) RETURNING *`,
        [
          dbProduction.title, dbProduction.title_ro, dbProduction.title_en,
          dbProduction.work_id, dbProduction.institution_id, dbProduction.parent_id,
          dbProduction.premiere_date, dbProduction.premiere_year, dbProduction.premiere_month,
          dbProduction.end_date, dbProduction.show_date, dbProduction.language,
          dbProduction.description, dbProduction.description_en, dbProduction.notes,
          dbProduction.notes_en, dbProduction.reference, dbProduction.name_original,
          dbProduction.name_ro, dbProduction.acts, dbProduction.hours, dbProduction.minutes,
          dbProduction.rank, dbProduction.poster_url, dbProduction.venue,
          dbProduction.sala_premierei, dbProduction.city, dbProduction.country,
          dbProduction.created_by, dbProduction.created_at, dbProduction.updated_at, 
          dbProduction.updated_by
        ]
      );      
      const production = productionResult.rows[0];
      
      // Insert team members
      if (productionData.team && productionData.team.length > 0) {
        for (const member of productionData.team) {
          await client.query(
            'INSERT INTO __cast(production_id, person_id, role, character_name, created_at) VALUES($1, $2, $3, $4, $5)',
            [production.id, member.personId, member.role, member.characterName || null, new Date()]
          );
        }
      }
      
      await client.query('COMMIT');
      
      // Return the production with related data
      return this.findByIdWithRelated(production.id);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;    } finally {
      client.release();
    }
  }

  // Get all productions
  static async findAll(limit = 100, offset = 0, filters = {}) {
    try {
      let query = `
        SELECT p.*, 
               i.name as institution_name,
               w.title as work_title
        FROM __production p
        LEFT JOIN __institution i ON p.institution_id = i.id
        LEFT JOIN __work w ON p.work_id = w.id
        WHERE 1=1
      `;
      
      const queryParams = [];
      let paramCount = 0;
      
      // Apply filters
      if (filters.institutionId) {
        paramCount++;
        query += ` AND p.institution_id = $${paramCount}`;
        queryParams.push(filters.institutionId);
      }
      
      if (filters.workId) {
        paramCount++;
        query += ` AND p.work_id = $${paramCount}`;
        queryParams.push(filters.workId);
      }
      
      if (filters.year) {
        paramCount++;
        query += ` AND p.premiere_date >= $${paramCount}::date AND p.premiere_date < ($${paramCount}::date + interval '1 year')`;
        queryParams.push(`${filters.year}-01-01`);
      }
        if (filters.personId) {
        paramCount++;
        query += ` AND EXISTS (
          SELECT 1 FROM __cast pt 
          WHERE pt.production_id = p.id AND pt.person_id = $${paramCount}
        )`;
        queryParams.push(filters.personId);
      }
      
      query += ` ORDER BY p.premiere_date DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
      queryParams.push(limit, offset);
      
      const result = await db.pool.query(query, queryParams);
      return result.rows;
    } catch (error) {
      console.error('Error in Production.findAll:', error);
      throw error;
    }
  }

  // Get production with related data (team, institution, work, images, links)
  static async findByIdWithRelated(id) {
    // Get the production
    const production = await db.findById('__production', id);
    if (!production) {
      return null;
    }

    // Get team members with person details
    const teamQuery = await db.query(
      `SELECT pt.*, p.first_name, p.last_name 
       FROM __cast pt 
       JOIN __person p ON pt.person_id = p.id 
       WHERE pt.production_id = $1`,
      [id]
    );
    
    // Get institution details if available
    let institution = null;
    if (production.institution_id) {
      const institutionQuery = await db.query(
        'SELECT id, name FROM __institution WHERE id = $1',
        [production.institution_id]
      );
      if (institutionQuery.rows.length > 0) {
        institution = institutionQuery.rows[0];
      }
    }
    
    // Get work details if available
    let work = null;
    if (production.work_id) {
      const workQuery = await db.query(
        'SELECT id, title FROM __work WHERE id = $1',
        [production.work_id]
      );
      if (workQuery.rows.length > 0) {
        work = workQuery.rows[0];
      }
    }
    
    // Format the team data
    const team = teamQuery.rows.map(row => ({
      id: row.id,
      personId: row.person_id,
      name: `${row.first_name} ${row.last_name}`,
      role: row.role,
      characterName: row.character_name
    }));
    
    // Return the formatted production data
    return {
      ...production,
      institution,
      work,
      team,
      premiereDate: production.premiere_date,
      endDate: production.end_date
    };
  }

  // Update production
  static async update(id, productionData, userId) {
    // Update timestamp
    productionData.updated_at = new Date();
    
    // Format premiere_date and end_date if provided
    const dbProduction = {};
    if (productionData.title !== undefined) dbProduction.title = productionData.title;
    if (productionData.workId !== undefined) dbProduction.work_id = productionData.workId;
    if (productionData.institutionId !== undefined) dbProduction.institution_id = productionData.institutionId;
    if (productionData.premiereDate !== undefined) {
      dbProduction.premiere_date = productionData.premiereDate ? new Date(productionData.premiereDate) : null;
    }
    if (productionData.endDate !== undefined) {
      dbProduction.end_date = productionData.endDate ? new Date(productionData.endDate) : null;
    }
    if (productionData.description !== undefined) dbProduction.description = productionData.description;
    if (productionData.venue !== undefined) dbProduction.venue = productionData.venue;
    dbProduction.updated_at = productionData.updated_at;
    dbProduction.updated_by = userId;

    // Begin transaction
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      
      // Update production record if there are fields to update
      if (Object.keys(dbProduction).length > 0) {
        const fields = Object.keys(dbProduction);
        const values = Object.values(dbProduction);
        const setClause = fields.map((field, i) => `${field} = $${i + 1}`).join(', ');
        
        await client.query(
          `UPDATE __production SET ${setClause} WHERE id = $${fields.length + 1}`,
          [...values, id]
        );
      }
      
      // Update team members if provided
      if (productionData.team !== undefined) {
        // Delete existing team members
        await client.query('DELETE FROM __cast WHERE production_id = $1', [id]);
        
        // Insert new team members
        if (productionData.team && productionData.team.length > 0) {
          for (const member of productionData.team) {
            await client.query(
              'INSERT INTO __cast(production_id, person_id, role, character_name, created_at) VALUES($1, $2, $3, $4, $5)',
              [id, member.personId, member.role, member.characterName || null, new Date()]
            );
          }
        }
      }
      
      await client.query('COMMIT');
      
      // Return the updated production with related data
      return this.findByIdWithRelated(id);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Delete production
  static async delete(id) {
    // Begin transaction
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      
      // Delete related data (should cascade, but just to be safe)
      await client.query('DELETE FROM __cast WHERE production_id = $1', [id]);
      
      // Delete production
      const result = await client.query('DELETE FROM __production WHERE id = $1 RETURNING *', [id]);
      
      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Get count
  static async count() {
    const result = await db.query('SELECT COUNT(*) FROM __production');
    return parseInt(result.rows[0].count);
  }

  // Get recent productions
  static async getRecent() {
    const result = await db.query(      `SELECT p.*, i.name AS institution_name
       FROM __production p
       LEFT JOIN __institution i ON p.institution_id = i.id
       ORDER BY p.updated_at DESC NULLS LAST, p.created_at DESC NULLS LAST
       LIMIT 5`
    );
    return result.rows.map(row => ({
      id: row.id,
      title: row.title,
      updatedAt: row.updated_at,
      institution: row.institution_id ? { id: row.institution_id, name: row.institution_name } : null
    }));
  }
}

module.exports = Production;