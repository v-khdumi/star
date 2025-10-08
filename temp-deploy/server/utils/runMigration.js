const pool = require('../config/database');
const fs = require('fs');
const path = require('path');

async function runBlogMigration() {
  try {
    console.log('🔄 Running blog tables migration...');
    
    const migrationPath = path.join(__dirname, '../migrations/002_create_blog_tables.sql');
    const migrationSQL = fs.readFileSync(migrationPath, 'utf8');
    
    await pool.query(migrationSQL);
    
    console.log('✅ Blog tables migration completed successfully!');
    
    // Verify tables were created
    const result = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name LIKE 'blog_%'
      ORDER BY table_name
    `);
    
    console.log('📊 Created blog tables:', result.rows.map(row => row.table_name));
    
  } catch (error) {
    console.error('❌ Error running blog migration:', error);
    console.error('Full error:', error.message);
  }
}

// Run if called directly
if (require.main === module) {
  runBlogMigration().then(() => {
    process.exit(0);
  }).catch((error) => {
    console.error('Migration failed:', error);
    process.exit(1);
  });
}

module.exports = { runBlogMigration };
