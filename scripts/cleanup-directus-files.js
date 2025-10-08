// Script pentru a sterge imaginile migrate gresit din directus_files
const { Client } = require('pg');

const dbConfig = {
  host: '194.102.35.244',
  port: 5432,
  database: 'REDACTED_v2',
  user: 'REDACTED',
  password: 'REDACTED'
};

async function cleanupDirectusFiles() {
  const client = new Client(dbConfig);
  
  try {
    console.log('🔌 Conectare la PostgreSQL...');
    await client.connect();
    console.log('✅ Conectat!\n');

    // Sterge toate fisierele care contin "_original" in nume
    // (acestea sunt din migrarea gresita)
    const result = await client.query(`
      DELETE FROM directus_files
      WHERE filename_download LIKE '%_original%'
      RETURNING id, filename_download
    `);

    console.log(`🗑️  Sterse ${result.rows.length} imagini din directus_files\n`);
    
    if (result.rows.length > 0) {
      console.log('Primele 10 fisiere sterse:');
      result.rows.slice(0, 10).forEach((row, idx) => {
        console.log(`  ${idx + 1}. ${row.filename_download} (ID: ${row.id})`);
      });
    }

  } catch (error) {
    console.error('❌ Eroare:', error.message);
  } finally {
    await client.end();
    console.log('\n🔌 Deconectat');
  }
}

cleanupDirectusFiles();
