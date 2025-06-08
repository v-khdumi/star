const db = require('../database/db');

class Person {
  // Get person by ID
  static async findById(id) {
    return db.findById('__person', id);
  }
  
  // Create a new person
  static async create(personData) {
    personData.created_at = new Date();
    personData.updated_at = new Date();
    
    const dbPerson = {
      first_name: personData.firstName,
      last_name: personData.lastName,
      other_names: personData.otherNames || '',
      birth_year: personData.birth_year || personData.birth?.year || null,
      birth_place: personData.birth_place || personData.birth?.place || null,
      death_year: personData.death_year || personData.death?.year || null,
      death_place: personData.death_place || personData.death?.place || null,
      image: personData.image || null,
      description: personData.description || null,
      profession: personData.qualification || personData.profession || 
                 (personData.professions ? personData.professions[0] : null) || null,
      created_by: personData.createdBy,
      created_at: personData.created_at,
      updated_at: personData.updated_at,
      updated_by: personData.createdBy
    };
    
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      const personResult = await client.query(
        `INSERT INTO __person(
          first_name, last_name, other_names, birth_year, birth_place, 
          death_year, death_place, image, description, profession, created_by, 
          created_at, updated_at, updated_by
        ) VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14) RETURNING *`,
        [
          dbPerson.first_name, dbPerson.last_name, dbPerson.other_names,
          dbPerson.birth_year, dbPerson.birth_place, dbPerson.death_year, 
          dbPerson.death_place, dbPerson.image, dbPerson.description,
          dbPerson.profession, dbPerson.created_by, dbPerson.created_at, dbPerson.updated_at,
          dbPerson.updated_by
        ]
      );
      const person = personResult.rows[0];
      // Insert external links
      if (personData.externalLinks && personData.externalLinks.length > 0) {
        for (const link of personData.externalLinks) {
          await client.query(
            'INSERT INTO __person_external_links_NOT_IN_OLD_SCHEMA(person_id, title, url, created_at) VALUES($1, $2, $3, $4)',
            [person.id, link.title || null, link.url, new Date()]
          );
        }
      }      // Insert countries of activity - support both field names for compatibility
      const countriesList = personData.countriesOfActivity || personData.countries || [];
      if (Array.isArray(countriesList) && countriesList.length > 0) {
        console.log(`Adding ${countriesList.length} countries for person ${person.id}:`, countriesList);
        for (const country of countriesList) {
          await client.query(
            'INSERT INTO __person_countries_NOT_IN_OLD_SCHEMA(person_id, country) VALUES($1, $2) ON CONFLICT DO NOTHING',
            [person.id, country]
          );
        }
      }
      await client.query('COMMIT');
      return this.findByIdWithRelated(person.id);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Get person with related data (profession, external links, countries)
  static async findByIdWithRelated(id) {
    const person = await db.findById('__person', id);
    if (!person) {
      return null;
    }
    const linksQuery = await db.query(
      'SELECT * FROM __person_external_links_NOT_IN_OLD_SCHEMA WHERE person_id = $1',
      [id]
    );
    // Get countries of activity
    const countriesQuery = await db.query(
      'SELECT country FROM __person_countries_NOT_IN_OLD_SCHEMA WHERE person_id = $1',
      [id]
    );
    const result = {
      ...person,
      first_name: person.first_name || person.firstName,
      last_name: person.last_name || person.lastName,
      main_profession: person.profession,
      profession: person.profession,
      birth: {
        year: person.birth_year,
        place: person.birth_place
      },
      death: {
        year: person.death_year,
        place: person.death_place
      },
      externalLinks: linksQuery.rows,
      countries: countriesQuery.rows.map(row => row.country)
    };
    delete result.birth_year;
    delete result.birth_place;
    delete result.death_year;
    delete result.death_place;
    return result;
  }

  // Update person
  static async update(id, personData, userId) {
    personData.updated_at = new Date();
    const dbPerson = {};
    if (personData.firstName !== undefined) dbPerson.first_name = personData.firstName;
    if (personData.lastName !== undefined) dbPerson.last_name = personData.lastName;
    if (personData.otherNames !== undefined) dbPerson.other_names = personData.otherNames;
    if (personData.birth) {
      if (personData.birth.year !== undefined) dbPerson.birth_year = personData.birth.year;
      if (personData.birth.place !== undefined) dbPerson.birth_place = personData.birth.place;
    }
    if (personData.death) {
      if (personData.death.year !== undefined) dbPerson.death_year = personData.death.year;
      if (personData.death.place !== undefined) dbPerson.death_place = personData.death.place;
    }
    if (personData.image !== undefined) dbPerson.image = personData.image;
    if (personData.description !== undefined) dbPerson.description = personData.description;
    if (personData.profession !== undefined) dbPerson.profession = personData.profession;
    if (personData.professions !== undefined && !personData.profession && personData.professions.length > 0) dbPerson.profession = personData.professions[0];
    dbPerson.updated_at = personData.updated_at;
    dbPerson.updated_by = userId;
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      if (Object.keys(dbPerson).length > 0) {
        const fields = Object.keys(dbPerson);
        const values = Object.values(dbPerson);
        const setClause = fields.map((field, i) => `${field} = $${i + 1}`).join(', ');
        await client.query(
          `UPDATE __person SET ${setClause} WHERE id = $${fields.length + 1}`,
          [...values, id]
        );
      }
      // Update external links if provided
      if (personData.externalLinks !== undefined) {
        await client.query('DELETE FROM __person_external_links_NOT_IN_OLD_SCHEMA WHERE person_id = $1', [id]);
        if (personData.externalLinks && personData.externalLinks.length > 0) {
          for (const link of personData.externalLinks) {
            await client.query(
              'INSERT INTO __person_external_links_NOT_IN_OLD_SCHEMA(person_id, title, url, created_at) VALUES($1, $2, $3, $4)',
              [id, link.title || null, link.url, new Date()]
            );
          }
        }
      }
      // Update countries if provided
      if (personData.countries !== undefined) {
        await client.query('DELETE FROM __person_countries_NOT_IN_OLD_SCHEMA WHERE person_id = $1', [id]);
        if (Array.isArray(personData.countries) && personData.countries.length > 0) {
          for (const country of personData.countries) {
            await client.query(
              'INSERT INTO __person_countries_NOT_IN_OLD_SCHEMA(person_id, country) VALUES($1, $2) ON CONFLICT DO NOTHING',
              [id, country]
            );
          }
        }
      }
      await client.query('COMMIT');
      return this.findByIdWithRelated(id);
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  // Get all persons with optional filtering and pagination
  static async findAll(filters = {}, page = 1, limit = 10) {
    const offset = (page - 1) * limit;
    let whereClause = '';
    const queryParams = [];
    let paramIndex = 1;
    if (filters.name) {
      whereClause = `WHERE (first_name ILIKE $${paramIndex} OR last_name ILIKE $${paramIndex} OR other_names ILIKE $${paramIndex})`;
      queryParams.push(`%${filters.name}%`);
      paramIndex++;
    }
    if (filters.profession) {
      const professionClause = `profession ILIKE $${paramIndex}`;
      whereClause = whereClause ? `${whereClause} AND ${professionClause}` : `WHERE ${professionClause}`;
      queryParams.push(`%${filters.profession}%`);
      paramIndex++;
    }
    if (filters.birthYear) {
      const birthYearClause = `birth_year = $${paramIndex}`;
      whereClause = whereClause ? `${whereClause} AND ${birthYearClause}` : `WHERE ${birthYearClause}`;
      queryParams.push(filters.birthYear);
      paramIndex++;
    }
    if (filters.deathYear) {
      const deathYearClause = `death_year = $${paramIndex}`;
      whereClause = whereClause ? `${whereClause} AND ${deathYearClause}` : `WHERE ${deathYearClause}`;
      queryParams.push(filters.deathYear);
      paramIndex++;
    }
    if (filters.birthPlace) {
      const birthPlaceClause = `birth_place ILIKE $${paramIndex}`;
      whereClause = whereClause ? `${whereClause} AND ${birthPlaceClause}` : `WHERE ${birthPlaceClause}`;
      queryParams.push(`%${filters.birthPlace}%`);
      paramIndex++;
    }
    let query = `SELECT * FROM __person ${whereClause}`;
    query += ` ORDER BY last_name ASC, first_name ASC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    queryParams.push(limit, offset);
    const result = await db.query(query, queryParams);
    const countQuery = `SELECT COUNT(*) FROM __person ${whereClause}`;
    const countResult = await db.query(countQuery, whereClause ? queryParams.slice(0, -2) : []);
    const total = parseInt(countResult.rows[0].count);
    const persons = result.rows.map(person => ({
      ...person,
      firstName: person.first_name || person.firstName,
      lastName: person.last_name || person.lastName,
      main_profession: person.profession,
      profession: person.profession,
      birth: {
        year: person.birth_year,
        place: person.birth_place
      },
      death: {
        year: person.death_year,
        place: person.death_place
      }
    }));
    return {
      persons,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  // Delete person
  static async delete(id) {
    const client = await db.pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('DELETE FROM __person_external_links_NOT_IN_OLD_SCHEMA WHERE person_id = $1', [id]);
      await client.query('DELETE FROM __person_countries_NOT_IN_OLD_SCHEMA WHERE person_id = $1', [id]);
      const result = await client.query('DELETE FROM __person WHERE id = $1 RETURNING *', [id]);
      await client.query('COMMIT');
      return result.rows[0];
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async count() {
    const result = await db.query('SELECT COUNT(*) FROM __person');
    return parseInt(result.rows[0].count);
  }

  static async getRecent() {
    const result = await db.query(
      `SELECT * FROM __person
       ORDER BY updated_at DESC NULLS LAST, created_at DESC NULLS LAST
       LIMIT 5`
    );
    return result.rows.map(row => ({
      id: row.id,
      firstName: row.first_name,
      lastName: row.last_name,
      updatedAt: row.updated_at
    }));
  }

  // Get all unique professions
  static async getAllProfessions() {
    const result = await db.query("SELECT DISTINCT profession FROM __person WHERE profession IS NOT NULL AND profession <> '' ORDER BY profession ASC");
    return result.rows.map(r => r.profession).filter(Boolean);
  }

  // Get all unique countries of activity
  static async getAllCountries() {
    const result = await db.query("SELECT DISTINCT country FROM __person_countries_NOT_IN_OLD_SCHEMA WHERE country IS NOT NULL AND country <> '' ORDER BY country ASC");
    return result.rows.map(r => r.country).filter(Boolean);
  }

  // Get all unique first letters of last names
  static async getAllFirstLetters() {
    const result = await db.query("SELECT DISTINCT UPPER(LEFT(last_name, 1)) AS letter FROM __person WHERE last_name IS NOT NULL AND last_name <> '' ORDER BY letter ASC");
    return result.rows.map(r => r.letter).filter(Boolean);
  }
}

module.exports = Person;
