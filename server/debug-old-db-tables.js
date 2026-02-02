/**
 * 🐛 DEBUG: Conectare la baza veche și listare tabele
 * Folosește SSH tunnel EXISTENT pentru a accesa baza REDACTED
 * 
 * IMPORTANT: Serverul trebuie să ruleze pentru ca tunnel-ul să fie activ!
 * Rulați: npm start (în alt terminal)
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const { Client } = require('pg');

async function debugOldDatabase() {
  console.log('🐛 DEBUG: Conectare la baza de date veche (REDACTED)...\n');
  
  let client = null;
  
  try {
    // 1. Verifică dacă tunnel-ul este activ
    console.log('🔍 Verificare SSH tunnel...');
    
    // Import database.js pentru a obține portul tunnel-ului
    const { getTunnelPort, isTunnelActive } = require('./config/database');
    
    if (!isTunnelActive()) {
      console.error('\n❌ EROARE: SSH tunnel-ul NU este activ!');
      console.error('   Pornește serverul mai întâi: npm start');
      process.exit(1);
    }
    
    const tunnelPort = getTunnelPort();
    console.log(`✅ SSH Tunnel găsit pe localhost:${tunnelPort}\n`);
    
    // 2. Conectare la baza veche prin tunnel
    console.log('🔌 Conectare la baza REDACTED...');
    client = new Client({
      host: 'localhost',
      port: tunnelPort,
      database: 'REDACTED',
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      ssl: false
    });
    
    await client.connect();
    console.log('✅ Conectat la REDACTED\n');
    
    // 3. Listează toate tabelele din schema public
    console.log('📊 Listare tabele din schema public:\n');
    const tablesResult = await client.query(`
      SELECT 
        table_name,
        (SELECT COUNT(*) FROM information_schema.columns 
         WHERE table_schema = 'public' AND table_name = t.table_name) as column_count
      FROM information_schema.tables t
      WHERE table_schema = 'public' 
        AND table_type = 'BASE TABLE'
      ORDER BY table_name
    `);
    
    console.log(`Total tabele găsite: ${tablesResult.rows.length}\n`);
    console.log('═══════════════════════════════════════════════════════════');
    
    // Afișează tabelele și numărul de rânduri
    for (const row of tablesResult.rows) {
      try {
        const countResult = await client.query(`SELECT COUNT(*) as count FROM "${row.table_name}"`);
        const rowCount = parseInt(countResult.rows[0].count);
        console.log(`  ${row.table_name.padEnd(40)} | ${row.column_count} coloane | ${rowCount.toLocaleString()} rânduri`);
      } catch (err) {
        console.log(`  ${row.table_name.padEnd(40)} | ${row.column_count} coloane | ERROR: ${err.message}`);
      }
    }
    
    console.log('═══════════════════════════════════════════════════════════\n');
    
    // 4. Căutăm specific tabelele pentru persoane, instituții, producții, opere
    console.log('🔍 Căutare tabele specifice pentru sincronizare:\n');
    
    const searchPatterns = ['person', 'institution', 'production', 'work'];
    const foundTables = {};
    
    for (const pattern of searchPatterns) {
      const matchingTables = tablesResult.rows.filter(r => 
        r.table_name.toLowerCase().includes(pattern)
      );
      
      if (matchingTables.length > 0) {
        console.log(`  ${pattern.toUpperCase()}:`);
        matchingTables.forEach(t => {
          console.log(`    ✓ ${t.table_name}`);
          if (!foundTables[pattern]) {
            foundTables[pattern] = t.table_name;
          }
        });
      } else {
        console.log(`  ${pattern.toUpperCase()}: ❌ NU GĂSIT`);
      }
    }
    
    console.log('\n═══════════════════════════════════════════════════════════\n');
    console.log('📝 Configurație recomandată pentru sincronizare:\n');
    console.log('const tables = {');
    if (foundTables.person) {
      console.log(`  persons: {`);
      console.log(`    oldTable: '${foundTables.person}',`);
      console.log(`    newTable: '__person',`);
      console.log(`    idField: 'id'`);
      console.log(`  },`);
    }
    if (foundTables.institution) {
      console.log(`  institutions: {`);
      console.log(`    oldTable: '${foundTables.institution}',`);
      console.log(`    newTable: '__institution',`);
      console.log(`    idField: 'id'`);
      console.log(`  },`);
    }
    if (foundTables.production) {
      console.log(`  productions: {`);
      console.log(`    oldTable: '${foundTables.production}',`);
      console.log(`    newTable: '__production',`);
      console.log(`    idField: 'id'`);
      console.log(`  },`);
    }
    if (foundTables.work) {
      console.log(`  works: {`);
      console.log(`    oldTable: '${foundTables.work}',`);
      console.log(`    newTable: '__work',`);
      console.log(`    idField: 'id'`);
      console.log(`  }`);
    }
    console.log('};\n');
      } catch (error) {
    console.error('❌ EROARE:', error.message);
    console.error('\nDetalii complete:', error);
  } finally {
    // Cleanup
    if (client) {
      try {
        await client.end();
        console.log('✅ Conexiune închisă');
      } catch (err) {
        console.error('⚠️ Eroare la închiderea conexiunii:', err.message);
      }
    }
    
    // NU închide tunnel-ul - este folosit de server!
    console.log('\n✅ Debug complet! Tunnel-ul rămâne activ pentru server.\n');
    
    process.exit(0);
  }
}

// Rulează debug-ul
debugOldDatabase();
