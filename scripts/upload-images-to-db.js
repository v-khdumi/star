// Script pentru a incarca imaginile locale in PostgreSQL
const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const { Client } = require('pg');

const dbConfig = {
  host: '194.102.35.244',
  port: 5432,
  database: 'REDACTED_v2',
  user: 'REDACTED',
  password: 'REDACTED'
};

const imagesDir = path.join(__dirname, '..', 'migrated-images', 'all-images');

// Mapeaza extensii la MIME types
const MIME_TYPES = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.tif': 'image/tiff',
  '.tiff': 'image/tiff'
};

class ImageUploader {
  constructor() {
    this.client = null;
    this.stats = {
      total: 0,
      uploaded: 0,
      skipped: 0,
      errors: 0
    };
  }

  async connect() {
    console.log('🔌 Conectare la PostgreSQL...');
    this.client = new Client(dbConfig);
    await this.client.connect();
    console.log('✅ Conectat la REDACTED_v2\n');
  }

  async disconnect() {
    if (this.client) {
      await this.client.end();
      console.log('🔌 Deconectat de la PostgreSQL');
    }
  }

  // Genereaza hash MD5 pentru imagine
  calculateHash(buffer) {
    return crypto.createHash('md5').update(buffer).digest('hex');
  }

  // Genereaza UUID v4
  generateUUID() {
    return crypto.randomUUID();
  }

  // Verifica daca imaginea exista deja (pe baza hash-ului)
  async imageExists(hash) {
    const result = await this.client.query(
      'SELECT id FROM directus_files WHERE storage_hash = $1',
      [hash]
    );
    return result.rows.length > 0 ? result.rows[0].id : null;
  }

  // Incarca o imagine in directus_files
  async uploadImage(filePath, filename) {
    try {
      // Citeste fisierul
      const buffer = await fs.readFile(filePath);
      const fileSize = buffer.length;
      const hash = this.calculateHash(buffer);

      // Verifica daca exista deja
      const existingId = await this.imageExists(hash);
      if (existingId) {
        console.log(`  ⏭️  ${filename} - deja exista (ID: ${existingId})`);
        this.stats.skipped++;
        return existingId;
      }

      // Determina MIME type
      const ext = path.extname(filename).toLowerCase();
      const mimeType = MIME_TYPES[ext] || 'application/octet-stream';

      // Genereaza ID nou
      const fileId = this.generateUUID();
      const now = new Date().toISOString();

      // Insereaza in directus_files
      await this.client.query(`
        INSERT INTO directus_files (
          id, 
          storage, 
          filename_disk, 
          filename_download, 
          title,
          type,
          filesize,
          storage_hash,
          uploaded_on,
          modified_on
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      `, [
        fileId,
        'local',
        filename,
        filename,
        path.parse(filename).name, // titlu fara extensie
        mimeType,
        fileSize,
        hash,
        now,
        now
      ]);

      console.log(`  ✅ ${filename} - incarcat (${(fileSize / 1024).toFixed(2)} KB)`);
      this.stats.uploaded++;
      return fileId;

    } catch (error) {
      console.error(`  ❌ ${filename} - eroare: ${error.message}`);
      this.stats.errors++;
      return null;
    }
  }

  // Proceseaza toate imaginile
  async processAllImages() {
    console.log('📂 Citire imagini din:', imagesDir);
    console.log('');

    let files;
    try {
      files = await fs.readdir(imagesDir);
    } catch (error) {
      console.error('❌ Nu pot citi directorul:', error.message);
      return;
    }

    // Filtreaza doar imaginile
    const imageFiles = files.filter(file => {
      const ext = path.extname(file).toLowerCase();
      return MIME_TYPES.hasOwnProperty(ext);
    });

    this.stats.total = imageFiles.length;
    console.log(`📊 Gasit ${this.stats.total} imagini\n`);

    if (this.stats.total === 0) {
      console.log('⚠️  Nu exista imagini de procesat!');
      return;
    }

    console.log('🚀 Incepem incarcarea...\n');

    // Proceseaza fiecare imagine
    for (let i = 0; i < imageFiles.length; i++) {
      const filename = imageFiles[i];
      const filePath = path.join(imagesDir, filename);
      
      console.log(`[${i + 1}/${this.stats.total}] ${filename}`);
      await this.uploadImage(filePath, filename);
    }
  }

  // Afiseaza statistici finale
  printStats() {
    console.log('\n' + '='.repeat(60));
    console.log('📊 STATISTICI FINALE');
    console.log('='.repeat(60));
    console.log(`Total imagini procesate: ${this.stats.total}`);
    console.log(`✅ Incarcate cu succes:   ${this.stats.uploaded}`);
    console.log(`⏭️  Deja existente:       ${this.stats.skipped}`);
    console.log(`❌ Erori:                 ${this.stats.errors}`);
    console.log('='.repeat(60));
  }
}

// Functie principala
async function main() {
  const uploader = new ImageUploader();

  try {
    await uploader.connect();
    await uploader.processAllImages();
    uploader.printStats();
  } catch (error) {
    console.error('\n❌ EROARE FATALA:', error.message);
    console.error(error.stack);
  } finally {
    await uploader.disconnect();
  }
}

// Ruleaza scriptul
main();
