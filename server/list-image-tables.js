// Script pentru a lista toate tabelele cu imagini
console.log('🚀 Script started...');

const poolModule = require('./config/database');

async function listImageTables() {
  console.log('🔍 Function called...');
  let pool = null;
  
  try {
    console.log('🔍 Inițializare pool...');
    
    // Forțează inițializarea pool-ului
    pool = await poolModule.initializePool();
    console.log('✅ Pool inițializat!');
    
    console.log('🔍 Căutare tabele cu imagini...\n');
    
    const result = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'REDACTED' 
        AND table_name LIKE '%image%' 
      ORDER BY table_name
    `);
    
    console.log('📊 Tabele găsite:');
    result.rows.forEach(row => {
      console.log(`  - ${row.table_name}`);
    });
    
    console.log(`\n✅ Total: ${result.rows.length} tabele\n`);
    
    // Acum să verificăm structura pentru production_image
    console.log('🔍 Verificare structură __production_image:\n');
    
    const columns = await pool.query(`
      SELECT column_name, data_type, character_maximum_length
      FROM information_schema.columns
      WHERE table_schema = 'REDACTED'
        AND table_name = '__production_image'
      ORDER BY ordinal_position
    `);
    
    console.log('📋 Coloane în __production_image:');
    columns.rows.forEach(col => {
      console.log(`  - ${col.column_name}: ${col.data_type}${col.character_maximum_length ? `(${col.character_maximum_length})` : ''}`);
    });
    
    // Verifică datele pentru production 39623
    console.log('\n🔍 Verificare date pentru production_id = 39623:\n');
    
    const imageData = await pool.query(`
      SELECT * FROM __production_image 
      WHERE production_id = 39623
    `);
    
    console.log('📸 Imagini găsite:');
    imageData.rows.forEach((img, idx) => {
      console.log(`\n  Imagine ${idx + 1}:`);
      Object.keys(img).forEach(key => {
        let value = img[key];
        if (value && typeof value === 'object' && Buffer.isBuffer(value)) {
          value = `<Buffer ${value.length} bytes>`;
        }
        console.log(`    ${key}: ${value}`);
      });
    });
    
    if (pool) {
      await pool.end();
    }
    console.log('\n✅ Gata!');
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Eroare:', error.message);
    console.error(error.stack);
    if (pool) {
      try {
        await pool.end();
      } catch (e) {
        console.error('Eroare la închiderea pool-ului:', e.message);
      }
    }
    process.exit(1);
  }
}

console.log('📞 Calling function...');
listImageTables()
  .then(() => console.log('✅ Function completed'))
  .catch(err => {
    console.error('❌ Unhandled error:', err);
    process.exit(1);
  });
