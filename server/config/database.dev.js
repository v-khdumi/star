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
    // Create basic tables for development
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

      CREATE TABLE IF NOT EXISTS institutions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        short_name TEXT,
        type TEXT,
        city TEXT,
        country TEXT DEFAULT 'România',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS productions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        title_ro TEXT,
        title_en TEXT,
        original_title TEXT,
        genre TEXT,
        production_type TEXT,
        premiere_date DATE,
        end_date DATE,
        institution_id INTEGER,
        city TEXT,
        year INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (institution_id) REFERENCES institutions(id)
      );

      CREATE TABLE IF NOT EXISTS works (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name_ro TEXT NOT NULL,
        name_en TEXT,
        author TEXT,
        category TEXT,
        genre TEXT,
        year_written INTEGER,
        publication_place TEXT,
        language TEXT DEFAULT 'Română',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS persons (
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
        ['Teatrul Național București', 'TNB', 'Teatru', 'București'],
        ['Opera Națională București', 'ONB', 'Operă', 'București'],
        ['Teatrul Bulandra', 'Bulandra', 'Teatru', 'București']
      ];
      
      const insertInstitution = database.prepare(`
        INSERT INTO institutions (name, short_name, type, city)
        VALUES (?, ?, ?, ?)
      `);
      
      institutions.forEach(inst => insertInstitution.run(...inst));

      // Insert sample productions
      const productions = [
        ['Hamlet', 'Hamlet', 'Hamlet', 'Dramă', 'Teatru', '2024-01-15', 1, 'București', 2024],
        ['Romeo și Julieta', 'Romeo și Julieta', 'Romeo and Juliet', 'Dramă', 'Teatru', '2024-02-20', 1, 'București', 2024],
        ['La Traviata', 'La Traviata', 'La Traviata', 'Operă', 'Operă', '2024-03-10', 2, 'București', 2024]
      ];
      
      const insertProduction = database.prepare(`
        INSERT INTO productions (title, title_ro, original_title, genre, production_type, premiere_date, institution_id, city, year)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      
      productions.forEach(prod => insertProduction.run(...prod));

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

        const stmt = db.prepare(text);
        let result;

        if (text.trim().toUpperCase().startsWith('SELECT')) {
          result = stmt.all(params);
          resolve({ rows: result });
        } else {
          result = stmt.run(params);
          resolve({ 
            rows: [], 
            rowCount: result.changes,
            insertId: result.lastInsertRowid 
          });
        }
      } catch (error) {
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