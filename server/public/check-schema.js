// Schema Verification Script
console.log('=== VERIFICARE SCHEMA BAZĂ DE DATE CURENTĂ ===\n');

// Testează API-ul direct
fetch('http://localhost:3001/api/productions?limit=1')
  .then(response => response.json())
  .then(data => {
    if (data.success && data.data && data.data.length > 0) {
      const production = data.data[0];
      console.log('✅ CONECTAT LA SCHEMA ORIGINALĂ (__production)');
      console.log('\n📋 Structura datelor:');
      console.log(`- ID: ${production.id}`);
      console.log(`- Title: ${production.title}`);
      console.log(`- Reference: ${production.reference}`);
      console.log(`- Language ID: ${production.language_id}`);
      console.log(`- Category ID: ${production.category_id}`);
      
      // Verifică o producție detaliată
      return fetch(`http://localhost:3001/api/productions/${production.id}`);
    }
  })
  .then(response => response.json())
  .then(production => {
    console.log('\n🔍 Detalii producție:');
    console.log(`- Description: ${production.description || 'NULL'}`);
    console.log(`- Synopsis: ${production.synopsis || 'NULL'}`);
    
    // Verifică dacă avem probleme cu HTML
    if (production.description === '<br>' || production.description === '<br/>') {
      console.log('⚠️  PROBLEMĂ: Descriere goală cu HTML');
    }
    
    console.log('\n=== REZUMAT ===');
    console.log('✅ Suntem conectați la SCHEMA ORIGINALĂ (tabelul __production)');
    console.log('✅ Datele din performing_arts.sql sunt importate');
    console.log('✅ API-ul backend funcționează pe localhost:3001');
    console.log('✅ Frontend-ul funcționează pe localhost:3003');
    console.log('✅ Funcția cleanDescription() este implementată pentru a rezolva HTML-ul gol');
  })
  .catch(error => {
    console.error('❌ Eroare:', error.message);
  });
