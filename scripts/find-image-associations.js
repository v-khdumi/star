// Script pentru a gasi tabelele care contin hash-uri MD5 si asocieri cu entitati
const { Client } = require('pg');

const dbConfig = {
  host: '194.102.35.244',
  port: 5432,
  database: 'REDACTED_v2',
  user: 'REDACTED',
  password: 'REDACTED'
};

async function findImageAssociations() {
  const client = new Client(dbConfig);
  
  try {
    console.log('🔌 Conectare la PostgreSQL...');
    await client.connect();
    console.log('✅ Conectat la REDACTED_v2\n');

    // 1. Cauta toate tabelele
    console.log('=== 1. TOATE TABELELE ===');
    const tablesResult = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public' 
      ORDER BY table_name
    `);
    console.log(`Total tabele: ${tablesResult.rows.length}`);
    tablesResult.rows.forEach(row => {
      console.log(`  - ${row.table_name}`);
    });
    console.log('');

    // 2. Cauta coloane cu "hash" in nume
    console.log('=== 2. COLOANE CU "HASH" IN NUME ===');
    const hashColumnsResult = await client.query(`
      SELECT table_name, column_name, data_type, character_maximum_length
      FROM information_schema.columns 
      WHERE table_schema = 'public'
      AND (
        column_name LIKE '%hash%'
        OR column_name LIKE '%md5%'
      )
      ORDER BY table_name, column_name
    `);
    
    if (hashColumnsResult.rows.length > 0) {
      hashColumnsResult.rows.forEach(row => {
        console.log(`  - ${row.table_name}.${row.column_name} (${row.data_type})`);
      });
    } else {
      console.log('  (nicio coloana gasita)');
    }
    console.log('');

    // 3. Cauta coloane cu "image" in nume
    console.log('=== 3. COLOANE CU "IMAGE" IN NUME ===');
    const imageColumnsResult = await client.query(`
      SELECT table_name, column_name, data_type
      FROM information_schema.columns 
      WHERE table_schema = 'public'
      AND column_name LIKE '%image%'
      ORDER BY table_name, column_name
    `);
    
    if (imageColumnsResult.rows.length > 0) {
      imageColumnsResult.rows.forEach(row => {
        console.log(`  - ${row.table_name}.${row.column_name} (${row.data_type})`);
      });
    } else {
      console.log('  (nicio coloana gasita)');
    }
    console.log('');

    // 4. Verifica structura tabelelor de asociere existente
    const associationTables = [
      '__institution_image',
      '__person_image',
      '__production_image',
      '__work_image'
    ];

    for (const table of associationTables) {
      console.log(`=== 4. STRUCTURA ${table.toUpperCase()} ===`);
      try {
        const structureResult = await client.query(`
          SELECT column_name, data_type, character_maximum_length
          FROM information_schema.columns 
          WHERE table_name = '${table}'
          ORDER BY ordinal_position
        `);
        
        if (structureResult.rows.length > 0) {
          console.log('Coloane:');
          structureResult.rows.forEach(col => {
            console.log(`  - ${col.column_name} (${col.data_type}${col.character_maximum_length ? `(${col.character_maximum_length})` : ''})`);
          });

          // Afiseaza primele 5 exemple
          const sampleResult = await client.query(`SELECT * FROM ${table} LIMIT 5`);
          if (sampleResult.rows.length > 0) {
            console.log('\nPrimele 5 exemple:');
            sampleResult.rows.forEach((row, idx) => {
              console.log(`  ${idx + 1}. ${JSON.stringify(row)}`);
            });
          } else {
            console.log('\nTabelul este gol.');
          }
        } else {
          console.log(`Tabelul ${table} nu exista.`);
        }
        console.log('');
      } catch (err) {
        console.log(`⚠️  Tabelul ${table} nu exista sau nu poate fi accesat\n`);
      }
    }

    // 5. Cauta alte tabele care ar putea contine date despre imagini
    console.log('=== 5. TABELE CU "FILE", "MEDIA", "PHOTO" ===');
    const mediaTablesResult = await client.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      AND (
        table_name LIKE '%file%'
        OR table_name LIKE '%media%'
        OR table_name LIKE '%photo%'
        OR table_name LIKE '%picture%'
        OR table_name LIKE '%attachment%'
      )
      ORDER BY table_name
    `);
    
    if (mediaTablesResult.rows.length > 0) {
      for (const row of mediaTablesResult.rows) {
        console.log(`\n📁 ${row.table_name}`);
        
        // Afiseaza structura
        const structureResult = await client.query(`
          SELECT column_name, data_type
          FROM information_schema.columns 
          WHERE table_name = '${row.table_name}'
          ORDER BY ordinal_position
        `);
        
        console.log('  Coloane:', structureResult.rows.map(c => c.column_name).join(', '));
        
        // Afiseaza primele 2 randuri
        const sampleResult = await client.query(`SELECT * FROM ${row.table_name} LIMIT 2`);
        if (sampleResult.rows.length > 0) {
          console.log('  Exemplu:');
          sampleResult.rows.forEach((r, idx) => {
            console.log(`    ${idx + 1}. ${JSON.stringify(r)}`);
          });
        }
      }
    } else {
      console.log('  (niciun tabel gasit)');
    }
    console.log('');

    // 6. Cauta in institutions, persons, productions, works daca au campuri cu hash
    console.log('=== 6. VERIFICARE ENTITATI PRINCIPALE ===');
    const entities = ['institutions', 'persons', 'productions', 'works'];
    
    for (const entity of entities) {
      try {
        const columnsResult = await client.query(`
          SELECT column_name, data_type
          FROM information_schema.columns 
          WHERE table_name = '${entity}'
          AND (
            column_name LIKE '%hash%'
            OR column_name LIKE '%image%'
            OR column_name LIKE '%photo%'
            OR column_name LIKE '%file%'
          )
          ORDER BY column_name
        `);
        
        if (columnsResult.rows.length > 0) {
          console.log(`\n📊 ${entity}:`);
          columnsResult.rows.forEach(col => {
            console.log(`  - ${col.column_name} (${col.data_type})`);
          });
          
          // Afiseaza un exemplu
          const sampleResult = await client.query(`
            SELECT id, ${columnsResult.rows.map(c => c.column_name).join(', ')}
            FROM ${entity} 
            WHERE ${columnsResult.rows[0].column_name} IS NOT NULL
            LIMIT 3
          `);
          
          if (sampleResult.rows.length > 0) {
            console.log('  Exemple:');
            sampleResult.rows.forEach((row, idx) => {
              console.log(`    ${idx + 1}. ${JSON.stringify(row)}`);
            });
          }
        }
      } catch (err) {
        console.log(`\n⚠️  ${entity}: nu exista sau eroare`);
      }
    }

  } catch (error) {
    console.error('\n❌ EROARE:', error.message);
    console.error(error.stack);
  } finally {
    await client.end();
    console.log('\n🔌 Deconectat de la PostgreSQL');
  }
}

findImageAssociations();
