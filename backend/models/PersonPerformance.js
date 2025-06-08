const db = require('../database/db');

class PersonPerformance {  // Get all person performances
  static async findAll() {
    const query = `
      SELECT pp.*, 
             p.first_name, p.last_name, p.birth_date,
             pt.name as performance_type_name, pt.description as performance_type_description
      FROM __person_performance pp
      JOIN __person p ON pp.person_id = p.id
      JOIN __performance_type pt ON pp.performance_type_id = pt.id
      ORDER BY p.last_name, p.first_name, pt.name
    `;
    return db.query(query);
  }

  // Get person performance by ID
  static async findById(id) {
    const query = `
      SELECT pp.*, 
             p.first_name, p.last_name, p.birth_date,
             pt.name as performance_type_name, pt.description as performance_type_description
      FROM __person_performance pp
      JOIN __person p ON pp.person_id = p.id
      JOIN __performance_type pt ON pp.performance_type_id = pt.id
      WHERE pp.id = $1
    `;
    const result = await db.query(query, [id]);
    return result.rows[0];
  }

  // Get all performance types for a specific person
  static async findByPersonId(personId) {
    const query = `
      SELECT pp.*, 
             pt.name as performance_type_name, pt.description as performance_type_description
      FROM __person_performance pp
      JOIN __performance_type pt ON pp.performance_type_id = pt.id
      WHERE pp.person_id = $1
      ORDER BY pt.name
    `;
    return db.query(query, [personId]);
  }

  // Get all persons for a specific performance type
  static async findByPerformanceTypeId(performanceTypeId) {
    const query = `
      SELECT pp.*, 
             p.first_name, p.last_name, p.birth_date, p.death_date,
             p.nationality, p.birth_place
      FROM __person_performance pp
      JOIN __person p ON pp.person_id = p.id
      WHERE pp.performance_type_id = $1
      ORDER BY p.last_name, p.first_name
    `;
    return db.query(query, [performanceTypeId]);
  }

  // Create a new person performance relationship
  static async create(personPerformanceData) {
    const { personId, performanceTypeId, createdBy } = personPerformanceData;
      // Check if relationship already exists
    const existingQuery = `
      SELECT id FROM __person_performance 
      WHERE person_id = $1 AND performance_type_id = $2
    `;
    const existing = await db.query(existingQuery, [personId, performanceTypeId]);
    
    if (existing.rows.length > 0) {
      throw new Error('Person already has this performance type capability');
    }

    const query = `
      INSERT INTO __person_performance (person_id, performance_type_id, created_by, updated_by)
      VALUES ($1, $2, $3, $3)
      RETURNING *
    `;
    
    const result = await db.query(query, [personId, performanceTypeId, createdBy]);
    return result.rows[0];
  }

  // Update a person performance relationship
  static async update(id, personPerformanceData) {
    const { personId, performanceTypeId, updatedBy } = personPerformanceData;
      // Check if new relationship would create duplicate
    const existingQuery = `
      SELECT id FROM __person_performance 
      WHERE person_id = $1 AND performance_type_id = $2 AND id != $3
    `;
    const existing = await db.query(existingQuery, [personId, performanceTypeId, id]);
    
    if (existing.rows.length > 0) {
      throw new Error('Person already has this performance type capability');
    }

    const query = `
      UPDATE __person_performance 
      SET person_id = $1, performance_type_id = $2, updated_by = $3, updated_at = NOW()
      WHERE id = $4
      RETURNING *
    `;
    
    const result = await db.query(query, [personId, performanceTypeId, updatedBy, id]);
    return result.rows[0];
  }
  // Delete a person performance relationship
  static async delete(id) {
    const query = 'DELETE FROM __person_performance WHERE id = $1 RETURNING *';
    const result = await db.query(query, [id]);
    return result.rows[0];
  }

  // Delete all performance types for a person
  static async deleteByPersonId(personId) {
    const query = 'DELETE FROM __person_performance WHERE person_id = $1 RETURNING *';
    const result = await db.query(query, [personId]);
    return result.rows;
  }
  // Delete all persons for a performance type
  static async deleteByPerformanceTypeId(performanceTypeId) {
    const query = 'DELETE FROM __person_performance WHERE performance_type_id = $1 RETURNING *';
    const result = await db.query(query, [performanceTypeId]);
    return result.rows;
  }

  // Bulk create person performance relationships
  static async bulkCreate(personId, performanceTypeIds, createdBy) {
    const client = await db.pool.connect();
    
    try {
      await client.query('BEGIN');
      
      const results = [];
      for (const typeId of performanceTypeIds) {        // Check if relationship already exists
        const existingQuery = `
          SELECT id FROM __person_performance 
          WHERE person_id = $1 AND performance_type_id = $2
        `;
        const existing = await client.query(existingQuery, [personId, typeId]);
        
        if (existing.rows.length === 0) {
          const insertQuery = `
            INSERT INTO __person_performance (person_id, performance_type_id, created_by, updated_by)
            VALUES ($1, $2, $3, $3)
            RETURNING *
          `;
          const result = await client.query(insertQuery, [personId, typeId, createdBy]);
          results.push(result.rows[0]);
        }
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
  // Get performance statistics
  static async getStatistics() {
    const query = `
      SELECT 
        pt.name as performance_type,
        COUNT(pp.id) as person_count,
        pt.description
      FROM __performance_type pt
      LEFT JOIN __person_performance pp ON pt.id = pp.performance_type_id
      GROUP BY pt.id, pt.name, pt.description
      ORDER BY person_count DESC, pt.name
    `;
    return db.query(query);
  }
}

module.exports = PersonPerformance;
