const db = require('../database/db');

class WorkPerformance {  // Get all work performances with detailed information
  static async findAll() {
    const query = `
      SELECT wp.*, 
             w.title as work_title, w.original_title,
             p.first_name, p.last_name, p.birth_date,
             pt.name as performance_type_name,
             CONCAT(pv.first_name, ' ', pv.last_name) as variant_name, pv.variant_type
      FROM __work_performance wp
      JOIN __work w ON wp.work_id = w.id
      JOIN __person p ON wp.performer_id = p.id
      JOIN __performance_type pt ON wp.performance_type_id = pt.id
      LEFT JOIN __person_variant pv ON wp.person_variant_id = pv.id
      ORDER BY w.title, wp.rank, p.last_name, p.first_name
    `;
    return db.query(query);
  }
  // Get work performance by ID
  static async findById(id) {
    const query = `
      SELECT wp.*, 
             w.title as work_title, w.original_title, w.creation_year,
             p.first_name, p.last_name, p.birth_date, p.nationality,
             pt.name as performance_type_name, pt.description as performance_type_description,
             CONCAT(pv.first_name, ' ', pv.last_name) as variant_name, pv.variant_type
      FROM __work_performance wp
      JOIN __work w ON wp.work_id = w.id
      JOIN __person p ON wp.performer_id = p.id
      JOIN __performance_type pt ON wp.performance_type_id = pt.id
      LEFT JOIN __person_variant pv ON wp.person_variant_id = pv.id
      WHERE wp.id = $1
    `;
    const result = await db.query(query, [id]);
    return result.rows[0];
  }

  // Get all performances for a specific work
  static async findByWorkId(workId) {
    const query = `
      SELECT wp.*, 
             p.first_name, p.last_name, p.birth_date, p.nationality,
             pt.name as performance_type_name,
             CONCAT(pv.first_name, ' ', pv.last_name) as variant_name, pv.variant_type
      FROM __work_performance wp
      JOIN __person p ON wp.performer_id = p.id
      JOIN __performance_type pt ON wp.performance_type_id = pt.id
      LEFT JOIN __person_variant pv ON wp.person_variant_id = pv.id
      WHERE wp.work_id = $1
      ORDER BY wp.rank, pt.name, p.last_name, p.first_name
    `;
    return db.query(query, [workId]);
  }

  // Get all works for a specific performer
  static async findByPerformerId(performerId) {
    const query = `
      SELECT wp.*, 
             w.title as work_title, w.original_title, w.creation_year,
             pt.name as performance_type_name,
             CONCAT(pv.first_name, ' ', pv.last_name) as variant_name, pv.variant_type
      FROM __work_performance wp
      JOIN __work w ON wp.work_id = w.id
      JOIN __performance_type pt ON wp.performance_type_id = pt.id
      LEFT JOIN __person_variant pv ON wp.person_variant_id = pv.id
      WHERE wp.performer_id = $1
      ORDER BY w.title, wp.rank
    `;
    return db.query(query, [performerId]);
  }

  // Get performances by performance type
  static async findByPerformanceTypeId(performanceTypeId) {
    const query = `
      SELECT wp.*, 
             w.title as work_title, w.original_title,
             p.first_name, p.last_name, p.birth_date,
             CONCAT(pv.first_name, ' ', pv.last_name) as variant_name, pv.variant_type
      FROM __work_performance wp
      JOIN __work w ON wp.work_id = w.id
      JOIN __person p ON wp.performer_id = p.id
      LEFT JOIN __person_variant pv ON wp.person_variant_id = pv.id
      WHERE wp.performance_type_id = $1
      ORDER BY w.title, wp.rank, p.last_name, p.first_name
    `;
    return db.query(query, [performanceTypeId]);
  }

  // Create a new work performance relationship
  static async create(workPerformanceData) {
    const { 
      workId, 
      performerId, 
      performanceTypeId, 
      personVariantId, 
      rank = 1, 
      notes,
      createdBy 
    } = workPerformanceData;
    
    const query = `
      INSERT INTO __work_performance (
        work_id, performer_id, performance_type_id, person_variant_id, 
        rank, notes, created_by, updated_by
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $7)
      RETURNING *
    `;
    
    const result = await db.query(query, [
      workId, performerId, performanceTypeId, personVariantId, 
      rank, notes, createdBy
    ]);
    return result.rows[0];
  }

  // Update a work performance relationship
  static async update(id, workPerformanceData) {
    const { 
      workId, 
      performerId, 
      performanceTypeId, 
      personVariantId, 
      rank, 
      notes,
      updatedBy 
    } = workPerformanceData;

    const query = `
      UPDATE __work_performance 
      SET work_id = $1, performer_id = $2, performance_type_id = $3, 
          person_variant_id = $4, rank = $5, notes = $6, 
          updated_by = $7, updated_at = NOW()
      WHERE id = $8
      RETURNING *
    `;
    
    const result = await db.query(query, [
      workId, performerId, performanceTypeId, personVariantId, 
      rank, notes, updatedBy, id
    ]);
    return result.rows[0];
  }

  // Delete a work performance relationship
  static async delete(id) {
    const query = 'DELETE FROM __work_performance WHERE id = $1 RETURNING *';
    const result = await db.query(query, [id]);
    return result.rows[0];
  }

  // Delete all performances for a work
  static async deleteByWorkId(workId) {
    const query = 'DELETE FROM __work_performance WHERE work_id = $1 RETURNING *';
    const result = await db.query(query, [workId]);
    return result.rows;
  }

  // Delete all performances for a performer
  static async deleteByPerformerId(performerId) {
    const query = 'DELETE FROM __work_performance WHERE performer_id = $1 RETURNING *';
    const result = await db.query(query, [performerId]);
    return result.rows;
  }

  // Bulk create work performance relationships
  static async bulkCreate(workId, performances, createdBy) {
    const client = await db.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      const results = [];
      for (const performance of performances) {
        const insertQuery = `
          INSERT INTO __work_performance (
            work_id, performer_id, performance_type_id, person_variant_id, 
            rank, notes, created_by, updated_by
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $7)
          RETURNING *
        `;
        
        const result = await client.query(insertQuery, [
          workId, 
          performance.performerId, 
          performance.performanceTypeId, 
          performance.personVariantId || null,
          performance.rank || 1,
          performance.notes || null,
          createdBy
        ]);
        results.push(result.rows[0]);
      }
      
      await client.query('COMMIT');
      return results;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Get performance statistics for works
  static async getWorkStatistics() {
    const query = `
      SELECT        w.title as work_title,
        pt.name as performance_type,
        COUNT(wp.id) as performer_count,
        ARRAY_AGG(DISTINCT CONCAT(p.first_name, ' ', p.last_name)) as performers      FROM __work w
      LEFT JOIN __work_performance wp ON w.id = wp.work_id
      LEFT JOIN __performance_type pt ON wp.performance_type_id = pt.id
      LEFT JOIN __person p ON wp.performer_id = p.id
      GROUP BY w.id, w.title, pt.id, pt.name
      ORDER BY w.title, pt.name
    `;
    return db.query(query);
  }
  // Get performance statistics for performers
  static async getPerformerStatistics() {
    const query = `
      SELECT 
        CONCAT(p.first_name, ' ', p.last_name) as performer_name,
        pt.name as performance_type,
        COUNT(wp.id) as work_count,
        ARRAY_AGG(DISTINCT w.title) as works      FROM __person p
      LEFT JOIN __work_performance wp ON p.id = wp.performer_id
      LEFT JOIN __work w ON wp.work_id = w.id
      LEFT JOIN __performance_type pt ON wp.performance_type_id = pt.id
      GROUP BY p.id, p.first_name, p.last_name, pt.id, pt.name
      HAVING COUNT(wp.id) > 0
      ORDER BY performer_name, pt.name
    `;
    return db.query(query);
  }

  // Search work performances with filters
  static async search(filters = {}) {
    let whereConditions = [];
    let params = [];
    let paramCount = 0;

    if (filters.workTitle) {
      paramCount++;
      whereConditions.push(`w.title ILIKE $${paramCount}`);
      params.push(`%${filters.workTitle}%`);
    }

    if (filters.performerName) {
      paramCount++;
      whereConditions.push(`(p.first_name ILIKE $${paramCount} OR p.last_name ILIKE $${paramCount})`);
      params.push(`%${filters.performerName}%`);
    }

    if (filters.performanceTypeId) {
      paramCount++;
      whereConditions.push(`wp.performance_type_id = $${paramCount}`);
      params.push(filters.performanceTypeId);
    }

    const whereClause = whereConditions.length > 0 ? `WHERE ${whereConditions.join(' AND ')}` : '';

    const query = `
      SELECT wp.*, 
             w.title as work_title, w.original_title,
             p.first_name, p.last_name, p.birth_date,
             pt.name as performance_type_name,
             CONCAT(pv.first_name, ' ', pv.last_name) as variant_name, pv.variant_type
      FROM __work_performance wp
      JOIN __work w ON wp.work_id = w.id
      JOIN __person p ON wp.performer_id = p.id
      JOIN __performance_type pt ON wp.performance_type_id = pt.id
      LEFT JOIN __person_variant pv ON wp.person_variant_id = pv.id
      ${whereClause}
      ORDER BY w.title, wp.rank, p.last_name, p.first_name
    `;

    return db.query(query, params);
  }
}

module.exports = WorkPerformance;
