const sqlite3 = require('sqlite3').verbose();
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../../.env') });

// Create SQLite database for development
const dbPath = path.join(__dirname, '../dev-database.sqlite');

class SqlitePool {
  constructor() {
    this.db = null;
    this.connected = false;
  }

  async connect(callback) {
    try {
      this.db = new sqlite3.Database(dbPath, async (err) => {
        if (err) {
          console.error('❌ Error connecting to SQLite database:', err);
          if (callback) callback(err, null, null);
        } else {
          console.log('✅ Connected to SQLite database:', dbPath);
          this.connected = true;
          await this.initializeTables();
          if (callback) callback(null, this, () => {});
        }
      });
    } catch (error) {
      console.error('❌ Error creating SQLite connection:', error);
      if (callback) callback(error, null, null);
    }
  }

  async initializeTables() {
    return new Promise((resolve) => {
      // Create basic tables for development
      const tables = [
        `CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          email TEXT UNIQUE NOT NULL,
          password TEXT NOT NULL,
          first_name TEXT,
          last_name TEXT,
          role TEXT DEFAULT 'user',
          status TEXT DEFAULT 'pending',
          institution_id INTEGER,
          institution_name TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`,
        
        `CREATE TABLE IF NOT EXISTS institutions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          name_en TEXT,
          short_name TEXT,
          type TEXT DEFAULT 'Teatru',
          type_id INTEGER DEFAULT 1,
          founded_year INTEGER,
          closed_year INTEGER,
          description TEXT,
          description_en TEXT,
          narrative TEXT,
          address TEXT,
          city TEXT,
          country TEXT DEFAULT 'România',
          phone TEXT,
          telephone TEXT,
          email TEXT,
          website TEXT,
          image_url TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`,
        
        `CREATE TABLE IF NOT EXISTS persons (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          first_name TEXT,
          last_name TEXT,
          birth_date TEXT,
          death_date TEXT,
          profession TEXT,
          biography TEXT,
          image_url TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`,
        
        `CREATE TABLE IF NOT EXISTS productions (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          title_en TEXT,
          genre TEXT,
          year INTEGER,
          institution_id INTEGER,
          description TEXT,
          director TEXT,
          cast TEXT,
          image_url TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`,
        
        `CREATE TABLE IF NOT EXISTS works (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          title_en TEXT,
          author TEXT,
          genre TEXT,
          year INTEGER,
          description TEXT,
          content TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`
      ];

      let completed = 0;
      const total = tables.length;

      tables.forEach(sql => {
        this.db.run(sql, (err) => {
          if (err) {
            console.error('❌ Error creating table:', err);
          }
          completed++;
          if (completed === total) {
            this.insertDefaultAdmin();
            resolve();
          }
        });
      });
    });
  }

  insertDefaultAdmin() {
    // Insert default admin user
    this.db.run(`
      INSERT OR IGNORE INTO users (email, password, first_name, last_name, role, status)
      VALUES ('test@admin.com', '$2b$12$Ng3U.ggL.YmCXoEnj4.TQelWQKqV8p7Eo1VqzlxXfF1Zvu3/ZsLBC', 'Test', 'Administrator', 'admin', 'approved')
    `, (err) => {
      if (err) {
        console.error('❌ Error inserting default admin:', err);
      } else {
        console.log('✅ Default admin user ensured in development database');
      }
    });
  }

  query(text, params) {
    return new Promise((resolve, reject) => {
      if (!this.db) {
        reject(new Error('Database not connected'));
        return;
      }

      // Convert PostgreSQL-style queries to SQLite
      const sqliteQuery = text
        .replace(/\$(\d+)/g, '?') // Replace $1, $2 with ?
        .replace(/RETURNING \*/g, '') // Remove RETURNING clauses
        .replace(/ILIKE/g, 'LIKE'); // Replace ILIKE with LIKE

      if (sqliteQuery.trim().toUpperCase().startsWith('SELECT')) {
        this.db.all(sqliteQuery, params || [], (err, rows) => {
          if (err) {
            reject(err);
          } else {
            resolve({ rows: rows || [] });
          }
        });
      } else {
        this.db.run(sqliteQuery, params || [], function(err) {
          if (err) {
            reject(err);
          } else {
            resolve({ 
              rows: [], 
              rowCount: this.changes,
              insertId: this.lastID 
            });
          }
        });
      }
    });
  }

  on(event, callback) {
    // SQLite doesn't have connection pool events like PostgreSQL
    if (event === 'connect' && this.connected) {
      callback();
    } else if (event === 'error') {
      // Store error callback for future use
      this.errorCallback = callback;
    }
  }

  end() {
    if (this.db) {
      this.db.close();
      this.connected = false;
    }
  }
}

module.exports = new SqlitePool();