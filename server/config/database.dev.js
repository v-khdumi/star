// Development database configuration
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// Development database configuration using SQLite
const dbPath = path.join(__dirname, '../../development.db');

// Create database instance
let db;
try {
  db = new Database(dbPath);
  console.log('✅ Connected to SQLite development database');
  
  // Initialize basic tables for development
  initDevelopmentTables(db);
} catch (error) {
  console.error('❌ Error connecting to SQLite database:', error);
  // Create a mock database interface for testing
  db = createMockDatabase();
}

function initDevelopmentTables(database) {
  try {
    // Create basic tables for development with PostgreSQL-compatible naming
    database.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        email TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        first_name TEXT,
        last_name TEXT,
        role TEXT DEFAULT 'viewer',
        status TEXT DEFAULT 'active',
        institution_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS __institution (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        short_name TEXT,
        type TEXT,
        city TEXT,
        county TEXT,
        country TEXT DEFAULT 'România',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS __hall (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        name_en TEXT,
        institution_id INTEGER,
        capacity INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (institution_id) REFERENCES __institution(id)
      );

      CREATE TABLE IF NOT EXISTS __production_genre (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS __production_type (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS __work (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name_ro TEXT NOT NULL,
        name_en TEXT,
        name_original TEXT,
        author TEXT,
        category TEXT,
        genre TEXT,
        year_written INTEGER,
        publication_place TEXT,
        language TEXT DEFAULT 'Română',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS __production (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        title_ro TEXT,
        title_en TEXT,
        original_title TEXT,
        genre_id INTEGER,
        type_id INTEGER,
        premiere_date DATE,
        premiere_hall TEXT,
        end_date DATE,
        institution_id INTEGER,
        work_id INTEGER,
        language_id INTEGER,
        city TEXT,
        year INTEGER,
        production_type TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (institution_id) REFERENCES __institution(id),
        FOREIGN KEY (work_id) REFERENCES __work(id),
        FOREIGN KEY (genre_id) REFERENCES __production_genre(id),
        FOREIGN KEY (type_id) REFERENCES __production_type(id),
        FOREIGN KEY (language_id) REFERENCES __language(id)
      );

      CREATE TABLE IF NOT EXISTS __language (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        code TEXT UNIQUE,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS __performance (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        production_id INTEGER,
        performance_date DATE,
        performance_time TIME,
        hall_name TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (production_id) REFERENCES __production(id)
      );

      CREATE TABLE IF NOT EXISTS vocabulary_requests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        term TEXT NOT NULL,
        entity_type TEXT,
        request_count INTEGER DEFAULT 1,
        status TEXT DEFAULT 'pending',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS __person (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        profession TEXT,
        birth_date DATE,
        death_date DATE,
        country_name TEXT DEFAULT 'România',
        sex TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Insert some development data if tables are empty
    insertDevelopmentData(database);
    
    console.log('✅ Development tables initialized');
  } catch (error) {
    console.error('❌ Error initializing development tables:', error);
  }
}

function insertDevelopmentData(database) {
  try {
    // Check if we need to insert default data
    const userCount = database.prepare('SELECT COUNT(*) as count FROM users').get();
    
    if (userCount.count === 0) {
      // Insert default admin user
      database.prepare(`
        INSERT INTO users (email, password, first_name, last_name, role, status)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run('test@admin.com', '$2b$12$9QRZ2BQ5jVGFRKWRfz8WUO3TG1sHgK1FP9FnWEz.5F6MjJw1qRK.m', 'Test', 'Administrator', 'Administrator', 'active');

      // Insert sample institutions
      const institutions = [
        ['Teatrul Național București', 'TNB', 'Teatru', 'București', 'Ilfov'],
        ['Opera Națională București', 'ONB', 'Operă', 'București', 'Ilfov'],
        ['Teatrul Bulandra', 'Bulandra', 'Teatru', 'București', 'Ilfov']
      ];
      
      const insertInstitution = database.prepare(`
        INSERT INTO __institution (name, short_name, type, city, county)
        VALUES (?, ?, ?, ?, ?)
      `);
      
      institutions.forEach(inst => insertInstitution.run(...inst));

      // Insert halls
      const halls = [
        ['Sala Mare', 'Main Hall', 1, 500],
        ['Sala Amfiteatru', 'Amphitheatre Hall', 2, 800],
        ['Sala Toma Caragiu', 'Toma Caragiu Hall', 3, 150]
      ];
      
      const insertHall = database.prepare(`
        INSERT INTO __hall (name, name_en, institution_id, capacity)
        VALUES (?, ?, ?, ?)
      `);
      
      halls.forEach(hall => insertHall.run(...hall));

      // Insert production genres
      const genres = ['Dramă', 'Comedie', 'Tragedie', 'Musical', 'Operă', 'Balet'];
      const insertGenre = database.prepare(`
        INSERT INTO __production_genre (name) VALUES (?)
      `);
      genres.forEach(genre => insertGenre.run(genre));

      // Insert production types
      const types = ['Teatru', 'Operă', 'Balet', 'Concert', 'Recital'];
      const insertType = database.prepare(`
        INSERT INTO __production_type (name) VALUES (?)
      `);
      types.forEach(type => insertType.run(type));

      // Insert sample works
      const works = [
        ['Hamlet', 'Hamlet', 'Hamlet', 'William Shakespeare'],
        ['Romeo și Julieta', 'Romeo and Juliet', 'Romeo and Juliet', 'William Shakespeare'],
        ['La Traviata', 'La Traviata', 'La Traviata', 'Giuseppe Verdi']
      ];
      
      const insertWork = database.prepare(`
        INSERT INTO __work (name_ro, name_en, name_original, author)
        VALUES (?, ?, ?, ?)
      `);
      
      works.forEach(work => insertWork.run(...work));

      // Insert languages
      const languages = [
        ['Română', 'ro'],
        ['Engleză', 'en'],
        ['Franceză', 'fr'],
        ['Germană', 'de'],
        ['Italiană', 'it']
      ];
      
      const insertLanguage = database.prepare(`
        INSERT INTO __language (name, code) VALUES (?, ?)
      `);
      
      languages.forEach(lang => insertLanguage.run(...lang));

      // Insert sample productions (with language_id)
      const productions = [
        ['Hamlet', 'Hamlet', 'Hamlet', 1, 1, '2024-01-15', 'Sala Mare', 1, 1, 'București', 2024, 'Teatru', 1],
        ['Romeo și Julieta', 'Romeo și Julieta', 'Romeo and Juliet', 1, 1, '2024-02-20', 'Sala Mare', 1, 2, 'București', 2024, 'Teatru', 1],
        ['La Traviata', 'La Traviata', 'La Traviata', 5, 2, '2024-03-10', 'Sala Amfiteatru', 2, 3, 'București', 2024, 'Operă', 2]
      ];
      
      const insertProduction = database.prepare(`
        INSERT INTO __production (title, title_ro, original_title, genre_id, type_id, premiere_date, premiere_hall, institution_id, work_id, city, year, production_type, language_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      
      productions.forEach(prod => insertProduction.run(...prod));

      // Insert sample performances
      const performances = [
        [1, '2024-01-15', '19:00', 'Sala Mare'],
        [1, '2024-01-16', '19:00', 'Sala Mare'],
        [2, '2024-02-20', '19:30', 'Sala Mare'],
        [3, '2024-03-10', '19:00', 'Sala Amfiteatru']
      ];
      
      const insertPerformance = database.prepare(`
        INSERT INTO __performance (production_id, performance_date, performance_time, hall_name)
        VALUES (?, ?, ?, ?)
      `);
      
      performances.forEach(perf => insertPerformance.run(...perf));

      console.log('✅ Development data inserted');
    }
  } catch (error) {
    console.error('❌ Error inserting development data:', error);
  }
}

function createMockDatabase() {
  // Mock database for when SQLite is not available
  return {
    prepare: () => ({
      all: () => [],
      get: () => null,
      run: () => ({ changes: 0 })
    }),
    exec: () => {},
    close: () => {}
  };
}

// Export SQLite wrapper that mimics PostgreSQL pool interface
module.exports = {
  query: (text, params = []) => {
    return new Promise((resolve, reject) => {
      try {
        if (!db) {
          throw new Error('Database not initialized');
        }

        // Convert PostgreSQL syntax to SQLite
        let sqliteQuery = text
          .replace(/ILIKE/g, 'LIKE')  // Convert ILIKE to LIKE
          .replace(/normalize_text\([^)]+\)/g, 'LOWER(?)')  // Simple normalization fallback
          .replace(/CURRENT_TIMESTAMP/g, "datetime('now')");  // Date function conversion

        // Convert PostgreSQL parameter placeholders ($1, $2, etc.) to SQLite (?)
        // Handle repeated parameters correctly by expanding the params array
        const paramMap = new Map();
        let sqliteParams = [];
        let paramCounter = 0;
        
        sqliteQuery = sqliteQuery.replace(/\$(\d+)/g, (match, paramNum) => {
          const paramIndex = parseInt(paramNum) - 1; // Convert to 0-based index
          if (paramIndex < params.length) {
            sqliteParams.push(params[paramIndex]);
          } else {
            console.warn(`Parameter $${paramNum} not found in params array`);
            sqliteParams.push(null);
          }
          return '?';
        });

        console.log('🔍 Original query:', text.substring(0, 100) + '...');
        console.log('🔍 SQLite query:', sqliteQuery.substring(0, 100) + '...');
        console.log('🔍 Original params:', params);
        console.log('🔍 SQLite params:', sqliteParams);

        const stmt = db.prepare(sqliteQuery);
        let result;

        if (sqliteQuery.trim().toUpperCase().startsWith('SELECT')) {
          result = stmt.all(sqliteParams);
          console.log('🔍 Query result count:', result.length);
          resolve({ rows: result });
        } else {
          result = stmt.run(sqliteParams);
          resolve({ 
            rows: [], 
            rowCount: result.changes,
            insertId: result.lastInsertRowid 
          });
        }
      } catch (error) {
        console.error('❌ SQLite query error:', error);
        console.error('❌ Original query:', text);
        console.error('❌ Params:', params);
        reject(error);
      }
    });
  },
  
  connect: () => {
    return Promise.resolve({
      query: module.exports.query,
      release: () => {}
    });
  },

  end: () => {
    if (db) {
      db.close();
    }
  }
};