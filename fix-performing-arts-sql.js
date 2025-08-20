const fs = require('fs');
const path = require('path');

console.log('🔧 Repararea fișierului performing_arts.sql pentru Azure PostgreSQL...\n');

const sqlFilePath = path.join(__dirname, 'performing_arts.sql');
const outputFilePath = path.join(__dirname, 'performing_arts_fixed.sql');

try {
  // Citește fișierul original
  console.log('📖 Citesc fișierul original...');
  let sqlContent = fs.readFileSync(sqlFilePath, 'utf8');
  
  console.log(`📊 Mărimea originală: ${(sqlContent.length / 1024 / 1024).toFixed(2)} MB`);
  
  // Înlocuiește \N cu NULL
  console.log('🔄 Înlocuiesc \\N cu NULL...');
  
  // Înlocuiește \N care sunt VALUES separate cu virgulă sau paranteză
  sqlContent = sqlContent.replace(/\\\N/g, 'NULL');
  
  // Înlocuiește și alte variante posibile
  sqlContent = sqlContent.replace(/\\N\b/g, 'NULL');
  
  // Asigură-te că folosim schema public
  if (!sqlContent.includes('SET search_path = public')) {
    sqlContent = 'SET search_path = public;\n\n' + sqlContent;
  }
  
  // Scrie fișierul reparat
  console.log('💾 Salvez fișierul reparat...');
  fs.writeFileSync(outputFilePath, sqlContent);
  
  console.log(`✅ Fișierul reparat salvat ca: ${outputFilePath}`);
  console.log(`📊 Mărimea finală: ${(sqlContent.length / 1024 / 1024).toFixed(2)} MB`);
  console.log('\n🎯 Gata să import în !');
  
} catch (error) {
  console.error('❌ Eroare:', error.message);
}
