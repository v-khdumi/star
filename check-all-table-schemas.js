const { Pool } = require('pg');
require('dotenv').config({ path: require('path').join(__dirname, '.env') });

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
});

async function getAllTableColumns() {
  try {
    console.log('🔍 Checking all table schemas...\n');
    
    // Get all tables in the database
    const tablesQuery = `
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_type = 'BASE TABLE'
      ORDER BY table_name;
    `;
    
    const tablesResult = await pool.query(tablesQuery);
    const tables = tablesResult.rows.map(row => row.table_name);
    
    console.log(`📊 Found ${tables.length} tables in database\n`);
    
    // Get columns for each table
    for (const tableName of tables) {
      const columnsQuery = `
        SELECT 
          column_name,
          data_type,
          is_nullable,
          column_default,
          character_maximum_length
        FROM information_schema.columns 
        WHERE table_schema = 'public' 
        AND table_name = $1
        ORDER BY ordinal_position;
      `;
      
      const columnsResult = await pool.query(columnsQuery, [tableName]);
      const columns = columnsResult.rows;
      
      console.log(`📋 Table: ${tableName.toUpperCase()}`);
      console.log('=' + '='.repeat(tableName.length + 8));
      
      columns.forEach(col => {
        const nullable = col.is_nullable === 'YES' ? '(nullable)' : '(required)';
        const length = col.character_maximum_length ? `(${col.character_maximum_length})` : '';
        const defaultVal = col.column_default ? ` [default: ${col.column_default}]` : '';
        
        console.log(`  ${col.column_name.padEnd(25)} ${col.data_type}${length} ${nullable}${defaultVal}`);
      });
      
      console.log('');
    }
    
    // Focus on main form tables
    const mainTables = ['__persons', '__productions', '__works', '__institutions'];
    
    console.log('\n🎯 MAIN FORM TABLES ANALYSIS');
    console.log('============================\n');
    
    for (const tableName of mainTables) {
      if (tables.includes(tableName)) {
        console.log(`📋 ${tableName.toUpperCase()} - Fields that need AI mapping:`);
        
        const columnsQuery = `
          SELECT column_name, data_type, is_nullable
          FROM information_schema.columns 
          WHERE table_schema = 'public' 
          AND table_name = $1
          AND column_name NOT IN ('id', 'created_at', 'updated_at', 'created_by', 'updated_by', 'institution_id')
          ORDER BY ordinal_position;
        `;
        
        const columnsResult = await pool.query(columnsQuery, [tableName]);
        const columns = columnsResult.rows;
        
        columns.forEach(col => {
          const required = col.is_nullable === 'NO' ? ' (REQUIRED)' : '';
          console.log(`  ✓ ${col.column_name}${required}`);
        });
        
        console.log(`    Total mappable fields: ${columns.length}\n`);
      }
    }
    
  } catch (error) {
    console.error('❌ Error checking table schemas:', error);
  } finally {
    await pool.end();
  }
}

getAllTableColumns();
