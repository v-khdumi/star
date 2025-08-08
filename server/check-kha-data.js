const { Pool } = require('pg');

// Configurația bazei de date KHA din .env
const pool = new Pool({
  user: 'aadmin',
  host: 'kha.postgres.database.azure.com',
  database: 'performing_arts',
  password: 'Parolamea123@',
  port: 5432,
  ssl: {
    rejectUnauthorized: false
  }
});

async function checkKhaDatabase() {
  console.log('🔍 Verificând structura bazei de date KHA...\n');
  
  try {
    console.log('🔗 Încercare de conectare la baza de date...');
    // Test conexiune
    const client = await pool.connect();
    console.log('✅ Conexiune reușită la baza de date KHA!');
    
    // Verifică tabelele disponibile
    const tablesQuery = `
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name;
    `;
    
    const tablesResult = await client.query(tablesQuery);
    console.log('\n📋 Tabele disponibile:');
    tablesResult.rows.forEach(row => {
      console.log(`  - ${row.table_name}`);
    });
    
    // Verifică structura pentru fiecare tabel principal
    const mainTables = ['persons', 'institutions', 'productions', 'works'];
    
    for (const tableName of mainTables) {
      console.log(`\n🔍 Structura tabelului ${tableName}:`);
      
      // Verifică dacă tabelul există
      const tableExists = tablesResult.rows.some(row => row.table_name === tableName);
      
      if (tableExists) {
        // Structura coloanelor
        const columnsQuery = `
          SELECT column_name, data_type, is_nullable, column_default
          FROM information_schema.columns 
          WHERE table_name = $1 
          ORDER BY ordinal_position;
        `;
        
        const columnsResult = await client.query(columnsQuery, [tableName]);
        console.log('  Coloane:');
        columnsResult.rows.forEach(col => {
          console.log(`    - ${col.column_name} (${col.data_type}) ${col.is_nullable === 'NO' ? 'NOT NULL' : 'NULL'}`);
        });
        
        // Numărul de înregistrări
        const countQuery = `SELECT COUNT(*) as total FROM ${tableName}`;
        const countResult = await client.query(countQuery);
        console.log(`  📊 Total înregistrări: ${countResult.rows[0].total}`);
        
        // Exemple de date (primele 3 înregistrări)
        const sampleQuery = `SELECT * FROM ${tableName} LIMIT 3`;
        const sampleResult = await client.query(sampleQuery);
        
        if (sampleResult.rows.length > 0) {
          console.log('  📝 Exemple de date:');
          sampleResult.rows.forEach((row, index) => {
            console.log(`    ${index + 1}. ID: ${row.id || 'N/A'}, Nume: ${row.name || row.first_name || row.title || 'N/A'}`);
          });
        }
      } else {
        console.log(`  ❌ Tabelul ${tableName} nu există`);
      }
    }
    
    // Verifică tabelele de legătură/relații
    console.log('\n🔗 Verificând tabelele de relații...');
    const relationTables = tablesResult.rows
      .map(row => row.table_name)
      .filter(name => name.includes('_') || name.includes('relation') || name.includes('link'));
    
    relationTables.forEach(tableName => {
      console.log(`  - ${tableName}`);
    });
    
    client.release();
    
  } catch (error) {
    console.error('❌ Eroare la verificarea bazei de date:', error.message);
    console.error('Stack trace:', error.stack);
  } finally {
    await pool.end();
  }
}

// Rulează verificarea
checkKhaDatabase();
