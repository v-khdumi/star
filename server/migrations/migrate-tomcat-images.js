/**
 * Script de migrare imagini din Tomcat în PostgreSQL
 * 
 * Migrează imaginile din /media/d/DATA/ de pe serverul Tomcat
 * în baza de date PostgreSQL REDACTED_v2
 */

const axios = require('axios');
const { Pool } = require('pg');
const fs = require('fs').promises;
const path = require('path');

// Configurare PostgreSQL
const pool = new Pool({
  host: '194.102.35.244',
  port: 5432,
  database: 'REDACTED_v2',
  user: 'REDACTED',
  password: 'REDACTED',
  ssl: false
});

// Configurare Tomcat
const TOMCAT_BASE_URL = 'http://194.102.35.244:8080';
const TOMCAT_AUTH = {
  username: 'tomcat-performing-arts',
  password: 'REDACTED'
};
const IMAGES_PATH = '/media/d/DATA/';

// Stats pentru raportare
const stats = {
  total: 0,
  success: 0,
  failed: 0,
  skipped: 0,
  errors: []
};

/**
 * Verifică dacă o imagine există deja în galerie
 */
async function imageExists(entityType, entityId, filename) {
  try {
    const result = await pool.query(
      `SELECT id FROM gallery_images 
       WHERE entity_type = $1 AND entity_id = $2 AND filename = $3`,
      [entityType, entityId, filename]
    );
    return result.rows.length > 0;
  } catch (error) {
    console.error(`❌ Eroare verificare imagine existentă: ${error.message}`);
    return false;
  }
}

/**
 * Descarcă o imagine din Tomcat
 */
async function downloadImage(imageUrl) {
  try {
    const response = await axios.get(imageUrl, {
      auth: TOMCAT_AUTH,
      responseType: 'arraybuffer',
      timeout: 30000
    });
    return response.data;
  } catch (error) {
    throw new Error(`Eroare descărcare: ${error.message}`);
  }
}

/**
 * Inserează o imagine în baza de date
 */
async function insertImage(entityType, entityId, filename, imageData, metadata = {}) {
  const client = await pool.connect();
  
  try {
    // Verifică dacă imaginea există deja
    if (await imageExists(entityType, entityId, filename)) {
      console.log(`⏭️  Imagine deja existentă: ${filename} pentru ${entityType}/${entityId}`);
      stats.skipped++;
      return null;
    }

    // Inserează imaginea
    const result = await client.query(
      `INSERT INTO gallery_images 
       (entity_type, entity_id, filename, url, title, description, display_order, is_main, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
       RETURNING id`,
      [
        entityType,
        entityId,
        filename,
        `${TOMCAT_BASE_URL}${IMAGES_PATH}${filename}`,
        metadata.title || filename,
        metadata.description || '',
        metadata.display_order || 0,
        metadata.is_main || false
      ]
    );

    stats.success++;
    return result.rows[0].id;
  } catch (error) {
    stats.failed++;
    stats.errors.push({
      filename,
      entityType,
      entityId,
      error: error.message
    });
    throw error;
  } finally {
    client.release();
  }
}

/**
 * Încarcă lista de fișiere din directorul Tomcat
 */
async function listTomcatImages() {
  try {
    // Încearcă să acceseze directorul prin Tomcat
    const response = await axios.get(`${TOMCAT_BASE_URL}${IMAGES_PATH}`, {
      auth: TOMCAT_AUTH,
      timeout: 30000
    });

    // Parse HTML pentru a extrage lista de fișiere
    const html = response.data;
    const fileRegex = /href="([^"]+\.(jpg|jpeg|png|gif|webp|tif|tiff))"/gi;
    const files = [];
    let match;

    while ((match = fileRegex.exec(html)) !== null) {
      files.push(match[1]);
    }

    return files;
  } catch (error) {
    console.error(`❌ Eroare listare fișiere Tomcat: ${error.message}`);
    return [];
  }
}

/**
 * Identifică tipul entității și ID-ul din numele fișierului
 * Presupunem că fișierele au pattern-uri ca:
 * - production_123_image.jpg
 * - person_456_photo.jpg
 * - work_789_cover.jpg
 * - institution_012_logo.jpg
 */
function parseFilename(filename) {
  // Pattern 1: entity_id_description.ext
  const pattern1 = /^(production|person|work|institution)_(\d+)_/i;
  const match1 = filename.match(pattern1);
  
  if (match1) {
    return {
      entityType: match1[1].toLowerCase(),
      entityId: parseInt(match1[2]),
      description: filename.replace(pattern1, '').replace(/\.\w+$/, '')
    };
  }

  // Pattern 2: id_description.ext (pentru images generice)
  const pattern2 = /^(\d+)_/;
  const match2 = filename.match(pattern2);
  
  if (match2) {
    return {
      entityType: null,
      entityId: parseInt(match2[1]),
      description: filename.replace(pattern2, '').replace(/\.\w+$/, '')
    };
  }

  return null;
}

/**
 * Încearcă să asocieze o imagine cu o entitate bazat pe nume sau ID
 */
async function findEntityForImage(filename, imageInfo) {
  const client = await pool.connect();
  
  try {
    // Dacă avem entityType și entityId din numele fișierului
    if (imageInfo && imageInfo.entityType && imageInfo.entityId) {
      const tableName = `__${imageInfo.entityType}`;
      const result = await client.query(
        `SELECT id FROM ${tableName} WHERE id = $1`,
        [imageInfo.entityId]
      );
      
      if (result.rows.length > 0) {
        return {
          entityType: imageInfo.entityType,
          entityId: imageInfo.entityId
        };
      }
    }

    // Încearcă să găsești în tabela production_images (dacă există)
    const prodImageResult = await client.query(
      `SELECT production_id 
       FROM production_images 
       WHERE image_url LIKE $1 
       LIMIT 1`,
      [`%${filename}%`]
    );

    if (prodImageResult.rows.length > 0) {
      return {
        entityType: 'production',
        entityId: prodImageResult.rows[0].production_id
      };
    }

    // Altfel, returnează null - imaginea nu poate fi asociată automat
    return null;
  } catch (error) {
    console.error(`⚠️  Eroare căutare entitate pentru ${filename}: ${error.message}`);
    return null;
  } finally {
    client.release();
  }
}

/**
 * Migrează toate imaginile
 */
async function migrateAllImages() {
  console.log('🚀 Începe migrarea imaginilor din Tomcat în PostgreSQL...\n');
  console.log(`📍 Sursă: ${TOMCAT_BASE_URL}${IMAGES_PATH}`);
  console.log(`📍 Destinație: PostgreSQL REDACTED_v2 @ 194.102.35.244:5432\n`);

  try {
    // 1. Testează conexiunea la PostgreSQL
    console.log('🔌 Testez conexiunea la PostgreSQL...');
    await pool.query('SELECT NOW()');
    console.log('✅ Conexiune PostgreSQL OK\n');

    // 2. Listează imaginile din Tomcat
    console.log('📂 Listez imaginile din Tomcat...');
    const images = await listTomcatImages();
    
    if (images.length === 0) {
      console.log('⚠️  Nu s-au găsit imagini în Tomcat.');
      console.log('💡 Verifică:\n');
      console.log('   1. URL-ul: ' + TOMCAT_BASE_URL + IMAGES_PATH);
      console.log('   2. Credențialele: ' + TOMCAT_AUTH.username);
      console.log('   3. Permisiunile de acces la director\n');
      return;
    }

    console.log(`✅ S-au găsit ${images.length} imagini\n`);
    stats.total = images.length;

    // 3. Procesează fiecare imagine
    console.log('🔄 Începe procesarea imaginilor...\n');

    for (let i = 0; i < images.length; i++) {
      const filename = images[i];
      console.log(`[${i + 1}/${images.length}] Procesez: ${filename}`);

      try {
        // Parse filename pentru a identifica entitatea
        const imageInfo = parseFilename(filename);
        
        // Caută entitatea asociată
        const entity = await findEntityForImage(filename, imageInfo);

        if (!entity) {
          console.log(`   ⚠️  Nu s-a putut asocia automat cu o entitate - skip`);
          stats.skipped++;
          continue;
        }

        // Inserează imaginea în galerie
        const imageId = await insertImage(
          entity.entityType,
          entity.entityId,
          filename,
          null, // Nu stocăm binary data, doar URL
          {
            title: imageInfo?.description || filename,
            description: `Migrat din Tomcat: ${filename}`,
            is_main: false
          }
        );

        if (imageId) {
          console.log(`   ✅ Inserată cu ID: ${imageId}`);
        }

      } catch (error) {
        console.error(`   ❌ Eroare: ${error.message}`);
      }

      // Pauză mică între imagini pentru a nu suprasolicita serverul
      if (i < images.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 100));
      }
    }

    // 4. Raport final
    console.log('\n' + '='.repeat(60));
    console.log('📊 RAPORT FINAL MIGRARE');
    console.log('='.repeat(60));
    console.log(`📁 Total imagini: ${stats.total}`);
    console.log(`✅ Migrate cu succes: ${stats.success}`);
    console.log(`⏭️  Skipped (existente): ${stats.skipped}`);
    console.log(`❌ Eșuate: ${stats.failed}`);
    
    if (stats.errors.length > 0) {
      console.log('\n❌ ERORI:');
      stats.errors.forEach((err, idx) => {
        console.log(`   ${idx + 1}. ${err.filename} (${err.entityType}/${err.entityId}): ${err.error}`);
      });
    }

    console.log('='.repeat(60) + '\n');

  } catch (error) {
    console.error('❌ Eroare fatală:', error.message);
    throw error;
  } finally {
    await pool.end();
  }
}

/**
 * Funcție auxiliară pentru migrare manuală
 * Permite specificarea explicită a asocierilor
 */
async function migrateSpecificImages(mappings) {
  /*
   * mappings = [
   *   { filename: 'image1.jpg', entityType: 'production', entityId: 123 },
   *   { filename: 'image2.jpg', entityType: 'person', entityId: 456 },
   *   ...
   * ]
   */
  console.log('🚀 Migrare manuală - ' + mappings.length + ' imagini\n');

  try {
    await pool.query('SELECT NOW()'); // Test conexiune

    for (const mapping of mappings) {
      const { filename, entityType, entityId, metadata } = mapping;
      
      try {
        console.log(`Migrez: ${filename} -> ${entityType}/${entityId}`);
        
        const imageId = await insertImage(
          entityType,
          entityId,
          filename,
          null,
          metadata || {}
        );

        if (imageId) {
          console.log(`✅ Succes - ID: ${imageId}`);
        }
      } catch (error) {
        console.error(`❌ Eroare: ${error.message}`);
      }
    }

  } finally {
    await pool.end();
  }
}

// Export funcții
module.exports = {
  migrateAllImages,
  migrateSpecificImages,
  insertImage,
  listTomcatImages,
  findEntityForImage
};

// Rulează migrarea dacă scriptul e apelat direct
if (require.main === module) {
  migrateAllImages()
    .then(() => {
      console.log('✅ Migrare finalizată!');
      process.exit(0);
    })
    .catch(error => {
      console.error('❌ Migrare eșuată:', error);
      process.exit(1);
    });
}
