const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config({ path: path.join(__dirname, '../.env') });
console.log('CWD:', process.cwd());
console.log('DB_PASSWORD:', process.env.DB_PASSWORD, typeof process.env.DB_PASSWORD);

// Create a PostgreSQL connection pool
const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT || 5432,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  // Adăugăm un timeout mai lung pentru conectare
  connectionTimeoutMillis: 30000 // 30 secunde timeout
});

const schemasDir = path.join(__dirname, 'schemas');
const schemaFiles = [
  'users.sql',          // Users table must be created first for foreign key constraints
  'institutions.sql',   // Second priority due to foreign key relationships
  'persons.sql',
  'works.sql',
  'productions.sql',
  'cast.sql',
  'authorities.sql',    // User roles/permissions management
  'countries.sql',
  'halls.sql',
  'institution_types.sql',
  'languages.sql',
  'performances.sql',
  'performance_types.sql',
  'person_reference.sql',
  'person_variants.sql',
  'work_categories.sql',
  'institution_image.sql',
  'person_image.sql',
  'person_performance.sql',
  'production_articles.sql',
  'production_categories.sql',
  'production_genres.sql',
  'production_image.sql',
  'production_references.sql',
  'production_types.sql',
  'production_videos.sql',
  'stage_plays.sql',
  'user_authorities.sql',
  'work_performance.sql',
];

async function initializeDatabase() {
  const client = await pool.connect();
  
  try {
    console.log('Starting database initialization...');
    
    // Begin transaction
    await client.query('BEGIN');
    
    // Adaugă coloana 'source' în tabela work_images dacă nu există (înainte de scripturi)
    try {
      await client.query(`ALTER TABLE work_images ADD COLUMN IF NOT EXISTS source VARCHAR(255);`);
      console.log("Checked/added missing column 'source' in work_images table (pre-schema)." );
    } catch (e) {
      // Ignoră dacă tabela nu există încă
    }

    // Adaugă coloana 'source' în tabela production_images dacă nu există (înainte de scripturi)
    try {
      await client.query(`ALTER TABLE production_images ADD COLUMN IF NOT EXISTS source VARCHAR(255);`);
      console.log("Checked/added missing column 'source' in production_images table (pre-schema)." );
    } catch (e) {
      // Ignoră dacă tabela nu există încă
    }

    // Adaugă coloana 'other_names' în tabela persons dacă nu există (pentru compatibilitate cu modelul)
    try {
      await client.query(`ALTER TABLE persons ADD COLUMN IF NOT EXISTS other_names VARCHAR(255);`);
      console.log("Checked/added missing column 'other_names' in persons table (pre-schema)." );
    } catch (e) {
      // Ignoră dacă tabela nu există încă
    }

    // Șterge explicit tabela persons pentru a forța recrearea cu schema actualizată (inclusiv birth_year etc.)
    try {
      await client.query('DROP TABLE IF EXISTS __person CASCADE;');
      console.log("Dropped table '__person' (if existed) before schema migration.");    } catch (e) {
      console.error("Could not drop table '__person':", e);
    }
    
    // Before executing schema files, add missing 'country' column to institutions if needed
    try {
      await client.query(`ALTER TABLE __institution ADD COLUMN IF NOT EXISTS country VARCHAR(100);`);
      console.log("Checked/added missing column 'country' in __institution table (pre-schema).");
    } catch (e) {
      // ignore if table doesn't exist yet
    }

    // Execute each schema file in order
    for (const file of schemaFiles) {
      console.log(`Executing schema file: ${file}`);
      const filePath = path.join(schemasDir, file);
      
      if (fs.existsSync(filePath)) {
        const sqlScript = fs.readFileSync(filePath, 'utf8');
        await client.query(sqlScript);
        console.log(`Successfully executed: ${file}`);
      } else {
        console.error(`Error: Schema file not found: ${file}`);
        throw new Error(`Schema file not found: ${file}`);
      }
    }    // Adaugă coloane lipsă în tabela __production (nu productions)
    const alterProductionsTable = `
      ALTER TABLE __production
        ADD COLUMN IF NOT EXISTS type VARCHAR(100),
        ADD COLUMN IF NOT EXISTS genres TEXT[],
        ADD COLUMN IF NOT EXISTS season VARCHAR(100),
        ADD COLUMN IF NOT EXISTS program_notes TEXT,
        ADD COLUMN IF NOT EXISTS original_title VARCHAR(255),
        ADD COLUMN IF NOT EXISTS location VARCHAR(255);
    `;
    
    try {
      await client.query(alterProductionsTable);
      console.log('Checked/added missing columns in __production table.');
    } catch (e) {
      console.log('Could not alter __production table (might not exist yet):', e.message);
    }
    
    // Ensure director_id exists in groups table
    await client.query(`ALTER TABLE __group ADD COLUMN IF NOT EXISTS director_id INTEGER REFERENCES __person(id) ON DELETE SET NULL;`);
    console.log('Checked/added missing column director_id in groups table.');
    
    // Create an initial admin user if no users exist
    const userCount = await client.query('SELECT COUNT(*) FROM __user');
    if (parseInt(userCount.rows[0].count) === 0) {
      const bcrypt = require('bcrypt');
      // Use the specified admin credentials
      const adminEmail = 'admin@starcemec.org';
      const adminPassword = 'Parolamea123';
      const hashedPassword = await bcrypt.hash(adminPassword, 10);
        await client.query(`
        INSERT INTO __user (username, email, password, first_name, last_name, role)
        VALUES ($1, $1, $2, 'Admin', 'User', 'admin')
      `, [adminEmail, hashedPassword]);
      
      console.log('Created initial admin user:');
      console.log(`Email: ${adminEmail}`);
      console.log(`Password: ${adminPassword}`);
    }
    
    // Commit transaction
    await client.query('COMMIT');
    console.log('Database initialization completed successfully');
    
  } catch (error) {
    // Rollback transaction on error
    await client.query('ROLLBACK');
    console.error('Error initializing database:', error);
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}

// Execute the initialization
initializeDatabase()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error('Fatal error during database initialization:', err);
    process.exit(1);
  });