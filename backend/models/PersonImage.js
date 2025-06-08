const db = require('../database/db');

class PersonImage {  static async create(data) {
    const { personId, filename, originalName, description } = data;
    const query = `
      INSERT INTO __person_image (person_id, filename, original_name, description, upload_date)
      VALUES ($1, $2, $3, $4, NOW())
      RETURNING *
    `;
    const result = await db.query(query, [personId, filename, originalName, description || null]);
    return result.rows[0];
  }

  static async findByPersonId(personId) {
    const query = 'SELECT * FROM __person_image WHERE person_id = $1 ORDER BY upload_date DESC';
    const result = await db.query(query, [personId]);
    return result.rows;
  }

  static async findById(id) {
    const query = 'SELECT * FROM __person_image WHERE id = $1';
    const result = await db.query(query, [id]);
    return result.rows[0];
  }

  static async deleteById(id) {
    const query = 'DELETE FROM __person_image WHERE id = $1 RETURNING *';
    const result = await db.query(query, [id]);
    return result.rows[0];
  }
}

module.exports = PersonImage;
