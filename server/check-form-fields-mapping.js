// Check performing_arts database schema on Azure PostgreSQL
const { Client } = require('pg');
require('dotenv').config({ path: '../.env' });

const client = new Client({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || '5432'),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
});

async function checkFormFieldMapping() {
  try {
    await client.connect();
    console.log('✅ Connected to Azure PostgreSQL performing_arts database');

    // Check main tables that correspond to forms
    const formTables = {
      '__persons': 'PersonForm',
      '__works': 'WorkForm', 
      '__productions': 'ProductionForm',
      '__institutions': 'InstitutionForm'
    };

    console.log('\n🔍 FORM FIELD MAPPING ANALYSIS\n');
    console.log('=' .repeat(60));

    for (const [tableName, formName] of Object.entries(formTables)) {
      console.log(`\n📋 ${formName} ↔ ${tableName}`);
      console.log('-'.repeat(40));
      
      try {
        // Get table schema
        const schemaResult = await client.query(`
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

        if (schemaResult.rows.length === 0) {
          console.log(`  ❌ Table ${tableName} not found in database`);
          continue;
        }

        console.log(`  📊 Found ${schemaResult.rows.length} columns:`);
        
        schemaResult.rows.forEach((col, index) => {
          const nullable = col.is_nullable === 'YES' ? '(nullable)' : '(required)';
          const maxLen = col.character_maximum_length ? `[max:${col.character_maximum_length}]` : '';
          
          console.log(`    ${String(index + 1).padStart(2)}: ${col.column_name.padEnd(25)} ${col.data_type}${maxLen} ${nullable}`);
        });

        // Sample data check
        const countResult = await client.query(`SELECT COUNT(*) FROM ${tableName}`);
        console.log(`  📈 Total records: ${countResult.rows[0].count}`);

        // Get sample record to see actual data structure
        const sampleResult = await client.query(`SELECT * FROM ${tableName} LIMIT 1`);
        if (sampleResult.rows.length > 0) {
          const sampleRecord = sampleResult.rows[0];
          const nonNullFields = Object.entries(sampleRecord)
            .filter(([key, value]) => value !== null && value !== '')
            .map(([key, value]) => {
              if (typeof value === 'string' && value.length > 50) {
                return `${key}="${value.substring(0, 47)}..."`;
              }
              return `${key}="${value}"`;
            });
          
          if (nonNullFields.length > 0) {
            console.log(`  🔍 Sample non-null fields:`);
            nonNullFields.slice(0, 5).forEach(field => {
              console.log(`      ${field}`);
            });
            if (nonNullFields.length > 5) {
              console.log(`      ... and ${nonNullFields.length - 5} more fields`);
            }
          }
        }

      } catch (error) {
        console.log(`  ❌ Error checking ${tableName}: ${error.message}`);
      }
    }

    // Check for additional tables that might contain form data
    console.log('\n\n🗂️  ALL TABLES IN DATABASE:');
    console.log('=' .repeat(40));
    
    const allTablesResult = await client.query(`
      SELECT table_name, 
             (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = t.table_name AND table_schema = 'public') as column_count
      FROM information_schema.tables t
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);

    allTablesResult.rows.forEach(row => {
      const isMainTable = Object.keys(formTables).includes(row.table_name);
      const marker = isMainTable ? '📋' : '📄';
      console.log(`  ${marker} ${row.table_name.padEnd(30)} (${row.column_count} columns)`);
    });

  } catch (error) {
    console.error('❌ Database connection error:', error.message);
    console.error('Connection details:');
    console.error(`  Host: ${process.env.DB_HOST}`);
    console.error(`  Database: ${process.env.DB_NAME}`);
    console.error(`  User: ${process.env.DB_USER}`);
  } finally {
    await client.end();
  }
}

checkFormFieldMapping();
