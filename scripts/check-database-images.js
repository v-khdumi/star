// Script pentru a verifica cum sunt stocate imaginile in baza de date
const { Client } = require('pg');

const dbConfig = {
  host: '194.102.35.244',
  port: 5432,
  database: 'REDACTED_v2',
  user: 'REDACTED',
  password: 'REDACTED'
};

async function checkDatabaseImages() {
  const client = new Client(dbConfig);
  
  try {
    console.log('🔌 Conectare la PostgreSQL...');
    await client.connect();
    console.log('✅ Conectat!\n');

    // 1. Verifica structura tabelelor de imagini
    console.log('=== 1. TABELE CU "IMAGE" IN NUME ===');
    const tablesRes = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name LIKE '%image%'
      ORDER BY table_name
    `);
    
    tablesRes.rows.forEach(row => {
      console.log(`  - ${row.table_name}`);
    });
    console.log('');

    // 2. Verifica continutul tabelelor de asociere
    const imageTables = [
      '__institution_image',
      '__person_image', 
      '__production_image',
      '__work_image'
    ];

    for (const table of imageTables) {
      console.log(`=== 2. CONTINUT ${table.toUpperCase()} ===`);
      try {
        // Afiseaza structura tabelului
        const structureRes = await client.query(`
          SELECT column_name, data_type 
          FROM information_schema.columns 
          WHERE table_name = '${table}'
          ORDER BY ordinal_position
        `);
        
        console.log('Coloane:');
        structureRes.rows.forEach(col => {
          console.log(`  - ${col.column_name} (${col.data_type})`);
        });

        // Numara inregistrarile
        const countRes = await client.query(`SELECT COUNT(*) as count FROM ${table}`);
        console.log(`Total inregistrari: ${countRes.rows[0].count}`);

        // Afiseaza primele 5 exemple
        const sampleRes = await client.query(`SELECT * FROM ${table} LIMIT 5`);
        if (sampleRes.rows.length > 0) {
          console.log('Primele 5 exemple:');
          sampleRes.rows.forEach((row, idx) => {
            console.log(`  ${idx + 1}. ${JSON.stringify(row)}`);
          });
        }
        console.log('');
      } catch (err) {
        console.log(`⚠️  Tabelul ${table} nu exista sau nu poate fi accesat`);
        console.log('');
      }
    }

    // 3. Verifica tabelul directus_files
    console.log('=== 3. DIRECTUS_FILES ===');
    try {
      const filesCountRes = await client.query('SELECT COUNT(*) as count FROM directus_files');
      console.log(`Total fisiere in directus_files: ${filesCountRes.rows[0].count}`);

      if (filesCountRes.rows[0].count > 0) {
        const filesSampleRes = await client.query(`
          SELECT id, filename_download, title, storage, type
          FROM directus_files 
          LIMIT 5
        `);
        console.log('Primele 5 fisiere:');
        filesSampleRes.rows.forEach((row, idx) => {
          console.log(`  ${idx + 1}. ${row.filename_download} (storage: ${row.storage})`);
        });
      }
      console.log('');
    } catch (err) {
      console.log('⚠️  Tabelul directus_files nu exista sau nu poate fi accesat\n');
    }

    // 4. Cauta alte tabele care ar putea contine referinte la imagini
    console.log('=== 4. ALTE TABELE POSIBILE ===');
    const searchRes = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      AND (
        table_name LIKE '%file%' 
        OR table_name LIKE '%media%'
        OR table_name LIKE '%photo%'
        OR table_name LIKE '%picture%'
      )
      ORDER BY table_name
    `);
    
    if (searchRes.rows.length > 0) {
      searchRes.rows.forEach(row => {
        console.log(`  - ${row.table_name}`);
      });
    } else {
      console.log('  (niciun tabel gasit)');
    }
    console.log('');

    // 5. Verifica coloane care ar putea contine hash-uri
    console.log('=== 5. COLOANE CU "HASH" / "UUID" IN NUME ===');
    const hashColumnsRes = await client.query(`
      SELECT table_name, column_name, data_type
      FROM information_schema.columns 
      WHERE table_schema = 'public'
      AND (
        column_name LIKE '%hash%'
        OR column_name LIKE '%uuid%'
        OR column_name LIKE '%guid%'
      )
      ORDER BY table_name, column_name
    `);
    
    if (hashColumnsRes.rows.length > 0) {
      hashColumnsRes.rows.forEach(row => {
        console.log(`  - ${row.table_name}.${row.column_name} (${row.data_type})`);
      });
    } else {
      console.log('  (nicio coloana gasita)');
    }

  } catch (error) {
    console.error('❌ Eroare:', error.message);
  } finally {
    await client.end();
    console.log('\n🔌 Deconectat de la PostgreSQL');
  }
}

checkDatabaseImages();
