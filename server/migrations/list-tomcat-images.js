/**
 * Script pentru listarea imaginilor din Tomcat /media/d/DATA/
 * 
 * Accesează serverul Tomcat și listează toate imaginile disponibile
 */

const axios = require('axios');
const cheerio = require('cheerio');

// Configurare Tomcat
const TOMCAT_BASE_URL = 'http://194.102.35.244:8080';
const TOMCAT_AUTH = {
  username: 'tomcat-performing-arts',
  password: 'REDACTED'
};
const IMAGES_PATH = '/media/d/DATA/';

/**
 * Listează toate imaginile din directorul Tomcat
 */
async function listTomcatImages() {
  console.log('🔍 Accesez serverul Tomcat...\n');
  console.log(`📍 URL: ${TOMCAT_BASE_URL}${IMAGES_PATH}`);
  console.log(`👤 User: ${TOMCAT_AUTH.username}\n`);
  console.log('='.repeat(80) + '\n');

  try {
    // Testează conexiunea la root
    console.log('1️⃣ Testez conexiunea la Tomcat root...');
    try {
      const rootResponse = await axios.get(TOMCAT_BASE_URL, {
        auth: TOMCAT_AUTH,
        timeout: 10000
      });
      console.log('✅ Conexiune Tomcat OK (Status: ' + rootResponse.status + ')\n');
    } catch (error) {
      console.log('⚠️  Eroare la root, dar încerc să continui...');
      console.log('   ' + error.message + '\n');
    }

    // Accesează directorul cu imagini
    console.log('2️⃣ Accesez directorul /media/d/DATA/...');
    const response = await axios.get(`${TOMCAT_BASE_URL}${IMAGES_PATH}`, {
      auth: TOMCAT_AUTH,
      timeout: 30000,
      maxRedirects: 5
    });

    console.log('✅ Răspuns primit (Status: ' + response.status + ')');
    console.log('📦 Content-Type: ' + response.headers['content-type']);
    console.log('📏 Content-Length: ' + (response.headers['content-length'] || 'unknown') + ' bytes\n');

    // Parse HTML pentru a extrage lista de fișiere
    console.log('3️⃣ Parsez conținutul HTML...\n');
    
    const html = response.data;
    const $ = cheerio.load(html);
    const files = [];
    const folders = [];

    // Caută link-uri în pagină
    $('a').each((i, elem) => {
      const href = $(elem).attr('href');
      const text = $(elem).text().trim();
      
      if (!href || href === '../' || href === '..' || href === '/') {
        return; // Skip parent directory
      }

      // Verifică dacă e folder (se termină cu /)
      if (href.endsWith('/')) {
        folders.push({
          name: href.replace(/\/$/, ''),
          text: text
        });
      } else {
        // Verifică dacă e imagine
        const imageExtensions = /\.(jpg|jpeg|png|gif|webp|bmp|tif|tiff|svg)$/i;
        if (imageExtensions.test(href)) {
          files.push({
            name: href,
            text: text,
            url: `${TOMCAT_BASE_URL}${IMAGES_PATH}${href}`
          });
        }
      }
    });

    // Afișează rezultatele
    console.log('='.repeat(80));
    console.log('📊 REZULTATE');
    console.log('='.repeat(80) + '\n');

    if (folders.length > 0) {
      console.log('📁 FOLDERE GĂSITE: ' + folders.length);
      console.log('-'.repeat(80));
      folders.forEach((folder, idx) => {
        console.log(`   ${idx + 1}. ${folder.name}${folder.text !== folder.name ? ' (' + folder.text + ')' : ''}`);
      });
      console.log('\n');
    }

    if (files.length > 0) {
      console.log('🖼️  IMAGINI GĂSITE: ' + files.length);
      console.log('-'.repeat(80));
      files.forEach((file, idx) => {
        console.log(`   ${idx + 1}. ${file.name}`);
        console.log(`      URL: ${file.url}`);
      });
      console.log('\n');

      // Statistici pe extensii
      const extensions = {};
      files.forEach(file => {
        const ext = file.name.split('.').pop().toLowerCase();
        extensions[ext] = (extensions[ext] || 0) + 1;
      });

      console.log('📈 STATISTICI PE EXTENSII:');
      console.log('-'.repeat(80));
      Object.entries(extensions).forEach(([ext, count]) => {
        console.log(`   .${ext}: ${count} fișiere`);
      });
      console.log('\n');

    } else {
      console.log('⚠️  NU S-AU GĂSIT IMAGINI\n');
      
      // Afișează primele 500 caractere din HTML pentru debug
      console.log('🔍 PRIMELE 500 CARACTERE DIN HTML:');
      console.log('-'.repeat(80));
      console.log(html.substring(0, 500));
      console.log('\n');
    }

    console.log('='.repeat(80));
    
    return { files, folders };

  } catch (error) {
    console.error('\n❌ EROARE:\n');
    
    if (error.response) {
      console.error('📛 Status HTTP:', error.response.status);
      console.error('📛 Status Text:', error.response.statusText);
      console.error('📛 Headers:', JSON.stringify(error.response.headers, null, 2));
      
      if (error.response.status === 401) {
        console.error('\n⚠️  Autentificare eșuată! Verifică username și password.');
      } else if (error.response.status === 403) {
        console.error('\n⚠️  Acces interzis! Verifică permisiunile utilizatorului.');
      } else if (error.response.status === 404) {
        console.error('\n⚠️  Directorul nu a fost găsit! Verifică path-ul: ' + IMAGES_PATH);
      }
    } else if (error.request) {
      console.error('📛 Request făcut dar fără răspuns');
      console.error('📛 Error:', error.message);
      console.error('\n⚠️  Verifică:\n');
      console.error('   1. Serverul Tomcat rulează la ' + TOMCAT_BASE_URL);
      console.error('   2. Firewall-ul permite conexiuni');
      console.error('   3. Network connectivity');
    } else {
      console.error('📛 Error:', error.message);
    }
    
    throw error;
  }
}

/**
 * Verifică dacă cheerio este instalat
 */
async function checkDependencies() {
  try {
    require.resolve('cheerio');
    return true;
  } catch (e) {
    console.log('⚠️  Modulul "cheerio" nu este instalat.');
    console.log('📦 Instalează cu: npm install cheerio\n');
    return false;
  }
}

// Rulează scriptul
if (require.main === module) {
  (async () => {
    try {
      // Verifică dependențele
      const hasCheerio = await checkDependencies();
      if (!hasCheerio) {
        console.log('💡 Scriptul va încerca să parseze HTML fără cheerio...\n');
      }

      // Rulează listarea
      await listTomcatImages();
      
      console.log('✅ Script finalizat cu succes!\n');
      process.exit(0);
    } catch (error) {
      console.error('\n❌ Script eșuat!\n');
      process.exit(1);
    }
  })();
}

module.exports = { listTomcatImages };
