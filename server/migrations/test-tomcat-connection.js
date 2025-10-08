/**
 * Script simplu de testare conexiune Tomcat și PostgreSQL
 */

const axios = require('axios');
const { Pool } = require('pg');

// Configurare Tomcat
const TOMCAT_BASE_URL = 'http://194.102.35.244:8080';
const TOMCAT_AUTH = {
  username: 'tomcat-performing-arts',
  password: 'REDACTED'
};
const IMAGES_PATH = '/media/d/DATA/';

// Configurare PostgreSQL
const pool = new Pool({
  host: '194.102.35.244',
  port: 5432,
  database: 'REDACTED_v2',
  user: 'REDACTED',
  password: 'REDACTED',
  ssl: false
});

async function testConnections() {
  console.log('🧪 Testare conexiuni...\n');

  // 1. Test PostgreSQL
  console.log('1️⃣ Testez PostgreSQL...');
  try {
    const result = await pool.query('SELECT NOW() as current_time, version()');
    console.log('✅ PostgreSQL OK!');
    console.log('   Timp server:', result.rows[0].current_time);
    console.log('   Versiune:', result.rows[0].version.split(' ')[0], result.rows[0].version.split(' ')[1]);
  } catch (error) {
    console.error('❌ PostgreSQL EȘUAT:', error.message);
    return;
  }

  console.log('\n');

  // 2. Test Tomcat - Root
  console.log('2️⃣ Testez Tomcat (root)...');
  try {
    const response = await axios.get(TOMCAT_BASE_URL, {
      auth: TOMCAT_AUTH,
      timeout: 10000
    });
    console.log('✅ Tomcat OK!');
    console.log('   Status:', response.status, response.statusText);
  } catch (error) {
    console.error('❌ Tomcat EȘUAT:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      console.error('   Auth required:', error.response.status === 401 ? 'DA' : 'NU');
    }
    return;
  }

  console.log('\n');

  // 3. Test acces la directorul de imagini
  console.log('3️⃣ Testez acces la /media/d/DATA/...');
  const fullUrl = `${TOMCAT_BASE_URL}${IMAGES_PATH}`;
  console.log('   URL complet:', fullUrl);
  
  try {
    const response = await axios.get(fullUrl, {
      auth: TOMCAT_AUTH,
      timeout: 10000
    });
    
    console.log('✅ Director accesibil!');
    console.log('   Status:', response.status);
    console.log('   Content-Type:', response.headers['content-type']);
    console.log('   Content-Length:', response.headers['content-length'], 'bytes');
    
    // Încearcă să parseze HTML-ul pentru fișiere
    const html = response.data;
    const fileRegex = /href="([^"]+\.(jpg|jpeg|png|gif|webp|tif|tiff))"/gi;
    const files = [];
    let match;
    
    while ((match = fileRegex.exec(html)) !== null) {
      files.push(match[1]);
    }
    
    console.log('\n   📸 Imagini găsite:', files.length);
    if (files.length > 0) {
      console.log('   Primele 5 imagini:');
      files.slice(0, 5).forEach((file, idx) => {
        console.log(`      ${idx + 1}. ${file}`);
      });
    }
    
  } catch (error) {
    console.error('❌ Director INACCESIBIL:', error.message);
    if (error.response) {
      console.error('   Status:', error.response.status);
      if (error.response.status === 404) {
        console.error('   💡 Directorul nu există sau calea este greșită');
      } else if (error.response.status === 403) {
        console.error('   💡 Nu ai permisiuni pentru acest director');
      }
    }
    return;
  }

  console.log('\n');

  // 4. Test structură tabel gallery_images
  console.log('4️⃣ Testez tabel gallery_images...');
  try {
    const result = await pool.query(`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'gallery_images'
      ORDER BY ordinal_position
    `);
    
    if (result.rows.length === 0) {
      console.error('❌ Tabelul gallery_images NU EXISTĂ!');
      console.log('\n💡 Trebuie să creezi tabelul mai întâi.');
      return;
    }
    
    console.log('✅ Tabel gallery_images există!');
    console.log('   Coloane:');
    result.rows.forEach(col => {
      console.log(`      - ${col.column_name} (${col.data_type}) ${col.is_nullable === 'NO' ? 'NOT NULL' : 'nullable'}`);
    });
    
    // Verifică dacă există deja imagini
    const countResult = await pool.query('SELECT COUNT(*) as count FROM gallery_images');
    console.log(`\n   📊 Imagini existente în galerie: ${countResult.rows[0].count}`);
    
  } catch (error) {
    console.error('❌ Eroare verificare tabel:', error.message);
    return;
  }

  console.log('\n' + '='.repeat(60));
  console.log('✅ Toate testele au trecut cu succes!');
  console.log('='.repeat(60));
  console.log('\n💡 Poți rula acum scriptul de migrare: node migrate-tomcat-images.js');
}

// Rulează testele
testConnections()
  .then(() => {
    console.log('\n✅ Test finalizat!');
    process.exit(0);
  })
  .catch(error => {
    console.error('\n❌ Test eșuat:', error.message);
    console.error(error.stack);
    process.exit(1);
  })
  .finally(() => {
    pool.end();
  });
