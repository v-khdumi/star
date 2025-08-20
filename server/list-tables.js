// List all tables in Azure PostgreSQL database
const pool = require('./config/database');

async function listTables() {
  const client = await pool.connect();
  
  try {
    console.log('🗄️  Listing all tables in Azure PostgreSQL database');
    console.log('================================================\n');

    // Get all tables
    const tablesResult = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `);

    if (tablesResult.rows.length === 0) {
      console.log('❌ No tables found in the database');
      return;
    }

    console.log(`📋 Found ${tablesResult.rows.length} tables:\n`);
    
    for (const table of tablesResult.rows) {
      console.log(`- ${table.table_name}`);
    }

    console.log('\n🔍 Getting column details for each table:\n');

    // Get columns for each table
    for (const table of tablesResult.rows) {
      const columnsResult = await client.query(`
        SELECT column_name, data_type, is_nullable, column_default
        FROM information_schema.columns 
        WHERE table_name = $1 AND table_schema = 'public'
        ORDER BY ordinal_position;
      `, [table.table_name]);

      console.log(`📊 Table: ${table.table_name} (${columnsResult.rows.length} columns)`);
      console.log('─'.repeat(50));
      
      for (const col of columnsResult.rows) {
        const nullable = col.is_nullable === 'YES' ? 'NULL' : 'NOT NULL';
        const defaultVal = col.column_default ? `DEFAULT: ${col.column_default}` : '';
        console.log(`  • ${col.column_name} (${col.data_type}) ${nullable} ${defaultVal}`);
      }
      console.log('');
    }

  } catch (error) {
    console.error('❌ Error listing tables:', error.message);
    console.error('Full error:', error);
  } finally {
    client.release();
  }
}

listTables()
  .then(() => {
    console.log('✅ Table listing complete');
    process.exit(0);
  })
  .catch(error => {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  });
