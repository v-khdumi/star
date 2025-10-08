/**
 * Migration: Create production-works junction table
 * This enables many-to-many relationships between productions and works
 */

const { Pool } = require('pg');

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'star_arts_db',
  password: process.env.DB_PASS || 'parola123',
  port: process.env.DB_PORT || 5432,
});

async function createProductionWorksTable() {
  try {
    console.log('🚀 Starting migration: Create production-works junction table...');

    // Create the junction table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS __production_work (
        id SERIAL PRIMARY KEY,
        production_id INTEGER NOT NULL REFERENCES __production(id) ON DELETE CASCADE,
        work_id INTEGER NOT NULL REFERENCES __work(id) ON DELETE CASCADE,
        role VARCHAR(100) DEFAULT 'primary', -- 'primary', 'adaptation', 'inspiration', etc.
        notes TEXT,
        rank INTEGER DEFAULT 1, -- Order of importance
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(production_id, work_id) -- Prevent duplicates
      )
    `);
    
    console.log('✅ Created __production_work junction table');

    // Create indexes for better performance
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_production_work_production_id 
      ON __production_work(production_id)
    `);
    
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_production_work_work_id 
      ON __production_work(work_id)
    `);
    
    console.log('✅ Created indexes for production-work relationships');

    // Migrate existing data from __production.work_id to the junction table
    console.log('📦 Migrating existing production-work relationships...');
    
    const existingRelations = await pool.query(`
      SELECT id, work_id 
      FROM __production 
      WHERE work_id IS NOT NULL
    `);
    
    console.log(`📋 Found ${existingRelations.rows.length} existing relationships to migrate`);
    
    for (const relation of existingRelations.rows) {
      try {
        await pool.query(`
          INSERT INTO __production_work (production_id, work_id, role, rank)
          VALUES ($1, $2, 'primary', 1)
          ON CONFLICT (production_id, work_id) DO NOTHING
        `, [relation.id, relation.work_id]);
        
        console.log(`✅ Migrated: Production ${relation.id} -> Work ${relation.work_id}`);
      } catch (error) {
        console.warn(`⚠️ Could not migrate production ${relation.id} -> work ${relation.work_id}:`, error.message);
      }
    }
    
    console.log('🎉 Migration completed successfully!');
    console.log('📝 Note: The work_id column in __production is kept for backward compatibility');
    
  } catch (error) {
    console.error('❌ Migration failed:', error);
    throw error;
  }
}

// Run migration if called directly
if (require.main === module) {
  createProductionWorksTable()
    .then(() => {
      console.log('🏁 Migration script completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Migration script failed:', error);
      process.exit(1);
    });
}

module.exports = { createProductionWorksTable };
