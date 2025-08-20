// Verify database schema and field mapping
const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
});

async function checkDatabaseSchema() {
  try {
    await client.connect();
    console.log('✅ Connected to performing_arts database');

    // Get all tables
    const tablesResult = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);

    console.log('\n📋 Tables in database:');
    tablesResult.rows.forEach(row => {
      console.log(`  - ${row.table_name}`);
    });

    // Check specific tables that correspond to forms
    const importantTables = ['__persons', '__works', '__productions', '__institutions', '__users'];
    
    for (const tableName of importantTables) {
      console.log(`\n🔍 Checking ${tableName} structure:`);
      
      try {
        const columnsResult = await client.query(`
          SELECT 
            column_name, 
            data_type, 
            is_nullable,
            column_default,
            character_maximum_length
          FROM information_schema.columns 
          WHERE table_schema = 'public' 
            AND table_name = $1
          ORDER BY ordinal_position
        `, [tableName]);

        if (columnsResult.rows.length === 0) {
          console.log(`  ❌ Table ${tableName} not found`);
          continue;
        }

        columnsResult.rows.forEach(col => {
          const nullable = col.is_nullable === 'YES' ? 'NULL' : 'NOT NULL';
          const maxLen = col.character_maximum_length ? `(${col.character_maximum_length})` : '';
          console.log(`  - ${col.column_name}: ${col.data_type}${maxLen} ${nullable}`);
        });

        // Sample data check
        const sampleResult = await client.query(`SELECT * FROM ${tableName} LIMIT 3`);
        console.log(`  📊 Sample data count: ${sampleResult.rows.length} records`);
        
        if (sampleResult.rows.length > 0) {
          console.log(`  🔑 Sample record fields: ${Object.keys(sampleResult.rows[0]).join(', ')}`);
        }

      } catch (error) {
        console.log(`  ❌ Error checking ${tableName}: ${error.message}`);
      }
    }

  } catch (error) {
    console.error('❌ Database connection error:', error);
  } finally {
    await client.end();
  }
}

checkDatabaseSchema();
