// @ts-nocheck
// @ts-ignore
/* eslint-disable */
// 🔥🔥🔥 v9.0 - FORCE RELOAD WITH MODULE METADATA 🔥🔥🔥
const GENERAL_VERSION = 'v9.0-' + Date.now();
console.log('═'.repeat(80));
console.log('🔥🔥🔥 GENERAL.JS', GENERAL_VERSION, 'MODULE LOADED! 🔥🔥🔥');
console.log('🕐 Timestamp:', new Date().toISOString());
console.log('📁 __filename:', __filename);
console.log('📂 __dirname:', __dirname);
console.log('✅ THIS MESSAGE PROVES THE NEW CODE IS EXECUTING!');
console.log('═'.repeat(80));

const express = require('express');
const pool = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const { authenticateToken, requireeditor } = require('../middleware/auth');
const ProductionService = require('../services/productionService');
const PersonService = require('../services/personService');
const WorkService = require('../services/workService');
const InstitutionService = require('../services/institutionService');
const path = require('path');
const fs = require('fs');
// const sharp = require('sharp'); // Available if needed for image processing

const router = express.Router();

// ============= DIACRITICS NORMALIZATION HELPER =============
// Helper function to normalize Romanian diacritics for search
// This is a fallback if PostgreSQL unaccent extension is not available
function normalizeRomanianText(text) {
  if (!text) return '';
  return text
    .toLowerCase()
    .replace(/ă/g, 'a')
    .replace(/â/g, 'a')
    .replace(/î/g, 'i')
    .replace(/ș/g, 's')
    .replace(/ț/g, 't')
    .replace(/ş/g, 's')  // old cedilla form
    .replace(/ţ/g, 't'); // old cedilla form
}

// Check if PostgreSQL unaccent extension is available
let unaccentAvailable = null;
async function checkUnaccentAvailability() {
  if (unaccentAvailable !== null) return unaccentAvailable;
  
  try {
    await pool.query("SELECT unaccent('test')");
    unaccentAvailable = true;
    console.log('✅ PostgreSQL unaccent extension is available');
  } catch (error) {
    unaccentAvailable = false;
    console.warn('⚠️ PostgreSQL unaccent extension not available, using fallback normalization');
    console.warn('   To enable it, run: CREATE EXTENSION IF NOT EXISTS unaccent;');
  }
  
  return unaccentAvailable;
}

console.log('🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥');
console.log('🔥 general.js v7.0 LOADED AT:', new Date().toISOString());
console.log('🔥 CRITICAL FIX: /productions/:id route is NOW AT LINE 710');
console.log('🔥 ROUTE ORDER: 1) /productions/:id  2) /productions (general)');
console.log('🔥 TIMESTAMP FOR CACHE BUSTING:', Date.now());
console.log('🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥🔥');

// ============= FILE SERVING ENDPOINT =============

// Serve files from directus_files table
router.get('/files/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('📁 Serving file:', id);
    
    // Query the file from directus_files
    const result = await pool.query(`
      SELECT data, type, filename_download, filesize
      FROM directus_files
      WHERE id = $1
    `, [id]);
    
    if (result.rows.length === 0) {
      console.log('❌ File not found:', id);
      return res.status(404).json({ error: 'File not found' });
    }
    
    const file = result.rows[0];
    
    // Check if file has data
    if (!file.data || file.data.length === 0) {
      console.log('❌ File has no binary data:', id);
      return res.status(404).json({ error: 'File has no data' });
    }
    
    // Set appropriate headers
    const mimeType = file.type || 'application/octet-stream';
    const filename = file.filename_download || `file-${id}`;
    
    res.setHeader('Content-Type', mimeType);
    res.setHeader('Content-Length', file.filesize || file.data.length);
    res.setHeader('Cache-Control', 'public, max-age=31536000'); // Cache for 1 year
    
    console.log(`✅ Serving file ${id}: ${filename} (${mimeType}, ${file.data.length} bytes)`);
    
    // Send the binary data
    res.send(file.data);
    
  } catch (error) {
    console.error('❌ Error serving file:', error);
    res.status(500).json({ error: 'Failed to serve file' });
  }
});

// ============= AI STATUS PUBLIC ENDPOINT =============

// Public endpoint to check AI availability - no authentication required
router.get('/ai/status', async (req, res) => {
  try {
    console.log('🤖 Public AI status check requested');
    
    // Get current AI settings from database
    let settingsResult;
    try {
      settingsResult = await pool.query('SELECT * FROM ai_settings ORDER BY id DESC LIMIT 1');
    } catch (dbError) {
      console.log('⚠️ AI settings table not found, returning default enabled status');
      // If table doesn't exist, return default enabled status
      return res.json({
        success: true,
        data: {
          enabled: true,
          chatEnabled: true,
          pageEnabled: true,
          searchEnabled: true
        }
      });
    }
    
    if (settingsResult.rows.length === 0) {
      console.log('⚠️ No AI settings found, returning default enabled status');
      // No settings found, return default enabled status
      return res.json({
        success: true,
        data: {
          enabled: true,
          chatEnabled: true,
          pageEnabled: true,
          searchEnabled: true
        }
      });
    }
    
    const settings = settingsResult.rows[0];
    
    console.log('🤖 AI status response:', {
      enabled: settings.enabled,
      chatEnabled: settings.chat_enabled,
      pageEnabled: settings.page_enabled,
      searchEnabled: settings.search_enabled
    });
    
    res.json({
      success: true,
      data: {
        enabled: settings.enabled,
        chatEnabled: settings.chat_enabled,
        pageEnabled: settings.page_enabled,
        searchEnabled: settings.search_enabled
      }
    });
  } catch (error) {
    console.error('❌ Error getting public AI status:', error);
    // Return default enabled status on error to avoid breaking the UI
    res.json({
      success: true,
      data: {
        enabled: true,
        chatEnabled: true,
        pageEnabled: true,
        searchEnabled: true
      }
    });
  }
});

// Optional authentication middleware for filtering
const optionalAuth = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (token) {
    // Try to authenticate, but don't fail if token is invalid
    try {
      const jwt = require('jsonwebtoken');
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = decoded;
    } catch (err) {
      // Token invalid, continue without user
      req.user = null;
    }
  }
  next();
};

// ============= IMAGE SERVING ENDPOINT =============

// Serve images by ID from directus_files (database) or fallback to filesystem
router.get('/files/:imageId', async (req, res) => {
  try {
    const { imageId } = req.params;
    console.log('🖼️ Serving image from DB or filesystem:', imageId);

    // First, try to get image from database (directus_files)
    const dbQuery = `
      SELECT 
        id,
        filename_download,
        type as mime_type,
        filesize,
        data
      FROM directus_files 
      WHERE id::text = $1
      LIMIT 1
    `;
      const dbResult = await pool.query(dbQuery, [imageId]);
    
    if (dbResult.rows.length > 0) {
      const file = dbResult.rows[0];
      
      console.log(`🔍 Image found in DB: ${file.filename_download}`);
      console.log(`   - Type: ${file.mime_type}`);
      console.log(`   - Filesize: ${file.filesize}`);
      console.log(`   - Data is null: ${file.data === null}`);
      console.log(`   - Data length: ${file.data ? file.data.length : 0}`);
        // Check if we have binary data
      if (file.data && file.data.length > 0) {
        console.log(`✅ Serving image from database: ${file.filename_download} (${file.data.length} bytes)`);
        
        // Ensure we have the correct mime type for TIF files
        let mimeType = file.mime_type || 'image/jpeg';
        if (file.filename_download && file.filename_download.toLowerCase().endsWith('.tif')) {
          mimeType = 'image/tiff';
        }
        
        // TIFF images cannot be displayed in browsers directly
        // Try to find a JPG version instead
        if (mimeType === 'image/tiff' || file.filename_download.toLowerCase().match(/\.tiff?$/)) {
          console.log(`⚠️ TIFF image detected: ${file.filename_download}`);
          console.log(`🔄 Attempting to find JPG version...`);
          
          // Try to find a JPG version with similar name
          const baseFilename = file.filename_download.replace(/\.(tif|tiff)$/i, '');
          const jpgQuery = `
            SELECT id, filename_download, type as mime_type, filesize, data
            FROM directus_files
            WHERE (filename_download ILIKE $1 OR filename_download ILIKE $2)
              AND type LIKE 'image/%'
              AND type NOT LIKE '%tiff%'
              AND data IS NOT NULL
            ORDER BY filesize DESC
            LIMIT 1
          `;
          
          const jpgResult = await pool.query(jpgQuery, [`${baseFilename}.jpg`, `${baseFilename}.jpeg`]);
          
          if (jpgResult.rows.length > 0) {
            const jpgFile = jpgResult.rows[0];
            console.log(`✅ Found JPG version: ${jpgFile.filename_download}`);
            
            res.set({
              'Content-Type': jpgFile.mime_type || 'image/jpeg',
              'Content-Length': jpgFile.data.length,
              'Cache-Control': 'public, max-age=31536000',
              'ETag': jpgFile.id,
              'Content-Disposition': `inline; filename="${jpgFile.filename_download}"`
            });
            
            return res.send(jpgFile.data);
          }
          
          // If no JPG version found, return error
          console.log(`❌ No JPG version found for TIFF: ${file.filename_download}`);
          return res.status(415).json({ 
            error: 'TIFF images not supported', 
            message: 'Browser cannot display TIFF images. Please upload JPG/PNG version.',
            filename: file.filename_download
          });
        }
        
        // Set appropriate headers
        res.set({
          'Content-Type': mimeType,
          'Content-Length': file.data.length,
          'Cache-Control': 'public, max-age=31536000', // Cache for 1 year
          'ETag': imageId,
          'Content-Disposition': `inline; filename="${file.filename_download}"`
        });
        
        return res.send(file.data);
      } else {
        console.log(`⚠️ Image found in DB but no binary data for: ${imageId} (${file.filename_download})`);
        console.log(`   - This image needs to be re-imported with binary data`);
        // Image exists in DB but has no binary data - serve placeholder immediately
        const placeholderPath = path.join(__dirname, '../../public/images/profile-placeholder.jpg');
        if (fs.existsSync(placeholderPath)) {
          console.log('📷 Serving placeholder image for missing binary data');
          return res.sendFile(placeholderPath);
        }
      }
    } else {
      console.log(`❌ Image ID not found in database: ${imageId}`);
    }

    // Fallback: Try to find the image file in uploads directory (legacy support)
    console.log('🔍 Trying fallback to filesystem for:', imageId);
    const extensions = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'tif', 'tiff'];
    const uploadsDir = path.join(__dirname, '../../uploads');
    
    // Ensure uploads directory exists
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
      console.log('📁 Created uploads directory');
    }

    // Try to find the image file with different extensions
    let imagePath = null;
    for (const ext of extensions) {
      const testPath = path.join(uploadsDir, `${imageId}.${ext}`);
      if (fs.existsSync(testPath)) {
        imagePath = testPath;
        break;
      }
    }

    // If image found in filesystem, serve it
    if (imagePath) {
      console.log('✅ Serving image from filesystem:', imagePath);
      
      // Set appropriate content type based on extension
      const ext = path.extname(imagePath).toLowerCase();
      const mimeTypes = {
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.gif': 'image/gif',
        '.webp': 'image/webp',
        '.tif': 'image/tiff',
        '.tiff': 'image/tiff'
      };
      
      const contentType = mimeTypes[ext] || 'image/jpeg';
      
      // Set caching headers
      res.set({
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=31536000', // Cache for 1 year
        'ETag': imageId
      });
      
      return res.sendFile(imagePath);
    }

    // If image not found anywhere, serve a placeholder
    console.log('⚠️ Image not found in DB or filesystem, serving placeholder for:', imageId);
    
    // Return placeholder image path
    const placeholderPath = path.join(__dirname, '../public/images/profile-placeholder.jpg');
    
    if (fs.existsSync(placeholderPath)) {
      return res.sendFile(placeholderPath);
    } else {
      // If no placeholder exists, return a 1x1 transparent pixel
      const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==', 'base64');
      res.set({
        'Content-Type': 'image/png',
        'Content-Length': pixel.length,
        'Cache-Control': 'public, max-age=86400' // Cache for 1 day
      });
      return res.send(pixel);
    }
  } catch (error) {
    console.error('❌ Error serving image from DB/filesystem:', error);
    res.status(500).json({ error: 'Failed to serve image' });
  }
});

// Serve images by hash ID
router.get('/images/:imageId', async (req, res) => {
  try {
    const { imageId } = req.params;
    console.log('🖼️ Serving image:', imageId);

    // Validate imageId format (should be 32-character hash)
    if (!/^[a-f0-9]{32}$/i.test(imageId)) {
      console.log('❌ Invalid image ID format:', imageId);
      return res.status(400).json({ error: 'Invalid image ID format' });
    }

    // Define possible image extensions
    const extensions = ['jpg', 'jpeg', 'png', 'gif', 'webp'];
    const uploadsDir = path.join(__dirname, '../../uploads');
    
    // Ensure uploads directory exists
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
      console.log('📁 Created uploads directory');
    }

    // Try to find the image file with different extensions
    let imagePath = null;
    for (const ext of extensions) {
      const testPath = path.join(uploadsDir, `${imageId}.${ext}`);
      if (fs.existsSync(testPath)) {
        imagePath = testPath;
        break;
      }
    }

    // If image not found, serve a placeholder
    if (!imagePath) {
      console.log('⚠️ Image not found, serving placeholder for:', imageId);
      
      // Return placeholder image path
      const placeholderPath = path.join(__dirname, '../public/images/profile-placeholder.jpg');
      
      if (fs.existsSync(placeholderPath)) {
        return res.sendFile(placeholderPath);
      } else {
        // If no placeholder exists, return a 1x1 transparent pixel
        const pixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==', 'base64');
        res.set({
          'Content-Type': 'image/png',
          'Content-Length': pixel.length,
          'Cache-Control': 'public, max-age=86400' // Cache for 1 day
        });
        return res.send(pixel);
      }
    }

    // Serve the found image
    console.log('✅ Serving image from:', imagePath);
    
    // Set appropriate content type based on extension
    const ext = path.extname(imagePath).toLowerCase();
    const mimeTypes = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.webp': 'image/webp'
    };
    
    const contentType = mimeTypes[ext] || 'image/jpeg';
    
    // Set caching headers
    res.set({
      'Content-Type': contentType,
      'Cache-Control': 'public, max-age=31536000', // Cache for 1 year
      'ETag': imageId
    });
    
    res.sendFile(imagePath);
    
  } catch (error) {
    console.error('❌ Error serving image:', error);
    res.status(500).json({ error: 'Failed to serve image' });
  }
});

// ============= HELPER FUNCTION FOR IMAGE FILTERING =============
/**
 * Filtrează imagini duplicate bazat pe priorități:
 * 1. JPG/JPEG > TIFF/TIF (dacă același nume de fișier)
 * 2. Fără "_original" > Cu "_original" (dacă același nume de bază)
 * 
 * Exemplu: Dacă avem atât "photo.jpg" cât și "photo.tif", păstrăm doar "photo.jpg"
 * Exemplu: Dacă avem atât "photo.jpg" cât și "photo_original.jpg", păstrăm doar "photo.jpg"
 */
function filterDuplicateImages(images) {
  if (!images || images.length === 0) return images;

  console.log(`\n🔍 Filtrare imagini duplicate - Input: ${images.length} imagini`);

  // Grupăm imaginile după "base name" (numele fără extensie și fără _original)
  const imageGroups = {};
  
  images.forEach(img => {
    // Folosim filename din obiect (nu din URL care e doar /api/files/{id})
    const filename = img.filename || img.url?.split('/').pop() || '';
    
    if (!filename) {
      console.log(`⚠️  Imagine fără filename, skip:`, img);
      return;
    }
    
    console.log(`   📄 Procesare: ${filename}`);
    
    // Eliminăm extensia și "_original" pentru a obține base name
    let baseName = filename
      .replace(/\.(jpg|jpeg|png|tiff|tif|gif|webp)$/i, '') // Eliminăm extensia
      .replace(/_original$/i, ''); // Eliminăm _original
    
    // Normalizăm (lowercase pentru comparație)
    baseName = baseName.toLowerCase();
    
    // Determinăm scorul de prioritate (mai mare = mai prioritar)
    let priority = 0;
    
    // Prioritate 1: Format
    if (/\.(jpg|jpeg)$/i.test(filename)) {
      priority += 100; // JPG/JPEG au prioritate maximă
    } else if (/\.png$/i.test(filename)) {
      priority += 80; // PNG în a doua poziție
    } else if (/\.webp$/i.test(filename)) {
      priority += 60; // WebP în a treia poziție
    } else if (/\.(tiff|tif)$/i.test(filename)) {
      priority += 20; // TIFF/TIF au prioritate minimă
    }
    
    // Prioritate 2: Fără _original e mai bine
    if (!/_original\./i.test(filename)) {
      priority += 10; // Bonus pentru varianta fără _original
    }
    
    console.log(`      Base: "${baseName}", Priority: ${priority}`);
    
    // Adăugăm în grup sau înlocuim dacă prioritatea e mai mare
    if (!imageGroups[baseName]) {
      console.log(`      ✅ Prima imagine pentru base "${baseName}"`);
      imageGroups[baseName] = { image: img, priority: priority, filename: filename };
    } else if (imageGroups[baseName].priority < priority) {
      console.log(`      🔄 Înlocuim ${imageGroups[baseName].filename} (priority ${imageGroups[baseName].priority}) cu ${filename} (priority ${priority})`);
      imageGroups[baseName] = { image: img, priority: priority, filename: filename };
    } else {
      console.log(`      ⏭️  Skip - există deja ${imageGroups[baseName].filename} cu priority mai mare (${imageGroups[baseName].priority} >= ${priority})`);
    }
  });
  
  // Extragem doar imaginile câștigătoare din fiecare grup
  const filteredImages = Object.values(imageGroups).map(group => group.image);
  
  const removedCount = images.length - filteredImages.length;
  console.log(`\n🎯 Rezultat: ${filteredImages.length} imagini (filtrate ${removedCount} duplicate)`);
  
  return filteredImages;
}

// ============= PRODUCTION GALLERY ENDPOINT =============
// Get gallery images for a production
router.get('/images/gallery/production/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('🖼️ Getting gallery images for production:', id);
    
    // Query all images associated with this production that have binary data
    const result = await pool.query(`
      SELECT pi.id, pi.image_id, pi.title, pi.description, pi.position, pi.rank,
             f.filename_download, f.type as mime_type, f.filesize
      FROM __production_image pi
      LEFT JOIN directus_files f ON f.id::text = pi.image_id::text
      WHERE pi.production_id = $1
        AND f.data IS NOT NULL
        AND length(f.data) > 0
      ORDER BY pi.rank DESC, pi.position ASC
    `, [id]);    console.log(`✅ Found ${result.rows.length} gallery images for production ${id} (with binary data)`);
    
    // Map results to frontend format
    const images = result.rows.map(img => ({
      id: img.image_id,
      title: img.title,
      description: img.description,
      url: img.filename_download ? `/api/files/${img.image_id}` : null,
      filename: img.filename_download, // Add filename for filtering
      mimeType: img.mime_type,
      size: img.filesize,
      position: img.position,
      rank: img.rank
    }));
    
    // Filtrează duplicate: prioritizează JPG peste TIFF și fără _original peste cu _original
    const filteredImages = filterDuplicateImages(images);
    
    res.json({ success: true, images: filteredImages });
  } catch (error) {
    console.error('❌ Error fetching production gallery:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch production gallery' });
  }
});

// ============= PERSON GALLERY ENDPOINT =============
// Get gallery images for a person
router.get('/images/gallery/person/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('🖼️ Getting gallery images for person:', id);
    
    // Query all images associated with this person that have binary data
    const result = await pool.query(`
      SELECT pi.id, pi.image_id, pi.title, pi.description, pi.position, pi.rank,
             f.filename_download, f.type as mime_type, f.filesize
      FROM __person_image pi
      LEFT JOIN directus_files f ON f.id::text = pi.image_id::text
      WHERE pi.person_id = $1
        AND f.data IS NOT NULL
        AND length(f.data) > 0
      ORDER BY pi.rank DESC, pi.position ASC
    `, [id]);    console.log(`✅ Found ${result.rows.length} gallery images for person ${id} (with binary data)`);
    
    // Map results to frontend format
    const images = result.rows.map(img => ({
      id: img.image_id,
      title: img.title,
      description: img.description,
      url: img.filename_download ? `/api/files/${img.image_id}` : null,
      filename: img.filename_download, // Add filename for filtering
      mimeType: img.mime_type,
      size: img.filesize,
      position: img.position,
      rank: img.rank
    }));
    
    // Filtrează duplicate: prioritizează JPG peste TIFF și fără _original peste cu _original
    const filteredImages = filterDuplicateImages(images);
    
    res.json({ success: true, images: filteredImages });
  } catch (error) {
    console.error('❌ Error fetching person gallery:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch person gallery' });
  }
});

// ============= WORK GALLERY ENDPOINT =============
// Get gallery images for a work
router.get('/images/gallery/work/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('🖼️ Getting gallery images for work:', id);
    
    // Query all images associated with this work that have binary data
    const result = await pool.query(`
      SELECT wi.id, wi.image_id, wi.title, wi.description, wi.position, wi.rank,
             f.filename_download, f.type as mime_type, f.filesize
      FROM __work_image wi
      LEFT JOIN directus_files f ON f.id::text = wi.image_id::text
      WHERE wi.work_id = $1
        AND f.data IS NOT NULL
        AND length(f.data) > 0
      ORDER BY wi.rank DESC, wi.position ASC
    `, [id]);    console.log(`✅ Found ${result.rows.length} gallery images for work ${id} (with binary data)`);
    
    // Map results to frontend format
    const images = result.rows.map(img => ({
      id: img.image_id,
      title: img.title,
      description: img.description,
      url: img.filename_download ? `/api/files/${img.image_id}` : null,
      filename: img.filename_download, // Add filename for filtering
      mimeType: img.mime_type,
      size: img.filesize,
      position: img.position,
      rank: img.rank
    }));
    
    // Filtrează duplicate: prioritizează JPG peste TIFF și fără _original peste cu _original
    const filteredImages = filterDuplicateImages(images);
    
    res.json({ success: true, images: filteredImages });
  } catch (error) {
    console.error('❌ Error fetching work gallery:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch work gallery' });
  }
});

// ============= INSTITUTION GALLERY ENDPOINT =============
// Get gallery images for an institution
router.get('/images/gallery/institution/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('🖼️ Getting gallery images for institution:', id);
    
    // First check if the __institution_image table exists
    const tableCheckResult = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = '__institution_image'
      );
    `);
    
    if (!tableCheckResult.rows[0].exists) {
      console.log('⚠️ Table __institution_image does not exist, returning empty gallery');
      return res.json({ success: true, images: [] });
    }      // Query all images associated with this institution that have binary data
    const result = await pool.query(`
      SELECT ii.id, ii.image_id, ii.title, ii.description, ii.position, ii.rank,
             f.filename_download, f.type as mime_type, f.filesize
      FROM __institution_image ii
      LEFT JOIN directus_files f ON f.id::text = ii.image_id::text
      WHERE ii.institution_id = $1
        AND f.data IS NOT NULL
        AND length(f.data) > 0
      ORDER BY ii.rank DESC, ii.position ASC
    `, [id]);    console.log(`✅ Found ${result.rows.length} gallery images for institution ${id} (with binary data)`);
    
    // Map results to frontend format
    const images = result.rows.map(img => ({
      id: img.image_id,
      title: img.title,
      description: img.description,
      url: img.filename_download ? `/api/files/${img.image_id}` : null,
      filename: img.filename_download, // Add filename for filtering
      mimeType: img.mime_type,
      size: img.filesize,
      position: img.position,
      rank: img.rank
    }));
    
    // Filtrează duplicate: prioritizează JPG peste TIFF și fără _original peste cu _original
    const filteredImages = filterDuplicateImages(images);
    
    console.log(`✅ After filtering: ${filteredImages.length} gallery images for institution ${id}`);
    res.json({ success: true, images: filteredImages });
  } catch (error) {
    console.error('❌ Error fetching institution gallery:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch institution gallery' });
  }
});

// ============= PUBLIC ABOUT US PAGE =============

// Get about us content for public page
router.get('/about', async (req, res) => {
  try {
    console.log('📄 Getting public about us content');
    
    const result = await pool.query(`
      SELECT content, updated_at
      FROM about_content
      ORDER BY updated_at DESC
      LIMIT 1
    `);
    
    if (result.rows.length === 0) {
      // Return default content if none exists
      const defaultContent = `<div class="about-page">
  <h1>Direcția Patrimoniului Digital</h1>
  
  <p>Direcția Patrimoniu Digital din cadrul Ministerului Culturii administrează și dezvoltă infrastructura digitală națională pentru patrimoniul cultural românesc.</p>

  <h2>MISIUNE</h2>
  
  <p>Misiunea noastră este să digitalizeze, să conserve și să promoveze patrimoniul cultural al României prin tehnologii moderne, făcându-l accesibil tuturor cetățenilor și cercetătorilor din întreaga lume.</p>

  <p>Direcția coordonează:</p>
  <ul>
    <li>Digitalizarea patrimoniului cultural mobil și imobil</li>
    <li>Dezvoltarea bazelor de date naționale pentru patrimoniul cultural</li>
    <li>Implementarea standardelor internaționale de catalogare și conservare digitală</li>
    <li>Colaborarea cu instituții culturale pentru proiecte de digitalizare</li>
    <li>Este agregator național pentru Biblioteca digitală europeană EUROPEANA.</li>
  </ul>

  <h2>RESURSE DIGITALE</h2>
  
  <p>Direcția Patrimoniu Digital deține și administrează principalele resurse informaționale pe suport informatic pentru patrimoniul cultural românesc. Dintre acestea:</p>

  <h3>Patrimoniu mobil:</h3>
  <ul>
    <li>Baza națională de date a patrimoniului cultural mobil susceptibil de clasare (SI-PCN)</li>
    <li>Bunuri culturale mobile clasate în Patrimoniul Cultural Național</li>
    <li>Catalogul național colectiv al cărții vechi românești</li>
    <li>Catalogul incunabulelor</li>
  </ul>

  <h3>Patrimoniu imobil:</h3>
  <ul>
    <li>Monumente istorice din România</li>
    <li>Situri arheologice</li>
    <li>Monumente etnografice în muzeele în aer liber</li>
    <li>Lăcașuri de cult din România</li>
    <li>Repertoriul Arheologic Național (RAN)</li>
  </ul>

  <h3>Resurse de referinţă:</h3>
  <ul>
    <li>Baza de date a Muzeelor și Colecțiilor</li>
    <li>Baza de date a specialiștilor și experților în domeniile patrimoniului cultural național</li>
    <li>Bibliografia de referință a cărții vechi</li>
    <li>Tezaure de termeni</li>
    <li>Rapoarte de cercetare arheologică (1983-2017)</li>
    <li>Repertoriul teatral din România (1944-prezent)</li>
  </ul>

  <h3>Fonduri documentare:</h3>
  <ul>
    <li>Arhiva digitală a manuscriselor, fotografiilor istorice și cărții vechi</li>
    <li>Arhiva digitală de imagini a patrimoniului cultural național</li>
    <li>Fișierul central al patrimoniului cultural mobil și fototeca</li>
    <li>Arhiva dosarelor de bunuri culturale clasate</li>
  </ul>
</div>`;
      
      return res.json({
        success: true,
        content: defaultContent,
        lastUpdated: null
      });
    }
    
    res.json({
      success: true,
      content: result.rows[0].content,
      lastUpdated: result.rows[0].updated_at
    });
  } catch (error) {
    console.error('❌ Error fetching public about content:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch about content'
    });
  }
});

// TEMPORARY: Fix database column limits - REMOVE AFTER USE
router.get('/fix-db-columns', async (req, res) => {
  try {
    console.log('🔧 Starting database column fixes...');
    
    // Fix poster_url to TEXT for base64 images
    await pool.query('ALTER TABLE REDACTED.__production ALTER COLUMN poster_url TYPE TEXT;');
    console.log('✅ Fixed poster_url to TEXT');
    
    // Fix synopsis columns
    await pool.query('ALTER TABLE REDACTED.__production ALTER COLUMN synopsis TYPE TEXT;');
    console.log('✅ Fixed synopsis to TEXT');
    
    await pool.query('ALTER TABLE REDACTED.__production ALTER COLUMN synopsis_en TYPE TEXT;');
    console.log('✅ Fixed synopsis_en to TEXT');
    
    // Fix notes columns
    await pool.query('ALTER TABLE REDACTED.__production ALTER COLUMN program_notes TYPE TEXT;');
    console.log('✅ Fixed program_notes to TEXT');
    
    await pool.query('ALTER TABLE REDACTED.__production ALTER COLUMN internal_notes TYPE TEXT;');
    console.log('✅ Fixed internal_notes to TEXT');
    
    // Fix team/crew columns
    await pool.query('ALTER TABLE REDACTED.__production ALTER COLUMN team_members TYPE TEXT;');
    console.log('✅ Fixed team_members to TEXT');
    
    await pool.query('ALTER TABLE REDACTED.__production ALTER COLUMN crew TYPE TEXT;');
    console.log('✅ Fixed crew to TEXT');
    
    console.log('🎉 All database column fixes completed successfully!');
    
    res.json({ 
      success: true, 
      message: 'Database column limits fixed successfully! You can now save productions with long content.',
      fixedColumns: ['poster_url', 'synopsis', 'synopsis_en', 'program_notes', 'internal_notes', 'team_members', 'crew']
    });
  } catch (error) {
    console.error('❌ Error fixing database columns:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message,
      message: 'Failed to fix database columns'
    });
  }
});

// Global cache for person images to prevent repetitive queries
const personImageCache = new Map();

// Helper function to ensure production-work junction table exists
async function ensureProductionWorkTable() {
  try {
    // Check if table exists
    const checkTable = await pool.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_name = '__production_work'
    `);

    if (checkTable.rows.length === 0) {
      console.log('🔄 Creating __production_work junction table...');
      
      // Create the table
      await pool.query(`
        CREATE TABLE __production_work (
          id SERIAL PRIMARY KEY,
          production_id INTEGER NOT NULL REFERENCES __production(id) ON DELETE CASCADE,
          work_id INTEGER NOT NULL REFERENCES __work(id) ON DELETE CASCADE,        
          role VARCHAR(100) DEFAULT 'primary',
          notes TEXT,
          rank INTEGER DEFAULT 1,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          UNIQUE(production_id, work_id)
        )
      `);

      // Create indexes
      await pool.query(`
        CREATE INDEX idx_production_work_production_id ON __production_work(production_id)
      `);
      
      await pool.query(`
        CREATE INDEX idx_production_work_work_id ON __production_work(work_id)
      `);

      console.log('✅ Junction table __production_work created successfully');

      // Migrate existing data
      const existingRelations = await pool.query(`
        SELECT id, work_id 
        FROM __production 
        WHERE work_id IS NOT NULL
      `);

      if (existingRelations.rows.length > 0) {
        console.log(`🔄 Migrating ${existingRelations.rows.length} existing production-work relationships...`);
        
        for (const relation of existingRelations.rows) {
          await pool.query(`
            INSERT INTO __production_work (production_id, work_id, role, rank)
            VALUES ($1, $2, 'primary', 1)
            ON CONFLICT (production_id, work_id) DO NOTHING
          `, [relation.id, relation.work_id]);
        }
        
        console.log('✅ Migration completed successfully');
      }
    }
    
    return true;
  } catch (error) {
    console.error('❌ Error ensuring production-work table:', error);
    return false;
  }
}

// Productions API

// Get individual production by ID (MUST BE BEFORE /productions)
router.get('/productions/:id', async (req, res) => {
  console.log('🎯 HIT /productions/:id with ID:', req.params.id);
  try {
    const { id } = req.params;
    
    const result = await pool.query(`
      SELECT 
        p.*,
        i.name as institution_name,
        i.city as institution_city,
        i.county as institution_county
      FROM __production p
      LEFT JOIN __institution i ON p.institution_id = i.id
      WHERE p.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'Production not found' 
      });
    }

    const production = result.rows[0];
    res.json({ 
      success: true, 
      data: production 
    });
    
  } catch (error) {
    console.error('❌ Error getting production:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Get all productions (general route)
router.get('/productions', optionalAuth, async (req, res) => {
  try {
    console.log('🎭🎭🎭 Productions endpoint called with ALL params:', req.query);
    console.log('🔍🔍🔍 Individual filter params:', {
      search: req.query.search,
      genre: req.query.genre,
      type: req.query.type, 
      city: req.query.city,
      year: req.query.year,
      institution: req.query.institution,
      institution_id: req.query.institution_id
    });
    console.log('👤 User authenticated:', !!req.user);
    console.log('👤 User role:', req.user?.role);
    console.log('🏛️ User institution_id:', req.user?.institution_id);
    
    const { 
      page = 1, 
      limit = 1000, 
      search, 
      institution_id,
      // Additional filter parameters
      genre,
      type,
      city,
      year,
      institution, 
      sort = 'id',
      order = 'desc' 
    } = req.query;

    const offset = (page - 1) * limit;
      // Check if user is editor and needs institution filtering
    const isEditor = req.user && (req.user.role === 'editor' || req.user.role === 'Editor');
    const userInstitutionId = req.user?.institution_id;    let query = `
      SELECT DISTINCT ON (p.id) p.*, 
             i.name as institution_name, 
             i.city as institution_city,
             i.county as institution_county,
             w.name_ro as work_title,
             w.author as work_author,
             pg.name as genre_name, 
             pt.name as type_name,
             l.name as language_name,
             i.city as city,
             pt.name as type,
             COALESCE(pt.name, 'Unknown') as production_type_display,
             director.director_name,
             author.author_name,
             music.music_name
      FROM __production p
      LEFT JOIN __institution i ON p.institution_id = i.id
      LEFT JOIN __work w ON p.work_id = w.id
      LEFT JOIN __production_genre pg ON p.genre_id = pg.id
      LEFT JOIN __production_type pt ON p.type_id = pt.id
      LEFT JOIN __language l ON p.language_id = l.id
      LEFT JOIN LATERAL (
        SELECT STRING_AGG(CONCAT(per.first_name, ' ', per.last_name), ', ') as director_name
        FROM __performance pf
        LEFT JOIN __person per ON pf.performer_id = per.id
        WHERE pf.production_id = p.id AND pf.rank = 2
      ) director ON true
      LEFT JOIN LATERAL (
        SELECT STRING_AGG(CONCAT(per.first_name, ' ', per.last_name), ', ') as author_name
        FROM __performance pf
        LEFT JOIN __person per ON pf.performer_id = per.id
        WHERE pf.production_id = p.id AND pf.rank = 1
      ) author ON true
      LEFT JOIN LATERAL (
        SELECT STRING_AGG(CONCAT(per.first_name, ' ', per.last_name), ', ') as music_name
        FROM __performance pf
        LEFT JOIN __person per ON pf.performer_id = per.id
        WHERE pf.production_id = p.id AND pf.rank IN (4, 5) AND (per.qualifier ILIKE '%compozitor%' OR per.qualifier ILIKE '%muzic%')
      ) music ON true
      WHERE 1=1
    `;
    
    const params = [];
    let paramIndex = 1;
    
    // Add institution filter for editors
    if (isEditor && userInstitutionId) {
      query += ` AND p.institution_id = $${paramIndex}`;
      params.push(userInstitutionId);
      paramIndex++;
    }    // Add search filter with SMART language-based filtering
    if (search) {
      const searchTerm = search;
      // Normalize Romanian diacritics for search: ă→a, â→a, î→i, ș→s, ț→t
      const normalizedSearchTerm = searchTerm
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/ă/g, 'a')
        .replace(/â/g, 'a')
        .replace(/î/g, 'i')
        .replace(/ș/g, 's')
        .replace(/ț/g, 't');
      
      // 🧠 SMART FILTERING: Detect search language and filter by production language
      const hasHungarianChars = /[őűŐŰ]/.test(searchTerm);
      const hasGermanChars = /[äöüÄÖÜß]/.test(searchTerm);      const hasRomanianChars = /[ăâîșțĂÂÎȘȚ]/.test(searchTerm);
        // Determine target language filter
      let languageFilter = '';
      if (hasHungarianChars) {
        // Hungarian search - only show Hungarian productions
        languageFilter = ` AND (l.name ILIKE '%maghiar%' OR l.name ILIKE '%hungarian%' OR p.language_id = 8)`;
      } else if (hasGermanChars) {
        // German search - only show German productions
        languageFilter = ` AND (l.name ILIKE '%german%' OR l.name ILIKE '%deutsch%' OR p.language_id = 3)`;
      }
      // No filter for Romanian/default searches - show all productions
        // Build search query with PROPER diacritics normalization
      query += ` AND (`;
      
      // Search with original term (exact match with diacritics)
      query += `(p.title ILIKE $${paramIndex} OR p.title_ro ILIKE $${paramIndex})`;
      params.push(`%${searchTerm}%`);
      paramIndex++;
        // Search with normalized term using REGEXP_REPLACE to handle all Romanian diacritics
      // This replaces multiple diacritics in sequence to ensure proper matching
      query += ` OR (
        REGEXP_REPLACE(
          REGEXP_REPLACE(
            REGEXP_REPLACE(
              REGEXP_REPLACE(
                REGEXP_REPLACE(
                  REGEXP_REPLACE(LOWER(p.title), 'ă', 'a', 'g'),
                'â', 'a', 'g'),
              'î', 'i', 'g'),
            'ș', 's', 'g'),
          'ț', 't', 'g'),
        'ş', 's', 'g') ILIKE $${paramIndex}
        OR REGEXP_REPLACE(
          REGEXP_REPLACE(
            REGEXP_REPLACE(
              REGEXP_REPLACE(
                REGEXP_REPLACE(
                  REGEXP_REPLACE(LOWER(p.title_ro), 'ă', 'a', 'g'),
                'â', 'a', 'g'),
              'î', 'i', 'g'),
            'ș', 's', 'g'),
          'ț', 't', 'g'),
        'ş', 's', 'g') ILIKE $${paramIndex}
      )`;
      params.push(`%${normalizedSearchTerm}%`);
      paramIndex++;
      
      query += `)`;
      
      // Apply smart language filter
      query += languageFilter;
    }

    // Add genre filter
    if (genre) {
      query += ` AND (p.genre ILIKE $${paramIndex} OR pg.name ILIKE $${paramIndex})`;
      params.push(`%${genre}%`);
      paramIndex++;
    }

    // Add type filter
    if (type) {
      query += ` AND pt.name ILIKE $${paramIndex}`;
      params.push(`%${type}%`);
      paramIndex++;
    }

    // Add city filter
    if (city) {
      query += ` AND i.city ILIKE $${paramIndex}`;
      params.push(`%${city}%`);
      paramIndex++;
    }

    // Add year filter - handle both date and text formats, including premiere_year field
    if (year) {
      query += ` AND (
        EXTRACT(YEAR FROM p.premiere_date::date) = $${paramIndex}
        OR p.premiere_year = $${paramIndex}
        OR p.year = $${paramIndex}
        OR CAST(p.premiere_date AS TEXT) LIKE $${paramIndex + 1}
      )`;
      params.push(year, `${year}%`);
      paramIndex += 2;
    }    // Add institution name filter (in addition to institution_id)
    if (institution) {
      query += ` AND i.name ILIKE $${paramIndex}`;
      params.push(`%${institution}%`);
      paramIndex++;
    }    // Add institution_id filter (if not already filtered for editors)
    if (institution_id && !(isEditor && userInstitutionId)) {
      query += ` AND p.institution_id = $${paramIndex}`;
      params.push(institution_id);
      paramIndex++;
    }

    // Add sorting
    const validSorts = ['premiere_date', 'title', 'premiere_year', 'id'];
    const validOrders = ['asc', 'desc'];
    
    if (validSorts.includes(sort) && validOrders.includes(order)) {
      // When sorting by id DESC, don't add p.id prefix (it would conflict)
      if (sort === 'id' && order === 'desc') {
        query += ` ORDER BY p.id DESC`;
      } else if (sort === 'id' && order === 'asc') {
        query += ` ORDER BY p.id ASC`;
      } else {
        // For other sorts, add p.id first to satisfy DISTINCT ON
        query += ` ORDER BY p.id, p.${sort} ${order.toUpperCase()}`;
      }
    } else if (sort === 'premiereAsc') {
      // Chronological sorting by premiere date (ascending)
      query += ` ORDER BY p.id, p.premiere_date ASC NULLS LAST, p.premiere_year ASC NULLS LAST, p.year ASC NULLS LAST`;
    } else if (sort === 'premiereDesc') {
      // Reverse chronological sorting by premiere date (descending - most recent first)
      query += ` ORDER BY p.id, p.premiere_date DESC NULLS LAST, p.premiere_year DESC NULLS LAST, p.year DESC NULLS LAST`;
    } else if (sort === 'titleAsc') {
      query += ` ORDER BY p.id, p.title ASC`;
    } else if (sort === 'titleDesc') {
      query += ` ORDER BY p.id, p.title DESC`;    } else if (sort === 'recentlyAdded') {
      // Sort by ID DESC for recently added - higher IDs are more recent
      query += ` ORDER BY p.id DESC`;
    } else {
      query += ` ORDER BY p.id DESC`;
    }

    // Add pagination
    query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    console.log('🔍🔍🔍 EXECUTING MAIN QUERY with', params.length, 'params');
    console.log('📋📋📋 Params:', JSON.stringify(params));
    console.log('📝📝📝 Query preview (first 800 chars):', query.substring(0, 800) + '...');
    
    const result = await pool.query(query, params);
    
    console.log('✅✅✅ Main query successful! Results:', result.rows.length, 'rows');    // Get total count
    let countQuery = `
      SELECT COUNT(DISTINCT p.id) 
      FROM __production p
      LEFT JOIN __work w ON p.work_id = w.id
      LEFT JOIN __institution i ON p.institution_id = i.id
      LEFT JOIN __production_genre pg ON p.genre_id = pg.id
      LEFT JOIN __production_type pt ON p.type_id = pt.id
      LEFT JOIN __language l ON p.language_id = l.id
      WHERE 1=1
    `;
    
    const countParams = [];
    let countParamIndex = 1;

    // Add institution filter for editors
    if (isEditor && userInstitutionId) {
      countQuery += ` AND p.institution_id = $${countParamIndex}`;
      countParams.push(userInstitutionId);
      countParamIndex++;
    }    // Add search filter with SMART language-based filtering (same as main query)
    if (search) {
      const searchTerm = search;
      // Normalize Romanian diacritics for search: ă→a, â→a, î→i, ș→s, ț→t
      const normalizedSearchTerm = searchTerm
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/ă/g, 'a')
        .replace(/â/g, 'a')
        .replace(/î/g, 'i')
        .replace(/ș/g, 's')
        .replace(/ț/g, 't');
      
      // 🧠 SMART FILTERING: Detect search language and filter by production language
      const hasHungarianChars = /[őűŐŰ]/.test(searchTerm);
      const hasGermanChars = /[äöüÄÖÜß]/.test(searchTerm);      const hasRomanianChars = /[ăâîșțĂÂÎȘȚ]/.test(searchTerm);
        // Determine target language filter
      let languageFilter = '';
      if (hasHungarianChars) {
        // Hungarian search - only show Hungarian productions
        languageFilter = ` AND (l.name ILIKE '%maghiar%' OR l.name ILIKE '%hungarian%' OR p.language_id = 8)`;
      } else if (hasGermanChars) {
        // German search - only show German productions
        languageFilter = ` AND (l.name ILIKE '%german%' OR l.name ILIKE '%deutsch%' OR p.language_id = 3)`;
      }
      // No filter for Romanian/default searches - show all productions
        // Build search query with PROPER diacritics normalization
      countQuery += ` AND (`;
      
      // Search with original term (exact match with diacritics)
      countQuery += `(p.title ILIKE $${countParamIndex} OR p.title_ro ILIKE $${countParamIndex})`;
      countParams.push(`%${searchTerm}%`);
      countParamIndex++;
        // Search with normalized term using REGEXP_REPLACE to handle all Romanian diacritics
      // This replaces multiple diacritics in sequence to ensure proper matching
      countQuery += ` OR (
        REGEXP_REPLACE(
          REGEXP_REPLACE(
            REGEXP_REPLACE(
              REGEXP_REPLACE(
                REGEXP_REPLACE(
                  REGEXP_REPLACE(LOWER(p.title), 'ă', 'a', 'g'),
                'â', 'a', 'g'),
              'î', 'i', 'g'),
            'ș', 's', 'g'),
          'ț', 't', 'g'),
        'ş', 's', 'g') ILIKE $${countParamIndex}
        OR REGEXP_REPLACE(
          REGEXP_REPLACE(
            REGEXP_REPLACE(
              REGEXP_REPLACE(
                REGEXP_REPLACE(
                  REGEXP_REPLACE(LOWER(p.title_ro), 'ă', 'a', 'g'),
                'â', 'a', 'g'),
              'î', 'i', 'g'),
            'ș', 's', 'g'),
          'ț', 't', 'g'),
        'ş', 's', 'g') ILIKE $${countParamIndex}
      )`;
      countParams.push(`%${normalizedSearchTerm}%`);
      countParamIndex++;
      
      countQuery += `)`;
      
      // Apply smart language filter
      countQuery += languageFilter;
    }

    // Add genre filter to count query
    if (genre) {
      countQuery += ` AND (p.genre ILIKE $${countParamIndex} OR pg.name ILIKE $${countParamIndex})`;
      countParams.push(`%${genre}%`);
      countParamIndex++;
    }

    // Add type filter to count query
    if (type) {
      countQuery += ` AND pt.name ILIKE $${countParamIndex}`;
      countParams.push(`%${type}%`);
      countParamIndex++;
    }

    // Add city filter to count query
    if (city) {
      countQuery += ` AND i.city ILIKE $${countParamIndex}`;
      countParams.push(`%${city}%`);
      countParamIndex++;
    }

    // Add year filter to count query - handle both date and text formats
    if (year) {
      countQuery += ` AND (
        EXTRACT(YEAR FROM p.premiere_date::date) = $${countParamIndex}
        OR p.premiere_year = $${countParamIndex}
        OR p.year = $${countParamIndex}
        OR CAST(p.premiere_date AS TEXT) LIKE $${countParamIndex + 1}
      )`;
      countParams.push(year, `${year}%`);
      countParamIndex += 2;
    }    // Add institution name filter to count query
    if (institution) {
      countQuery += ` AND i.name ILIKE $${countParamIndex}`;
      countParams.push(`%${institution}%`);
      countParamIndex++;
    }

    // Add institution_id filter to count query (if not already filtered for editors)
    if (institution_id && !(isEditor && userInstitutionId)) {
      countQuery += ` AND p.institution_id = $${countParamIndex}`;
      countParams.push(institution_id);
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);    res.json({
      success: true,
      data: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)      }    });  } catch (error) {
    console.error('❌❌❌ Productions endpoint error:', error.message);
    console.error('❌❌❌ Error stack:', error.stack);
    console.error('❌❌❌ Error code:', error.code);
    console.error('❌❌❌ Error detail:', error.detail);
    console.error('❌❌❌ Request params:', req.query);
    res.status(500).json({ 
      error: 'Internal server error', 
      message: error.message,
      code: error.code 
    });
  }
});

// POST /productions - Creare spectacol nou
router.post('/productions', authenticateToken, requireeditor, async (req, res) => {
  try {
    console.log('🎭 Creating production:', req.body);
    console.log('👤 User creating production:', {
      id: req.user.id,
      email: req.user.email,
      role: req.user.role,
      institution_id: req.user.institution_id
    });

    const production = await ProductionService.create(req.body);
    
    console.log('✅ Production created successfully:', production.title);

    res.status(201).json({
      success: true,
      data: production,
      message: 'Production created successfully'
    });

  } catch (error) {
    console.error('❌ Error creating production:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// PUT /productions/:id/cast - Update cast roles for a production
router.put('/productions/:id/cast', async (req, res) => {
  try {
    const { id } = req.params;
    const { cast } = req.body;

    console.log(`🎭 Updating cast roles for production ${id}:`, cast);

    if (!Array.isArray(cast)) {
      return res.status(400).json({
        success: false,
        error: 'Cast data must be an array'
      });
    }

    // Start a transaction
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      // First, delete all existing cast entries for this production
      await client.query('DELETE FROM __cast WHERE production_id = $1', [id]);

      // Insert new cast entries
      for (const castMember of cast) {
        const { performer_id, production_id, code } = castMember;
        
        if (performer_id && production_id) {
          await client.query(`
            INSERT INTO __cast (performer_id, production_id, code) 
            VALUES ($1, $2, $3)
          `, [performer_id, production_id, code]);
        }
      }

      await client.query('COMMIT');
      
      console.log(`✅ Cast roles updated successfully for production ${id}`);
      
      res.json({
        success: true,
        message: 'Cast roles updated successfully'
      });

    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

  } catch (error) {
    console.error('❌ Error updating production cast:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update cast roles'
    });
  }
});

// PERSONS CRUD ENDPOINTS

// GET /persons - Lista persoane cu filtrare și paginare
router.get('/persons', optionalAuth, async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 1000, 
      search, 
      name,           // Support new 'name' parameter from frontend
      profession,
      nationality,
      country,        // Support new 'country' parameter from frontend
      hasImages,      // Support new 'hasImages' filter
      sort = 'last_name',
      order = 'asc',
      institutionId   // Support editor institution filter
    } = req.query;
      console.log('🔍 GET /persons - Received parameters:', {
      page, limit, search, name, profession, nationality, country, hasImages, sort, order, institutionId
    });
    console.log('🔍🔍🔍 === BACKEND DEBUG ===');
    console.log('🔍 req.query full object:', req.query);
    console.log('🔍 hasImages raw value:', hasImages);
    console.log('🔍 hasImages type:', typeof hasImages);
    console.log('🔍 hasImages === "true":', hasImages === 'true');
    console.log('🔍 hasImages === true:', hasImages === true);
    console.log('🔍 Will apply image filter:', hasImages === 'true' || hasImages === true);
    console.log('🔍🔍🔍 ===================');const offset = (page - 1) * limit;
    
    // Use 'name' if provided, fallback to 'search'
    const searchTerm = name || search;
    // Use 'country' if provided, fallback to 'nationality'
    const countryFilter = country || nationality;
      // Check if user is editor and needs institution filtering
    const isEditor = req.user && (req.user.role === 'editor' || req.user.role === 'Editor');
    const userInstitutionId = institutionId || req.user?.institution_id;    let query = `
      SELECT DISTINCT ON (p.id) p.*, 
             c.name as country_name,
             p.qualifier as profession
      FROM __person p
      LEFT JOIN __country c ON p.country_id = c.id`;
    
    // For editors, add JOIN with productions and cast to filter by institution
    if (isEditor && userInstitutionId) {
      query += `
      INNER JOIN __cast cast ON p.id = cast.performer_id
      INNER JOIN __production prod ON cast.production_id = prod.id`;
    }
    
    query += `
      WHERE 1=1`;
    
    // Add hasImages filter using EXISTS subquery (avoids duplicates from JOIN)
    if (hasImages === 'true' || hasImages === true) {
      console.log('🖼️ hasImages filter is ACTIVE - using EXISTS subquery');
      query += ` AND EXISTS (
        SELECT 1 FROM __person_image pi
        INNER JOIN directus_files f ON f.id::text = pi.image_id::text
        WHERE pi.person_id = p.id
          AND f.data IS NOT NULL 
          AND length(f.data) > 0
      )`;
    } else {
      console.log('📷 hasImages filter is NOT active (value:', hasImages, ')');
    }
    
    // Add institution filter for editors
    if (isEditor && userInstitutionId) {
      query += ` AND prod.institution_id = $1`;
    }    
    const params = [];
    let paramIndex = 1;
    
    // Add institution parameter for editors first
    if (isEditor && userInstitutionId) {
      params.push(userInstitutionId);
      paramIndex++;
    }    // Add search filter with support for full names and normalized search (without diacritics)
    // Use searchTerm which is name || search
    if (searchTerm || req.query.normalizedSearch) {
      const searchValue = searchTerm || '';
      const normalizedSearchTerm = req.query.normalizedSearch || '';

      // First handle the regular search
      query += ` AND (
        p.first_name ILIKE $${paramIndex} 
        OR p.last_name ILIKE $${paramIndex}
        OR CONCAT(p.first_name, ' ', p.last_name) ILIKE $${paramIndex}
        OR CONCAT(p.last_name, ' ', p.first_name) ILIKE $${paramIndex}`;        params.push(`%${searchValue}%`);
      paramIndex++;      // Add normalized search if provided (for matching without diacritics)
      // Using JavaScript normalization for diacritics handling
      if (normalizedSearchTerm) {
        query += ` OR 
          LOWER(p.first_name) ILIKE $${paramIndex}
          OR LOWER(p.last_name) ILIKE $${paramIndex}
          OR LOWER(CONCAT(p.first_name, ' ', p.last_name)) ILIKE $${paramIndex}
          OR LOWER(CONCAT(p.last_name, ' ', p.first_name)) ILIKE $${paramIndex}
        `;
        params.push(`%${normalizedSearchTerm.toLowerCase()}%`);
        paramIndex++;
      }
        query += `)`;
    }

    // Add profession filter (search in qualifier field)
    if (profession) {
      query += ` AND p.qualifier ILIKE $${paramIndex}`;
      params.push(`%${profession}%`);
      paramIndex++;
    }

    // Add country filter (use countryFilter which is country || nationality)
    if (countryFilter) {
      query += ` AND c.name ILIKE $${paramIndex}`;
      params.push(`%${countryFilter}%`);
      paramIndex++;
    }// Note: sex field doesn't exist in current schema, skip sex filter for now    // Add sorting
    const validSorts = ['id', 'last_name', 'first_name', 'dates'];
    const validOrders = ['asc', 'desc'];
      if (validSorts.includes(sort) && validOrders.includes(order)) {
      // When sorting by id, don't add p.id prefix (it would conflict)
      if (sort === 'id') {
        query += ` ORDER BY p.id ${order.toUpperCase()}`;
      } else {
        // For other sorts, add p.id first to satisfy DISTINCT ON
        query += ` ORDER BY p.id, p.${sort} ${order.toUpperCase()}`;
      }
    } else {
      query += ` ORDER BY p.id, p.last_name ASC`;
    }

    // Add pagination
    query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    console.log('🔍 Final query:', query);
    console.log('🔍 Query params:', params);
    
    const result = await pool.query(query, params);
    
    console.log('🔍 Query returned', result.rows.length, 'persons');    // Get total count
    let countQuery = `
      SELECT COUNT(DISTINCT p.id) 
      FROM __person p
      LEFT JOIN __country c ON p.country_id = c.id`;
    
    // For editors, add same JOINs as in main query
    if (isEditor && userInstitutionId) {
      countQuery += `
      INNER JOIN __cast cast ON p.id = cast.performer_id
      INNER JOIN __production prod ON cast.production_id = prod.id`;
    }
    
    countQuery += `
      WHERE 1=1`;
    
    // Add hasImages filter using EXISTS subquery (for count query)
    if (hasImages === 'true' || hasImages === true) {
      countQuery += ` AND EXISTS (
        SELECT 1 FROM __person_image pi
        INNER JOIN directus_files f ON f.id::text = pi.image_id::text
        WHERE pi.person_id = p.id
          AND f.data IS NOT NULL 
          AND length(f.data) > 0
      )`;
    }
    
    const countParams = [];
    let countParamIndex = 1;
    
    // Add institution filter for editors
    if (isEditor && userInstitutionId) {
      countQuery += ` AND prod.institution_id = $${countParamIndex}`;
      countParams.push(userInstitutionId);
      countParamIndex++;
    }if (search) {
      countQuery += ` AND (
        p.first_name ILIKE $${countParamIndex} 
        OR p.last_name ILIKE $${countParamIndex}
        OR CONCAT(p.first_name, ' ', p.last_name) ILIKE $${countParamIndex}
        OR CONCAT(p.last_name, ' ', p.first_name) ILIKE $${countParamIndex}
      )`;
      countParams.push(`%${search}%`);
      countParamIndex++;
    }

    if (profession) {
      countQuery += ` AND p.qualifier ILIKE $${countParamIndex}`;
      countParams.push(`%${profession}%`);
      countParamIndex++;
    }

    if (nationality) {
      countQuery += ` AND c.name ILIKE $${countParamIndex}`;
      countParams.push(`%${nationality}%`);
    }    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);    // Transform data to match frontend expectations with image support and caching
    
    const transformedData = await Promise.all(result.rows.map(async (person) => {
      // Try to get the person's profile image from __person_image table with caching
      let profileImage = null;
      const cacheKey = `person_image_${person.id}`;
      
      // Check cache first
      if (personImageCache.has(cacheKey)) {
        profileImage = personImageCache.get(cacheKey);
      //  console.log(`🎯 Using cached image for person ${person.id}`);
      } else {        try {
          // Only log if we actually find an image to reduce noise
          const imageQuery = `
            SELECT f.id, f.filename_disk, f.filename_download, f.type
            FROM __person_image pi
            JOIN directus_files f ON pi.image_id::text = f.id::text
            WHERE pi.person_id = $1::bigint
            ORDER BY pi.position ASC, pi.id ASC
            LIMIT 1
          `;
          const imageResult = await pool.query(imageQuery, [person.id]);
          
          if (imageResult.rows.length > 0) {
            const imageFile = imageResult.rows[0];
            profileImage = `/api/files/${imageFile.id}`;
          }
          // Removed the noise log for "no image found"
          
          // Cache the result (even if null) to prevent repeated queries
          personImageCache.set(cacheKey, profileImage);
          
        } catch (imageError) {
          console.warn('Could not load image for person', person.id, ':', imageError.message);
          // Cache the null result to prevent repeated queries
          personImageCache.set(cacheKey, null);
        }
      }      return {
        ...person,
        profession: person.qualifier, // Map qualifier to profession
        country: person.country_name, // Map country_name to country
        // Include all AI enhanced fields from database
        birthPlace: person.birth_place,
        deathPlace: person.death_place,
        nationality: person.nationality || person.country_name,
        // Include all the new AI fields
        education: person.education,
        awards: person.awards,
        achievements: person.achievements,
        career_highlights: person.career_highlights,
        wikipedia_url: person.wikipedia_url,
        imdb_url: person.imdb_url,
        cinemagia_url: person.cinemagia_url,
        birth_year: person.birth_year,
        death_year: person.death_year,
        other_names: person.other_names,
        sex: person.sex,
        image_url: person.image_url,
        image: profileImage // Include profile image if available
      };
    }));

    res.json({
      success: true,
      data: transformedData,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('❌ Persons error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /persons/:id - Persoană specifică
router.get('/persons/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query(`
      SELECT p.*, c.name as country_name
      FROM __person p
      LEFT JOIN __country c ON p.country_id = c.id
      WHERE p.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Person not found' });
    }

    // Try to get the person's profile image from __person_image table
    let profileImage = null;
    try {      const imageQuery = `
        SELECT f.id, f.filename_disk, f.filename_download, f.type
        FROM __person_image pi
        JOIN directus_files f ON pi.image_id::text = f.id::text
        WHERE pi.person_id = $1
        ORDER BY pi.position ASC, pi.id ASC
        LIMIT 1
      `;
      const imageResult = await pool.query(imageQuery, [id]);
      if (imageResult.rows.length > 0) {
        const imageFile = imageResult.rows[0];
        profileImage = `/api/files/${imageFile.id}`;
      }
    } catch (imageError) {
      console.warn('Could not load image for person', id, ':', imageError.message);
    }    // Parse dates field to extract birth_date and death_date
    let birth_date = null;
    let death_date = null;
    
    if (result.rows[0].dates) {
      const datesStr = result.rows[0].dates;
      // Format: "1990 - 1990" or "1990 - " 
      const dateMatch = datesStr.match(/(\d{4})\s*-\s*(\d{4})?/);
      if (dateMatch) {
        const birthYear = dateMatch[1];
        const deathYear = dateMatch[2];
        
        if (birthYear) {
          birth_date = `${birthYear}-01-01`; // Default to January 1st
        }
        if (deathYear) {
          death_date = `${deathYear}-01-01`; // Default to January 1st
        }
      }
    }

    const transformedData = {
      ...result.rows[0],
      profession: result.rows[0].qualifier, // Map qualifier to profession
      country: result.rows[0].country_name, // Map country_name to country
      nationality: result.rows[0].country_name, // Use country_name as nationality fallback
      // Map dates field back to separate birth_date and death_date for frontend
      birth_date: birth_date,
      death_date: death_date,
      image: profileImage // Include profile image if available
    };

    res.json({ 
      success: true,
      data: transformedData 
    });

  } catch (error) {
    console.error('❌ Error fetching person:', error);
    res.status(500).json({ error: error.message });
  }
});

// POST /persons - Creare persoană nouă
router.post('/persons', authenticateToken, requireeditor, async (req, res) => {
  try {
    console.log('📝 Creating new person with data:', req.body);
    console.log('👤 User creating person:', {
      id: req.user.id,
      email: req.user.email,
      role: req.user.role,
      institution_id: req.user.institution_id
    });

    const person = await PersonService.create(req.body);
    
    console.log('✅ Person created successfully:', person.id);

    res.status(201).json({
      success: true,
      data: person,
      message: 'Person created successfully'
    });

  } catch (error) {
    console.error('❌ Error creating person:', error);
    
    // Handle duplicate detection
    if (error.message && error.message.includes('duplicate')) {
      return res.status(409).json({
        success: false,
        error: error.message,
        duplicates: error.duplicates || []
      });
    }
    
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// POST /persons/legacy - DEPRECATED: Old SQL-based endpoint (kept for compatibility)
router.post('/persons/legacy', authenticateToken, requireeditor, async (req, res) => {
  try {
    console.log('📝 [LEGACY] Creating new person with data:', req.body);
    console.log('👤 User creating person:', {
      id: req.user.id,
      email: req.user.email,
      role: req.user.role,
      institution_id: req.user.institution_id
    });
      // Map frontend field names to backend field names
    const {
      first_name,
      last_name,
      firstName,
      lastName,
      qualification,
      profession,
      birth_date,
      death_date,
      birth_year,
      death_year,
      biography,
      description,
      nationality,
      country_id,
      image_url,
      imageUrl, // Frontend sends imageUrl, we need to map it
      forceDuplicateCreation // Flag to force creation despite duplicates
    } = req.body;

    // Use frontend field names as fallback
    const finalFirstName = first_name || firstName;
    const finalLastName = last_name || lastName;
    const finalImageUrl = image_url || imageUrl;if (!finalFirstName || !finalLastName) {
      return res.status(400).json({ 
        success: false,
        error: 'first_name and last_name are required' 
      });    }

    // Skip duplicate detection if forceDuplicateCreation flag is set
    if (!forceDuplicateCreation) {
      // Check for potential duplicates based on contextual data
      const duplicateCheckQuery = `
        SELECT p.*, c.name as country_name
        FROM __person p
        LEFT JOIN __country c ON p.country_id = c.id
        WHERE p.first_name ILIKE $1 AND p.last_name ILIKE $2
      `;
      
      const duplicateResult = await pool.query(duplicateCheckQuery, [finalFirstName, finalLastName]);
    
    if (duplicateResult.rows.length > 0) {
      // Build dates string for comparison
      let datesStringForCheck = '';
      if (birth_year && death_year) {
        datesStringForCheck = `${birth_year} - ${death_year}`;
      } else if (birth_year) {
        datesStringForCheck = `${birth_year} - `;
      } else if (birth_date && death_date) {
        const birthYear = new Date(birth_date).getFullYear();
        const deathYear = new Date(death_date).getFullYear();
        datesStringForCheck = `${birthYear} - ${deathYear}`;
      } else if (birth_date) {
        const birthYear = new Date(birth_date).getFullYear();
        datesStringForCheck = `${birthYear} - `;
      }
      
      // Check for contextual matches (same dates, profession, or country)
      const potentialDuplicates = duplicateResult.rows.filter(existingPerson => {
        const sameOrSimilarDates = existingPerson.dates && datesStringForCheck && 
          (existingPerson.dates === datesStringForCheck || 
           existingPerson.dates.includes(birth_year) || 
           datesStringForCheck.includes(existingPerson.dates.split(' - ')[0]));
        
        const sameProfession = existingPerson.qualifier && (profession || qualification) &&
          existingPerson.qualifier.toLowerCase().includes((profession || qualification).toLowerCase());
        
        const sameCountry = existingPerson.country_id && country_id &&
          existingPerson.country_id === country_id;
        
        return sameOrSimilarDates || sameProfession || sameCountry;
      });
      
      if (potentialDuplicates.length > 0) {
        return res.status(409).json({
          success: false,
          error: 'Possible duplicate person detected',
          message: 'Există deja o persoană cu numele similar și date contextuale asemănătoare în baza de date.',
          duplicates: potentialDuplicates.map(dup => ({
            id: dup.id,
            name: `${dup.first_name} ${dup.last_name}`,
            dates: dup.dates,
            profession: dup.qualifier,
            country: dup.country_name,
            biography: dup.biography ? dup.biography.substring(0, 100) + '...' : null
          })),
          suggestion: 'Verificați dacă această persoană există deja în sistem sau modificați datele pentru a le diferenția.'
        });
      } else {
        // Same name but different context - log warning but allow creation
        console.log('⚠️ Creating person with same name but different context:', {
          new: `${finalFirstName} ${finalLastName}`,
          existing: duplicateResult.rows.map(p => `${p.first_name} ${p.last_name} (${p.dates})`).join(', ')        });      }    } else {
      console.log('🔄 Forcing duplicate creation as requested by user');
    }    } // End of !forceDuplicateCreation check
    // End of duplicate check

    // Build dates string from available data
    let datesString = '';
    if (birth_date && death_date) {
      const birthYear = new Date(birth_date).getFullYear();
      const deathYear = new Date(death_date).getFullYear();
      datesString = `${birthYear} - ${deathYear}`;
    } else if (birth_date) {
      const birthYear = new Date(birth_date).getFullYear();
      datesString = `${birthYear} - `;
    }

    // Map profession/qualification to qualifier field
    const qualifierValue = profession || qualification || '';

    // Use biography or description for biography field
    const biographyValue = biography || description || '';

    // Map country 
    let countryIdValue = country_id;
    if (!countryIdValue && nationality) {
      const countryMapping = {
        'Română': 122,
        'România': 122,
        'Romanian': 122,
        'Germană': 45,
        'Germania': 45,
        'Franceză': 75,
        'Franța': 75,
        'Italiană': 108,
        'Italia': 108
      };
      countryIdValue = countryMapping[nationality] || null;
    }

    // Set actor flag based on profession
    const actorFlag = profession && profession.toLowerCase().includes('actor');    const insertQuery = `
      INSERT INTO __person (
        first_name, last_name, dates, qualifier, country_id, biography, actor, 
        education, awards, achievements, career_highlights, birth_place, death_place,
        wikipedia_url, imdb_url, cinemagia_url, 
        other_names, sex, nationality, image_url, bibliography, created_by, last_edit_date
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, 
        $15, $16, $17, $18, $19, $20, $21, $22, NOW()
      ) RETURNING *
    `;    const values = [
      finalFirstName,
      finalLastName, 
      datesString,
      qualifierValue,
      countryIdValue,
      biographyValue,
      actorFlag,
      req.body.education,
      req.body.awards,
      req.body.achievements,
      req.body.career_highlights,      req.body.birth_place,
      req.body.death_place,
      req.body.wikipedia_url,
      req.body.imdb_url,
      req.body.cinemagia_url,
      req.body.other_names,
      req.body.sex,
      req.body.nationality,
      finalImageUrl,
      req.body.bibliography,
      req.user?.id || null // Set created_by to current user
    ];

    const result = await pool.query(insertQuery, values);
    const newPerson = result.rows[0];    console.log('✅ Person created successfully:', newPerson.id);

    // If an image_url was provided, check if it's already an uploaded file or external URL
    if (finalImageUrl && finalImageUrl.trim() !== '') {
      try {
        console.log('🖼️ Processing image URL for new person:', finalImageUrl);
        
        let imageIdToAssociate = null;
        
        // Check if this is already an uploaded file (starts with /api/files/)
        if (finalImageUrl.startsWith('/api/files/')) {
          // Extract the file ID from the URL
          const fileId = finalImageUrl.replace('/api/files/', '');
          console.log('📁 Using existing uploaded file ID:', fileId);
          imageIdToAssociate = fileId;
        } else {
          // This is an external URL, create a new external file record
          const imageId = uuidv4();
          const insertImageQuery = `
            INSERT INTO directus_files (
              id, storage, filename_disk, filename_download, title, type, 
              filesize, created_on, modified_on, uploaded_on
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW(), NOW())
            RETURNING id
          `;
          
          const imageFilename = `external-${Date.now()}.jpg`;
          const imageValues = [
            imageId,
            'external', // storage type for external URLs
            finalImageUrl, // store the actual URL in filename_disk for external files
            imageFilename, // display filename
            `${finalFirstName} ${finalLastName} - Profile Image`, // title
            'image/jpeg', // default type for external images
            0 // unknown file size for external URLs
          ];
          
          await pool.query(insertImageQuery, imageValues);
          console.log('✅ External image file record created:', imageId);
          imageIdToAssociate = imageId;
        }
          // Associate the image with the person
        if (imageIdToAssociate) {
          const associateImageQuery = `
            INSERT INTO __person_image (person_id, image_id, title, description, position, rank)
            VALUES ($1, $2, $3, $4, 0, 0)
          `;
          
          console.log('🔗 Attempting to associate image:', {
            person_id: newPerson.id,
            image_id: imageIdToAssociate,
            title: 'Profile Image',
            description: `Profile image for ${finalFirstName} ${finalLastName}`
          });
          
          const associationResult = await pool.query(associateImageQuery, [
            newPerson.id, 
            imageIdToAssociate,
            'Profile Image', 
            `Profile image for ${finalFirstName} ${finalLastName}`
          ]);
          
          console.log('✅ Image associated with person successfully, file ID:', imageIdToAssociate);
          console.log('📊 Association result:', associationResult.rowCount, 'rows inserted');
          
          // Add image info to response
          newPerson.image = `/api/files/${imageIdToAssociate}`;
        }
        
      } catch (imageError) {
        console.warn('⚠️ Failed to process image for person, but person was created:', imageError.message);
        // Don't fail the person creation if image processing fails
      }
    }    res.status(201).json({
      success: true,
      data: newPerson,
      message: 'Person created successfully'
    });

  } catch (error) {
    console.error('❌ Error creating person:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// PUT /persons/:id - Actualizare persoană
router.put('/persons/:id', authenticateToken, requireeditor, async (req, res) => {
  try {
    const { id } = req.params;
    console.log('📝 Updating person:', id, 'with data:', req.body);
    console.log('👤 User updating person:', {
      id: req.user.id,
      email: req.user.email,
      role: req.user.role,
      institution_id: req.user.institution_id    });    const {
      first_name,
      last_name,
      qualification,
      profession,
      main_profession,
      birth_date,
      death_date,
      biography,
      description,
      nationality,
      country_id,

    } = req.body;

    // Check for potential duplicates (excluding current person)
    if (first_name && last_name) {
      const duplicateCheckQuery = `
        SELECT p.*, c.name as country_name
        FROM __person p
        LEFT JOIN __country c ON p.country_id = c.id
        WHERE p.first_name ILIKE $1 AND p.last_name ILIKE $2 AND p.id != $3
      `;
      
      const duplicateResult = await pool.query(duplicateCheckQuery, [first_name, last_name, id]);
      
      if (duplicateResult.rows.length > 0) {
        // Build dates string for comparison
        let datesStringForCheck = '';        if (birth_date && death_date) {
          const birthYear = new Date(birth_date).getFullYear();
          const deathYear = new Date(death_date).getFullYear();
          datesStringForCheck = `${birthYear} - ${deathYear}`;
        } else if (birth_date) {
          const birthYear = new Date(birth_date).getFullYear();
          datesStringForCheck = `${birthYear} - `;
        }
        
        // Check for contextual matches (same dates, profession, or country)
        const potentialDuplicates = duplicateResult.rows.filter(existingPerson => {
          const sameOrSimilarDates = existingPerson.dates && datesStringForCheck && 
            (existingPerson.dates === datesStringForCheck || 
             datesStringForCheck.includes(existingPerson.dates.split(' - ')[0]));
          
          const sameProfession = existingPerson.qualifier && (profession || qualification) &&
            existingPerson.qualifier.toLowerCase().includes((profession || qualification).toLowerCase());
          
          const sameCountry = existingPerson.country_id && country_id &&
            existingPerson.country_id === country_id;
          
          return sameOrSimilarDates || sameProfession || sameCountry;
        });
        
        if (potentialDuplicates.length > 0) {
          return res.status(409).json({
            success: false,
            error: 'Possible duplicate person detected during update',
            message: 'Modificările propuse ar crea o duplicare cu o persoană existentă în baza de date.',
            duplicates: potentialDuplicates.map(dup => ({
              id: dup.id,
              name: `${dup.first_name} ${dup.last_name}`,
              dates: dup.dates,
              profession: dup.qualifier,
              country: dup.country_name,
              biography: dup.biography ? dup.biography.substring(0, 100) + '...' : null
            })),
            suggestion: 'Verificați dacă această persoană există deja în sistem sau modificați datele pentru a le diferenția.'
          });
        }      }
    }    // Build dates string from available data
    let datesString = '';
    if (birth_date && death_date) {
      const birthYear = new Date(birth_date).getFullYear();
      const deathYear = new Date(death_date).getFullYear();
      datesString = `${birthYear} - ${deathYear}`;
    } else if (birth_date) {
      const birthYear = new Date(birth_date).getFullYear();
      datesString = `${birthYear} - `;
    }

    // Map profession/qualification to qualifier field
    const qualifierValue = profession || qualification || '';

    // Use biography or description for biography field
    const biographyValue = biography || description || '';

    // Map country 
    let countryIdValue = country_id;
    if (!countryIdValue && nationality) {
      const countryMapping = {
        'Română': 122,
        'România': 122,
        'Romanian': 122,
        'Germană': 45,
        'Germania': 45,
        'Franceză': 75,
        'Franța': 75,
        'Italiană': 108,
        'Italia': 108
      };      countryIdValue = countryMapping[nationality] || null;
    }    // Set actor flag based on profession
    const effectiveProfession = main_profession || profession;
    const actorFlag = Boolean(effectiveProfession && effectiveProfession.toLowerCase().includes('actor'));
    console.log('🎭 Actor flag calculation:', {
      profession: effectiveProfession,
      professionType: typeof effectiveProfession,
      professionLength: effectiveProfession ? effectiveProfession.length : 'null/undefined',
      actorFlag: actorFlag,
      actorFlagType: typeof actorFlag
    });    // Update person - only use columns that exist in __person table
    const updateQuery = `
      UPDATE __person SET
        first_name = $1,
        last_name = $2,
        dates = $3,
        qualifier = $4,
        country_id = $5,
        biography = $6,
        actor = $7,
        updated_at = NOW()
      WHERE id = $8
      RETURNING *
    `;    const values = [
      first_name,
      last_name,
      datesString,
      qualifierValue,
      countryIdValue,
      biographyValue,
      actorFlag,
      id
    ];

    const result = await pool.query(updateQuery, values);

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false,
        error: 'Person not found' 
      });
    }

    console.log('✅ Person updated successfully:', id);

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Person updated successfully'
    });

  } catch (error) {
    console.error('❌ Error updating person:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// DELETE /persons/:id - Ștergere persoană
router.delete('/persons/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const result = await pool.query('DELETE FROM __person WHERE id = $1 RETURNING *', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Person not found' });
    }

    res.json({ 
      success: true,
      message: 'Person deleted successfully' 
    });
  } catch (error) {
    console.error('❌ Error deleting person:', error);
    res.status(500).json({ error: error.message });  }
});

// ====================================
// INSTITUTIONS ENDPOINTS
// ====================================

// GET /institutions - Lista instituții cu filtrare și paginare
router.get('/institutions', optionalAuth, async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 1000, 
      search, 
      city,
      county,
      type,
      sort = 'name',
      order = 'asc' 
    } = req.query;

    const offset = (page - 1) * limit;
    
    // Check if user is editor and needs institution filtering
    const isEditor = req.user && (req.user.role === 'editor' || req.user.role === 'Editor');
    const userInstitutionId = req.user?.institution_id;
      let query = `
      SELECT DISTINCT ON (i.id) i.*, 
             it.name as type_name,
             i.city,
             i.county
      FROM __institution i
      LEFT JOIN __institution_type it ON i.type_id = it.id
      WHERE 1=1`;
    
    const params = [];
    let paramIndex = 1;
    
    // Add institution filter for editors - only show their own institution
    if (isEditor && userInstitutionId) {
      query += ` AND i.id = $${paramIndex}`;
      params.push(userInstitutionId);
      paramIndex++;
    }    // Add search filter - search ONLY in institution name
    if (search) {
      query += ` AND i.name ILIKE $${paramIndex}`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    // Add city filter (separate from search)
    if (city) {
      query += ` AND i.city ILIKE $${paramIndex}`;
      params.push(`%${city}%`);
      paramIndex++;
    }

    // Add county filter
    if (county) {
      query += ` AND i.county ILIKE $${paramIndex}`;
      params.push(`%${county}%`);
      paramIndex++;
    }

    // Add type filter
    if (type) {
      query += ` AND it.name ILIKE $${paramIndex}`;
      params.push(`%${type}%`);
      paramIndex++;
    }    // Add sorting
    const validSorts = ['id', 'name', 'city', 'county'];
    const validOrders = ['asc', 'desc'];
    
    if (validSorts.includes(sort) && validOrders.includes(order)) {
      // When sorting by id, don't add i.id prefix (it would conflict)
      if (sort === 'id') {
        query += ` ORDER BY i.id ${order.toUpperCase()}`;
      } else {
        // For other sorts, add i.id first to satisfy DISTINCT ON
        query += ` ORDER BY i.id, i.${sort} ${order.toUpperCase()}`;
      }
    } else {
      query += ` ORDER BY i.id, i.name ASC`;
    }

    // Add pagination
    query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    // Get total count
    let countQuery = `
      SELECT COUNT(DISTINCT i.id) 
      FROM __institution i
      LEFT JOIN __institution_type it ON i.type_id = it.id
      WHERE 1=1`;
    
    const countParams = [];
    let countParamIndex = 1;
    
    // Add same filters for count query
    if (isEditor && userInstitutionId) {
      countQuery += ` AND i.id = $${countParamIndex}`;
      countParams.push(userInstitutionId);
      countParamIndex++;    }    // Add search filter for count query - search ONLY in institution name
    if (search) {
      countQuery += ` AND i.name ILIKE $${countParamIndex}`;
      countParams.push(`%${search}%`);
      countParamIndex++;
    }

    if (city) {
      countQuery += ` AND i.city ILIKE $${countParamIndex}`;
      countParams.push(`%${city}%`);
      countParamIndex++;
    }

    if (county) {
      countQuery += ` AND i.county ILIKE $${countParamIndex}`;
      countParams.push(`%${county}%`);
      countParamIndex++;
    }

    if (type) {
      countQuery += ` AND it.name ILIKE $${countParamIndex}`;
      countParams.push(`%${type}%`);
      countParamIndex++;
    }    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);

    console.log(`✅ Found ${result.rows.length} institutions (total: ${total})`);    // Load images for each institution
    for (let institution of result.rows) {
      try {
        console.log(`🔍 [GET /institutions] Loading image for institution ${institution.id} (${institution.name})...`);
          // First, check if there are ANY images for this institution
        const checkQuery = `
          SELECT ii.*, f.id as file_id, f.filename_download, 
                 f.data IS NOT NULL as has_data,
                 octet_length(f.data) as data_size,
                 ii.image_id::text as image_id_text,
                 f.id::text as file_id_text
          FROM __institution_image ii
          LEFT JOIN directus_files f ON CAST(f.id AS text) = CAST(ii.image_id AS text)
          WHERE ii.institution_id = $1
          ORDER BY ii.rank DESC, ii.position ASC
        `;
        const checkResult = await pool.query(checkQuery, [institution.id]);
        console.log(`🔍 [GET /institutions] Found ${checkResult.rows.length} image records for institution ${institution.id}`);
        
        if (checkResult.rows.length > 0) {
          checkResult.rows.forEach((row, idx) => {
            console.log(`  ${idx + 1}. image_id: ${row.image_id}, image_id_text: ${row.image_id_text}, file_id: ${row.file_id}, file_id_text: ${row.file_id_text}, has_data: ${row.has_data}, data_size: ${row.data_size}`);
          });
        }
        
        const imageQuery = `
          SELECT f.id, f.filename_download
          FROM __institution_image ii
          LEFT JOIN directus_files f ON CAST(f.id AS text) = CAST(ii.image_id AS text)
          WHERE ii.institution_id = $1
            AND f.data IS NOT NULL
            AND octet_length(f.data) > 0
          ORDER BY ii.rank DESC, ii.position ASC
          LIMIT 1
        `;
        const imageResult = await pool.query(imageQuery, [institution.id]);
          if (imageResult.rows.length > 0) {
          const imageFile = imageResult.rows[0];
          institution.image = `/api/files/${imageFile.id}`;
          institution.image_url = `/api/files/${imageFile.id}`;
          console.log(`✅ Loaded image for institution ${institution.id}: ${institution.image}`);
        } else {
          console.log(`⚠️ No valid image found for institution ${institution.id} (after filtering for data)`);
        }
      } catch (imageError) {
        console.warn(`⚠️ Could not load image for institution ${institution.id}:`, imageError.message);
      }
    }

    res.json({
      success: true,
      data: result.rows,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('❌ Error fetching institutions:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// GET /institutions/:id - Obținere instituție specifică
router.get('/institutions/:id', async (req, res) => {
  try {
    const { id } = req.params;    const query = `
      SELECT 
        i.*,
        it.name as type_name
      FROM __institution i
      LEFT JOIN __institution_type it ON i.type_id = it.id
      WHERE i.id = $1
    `;

    const result = await pool.query(query, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false,
        error: 'Institution not found' 
      });
    }

    const institution = result.rows[0];    res.json({
      success: true,
      data: institution
    });
  } catch (error) {
    console.error('❌ Error fetching institution:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// POST /institutions - Creare instituție nouă
router.post('/institutions', authenticateToken, requireeditor, async (req, res) => {
  try {
    console.log('🏛️ Creating institution:', req.body);
    console.log('👤 User creating institution:', {
      id: req.user.id,
      email: req.user.email,
      role: req.user.role,
      institution_id: req.user.institution_id
    });

    const institution = await InstitutionService.create(req.body);
    
    console.log('✅ Institution created successfully:', institution.name);

    res.status(201).json({
      success: true,
      data: institution,
      message: 'Institution created successfully'
    });

  } catch (error) {
    console.error('❌ Error creating institution:', error);
    
    // Handle duplicate detection
    if (error.message && error.message.includes('duplicate')) {
      return res.status(409).json({
        success: false,
        error: error.message,
        duplicates: error.duplicates || []
      });
    }
    
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// POST /institutions/legacy - DEPRECATED: Old SQL-based endpoint (kept for compatibility)
router.post('/institutions/legacy', authenticateToken, requireeditor, async (req, res) => {  try {
    const {
      name,
      description,
      description_en,
      type_id,
      city,
      county,
      address,
      telephone,
      email,
      website,
      facebook,
      instagram,
      youtube,
      twitter,
      image_url,
      is_public,
      latitude,
      longitude,
      founded,
      dissolved,
      wikipedia_url,
      digital_library_url,
      forceDuplicateCreation
    } = req.body;

    console.log('🏛️ [LEGACY] Creating institution:', req.body);

    // Validate required fields
    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'Name is required'
      });
    }

    // Check for duplicates unless forceDuplicateCreation is true
    if (!forceDuplicateCreation) {
      console.log('🔍 Checking for institution duplicates...');
      
      const duplicateQuery = `
        SELECT i.*, it.name as type_name
        FROM __institution i
        LEFT JOIN __institution_type it ON i.type_id = it.id
        WHERE LOWER(i.name) = LOWER($1)
      `;
      
      const duplicateResult = await pool.query(duplicateQuery, [name.trim()]);
      
      if (duplicateResult.rows.length > 0) {
        // Check for contextual matches (same city, county, or address)
        const potentialDuplicates = duplicateResult.rows.filter(existing => {
          const sameCity = existing.city && city && 
            existing.city.toLowerCase() === city.toLowerCase();
          
          const sameCounty = existing.county && county && 
            existing.county.toLowerCase() === county.toLowerCase();
          
          const sameAddress = existing.address && address && 
            existing.address.toLowerCase().includes(address.toLowerCase());
          
          return sameCity || sameCounty || sameAddress;
        });
        
        if (potentialDuplicates.length > 0) {
          return res.status(409).json({
            success: false,
            error: 'Possible duplicate institution detected',
            message: 'Există deja o instituție cu același nume și date contextuale asemănătoare în baza de date.',
            duplicates: potentialDuplicates.map(dup => ({
              id: dup.id,
              name: dup.name,
              type: dup.type_name,
              city: dup.city,
              county: dup.county,
              address: dup.address,
              description: dup.description ? dup.description.substring(0, 100) + '...' : null
            })),
            suggestion: 'Verificați dacă această instituție există deja în sistem sau modificați datele pentru a le diferenția.'
          });
        } else {
          // Same name but different context - log warning but allow creation
          console.log('⚠️ Creating institution with same name but different context:', {
            new: name,
            existing: duplicateResult.rows.map(i => `${i.name} (${i.city || 'unknown city'})`).join(', ')
          });
        }
      }
    } else {
      console.log('🔄 Forcing duplicate creation as requested by user');
    }

    const query = `
      INSERT INTO __institution (
        name, description, description_en, type_id, city, county, address,
        telephone, email, website, facebook_url, instagram_url, youtube_url, twitter_url,
        image_url, is_public, latitude, longitude, founded_year, closed_year,
        wikipedia_url, digital_library_url
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, 
        $16, $17, $18, $19, $20, $21, $22
      ) RETURNING *
    `;

    const values = [
      name, description, description_en, type_id, city, county, address,
      telephone, email, website, facebook, instagram, youtube, twitter,
      image_url, is_public, latitude, longitude, founded, dissolved,
      wikipedia_url, digital_library_url
    ];

    const result = await pool.query(query, values);
    const newInstitution = result.rows[0];

    console.log('✅ Institution created successfully:', newInstitution.name);

    res.status(201).json({
      success: true,
      data: newInstitution,
      message: 'Institution created successfully'
    });

  } catch (error) {
    console.error('❌ Error creating institution:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// PUT /institutions/:id - Actualizare instituție
router.put('/institutions/:id', authenticateToken, requireeditor, async (req, res) => {
  try {
    const { id } = req.params;    const {
      name,
      description,
      description_en,
      type_id,
      city,
      county,
      address,
      telephone,
      email,
      website,
      facebook,
      instagram,
      youtube,
      twitter,
      image_url,
      is_public,
      latitude,
      longitude,
      founded,
      dissolved,
      wikipedia_url,
      digital_library_url
    } = req.body;

    console.log('🏛️ Updating institution:', id, 'with data:', req.body);    const updateQuery = `
      UPDATE __institution SET
        name = $2,
        description = $3,
        description_en = $4,
        type_id = $5,
        city = $6,
        county = $7,
        address = $8,
        telephone = $9,
        email = $10,
        website = $11,
        facebook_url = $12,
        instagram_url = $13,
        youtube_url = $14,
        twitter_url = $15,
        image_url = $16,
        is_public = $17,
        latitude = $18,
        longitude = $19,
        founded_year = $20,
        closed_year = $21,
        wikipedia_url = $22,
        digital_library_url = $23,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING *
    `;

    const values = [
      id, name, description, description_en, type_id, city, county, address,
      telephone, email, website, facebook, instagram, youtube, twitter,
      image_url, is_public, latitude, longitude, founded, dissolved,
      wikipedia_url, digital_library_url
    ];

    const result = await pool.query(updateQuery, values);

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false,
        error: 'Institution not found' 
      });
    }

    console.log('✅ Institution updated successfully:', id);

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Institution updated successfully'
    });

  } catch (error) {
    console.error('❌ Error updating institution:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// DELETE /institutions/:id - Ștergere instituție
router.delete('/institutions/:id', authenticateToken, requireeditor, async (req, res) => {
  try {
    const { id } = req.params;
    
    console.log('🗑️ Deleting institution:', id);

    // Check if institution has associated content
    const checkQuery = `
      SELECT 
        (SELECT COUNT(*) FROM __production WHERE institution_id = $1) as productions_count,
        (SELECT COUNT(*) FROM __users WHERE institution_id = $1) as users_count
    `;
    
    const checkResult = await pool.query(checkQuery, [id]);
    const { productions_count, users_count } = checkResult.rows[0];

    if (productions_count > 0 || users_count > 0) {
      return res.status(400).json({
        success: false,
        error: `Cannot delete institution. It has ${productions_count} associated productions and ${users_count} users.`
      });
    }

    // Delete institution
    const result = await pool.query('DELETE FROM __institution WHERE id = $1 RETURNING *', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false,
        error: 'Institution not found' 
      });
    }

    console.log('✅ Institution deleted successfully:', id);

    res.json({ 
      success: true,
      message: 'Institution deleted successfully' 
    });
  } catch (error) {
    console.error('❌ Error deleting institution:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// ====================================
// WORKS ENDPOINTS
// ====================================

// GET /works - Listare lucrări cu filtrare și paginare
router.get('/works', optionalAuth, async (req, res) => {  try {    const {
      page = 1,
      limit = 10000,  // Increased to show all 6,762 works without limits
      search = '',
      category = '',
      genre = '',
      language = '',
      year = '',
      publicationPlace = '',
      authorId = '',
      sort = 'name_ro',
      order = 'asc'
    } = req.query;

    const offset = (page - 1) * limit;
    
    // Check if user is editor and needs institution filtering
    const isEditor = req.user && (req.user.role === 'editor' || req.user.role === 'Editor');
    const userInstitutionId = req.user?.institution_id;    // Build dynamic query with filters - simplified to avoid GROUP BY issues
    let query = `
      SELECT w.*,
             wc.name as category_name
      FROM __work w
      LEFT JOIN __work_category wc ON w.category_id = wc.id`;
    
    // For editors, add JOIN with productions to filter by institution
    if (isEditor && userInstitutionId) {
      query += `
      INNER JOIN __production prod ON w.id = prod.work_id`;
    }
    
    query += `
      WHERE 1=1
    `;

    const params = [];
    let paramIndex = 1;
    
    // Add institution filter for editors
    if (isEditor && userInstitutionId) {
      query += ` AND prod.institution_id = $${paramIndex}`;
      params.push(userInstitutionId);
      paramIndex++;
    }// Add search filter with diacritics normalization
    if (search || req.query.normalizedSearch) {
      const searchTerm = search || '';
      const normalizedSearchTerm = req.query.normalizedSearch || '';

      // Detect if search contains Romanian-specific patterns
      const isRomanianSearch = /[ăâîșțĂÂÎȘȚ]/.test(searchTerm) || 
                               searchTerm.toLowerCase().includes('noapte') ||
                               searchTerm.toLowerCase().includes('furtunoasa') ||
                               searchTerm.toLowerCase().includes('furtunoasă');      if (isRomanianSearch) {
        // For Romanian searches: Search ONLY in title fields (name_ro, name_original)
        query += ` AND (
          (w.name_ro ILIKE $${paramIndex} OR w.name_original ILIKE $${paramIndex})
          AND w.name_ro NOT LIKE '%;%'      -- Excludes combined programs
          AND w.name_ro NOT LIKE '%. O noapte furtunoasă%'  -- Excludes titles with "O noapte furtunoasă" AFTER dot
          AND w.name_ro NOT LIKE '%(%'      -- Excludes fragment variations
        )`;
        
        params.push(`%${searchTerm}%`);
        paramIndex++;        // Add normalized search if provided (for matching without diacritics)
        if (normalizedSearchTerm) {
          query += ` OR (
            (LOWER(w.name_ro) ILIKE $${paramIndex} OR LOWER(w.name_original) ILIKE $${paramIndex})
            AND w.name_ro NOT LIKE '%;%'
            AND w.name_ro NOT LIKE '%. O noapte furtunoasă%'
            AND w.name_ro NOT LIKE '%(%'
          )`;
          params.push(`%${normalizedSearchTerm.toLowerCase()}%`);
          paramIndex++;
        }      } else {
        // For non-Romanian searches: Search ONLY in title fields
        query += ` AND (
          w.name_ro ILIKE $${paramIndex} 
          OR w.name_original ILIKE $${paramIndex}`;
        
        params.push(`%${searchTerm}%`);
        paramIndex++;

        // Add normalized search if provided (for matching without diacritics)
        if (normalizedSearchTerm) {
          query += ` OR 
            LOWER(w.name_ro) ILIKE $${paramIndex}
            OR LOWER(w.name_original) ILIKE $${paramIndex}
          `;
          params.push(`%${normalizedSearchTerm.toLowerCase()}%`);
          paramIndex++;
        }
        
        query += `)`;
      }
    }

    // Add category filter
    if (category) {
      query += ` AND wc.name ILIKE $${paramIndex}`;
      params.push(`%${category}%`);
      paramIndex++;
    }

    // Add genre filter
    if (genre) {
      query += ` AND w.genre ILIKE $${paramIndex}`;
      params.push(`%${genre}%`);
      paramIndex++;
    }

    // Add language filter
    if (language) {
      query += ` AND w.language ILIKE $${paramIndex}`;
      params.push(`%${language}%`);
      paramIndex++;
    }    // Add year filter
    if (year) {
      query += ` AND (w.year_written = $${paramIndex} OR w.publication_year = $${paramIndex})`;
      params.push(year);
      paramIndex++;
    }    // Add publication place filter
    if (publicationPlace) {
      query += ` AND w.publication_place ILIKE $${paramIndex}`;
      params.push(`%${publicationPlace}%`);
      paramIndex++;
    }    // Add author filter
    if (authorId) {
      query += ` AND EXISTS (SELECT 1 FROM __work_author wa WHERE wa.work_id = w.id AND wa.author_id = $${paramIndex})`;
      params.push(authorId);
      paramIndex++;
    }

    // Add sorting
    const validSorts = ['id', 'name_ro', 'name_original', 'year_written', 'publication_year'];
    const validOrders = ['asc', 'desc'];
    
    if (validSorts.includes(sort) && validOrders.includes(order)) {
      query += ` ORDER BY w.${sort} ${order.toUpperCase()}`;
    } else {
      query += ` ORDER BY w.name_ro ASC`;
    }

    // Add pagination
    query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);    // Get total count
    let countQuery = `
      SELECT COUNT(DISTINCT w.id) 
      FROM __work w
      LEFT JOIN __work_category wc ON w.category_id = wc.id
      LEFT JOIN __work_author wa ON w.id = wa.work_id
      LEFT JOIN __person p ON wa.author_id = p.id
      WHERE 1=1
    `;
    
    const countParams = [];
    let countParamIndex = 1;    // Add search filter with diacritics normalization for count query
    if (search || req.query.normalizedSearch) {
      const searchTerm = search || '';
      const normalizedSearchTerm = req.query.normalizedSearch || '';

      // Detect if search contains Romanian-specific patterns
      const isRomanianSearch = /[ăâîșțĂÂÎȘȚ]/.test(searchTerm) || 
                               searchTerm.toLowerCase().includes('noapte') ||
                               searchTerm.toLowerCase().includes('furtunoasa') ||
                               searchTerm.toLowerCase().includes('furtunoasă');      if (isRomanianSearch) {
        // For Romanian searches: Search ONLY in title fields + Exclude combined programs
        countQuery += ` AND (
          (w.name_ro ILIKE $${countParamIndex} OR w.name_original ILIKE $${countParamIndex})
          AND w.name_ro NOT LIKE '%;%'      -- Excludes combined programs
          AND w.name_ro NOT LIKE '%.%'      -- Excludes subtitle variations
          AND w.name_ro NOT LIKE '%(%'      -- Excludes fragment variations
        )`;
        
        countParams.push(`%${searchTerm}%`);
        countParamIndex++;

        // Add normalized search if provided (for matching without diacritics)
        if (normalizedSearchTerm) {
          countQuery += ` OR (
            (LOWER(w.name_ro) ILIKE $${countParamIndex} OR LOWER(w.name_original) ILIKE $${countParamIndex})
            AND w.name_ro NOT LIKE '%;%'
            AND w.name_ro NOT LIKE '%.%'
            AND w.name_ro NOT LIKE '%(%'
          )`;
          countParams.push(`%${normalizedSearchTerm.toLowerCase()}%`);
          countParamIndex++;
        }
      } else {
        // For non-Romanian searches: Search ONLY in title fields
        countQuery += ` AND (
          w.name_ro ILIKE $${countParamIndex} 
          OR w.name_original ILIKE $${countParamIndex}`;
        
        countParams.push(`%${searchTerm}%`);
        countParamIndex++;

        // Add normalized search if provided (for matching without diacritics)
        if (normalizedSearchTerm) {
          countQuery += ` OR 
            LOWER(w.name_ro) ILIKE $${countParamIndex}
            OR LOWER(w.name_original) ILIKE $${countParamIndex}
          `;
          countParams.push(`%${normalizedSearchTerm.toLowerCase()}%`);
          countParamIndex++;
        }
        
        countQuery += `)`;
      }
    }

    if (category) {
      countQuery += ` AND wc.name ILIKE $${countParamIndex}`;
      countParams.push(`%${category}%`);
      countParamIndex++;
    }

    if (genre) {
      countQuery += ` AND w.genre ILIKE $${countParamIndex}`;
      countParams.push(`%${genre}%`);
      countParamIndex++;
    }

    if (language) {
      countQuery += ` AND w.language ILIKE $${countParamIndex}`;
      countParams.push(`%${language}%`);
      countParamIndex++;
    }    if (year) {
      countQuery += ` AND (w.year_written = $${countParamIndex} OR w.publication_year = $${countParamIndex})`;
      countParams.push(year);
      countParamIndex++;
    }    // Add publication place filter to count query
    if (publicationPlace) {
      countQuery += ` AND w.publication_place ILIKE $${countParamIndex}`;
      countParams.push(`%${publicationPlace}%`);
      countParamIndex++;
    }

    // Add author filter to count query
    if (authorId) {
      countQuery += ` AND wa.author_id = $${countParamIndex}`;
      countParams.push(authorId);
      countParamIndex++;
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);    // Transform data to match frontend expectations and get authors for each work
    const transformedData = await Promise.all(result.rows.map(async (work) => {
      // Get authors for this work
      let authors_names = '';
      try {
        const authorsQuery = `
          SELECT CONCAT(p.first_name, ' ', p.last_name) as author_name
          FROM __work_author wa
          LEFT JOIN __person p ON wa.author_id = p.id
          WHERE wa.work_id = $1
          ORDER BY wa.id ASC
        `;
        const authorsResult = await pool.query(authorsQuery, [work.id]);
        authors_names = authorsResult.rows.map(row => row.author_name).join(', ');
      } catch (err) {
        console.warn('Could not load authors for work', work.id, ':', err.message);
      }      return {
        ...work,
        title: work.name_ro || work.name_original || 'Lucrare fără titlu',
        originalTitle: work.name_original,
        category: work.category_name,
        authors_names,
        authors: authors_names ? authors_names.split(', ') : [],
        yearWritten: work.year_written,
        publicationYear: work.publication_year,
        publicationPlace: work.publication_place,
        imageUrl: work.image_url,
        wikipediaUrl: work.wikipedia_url,
        websiteUrl: work.website_url
      };
    }));console.log(`✅ Found ${result.rows.length} works (total: ${total})`);

    res.json({
      success: true,
      data: transformedData,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        totalPages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('❌ Error fetching works:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// GET /works/search-by-title - Căutare lucrări după titlu pentru maparea din spectacole
router.get('/works/search-by-title', async (req, res) => {

  try {
    const { title } = req.query;
    
    if (!title || !title.trim()) {
      return res.status(400).json({ 
        success: false, 
        error: 'Title parameter is required' 
      });
    }

    const searchTerm = title.trim();    // Use fuzzy matching with ILIKE and remove diacritics for better matching
    const query = `
      SELECT DISTINCT 
        w.id,
        w.name_ro,
        w.name_original,
        w.name_ro as title,
        w.original_title,
        w.description,
        w.description_en,
        w.short_desc,
        w.short_desc_en,
        w.genre,
        w.language,
        w.year_written,
        w.publication_year,
        wc.name as category_name,        -- Calculate relevance score based ONLY on title matches
        CASE 
          WHEN LOWER(w.name_ro) = LOWER($1) THEN 100
          WHEN LOWER(w.name_original) = LOWER($1) THEN 95
          WHEN LOWER(w.original_title) = LOWER($1) THEN 85
          WHEN w.name_ro ILIKE $2 THEN 75
          WHEN w.name_original ILIKE $2 THEN 70
          WHEN w.original_title ILIKE $2 THEN 60
          ELSE 0
        END as relevance_score,        -- Note: author information will be fetched separately
        NULL as authors_names
      FROM __work w
      LEFT JOIN __work_category wc ON w.category_id = wc.id
      WHERE (
        w.name_ro ILIKE $2
        OR w.name_original ILIKE $2
        OR w.original_title ILIKE $2
      )      GROUP BY w.id, w.name_ro, w.name_original, w.original_title, w.description, w.description_en, w.short_desc, w.short_desc_en, w.genre, w.language, w.year_written, w.publication_year, wc.name,
        CASE 
          WHEN LOWER(w.name_ro) = LOWER($1) THEN 100
          WHEN LOWER(w.name_original) = LOWER($1) THEN 95
          WHEN LOWER(w.original_title) = LOWER($1) THEN 85
          WHEN w.name_ro ILIKE $2 THEN 75
          WHEN w.name_original ILIKE $2 THEN 70
          WHEN w.original_title ILIKE $2 THEN 60
          ELSE 0
        END
      ORDER BY relevance_score DESC, w.name_ro ASC
      LIMIT 20
    `;

    const result = await pool.query(query, [searchTerm, `%${searchTerm}%`]);
    
      // Transform results to include best title match
    const works = result.rows.map(work => ({
      ...work,
      best_matching_title: 
        work.name_ro?.toLowerCase() === searchTerm.toLowerCase() ? work.name_ro :
        work.name_original?.toLowerCase() === searchTerm.toLowerCase() ? work.name_original :
        work.title?.toLowerCase() === searchTerm.toLowerCase() ? work.title :
        work.original_title?.toLowerCase() === searchTerm.toLowerCase() ? work.original_title :
        work.name_ro || work.name_original || work.title
    }));

    res.json({
      success: true,
      data: works,
      query: searchTerm,
      found: result.rows.length
    });

  } catch (error) {
    console.error('❌ Error searching works by title:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to search works by title' 
    });
  }
});

// GET /works/:id - Obținere lucrare specifică
router.get('/works/:id', async (req, res) => {
  try {
    const { id } = req.params;

    // First get the work details
    const workQuery = `
      SELECT 
        w.*,
        wc.name as category_name
      FROM __work w
      LEFT JOIN __work_category wc ON w.category_id = wc.id
      WHERE w.id = $1
    `;

    // Then get the authors separately
    const authorsQuery = `
      SELECT 
        p.id,
        CONCAT(p.first_name, ' ', p.last_name) as name,
        wa.role
      FROM __work_author wa
      JOIN __person p ON wa.author_id = p.id
      WHERE wa.work_id = $1
    `;    const [workResult, authorsResult] = await Promise.all([
      pool.query(workQuery, [id]),
      pool.query(authorsQuery, [id])
    ]);

    if (workResult.rows.length === 0) {
      return res.status(404).json({ 
        success: false,
        error: 'Work not found' 
      });
    }

    const work = workResult.rows[0];
    const authors = authorsResult.rows.map(author => ({
      id: author.id,
      name: author.name,
      role: author.role
    }));

    // Transform data to match frontend expectations
    const transformedWork = {
      ...work,
      title: work.name_ro,
      originalTitle: work.name_original,
      category: work.category_name,
      authors: authors,
      author_name: authors.length > 0 ? authors.map(a => a.name).join(', ') : null,
      yearWritten: work.year_written,
      publicationYear: work.publication_year,
      publicationPlace: work.publication_place,
      imageUrl: work.image_url,
      wikipediaUrl: work.wikipedia_url,
      websiteUrl: work.website_url
    };

    res.json({
      success: true,
      data: transformedWork
    });

  } catch (error) {
    console.error('❌ Error fetching work:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// POST /works - Creare lucrare nouă
router.post('/works', authenticateToken, requireeditor, async (req, res) => {
  try {
    console.log('🎭 Creating work:', req.body);
    console.log('👤 User creating work:', {
      id: req.user.id,
      email: req.user.email,
      role: req.user.role,
      institution_id: req.user.institution_id
    });

    const work = await WorkService.create(req.body);
    
    console.log('✅ Work created successfully:', work.name_ro);

    res.status(201).json({
      success: true,
      data: work,
      message: 'Work created successfully'
    });

  } catch (error) {
    console.error('❌ Error creating work:', error);
    
    // Handle duplicate detection
    if (error.message && error.message.includes('duplicate')) {
      return res.status(409).json({
        success: false,
        error: error.message,
        duplicates: error.duplicates || [],
        duplicate_warning: error.duplicate_warning
      });
    }
    
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// POST /works/legacy - DEPRECATED: Old SQL-based endpoint (kept for compatibility)
router.post('/works/legacy', authenticateToken, requireeditor, async (req, res) => {
  try {
    const {
      name_ro,
      name_original,
      category_id,
      description,
      description_en,
      short_desc,
      short_desc_en,
      genre,
      language,
      year_written,
      publication_year,
      publication_place,
      publisher,
      isbn,
      pages,
      image_url,
      wikipedia_url,
      website_url,
      goodreads_url,
      historical_context,      literary_analysis,
      reception_impact,
      notable_quotes,
      authors = [],
      forceDuplicateCreation // Flag to force creation despite duplicates
    } = req.body;

    console.log('🎭 [LEGACY] Creating work:', req.body);

    // Validate required fields
    if (!name_ro) {
      return res.status(400).json({ 
        success: false,
        error: 'Name in Romanian is required' 
      });
    }

    // Check for duplicates unless forceDuplicateCreation is true
    if (!forceDuplicateCreation) {
      console.log('🔍 Checking for work duplicates...');
      
      // Build duplicate detection query
      let duplicateQuery = `
        SELECT w.id, w.name_ro, w.name_original, w.genre, w.language, 
               w.year_written, w.publication_year, w.publication_place,
               wc.name as category_name
        FROM __work w
        LEFT JOIN __work_category wc ON w.category_id = wc.id
        WHERE 1=1
      `;
      const queryParams = [];
      let paramIndex = 1;

      // Check for exact title match (Romanian name)
      if (name_ro) {
        duplicateQuery += ` AND LOWER(w.name_ro) = LOWER($${paramIndex})`;
        queryParams.push(name_ro.trim());
        paramIndex++;
      }
      
      // Check for exact original title match
      if (name_original) {
        duplicateQuery += ` AND LOWER(w.name_original) = LOWER($${paramIndex})`;
        queryParams.push(name_original.trim());
        paramIndex++;
      }

      // Check for same premiere date if provided
      if (year_written) {
        duplicateQuery += ` AND w.year_written = $${paramIndex}`;
        queryParams.push(year_written);
        paramIndex++;
      }
      
      // Check for same publication year if provided
      if (publication_year) {
        duplicateQuery += ` AND w.publication_year = $${paramIndex}`;
        queryParams.push(publication_year);
        paramIndex++;
      }
      
      // Check for same publication place if provided
      if (publication_place) {
        duplicateQuery += ` AND LOWER(w.publication_place) = LOWER($${paramIndex})`;
        queryParams.push(publication_place.trim());
        paramIndex++;
      }
      
      // Check for same genre if provided
      if (genre) {
        duplicateQuery += ` AND LOWER(w.genre) = LOWER($${paramIndex})`;
        queryParams.push(genre.trim());
        paramIndex++;
      }
      
      // Check for same language if provided
      if (language) {
        duplicateQuery += ` AND LOWER(w.language) = LOWER($${paramIndex})`;
        queryParams.push(language.trim());
        paramIndex++;
      }
      
      duplicateQuery += ` LIMIT 5`; // Limit potential duplicates
      
      const duplicateResult = await pool.query(duplicateQuery, queryParams);
      
      if (duplicateResult.rows.length > 0) {
        console.log('⚠️ Potential duplicates found:', duplicateResult.rows.length);
        
        // Calculate similarity scores and prepare response
        const duplicates = duplicateResult.rows.map(duplicate => {
          let score = 0;
          let reasons = [];
          
          // Title match (already filtered by exact match)
          score += 40;
          reasons.push('Titlu identic');
          
          // Original title match
          if (duplicate.name_original && name_original && 
              duplicate.name_original.toLowerCase() === name_original.toLowerCase()) {
            score += 35;
            reasons.push('Titlu original identic');
          }

          // Year match (written or publication)
          const duplicateYear = duplicate.year_written || duplicate.publication_year;
          const newYear = year_written || publication_year;
          if (duplicateYear && newYear && duplicateYear === newYear) {
            score += 15;
            reasons.push(`An identic (${duplicateYear})`);
          }

          // Genre match
          if (duplicate.genre && genre && 
              duplicate.genre.toLowerCase() === genre.toLowerCase()) {
            score += 10;
            reasons.push(`Gen identic (${duplicate.genre})`);
          }
          
          return {
            id: duplicate.id,
            title: duplicate.name_ro,
            originalTitle: duplicate.name_original,
            genre: duplicate.genre,
            year: duplicateYear,
            category: duplicate.category_name,
            score,
            reasons
          };
        });
        
        // Filter out low-score matches (below 50% similarity)
        const significantDuplicates = duplicates.filter(d => d.similarity_score >= 50);
        
        if (significantDuplicates.length > 0) {
          console.log('🚫 Significant duplicates detected, returning 409');
          
          // Prepare duplicate warning response
          const duplicateResponse = {
            message: `S-au găsit ${significantDuplicates.length} lucrări similare în baza de date. Verifică dacă nu cumva acestea există deja.`,
            duplicates: significantDuplicates,
            suggestion: significantDuplicates.length === 1 
              ? 'Recomandăm să verifici lucrarea existentă înainte de a adăuga una nouă.'
              : 'Recomandăm să verifici lucrările existente înainte de a adăuga una nouă.',
            similarity_threshold: 50,
            detected_matches: significantDuplicates.length
          };
          
          return res.status(409).json({
            success: false,
            error: 'Duplicate work detected',
            duplicate_warning: duplicateResponse,
            ...duplicateResponse
          });
        }
      }
      
      console.log('✅ No significant duplicates found, proceeding with creation');
    } else {
      console.log('⚠️ Duplicate creation forced by user, skipping duplicate check');
    }

    // Generate a unique reference for the work
    const refQuery = 'SELECT MAX(CAST(SUBSTRING(reference FROM 2) AS BIGINT)) as max_ref FROM __work WHERE reference ~ \'^T[0-9]+$\'';
    const refResult = await pool.query(refQuery);
    const maxRef = refResult.rows[0].max_ref || 0;
    const newReference = `T${String(maxRef + 1).padStart(12, '0')}`;    const query = `
      INSERT INTO __work (
        reference, name_ro, name_original, category_id, description, 
        description_en, short_desc, short_desc_en, genre, language,
        year_written, publication_year, publication_place, publisher, 
        isbn, pages, image_url, wikipedia_url, website_url, 
        goodreads_url, historical_context, literary_analysis, reception_impact, 
        notable_quotes, bibliography
      ) VALUES (
        $1, $2, $3, $4, $5, 
        $6, $7, $8, $9, $10,
        $11, $12, $13, $14, $15, 
        $16, $17, $18, $19, $20, 
        $21, $22, $23, $24, $25
      ) RETURNING *
    `;

    const values = [
      newReference, 
      name_ro, 
      name_original, 
      category_id, 
      description, 
      description_en, 
      short_desc, 
      short_desc_en, 
      genre, 
      language,
      year_written, 
      publication_year, 
      publication_place, 
      publisher, 
      isbn, 
      pages, 
      image_url, 
      wikipedia_url, 
      website_url, 
      goodreads_url, 
      historical_context, 
      literary_analysis, 
      reception_impact, 
      notable_quotes,
      req.body.bibliography
    ];console.log('🎭 Executing work insert with', values.length, 'parameters for', 25, 'columns');
    console.log('📝 Work data being inserted:', {
      reference: newReference,
      title_ro: name_ro,
      title_original: name_original,
      category_id: category_id
    });

    const result = await pool.query(query, values);
    const newWork = result.rows[0];

    console.log('✅ Work created successfully:', newWork.name_ro);

    // Insert authors if provided
    if (authors && authors.length > 0) {
      for (let i = 0; i < authors.length; i++) {
        const author = authors[i];
        if (author.person_id) {
          await pool.query(
            'INSERT INTO __work_author (work_id, author_id, role) VALUES ($1, $2, $3)',
            [newWork.id, author.person_id, author.role || 'Autor']
          );
        }
      }
    }

    res.status(201).json({
      success: true,
      data: newWork,
      message: 'Work created successfully'
    });

  } catch (error) {
    console.error('❌ Error creating work:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// PUT /works/:id - Actualizare lucrare
router.put('/works/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name_ro,
      name_original,
      category_id,
      description,
      description_en,
      short_desc,
      short_desc_en,
      genre,
      language,
      year_written,
      publication_year,
      publication_place,
      publisher,
      isbn,
      pages,
      image_url,
      wikipedia_url,
      website_url,
      goodreads_url,
      historical_context,
      literary_analysis,
      reception_impact,
      notable_quotes,
      authors = []
    } = req.body;    // Update work
    const updateQuery = `
      UPDATE __work SET
        name_ro = $1,
        name_original = $2,
        category_id = $3,
        description = $4,
        description_en = $5,
        short_desc = $6,
        short_desc_en = $7,
        genre = $8,
        language = $9,
        year_written = $10,
        publication_year = $11,
        publication_place = $12,
        publisher = $13,
        isbn = $14,
        pages = $15,
        image_url = $16,
        wikipedia_url = $17,
        website_url = $18,
        goodreads_url = $19,
        historical_context = $20,
        literary_analysis = $21,
        reception_impact = $22,
        notable_quotes = $23,
        bibliography = $24,
        updated_at = NOW()
      WHERE id = $25
      RETURNING *
    `;

    const values = [
      name_ro, name_original, category_id, description, description_en,
      short_desc, short_desc_en, genre, language, year_written,
      publication_year, publication_place, publisher, isbn, pages,
      image_url, wikipedia_url, website_url, goodreads_url,
      historical_context, literary_analysis, reception_impact, notable_quotes,
      req.body.bibliography,
      id
    ];

    const result = await pool.query(updateQuery, values);

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false,
        error: 'Work not found' 
      });
    }

    // Update authors
    if (authors && authors.length > 0) {
      // Remove existing authors
      await pool.query('DELETE FROM __work_author WHERE work_id = $1', [id]);
      
      // Insert new authors
      for (let i = 0; i < authors.length; i++) {
        const author = authors[i];
        if (author.person_id) {
          await pool.query(
            'INSERT INTO __work_author (work_id, author_id, role) VALUES ($1, $2, $3)',
            [id, author.person_id, author.role || 'Autor']
          );
        }
      }
    }

    console.log('✅ Work updated successfully:', id);

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Work updated successfully'
    });

  } catch (error) {
    console.error('❌ Error updating work:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// DELETE /works/:id - Ștergere lucrare
router.delete('/works/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // Delete authors first (foreign key constraint)
    await pool.query('DELETE FROM __work_author WHERE work_id = $1', [id]);
    
    // Delete work
    const result = await pool.query('DELETE FROM __work WHERE id = $1 RETURNING *', [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false,
        error: 'Work not found' 
      });
    }

    res.json({ 
      success: true,
      message: 'Work deleted successfully' 
    });
  } catch (error) {
    console.error('❌ Error deleting work:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// ============= FILTER OPTIONS ENDPOINTS =============

// TEMPORARY DEBUG ENDPOINT - REMOVE AFTER DEBUGGING
router.get('/debug/vocabulary-requests', async (req, res) => {
  try {
    console.log('🐛 DEBUG: Checking vocabulary requests...');
    
    // Check total vocabulary requests
    const totalQuery = 'SELECT COUNT(*) as total FROM vocabulary_requests';
    const totalResult = await pool.query(totalQuery);
    
    // Check all vocabulary requests
    const allQuery = 'SELECT * FROM vocabulary_requests ORDER BY created_at DESC LIMIT 20';
    const allResult = await pool.query(allQuery);
    
    // Check production genre requests specifically
    const genreQuery = `SELECT * FROM vocabulary_requests WHERE entity_type = 'production' AND request_type = 'genre' ORDER BY created_at DESC`;
    const genreResult = await pool.query(genreQuery);
    
    // Check approved production genre requests
    const approvedQuery = `SELECT * FROM vocabulary_requests WHERE entity_type = 'production' AND request_type = 'genre' AND status = 'approved' ORDER BY created_at DESC`;
    const approvedResult = await pool.query(approvedQuery);
      // Check for 'Comedie neagra' specifically
    const comedieQuery = `SELECT * FROM vocabulary_requests WHERE requested_value ILIKE '%comedie%neagra%' OR requested_value ILIKE '%comedie%neagră%'`;
    const comedieResult = await pool.query(comedieQuery);
    
    res.json({
      success: true,
      debug: {
        total_vocabulary_requests: totalResult.rows[0].total,
        all_requests_sample: allResult.rows,
        production_genre_requests: genreResult.rows,
        approved_production_genre_requests: approvedResult.rows,
        comedie_neagra_requests: comedieResult.rows
      }
    });
  } catch (error) {
    console.error('❌ Debug vocabulary requests error:', error);
    res.status(500).json({ 
      success: false, 
      error: error.message 
    });
  }
});

// Get filter options for productions
router.get('/filter-options/productions', async (req, res) => {
  try {
    console.log('🔍 Getting production filter options...');
    
    // EMERGENCY FIX: Add missing entity_type column to vocabulary_requests table
    try {
      await pool.query(`
        ALTER TABLE vocabulary_requests 
        ADD COLUMN IF NOT EXISTS entity_type VARCHAR(50);
      `);
      console.log('✅ Added entity_type column to vocabulary_requests table');
      
      await pool.query(`
        ALTER TABLE vocabulary_requests 
        ADD COLUMN IF NOT EXISTS request_type VARCHAR(50);
      `);
      console.log('✅ Added request_type column to vocabulary_requests table');
        await pool.query(`
        ALTER TABLE vocabulary_requests 
        ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'pending';
      `);
      console.log('✅ Added status column to vocabulary_requests table');
      
      // Add requested_value column
      await pool.query(`
        ALTER TABLE vocabulary_requests 
        ADD COLUMN IF NOT EXISTS requested_value TEXT;
      `);
      console.log('✅ Added requested_value column to vocabulary_requests table');
    } catch (alterError) {
      console.log('⚠️ Columns may already exist:', alterError.message);
    }
      // Create vocabulary_requests table if it doesn't exist
    try {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS vocabulary_requests (
          id SERIAL PRIMARY KEY,
          entity_type VARCHAR(50),
          request_type VARCHAR(50),
          status VARCHAR(20) DEFAULT 'pending',
          requested_value TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      console.log('✅ vocabulary_requests table ensured');
    } catch (createError) {
      console.log('⚠️ Could not create vocabulary_requests table:', createError.message);
    }
    
    // DEBUG: Check if vocabulary_requests table exists and has data
    let tableCheckResult = { rows: [{ total: 0 }] };
    try {
      const tableCheckQuery = `SELECT COUNT(*) as total FROM vocabulary_requests`;
      tableCheckResult = await pool.query(tableCheckQuery);
      console.log('🎭 DEBUG - Total vocabulary_requests records:', tableCheckResult.rows[0].total);
    } catch (checkError) {
      console.log('⚠️ Could not check vocabulary_requests table:', checkError.message);
    }
    
    // Skip vocabulary_requests queries if they cause errors and use fallback data
    let genres = ['Dramă', 'Comedie', 'Tragedie', 'Musical', 'Operă', 'Balet'];
    let types = ['Teatru', 'Operă', 'Balet', 'Concert', 'Recital'];
    let languages = ['Română', 'Engleză', 'Franceză', 'Germană'];    // Get genres - from __production_genre table
    let existingGenres = [];
    try {
      const genresQuery = `
        SELECT DISTINCT pg.name as genre 
        FROM __production p
        LEFT JOIN __production_genre pg ON p.genre_id = pg.id
        WHERE pg.name IS NOT NULL AND pg.name != '' 
        ORDER BY pg.name
      `;
      const genresResult = await pool.query(genresQuery);
      existingGenres = genresResult.rows.map(row => row.genre);
    } catch (genreError) {
      console.log('⚠️ Could not fetch work genres:', genreError.message);
    }// Get approved genre vocabulary items
    const approvedGenresQuery = `
      SELECT DISTINCT requested_value 
      FROM vocabulary_requests 
      WHERE entity_type = 'production' 
        AND request_type = 'genre' 
        AND status = 'approved' 
        AND requested_value IS NOT NULL 
        AND requested_value != ''
      ORDER BY requested_value
    `;
    const approvedGenresResult = await pool.query(approvedGenresQuery);
    const approvedGenres = approvedGenresResult.rows.map(row => row.requested_value);
    
    // DEBUG: Log approved genres
    console.log('🎭 DEBUG - Approved genres from vocabulary_requests:', approvedGenres);
    console.log('🎭 DEBUG - Approved genres query result rows:', approvedGenresResult.rows.length);    // Add hardcoded genres from production forms (using values, not labels)
    const hardcodedGenres = [
      'drama', 'comedie', 'tragedie', 'musical', 'opera', 'balet', 'opereta', 
      'dans', 'concert', 'recital', 'spectacol_coregrafic', 'teatru_pentru_copii', 'altele'
    ];
    
    // Combine all sources: existing DB + approved vocabulary + hardcoded options
    let allGenres = [...new Set([...existingGenres, ...approvedGenres, ...hardcodedGenres])];
    genres = allGenres.sort();    // Get production types - from __production_type table via JOIN
    let existingTypes = [];
    try {
      const typesQuery = `
        SELECT DISTINCT pt.name as production_type 
        FROM __production p
        LEFT JOIN __production_type pt ON p.type_id = pt.id
        WHERE pt.name IS NOT NULL AND pt.name != '' 
        ORDER BY pt.name
      `;
      const typesResult = await pool.query(typesQuery);
      existingTypes = typesResult.rows.map(row => row.production_type);
    } catch (typeError) {
      console.log('⚠️ Could not fetch production types:', typeError.message);
    }
      // Get approved production type vocabulary items
    const approvedTypesQuery = `
      SELECT DISTINCT requested_value 
      FROM vocabulary_requests 
      WHERE entity_type = 'production' 
        AND request_type = 'type' 
        AND status = 'approved' 
        AND requested_value IS NOT NULL 
        AND requested_value != ''
      ORDER BY requested_value
    `;
    const approvedTypesResult = await pool.query(approvedTypesQuery);
    const approvedTypes = approvedTypesResult.rows.map(row => row.requested_value);    // Add hardcoded production types from production forms
    const hardcodedTypes = [
      'teatru', 'opera', 'balet', 'opereta', 'musical', 'dans', 'concert', 'spectacol_coupe', 'film', 'altele'
    ];
    
    // Combine all sources: existing DB + approved vocabulary + hardcoded options
    let allTypes = [...new Set([...existingTypes, ...approvedTypes, ...hardcodedTypes])];
    types = allTypes.sort();    // Get languages - from __language table via JOIN
    let existingLanguages = [];
    try {
      const languagesQuery = `
        SELECT DISTINCT l.name as language 
        FROM __production p
        LEFT JOIN __language l ON p.language_id = l.id
        WHERE l.name IS NOT NULL AND l.name != '' 
        ORDER BY l.name
      `;
      const languagesResult = await pool.query(languagesQuery);
      existingLanguages = languagesResult.rows.map(row => row.language);
    } catch (langError) {
      console.log('⚠️ Could not fetch production languages:', langError.message);
    }
      // Get approved language vocabulary items
    const approvedLanguagesQuery = `
      SELECT DISTINCT requested_value 
      FROM vocabulary_requests 
      WHERE entity_type = 'production' 
        AND request_type = 'language' 
        AND status = 'approved' 
        AND requested_value IS NOT NULL 
        AND requested_value != ''
      ORDER BY requested_value
    `;
    const approvedLanguagesResult = await pool.query(approvedLanguagesQuery);
    const approvedLanguages = approvedLanguagesResult.rows.map(row => row.requested_value);
      // Add hardcoded languages from production forms  
    const hardcodedLanguages = [
      'romana', 'engleza', 'franceza', 'germana', 'italiana', 'spaniola', 'rusa', 
      'maghiara', 'bulgara', 'sarba', 'ucraineana', 'altele'
    ];
    
    // Combine all sources: existing DB + approved vocabulary + hardcoded options
    const allLanguages = [...new Set([...existingLanguages, ...approvedLanguages, ...hardcodedLanguages])];
    languages = allLanguages.sort();// Get cities - primarily from institution cities, with fallback to venue parsing
    const citiesQuery = `
      SELECT DISTINCT city FROM (
        -- Get cities from institutions
        SELECT i.city 
        FROM __institution i
        INNER JOIN __production p ON p.institution_id = i.id
        WHERE i.city IS NOT NULL AND i.city != '' 
        
        UNION
          -- Add some common Romanian cities as fallback
        SELECT 'București' as city
        UNION
        SELECT 'Cluj-Napoca' as city
        UNION  
        SELECT 'Iași' as city
        UNION
        SELECT 'Timișoara' as city
        UNION
        SELECT 'Constanța' as city
      ) cities_union
      ORDER BY city
    `;
    const citiesResult = await pool.query(citiesQuery);
    const cities = citiesResult.rows.map(row => row.city);
    
    // Get institutions - from __institution table joined with productions
    const institutionsQuery = `
      SELECT DISTINCT i.name 
      FROM __institution i
      INNER JOIN __production p ON p.institution_id = i.id
      WHERE i.name IS NOT NULL AND i.name != ''
      ORDER BY i.name
    `;
    const institutionsResult = await pool.query(institutionsQuery);
    const institutions = institutionsResult.rows.map(row => row.name);
    
    // Get years from premiere_date
    const yearsQuery = `
      SELECT DISTINCT EXTRACT(YEAR FROM TO_DATE(premiere_date, 'YYYY-MM-DD')) as year
      FROM __production 
      WHERE premiere_date IS NOT NULL AND premiere_date != ''
      AND premiere_date ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
      ORDER BY year DESC
    `;
    const yearsResult = await pool.query(yearsQuery);
    const years = yearsResult.rows.map(row => row.year ? row.year.toString() : null).filter(Boolean);
    
    console.log('✅ Production filter options:', {
      genres: genres.length,
      types: types.length,
      languages: languages.length,
      cities: cities.length,
      institutions: institutions.length,
      years: years.length
    });
    
    res.json({
      success: true,
      data: {
        genres,
        types,
        languages,
        cities,
        institutions,
        years
      }
    });
  } catch (error) {
    console.error('❌ Error getting production filter options:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to get production filter options' 
    });  }
});

// Get filter options for works
router.get('/filter-options/works', async (req, res) => {
  try {
    console.log('🔍 Getting works filter options...');
      // Get ALL categories from __work_category table - no limits
    const categoriesQuery = `
      SELECT DISTINCT wc.name 
      FROM __work_category wc
      LEFT JOIN __work w ON w.category_id = wc.id
      WHERE wc.name IS NOT NULL AND wc.name != ''
      ORDER BY wc.name
    `;
    const categoriesResult = await pool.query(categoriesQuery);
    const existingCategories = categoriesResult.rows.map(row => row.name);
    
    // Get approved work category vocabulary items
    const approvedCategoriesQuery = `
      SELECT DISTINCT requested_value 
      FROM vocabulary_requests 
      WHERE entity_type = 'work' 
        AND request_type = 'category' 
        AND status = 'approved' 
        AND requested_value IS NOT NULL 
        AND requested_value != ''
      ORDER BY requested_value
    `;
    const approvedCategoriesResult = await pool.query(approvedCategoriesQuery);
    const approvedCategories = approvedCategoriesResult.rows.map(row => row.requested_value);
      // Add hardcoded categories from work forms
    const hardcodedCategories = [
      'Teatru', 'Roman', 'Poezie', 'Dramă', 'Nuvelă', 'Eseu', 'Proză', 'Operă', 'Operetă', 'Musical', 'Balet'
    ];
    
    // Combine all sources: existing DB + approved vocabulary + hardcoded options
    let allCategories = [...new Set([...existingCategories, ...approvedCategories, ...hardcodedCategories])];
    const categories = allCategories.sort();    // Get ALL genres from works table - no limits
    const genresQuery = `
      SELECT DISTINCT genre 
      FROM __work 
      WHERE genre IS NOT NULL 
        AND genre != '' 
        AND LENGTH(TRIM(genre)) > 1
      ORDER BY genre
    `;
    const genresResult = await pool.query(genresQuery);
    const existingGenres = genresResult.rows.map(row => row.genre);
    
    // Get approved work genre vocabulary items
    const approvedGenresQuery = `
      SELECT DISTINCT requested_value 
      FROM vocabulary_requests 
      WHERE entity_type = 'work' 
        AND request_type = 'genre' 
        AND status = 'approved' 
        AND requested_value IS NOT NULL 
        AND requested_value != ''
      ORDER BY requested_value
    `;
    const approvedGenresResult = await pool.query(approvedGenresQuery);
    const approvedGenres = approvedGenresResult.rows.map(row => row.requested_value);      // Add hardcoded genres from work forms
    const hardcodedGenres = [
      'Dramă', 'Comedie', 'Tragedie', 'Roman', 'Nuvelă', 'Poezie', 'Eseu', 'Proză scurtă', 'Epic', 'Liric'
    ];
    
    // Combine all sources: existing DB + approved vocabulary + hardcoded options
    let allGenres = [...new Set([...existingGenres, ...approvedGenres, ...hardcodedGenres])];
    const genres = allGenres.sort();    // Get ALL languages from works table - no limits
    const languagesQuery = `
      SELECT DISTINCT language 
      FROM __work 
      WHERE language IS NOT NULL 
        AND language != '' 
        AND LENGTH(TRIM(language)) > 1
      UNION
      SELECT DISTINCT original_language as language
      FROM __work 
      WHERE original_language IS NOT NULL 
        AND original_language != ''
        AND LENGTH(TRIM(original_language)) > 1
      ORDER BY language
    `;
    const languagesResult = await pool.query(languagesQuery);
    const existingLanguages = languagesResult.rows.map(row => row.language);
    
    // Get approved work language vocabulary items
    const approvedLanguagesQuery = `
      SELECT DISTINCT requested_value 
      FROM vocabulary_requests 
      WHERE entity_type = 'work' 
        AND request_type = 'language' 
        AND status = 'approved' 
        AND requested_value IS NOT NULL 
        AND requested_value != ''
      ORDER BY requested_value
    `;
    const approvedLanguagesResult = await pool.query(approvedLanguagesQuery);
    const approvedLanguages = approvedLanguagesResult.rows.map(row => row.requested_value);      // Add hardcoded languages from work forms
    const hardcodedLanguages = [
      'Română', 'Engleză', 'Franceză', 'Germană', 'Italiană', 'Spaniolă', 'Rusă', 'Maghiară'
    ];
    
    // Combine all sources: existing DB + approved vocabulary + hardcoded options
    let allLanguages = [...new Set([...existingLanguages, ...approvedLanguages, ...hardcodedLanguages])];
    const languages = allLanguages.sort();
      // Get publication places from works table - enhance with more data
    const publicationPlacesQuery = `
      SELECT DISTINCT publication_place 
      FROM __work 
      WHERE publication_place IS NOT NULL AND publication_place != '' 
      UNION
      SELECT DISTINCT c.name as publication_place
      FROM __work w
      INNER JOIN __country c ON w.country_id = c.id
      WHERE c.name IS NOT NULL AND c.name != ''
      ORDER BY publication_place
    `;
    const publicationPlacesResult = await pool.query(publicationPlacesQuery);
    const existingPublicationPlaces = publicationPlacesResult.rows.map(row => row.publication_place);
    
    // Get approved work publication place vocabulary items
    const approvedPublicationPlacesQuery = `
      SELECT DISTINCT requested_value 
      FROM vocabulary_requests 
      WHERE entity_type = 'work' 
        AND request_type = 'publication_place' 
        AND status = 'approved' 
        AND requested_value IS NOT NULL 
        AND requested_value != ''
      ORDER BY requested_value
    `;
    const approvedPublicationPlacesResult = await pool.query(approvedPublicationPlacesQuery);
    const approvedPublicationPlaces = approvedPublicationPlacesResult.rows.map(row => row.requested_value);
    
    // Combine existing and approved publication places, removing duplicates
    let allPublicationPlaces = [...new Set([...existingPublicationPlaces, ...approvedPublicationPlaces])];
    
    // Add fallback publication places if empty
    if (allPublicationPlaces.length === 0) {
      allPublicationPlaces = ['București', 'Cluj-Napoca', 'Iași', 'Paris', 'London', 'New York'];
    }
    const publicationPlaces = allPublicationPlaces.sort();
    
    // Get years from works table
    const yearsQuery = `
      SELECT DISTINCT year_written 
      FROM __work 
      WHERE year_written IS NOT NULL 
      ORDER BY year_written DESC
    `;
    const yearsResult = await pool.query(yearsQuery);
    const years = yearsResult.rows.map(row => row.year_written);
    
    // Get authors from work_author relationship
    const authorsQuery = `
      SELECT DISTINCT p.id, CONCAT(p.first_name, ' ', p.last_name) as name
      FROM __person p
      INNER JOIN __work_author wa ON p.id = wa.author_id
      INNER JOIN __work w ON wa.work_id = w.id
      WHERE p.first_name IS NOT NULL AND p.last_name IS NOT NULL
      ORDER BY name
    `;
    const authorsResult = await pool.query(authorsQuery);
    const authors = authorsResult.rows.map(row => ({
      id: row.id,
      name: row.name
    }));
    
    console.log('✅ Works filter options loaded:', {
      categories: categories.length,
      genres: genres.length,
      languages: languages.length,
      publicationPlaces: publicationPlaces.length,
      years: years.length,
      authors: authors.length
    });
    
    res.json({
      success: true,
      data: {
        categories,
        genres,
        languages,
        publicationPlaces,
        years,
        authors
      }
    });
  } catch (error) {
    console.error('❌ Error getting works filter options:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to get works filter options' 
    });  }
});

// Get filter options for institutions
router.get('/filter-options/institutions', async (req, res) => {
  try {
    console.log('🔍 Getting institution filter options...');
    
    // Get institution types
    const typesQuery = `
      SELECT DISTINCT type 
      FROM __institution 
      WHERE type IS NOT NULL 
        AND type != '' 
      ORDER BY type
    `;
    const typesResult = await pool.query(typesQuery);
    const types = typesResult.rows.map(row => row.type);
    
    // Get cities
    const citiesQuery = `
      SELECT DISTINCT city 
      FROM __institution 
      WHERE city IS NOT NULL 
        AND city != '' 
      ORDER BY city
    `;
    const citiesResult = await pool.query(citiesQuery);
    const cities = citiesResult.rows.map(row => row.city);
    
    // Get countries
    const countriesQuery = `
      SELECT DISTINCT c.name 
      FROM __institution i
      LEFT JOIN __country c ON i.country_id = c.id
      WHERE c.name IS NOT NULL 
        AND c.name != ''
      ORDER BY c.name
    `;
    const countriesResult = await pool.query(countriesQuery);
    const countries = countriesResult.rows.map(row => row.name);
    
    console.log(`✅ Found institution filter options: ${types.length} types, ${cities.length} cities, ${countries.length} countries`);
    
    res.json({
      success: true,
      data: {
        types,
        cities,
        countries
      }
    });
  } catch (error) {
    console.error('❌ Error getting institution filter options:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to get institution filter options' 
    });
  }
});

// Get filter options for persons
router.get('/filter-options/persons', async (req, res) => {
  try {
    console.log('🔍 Getting person filter options...');
      // Get professions from qualifier field with better filtering
    const professionsQuery = `
      SELECT DISTINCT qualifier 
      FROM __person 
      WHERE qualifier IS NOT NULL 
        AND qualifier != '' 
        AND qualifier != 'Unknown'
        AND LENGTH(TRIM(qualifier)) > 2
      ORDER BY qualifier
    `;
    const professionsResult = await pool.query(professionsQuery);
    const existingProfessions = professionsResult.rows.map(row => row.qualifier);
      // Get approved profession vocabulary items
    const approvedProfessionsQuery = `
      SELECT DISTINCT requested_value 
      FROM vocabulary_requests 
      WHERE entity_type = 'person' 
        AND request_type = 'profession' 
        AND status = 'approved' 
        AND requested_value IS NOT NULL 
        AND requested_value != ''
      ORDER BY requested_value
    `;
    const approvedProfessionsResult = await pool.query(approvedProfessionsQuery);
    const approvedProfessions = approvedProfessionsResult.rows.map(row => row.requested_value);
      // Add hardcoded professions from person forms
    const hardcodedProfessions = [
      'Actor', 'Actriță', 'Regizor', 'Dramaturg', 'Scenograf', 'Coregraf', 
      'Compozitor', 'Director artistic', 'Director executiv', 'Critic teatral', 
      'Profesor', 'Traducător', 'Producător', 'Scenograf lumini', 'Scenograf sunet', 'Altele'
    ];
    
    // Combine all sources: existing DB + approved vocabulary + hardcoded options
    let allProfessions = [...new Set([...existingProfessions, ...approvedProfessions, ...hardcodedProfessions])];
    const professions = allProfessions.sort();    // Get ALL countries from database - no restrictions
    let countries = [];
    
    try {
      // Get countries from persons table (nationality field)
      const nationalityQuery = `
        SELECT DISTINCT nationality as name
        FROM __person 
        WHERE nationality IS NOT NULL 
          AND nationality != '' 
          AND nationality != 'Unknown'
          AND LENGTH(TRIM(nationality)) > 1
        ORDER BY nationality
      `;
      const nationalityResult = await pool.query(nationalityQuery);
      const nationalityCountries = nationalityResult.rows.map(row => row.name);
      
      // Get countries from __country table
      const allCountriesQuery = `
        SELECT DISTINCT name 
        FROM __country 
        WHERE name IS NOT NULL AND name != ''
        ORDER BY name
      `;
      const allCountriesResult = await pool.query(allCountriesQuery);
      const allDbCountries = allCountriesResult.rows.map(row => row.name);
      
      // Get countries linked to persons via country_id
      const personCountriesQuery = `
        SELECT DISTINCT c.name 
        FROM __person p
        LEFT JOIN __country c ON p.country_id = c.id
        WHERE c.name IS NOT NULL AND c.name != ''
        ORDER BY c.name
      `;
      const personCountriesResult = await pool.query(personCountriesQuery);
      const personCountries = personCountriesResult.rows.map(row => row.name);
      
      // Combine all sources and remove duplicates
      countries = [...new Set([...nationalityCountries, ...allDbCountries, ...personCountries])].sort();
      
      console.log('✅ Got ALL countries from database (persons nationality + countries table + person links):', countries.length);
    } catch (error) {
      console.log('⚠️ Countries query failed, using fallback:', error.message);
      // Comprehensive fallback list
      countries = ['România', 'Germania', 'Franța', 'Italia', 'Austria', 'Ungaria', 'Bulgaria', 'Serbia', 'Marea Britanie', 'SUA', 'Spania', 'Rusia', 'Polonia', 'Cehia', 'Slovacia', 'Croația', 'Slovenia', 'Grecia', 'Turcia', 'Portugalia', 'Olanda', 'Belgia', 'Danemarca', 'Suedia', 'Norvegia', 'Finlanda', 'Elveția', 'Canada', 'Australia', 'Japonia', 'China', 'India', 'Brazilia', 'Argentina', 'Mexic', 'Chile', 'Peru', 'Columbia', 'Venezuela', 'Ecuador', 'Uruguay', 'Bolivia', 'Paraguay', 'Guyana', 'Suriname', 'Republica Moldova', 'Ucraina', 'Belarus', 'Lituania', 'Letonia', 'Estonia'];
    }
    
    console.log('✅ Person filter options:', {
      professions: professions.length,
      countries: countries.length
    });
    
    res.json({
      success: true,
      data: {
        professions,
        countries
      }
    });} catch (error) {
    console.error('❌ Error getting person filter options:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to get person filter options' 
    });
  }
});

// Get qualifications for persons dropdown
router.get('/qualifications', async (req, res) => {
  try {
    console.log('🔍 Getting qualifications...');
    
    // Get qualifications from qualifier field (where it looks like a qualification rather than profession)
    const qualificationsQuery = `
      SELECT DISTINCT qualifier 
      FROM __person 
      WHERE qualifier IS NOT NULL AND qualifier != '' 
      AND (qualifier ILIKE '%principal%' 
           OR qualifier ILIKE '%secundar%' 
           OR qualifier ILIKE '%asistent%' 
           OR qualifier ILIKE '%artistic%' 
           OR qualifier ILIKE '%executiv%'
           OR qualifier ILIKE '%director%'
           OR qualifier ILIKE '%critic%'
           OR qualifier ILIKE '%profesor%'
           OR qualifier ILIKE '%specialist%'
           OR qualifier ILIKE '%expert%')
      ORDER BY qualifier
    `;
    const qualificationsResult = await pool.query(qualificationsQuery);
    const existingQualifications = qualificationsResult.rows.map(row => row.qualifier);
    
    // Get approved qualification vocabulary items
    const approvedQualificationsQuery = `
      SELECT DISTINCT requested_value 
      FROM vocabulary_requests 
      WHERE entity_type = 'person' 
        AND request_type = 'qualification' 
        AND status = 'approved' 
        AND requested_value IS NOT NULL 
        AND requested_value != ''
      ORDER BY requested_value
    `;
    const approvedQualificationsResult = await pool.query(approvedQualificationsQuery);
    const approvedQualifications = approvedQualificationsResult.rows.map(row => row.requested_value);
      // Add hardcoded qualifications from person forms
    const hardcodedQualifications = [
      'Actor principal', 'Actor secundar', 'Regizor principal', 'Regizor asistent',
      'Dramaturg', 'Scenograf', 'Coregraf', 'Compozitor', 'Director artistic',
      'Director executiv', 'Critic teatral', 'Profesor', 'Traducător', 'Producător', 
      'Scenograf lumini', 'Scenograf sunet', 'Altele'
    ];
    
    // Combine all sources: existing DB + approved vocabulary + hardcoded options  
    let allQualifications = [...new Set([...existingQualifications, ...approvedQualifications, ...hardcodedQualifications])];
    const qualifications = allQualifications.sort();
    
    console.log('✅ Qualifications loaded:', {
      qualifications: qualifications.length
    });
    
    res.json(qualifications);  } catch (error) {
    console.error('❌ Error getting qualifications:', error);
    res.status(500).json([]);
  }
});

// Get countries for dropdown
router.get('/countries', async (req, res) => {
  try {
    console.log('🔍 Getting countries for dropdown...');
      // Get countries from both nationality field and __country table
    const countriesQuery = `
      SELECT DISTINCT c.name as nationality
      FROM __country c
      INNER JOIN __person p ON p.country_id = c.id
      WHERE c.name IS NOT NULL AND c.name != ''
      UNION
      SELECT DISTINCT nationality 
      FROM __person 
      WHERE nationality IS NOT NULL 
        AND nationality != '' 
        AND nationality != 'Unknown'
        AND LENGTH(TRIM(nationality)) > 1
      UNION
      SELECT DISTINCT 'România' as nationality
      UNION
      SELECT DISTINCT 'Germania' as nationality
      UNION
      SELECT DISTINCT 'Franța' as nationality
      UNION
      SELECT DISTINCT 'Italia' as nationality
      UNION
      SELECT DISTINCT 'Spania' as nationality
      UNION
      SELECT DISTINCT 'Marea Britanie' as nationality
      UNION
      SELECT DISTINCT 'SUA' as nationality
      UNION
      SELECT DISTINCT 'Canada' as nationality
      UNION
      SELECT DISTINCT 'Rusia' as nationality
      UNION
      SELECT DISTINCT 'Ucraina' as nationality
      UNION
      SELECT DISTINCT 'Republica Moldova' as nationality
      UNION
      SELECT DISTINCT 'Ungaria' as nationality
      UNION
      SELECT DISTINCT 'Bulgaria' as nationality
      UNION
      SELECT DISTINCT 'Serbia' as nationality
      ORDER BY nationality
    `;
    const result = await pool.query(countriesQuery);
    const countries = result.rows.map(row => row.nationality);
    
    console.log('✅ Countries loaded:', countries.length, 'items');
    
    res.json(countries);
  } catch (error) {
    console.error('❌ Error getting countries:', error);
    res.status(500).json([
      'România', 'Franța', 'Germania', 'Italia', 'Spania', 
      'Marea Britanie', 'SUA', 'Canada', 'Rusia', 'Ucraina', 
      'Republica Moldova', 'Ungaria', 'Bulgaria', 'Serbia'
    ]);
  }
});

// Get professions for persons dropdown
router.get('/professions', async (req, res) => {
  try {
    console.log('🔍 Getting professions for dropdown...');
    
    // Get professions from qualifier field with better filtering
    const professionsQuery = `
      SELECT DISTINCT qualifier 
      FROM __person 
      WHERE qualifier IS NOT NULL 
        AND qualifier != '' 
        AND qualifier != 'Unknown'
        AND LENGTH(TRIM(qualifier)) > 2
      ORDER BY qualifier
    `;
    const professionsResult = await pool.query(professionsQuery);
    const existingProfessions = professionsResult.rows.map(row => row.qualifier);
      // Get approved profession vocabulary items
    const approvedProfessionsQuery = `
      SELECT DISTINCT requested_value 
      FROM vocabulary_requests 
      WHERE entity_type = 'person' 
        AND request_type = 'profession' 
        AND status = 'approved' 
        AND requested_value IS NOT NULL 
        AND requested_value != ''
      ORDER BY requested_value
    `;
    const approvedProfessionsResult = await pool.query(approvedProfessionsQuery);
    const approvedProfessions = approvedProfessionsResult.rows.map(row => row.requested_value);
    
    // Combine existing and approved professions, removing duplicates
    let allProfessions = [...new Set([...existingProfessions, ...approvedProfessions])];
    
    // Add some default professions if the list is still empty
    if (allProfessions.length === 0) {
      allProfessions = [
        'Actor', 'Actriță', 'Regizor', 'Dramaturg', 'Scenograf', 'Coregraf', 
        'Compozitor', 'Director artistic', 'Director executiv', 'Critic teatral', 
        'Profesor', 'Traducător', 'Producător', 'Scenograf lumini', 'Scenograf sunet'
      ];
    }
    
    const professions = allProfessions.sort();
    
    console.log('✅ Professions loaded:', {
      professions: professions.length
    });
    
    res.json(professions);
  } catch (error) {
    console.error('❌ Error getting professions:', error);
    res.status(500).json([
      'Actor', 'Actriță', 'Regizor', 'Dramaturg', 'Scenograf', 'Coregraf', 
      'Compozitor', 'Director artistic', 'Director executiv', 'Critic teatral', 
      'Profesor', 'Traducător', 'Producător', 'Scenograf lumini', 'Scenograf sunet'
    ]);
  }
});

// ============= ASSOCIATION ENDPOINTS =============

// GET /productions/:id/persons - Get persons associated with a production
router.get('/productions/:id/persons', async (req, res) => {  try {
    const { id } = req.params;

    // Combined query to get both cast and performance data
    const query = `
      WITH cast_data AS (
        SELECT 
          p.id,
          p.first_name,
          p.last_name,
          p.qualifier,
          c.code as role,
          c.code as cast_role,
          p.qualifier as profession,
          'cast' as source_type
        FROM __cast c
        LEFT JOIN __person p ON c.performer_id = p.id
        WHERE c.production_id = $1
      ),      performance_data AS (
        SELECT 
          p.id,
          p.first_name,
          p.last_name,
          p.qualifier,
          CASE 
            WHEN pf.rank = 1 THEN 'Autor'
            WHEN pf.rank = 2 THEN 'Regizor'
            WHEN pf.rank = 3 THEN 'Actor principal'
            WHEN pf.rank > 3 THEN 'Colaborator'
            ELSE CONCAT('Rol ', pf.rank)
          END as role,
          CASE 
            WHEN pf.rank = 1 THEN 'Autor'
            WHEN pf.rank = 2 THEN 'Regizor'
            WHEN pf.rank = 3 THEN 'Actor principal'
            WHEN pf.rank > 3 THEN 'Colaborator'
            ELSE CONCAT('Rol ', pf.rank)
          END as cast_role,
          p.qualifier as profession,
          'performance' as source_type
        FROM __performance pf
        LEFT JOIN __person p ON pf.performer_id = p.id
        WHERE pf.production_id = $1
      ),
      combined_data AS (
        SELECT * FROM performance_data
        UNION ALL
        SELECT * FROM cast_data
        WHERE id NOT IN (SELECT id FROM performance_data WHERE id IS NOT NULL)
      )
      SELECT 
        id,
        first_name,
        last_name,
        qualifier,
        role,
        cast_role,
        profession,
        source_type
      FROM combined_data
      WHERE id IS NOT NULL
      ORDER BY 
        CASE 
          WHEN source_type = 'performance' THEN 0 
          ELSE 1 
        END,
        last_name, 
        first_name
    `;    const result = await pool.query(query, [id]);
    
    res.json({
      success: true,
      persons: result.rows
    });
  } catch (error) {
    console.error('❌ Error getting persons for production:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to get persons for production' 
    });
  }
});

// GET /productions/:id/works - Get works associated with a production
router.get('/productions/:id/works', async (req, res) => {
  try {
    const { id } = req.params;

    // Ensure junction table exists and check if we can use it
    const useJunctionTable = await ensureProductionWorkTable();

    let result;
    if (useJunctionTable) {
      // Use junction table for multiple works with roles and ranking
      result = await pool.query(`
        SELECT DISTINCT w.*, pw.role, pw.rank
        FROM __work w
        JOIN __production_work pw ON w.id = pw.work_id
        WHERE pw.production_id = $1
        ORDER BY pw.rank ASC, w.name_ro ASC
      `, [id]);
    } else {
      // Legacy approach - single work via work_id
      result = await pool.query(`
        SELECT DISTINCT w.*
        FROM __work w
        JOIN __production p ON w.id = p.work_id
        WHERE p.id = $1
      `, [id]);
    }

    console.log(`✅ Found ${result.rows.length} works for production ${id} using ${useJunctionTable ? 'junction table' : 'legacy'} approach`);
    
    res.json(result.rows); // Return array directly for compatibility
  } catch (error) {
    console.error('❌ Error getting works for production:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to get works for production' 
    });
  }
});

// POST /productions/:id/works - Update works associated with a production
router.post('/productions/:id/works', authenticateToken, requireeditor, async (req, res) => {
  try {
    const { id } = req.params;
    const { workIds = [] } = req.body;

    console.log(`🔄 Updating works for production ${id}:`, workIds);

    // Validate production exists
    const productionCheck = await pool.query('SELECT id FROM __production WHERE id = $1', [id]);
    if (productionCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Production not found'
      });
    }

    // Validate all work IDs exist
    if (workIds.length > 0) {
      const workPlaceholders = workIds.map((_, index) => `$${index + 1}`).join(', ');
      const workCheck = await pool.query(
        `SELECT id FROM __work WHERE id IN (${workPlaceholders})`,
        workIds
      );
      
      if (workCheck.rows.length !== workIds.length) {
        const foundIds = workCheck.rows.map(row => row.id);
        const missingIds = workIds.filter(id => !foundIds.includes(id));
        return res.status(400).json({
          success: false,
          error: `Works not found: ${missingIds.join(', ')}`
        });
      }
    }

    // Ensure junction table exists and use it
    const useJunctionTable = await ensureProductionWorkTable();
    
    if (!useJunctionTable) {
      console.log('⚠️ Falling back to legacy work_id approach');
    }

    if (useJunctionTable) {
      // Use junction table approach for multiple works
      const client = await pool.connect();
      
      try {
        await client.query('BEGIN');

        // Remove existing associations
        await client.query('DELETE FROM __production_work WHERE production_id = $1', [id]);

        // Add new associations
        for (let i = 0; i < workIds.length; i++) {
          const workId = workIds[i];
          const rank = i + 1;
          const role = i === 0 ? 'primary' : 'secondary';
          
          await client.query(`
            INSERT INTO __production_work (production_id, work_id, role, rank)
            VALUES ($1, $2, $3, $4)
          `, [id, workId, role, rank]);
        }

        // Update main production table with primary work
        const primaryWorkId = workIds.length > 0 ? workIds[0] : null;
        await client.query(
          'UPDATE __production SET work_id = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
          [id, primaryWorkId]
        );

        await client.query('COMMIT');
        console.log(`✅ Updated ${workIds.length} work associations using junction table`);

      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }

    } else {
      // Legacy approach - only handle primary work
      const primaryWorkId = workIds.length > 0 ? workIds[0] : null;
      
      await pool.query(
        'UPDATE __production SET work_id = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $1',
        [id, primaryWorkId]
      );

      if (workIds.length > 1) {
        console.warn(`⚠️ Multiple works provided for production ${id}, but only primary work ${primaryWorkId} was associated. Junction table needed for multiple works.`);
      }
    }

    // Return the updated works using the appropriate query
    let result;
    if (useJunctionTable) {
      result = await pool.query(`
        SELECT DISTINCT w.*, pw.role, pw.rank
        FROM __work w
        JOIN __production_work pw ON w.id = pw.work_id
        WHERE pw.production_id = $1
        ORDER BY pw.rank ASC
      `, [id]);
    } else {
      result = await pool.query(`
        SELECT DISTINCT w.*
        FROM __work w
        JOIN __production p ON w.id = p.work_id
        WHERE p.id = $1
      `, [id]);
    }

    res.json({
      success: true,
      message: 'Works updated successfully',
      works: result.rows
    });

  } catch (error) {
    console.error('❌ Error updating works for production:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update works for production'
    });
  }
});

// GET /productions/:id/institutions - Get institutions associated with a production
router.get('/productions/:id/institutions', async (req, res) => {
  try {
    const { id } = req.params;
    const query = `
      SELECT DISTINCT i.*
      FROM __institution i
      JOIN __production p ON i.id = p.institution_id
      WHERE p.id = $1
    `;

    const result = await pool.query(query, [id]);
    
    
    res.json({
      success: true,
      institutions: result.rows
    });
  } catch (error) {
    console.error('❌ Error getting institutions for production:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to get institutions for production' 
    });
  }
});

// GET /persons/:id/productions - Get productions where a person appears
router.get('/persons/:id/productions', async (req, res) => {
  try {
    const { id } = req.params;    console.log('👤🎭 Getting productions for person:', id);

    const query = `
      SELECT DISTINCT 
        p.*,
        i.name as institution_name,
        c.character as character_name,
        c.rank as cast_rank
      FROM __production p
      JOIN __cast c ON p.id = c.production_id
      JOIN __person per ON c.performer_id = per.id
      LEFT JOIN __institution i ON p.institution_id = i.id
      WHERE per.id = $1
      ORDER BY p.premiere_date DESC, p.title
    `;

    const result = await pool.query(query, [id]);
    
    
    res.json({
      success: true,    productions: result.rows
    });
  } catch (error) {
    console.error('❌ Error getting productions for person:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to get productions for person' 
    });
  }
});

// GET /persons/:id/works - Get works associated with a person as author
router.get('/persons/:id/works', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('👤📚 Getting works for person:', id);

    const query = `
      SELECT DISTINCT 
        w.*,
        wc.name as category_name,
        wa.role as author_role
      FROM __work w
      JOIN __work_author wa ON w.id = wa.work_id
      LEFT JOIN __work_category wc ON w.category_id = wc.id
      WHERE wa.author_id = $1
      ORDER BY w.name_ro, w.name_original
    `;

    const result = await pool.query(query, [id]);
    
    
    res.json({
      success: true,
      works: result.rows
    });
  } catch (error) {
    console.error('❌ Error getting works for person:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to get works for person' 
    });
  }
});

// GET /institutions/:id/persons - Get persons associated with an institution
router.get('/institutions/:id/persons', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('🏛️👥 Getting persons for institution:', id);

    // Enhanced query to include role information from cast and performance tables
    const query = `
      WITH person_roles AS (
        SELECT DISTINCT 
          p.*,
          CONCAT(p.first_name, ' ', p.last_name) as full_name,
          COUNT(DISTINCT prod.id) as productions_count,
          -- Collect roles from cast table
          ARRAY_AGG(DISTINCT CASE WHEN c.code IS NOT NULL AND c.code != '' THEN c.code END) 
            FILTER (WHERE c.code IS NOT NULL AND c.code != '') as cast_roles,
          -- Collect roles from performance table based on rank
          ARRAY_AGG(DISTINCT CASE 
            WHEN pf.rank = 1 THEN 'Autor'
            WHEN pf.rank = 2 THEN 'Regizor'
            WHEN pf.rank = 3 THEN 'Actor principal'
            WHEN pf.rank > 3 THEN 'Participant'
            ELSE NULL
          END) FILTER (WHERE pf.rank IS NOT NULL) as performance_roles,
          -- Determine primary role based on qualifier, profession, or most common cast role
          CASE 
            WHEN p.qualifier IS NOT NULL AND p.qualifier != '' THEN p.qualifier
            WHEN COUNT(CASE WHEN c.code ILIKE '%regizor%' OR c.code ILIKE '%director%' THEN 1 END) > 0 THEN 'Regizor'
            WHEN COUNT(CASE WHEN c.code ILIKE '%actor%' OR c.code ILIKE '%actriță%' THEN 1 END) > 0 THEN 'Actor'
            WHEN COUNT(CASE WHEN c.code ILIKE '%dramaturg%' OR c.code ILIKE '%autor%' THEN 1 END) > 0 THEN 'Dramaturg'
            WHEN COUNT(CASE WHEN c.code ILIKE '%scenograf%' THEN 1 END) > 0 THEN 'Scenograf'
            WHEN COUNT(CASE WHEN c.code ILIKE '%coregraf%' THEN 1 END) > 0 THEN 'Coregraf'
            ELSE 'Colaborator'
          END as primary_role
        FROM __person p
        JOIN __cast c ON p.id = c.performer_id
        JOIN __production prod ON c.production_id = prod.id
        LEFT JOIN __performance pf ON pf.performer_id = p.id AND pf.production_id = prod.id
        WHERE prod.institution_id = $1
        GROUP BY p.id, p.first_name, p.last_name, p.biography, p.birth_year, p.death_year, 
                 p.image_url, p.qualifier, p.country_id, p.other_names, p.sex, p.nationality
      )
      SELECT 
        *,
        -- Create a consolidated role description
        CASE 
          WHEN array_length(cast_roles, 1) > 0 AND array_length(performance_roles, 1) > 0 THEN
            CONCAT(primary_role, ' (', array_to_string(cast_roles || performance_roles, ', '), ')')
          WHEN array_length(cast_roles, 1) > 0 THEN
            CONCAT(primary_role, ' (', array_to_string(cast_roles, ', '), ')')
          WHEN array_length(performance_roles, 1) > 0 THEN
            CONCAT(primary_role, ' (', array_to_string(performance_roles, ', '), ')')
          ELSE primary_role
        END as role_description
      FROM person_roles
      ORDER BY 
        CASE primary_role
          WHEN 'Regizor' THEN 1
          WHEN 'Director artistic' THEN 2
          WHEN 'Dramaturg' THEN 3
          WHEN 'Actor' THEN 4
          WHEN 'Scenograf' THEN 5
          WHEN 'Coregraf' THEN 6
          ELSE 7
        END,
        last_name, first_name
    `;

    const result = await pool.query(query, [id]);
    
    console.log(`✅ Found ${result.rows.length} persons with roles for institution ${id}`);
    if (result.rows.length > 0) {
      console.log('🔍 Sample person with role:', {
        name: `${result.rows[0].first_name} ${result.rows[0].last_name}`,
        primary_role: result.rows[0].primary_role,
        role_description: result.rows[0].role_description,
        cast_roles: result.rows[0].cast_roles,
        performance_roles: result.rows[0].performance_roles
      });
    }
    
    res.json({
      success: true,
      persons: result.rows
    });  } catch (error) {
    console.error('❌ Error getting persons for institution:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      detail: error.detail,
      hint: error.hint,
      position: error.position
    });
    res.status(500).json({ 
      success: false,
      error: 'Failed to get persons for institution',
      details: error.message
    });
  }
});

// GET /institutions/:id/productions - Get productions for an institution
router.get('/institutions/:id/productions', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('🏛️🎭 Getting productions for institution:', id);

    const query = `
      SELECT p.*, i.name as institution_name
      FROM __production p
      LEFT JOIN __institution i ON p.institution_id = i.id
      WHERE p.institution_id = $1
      ORDER BY p.premiere_date DESC, p.title
    `;

    const result = await pool.query(query, [id]);
    
    
    res.json({
      success: true,
      productions: result.rows
    });
  } catch (error) {
    console.error('❌ Error getting productions for institution:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to get productions for institution' 
    });
  }
});

// GET /institutions/:id/works - Get works performed by an institution
router.get('/institutions/:id/works', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('🏛️📚 Getting works for institution:', id);

    const query = `
      SELECT DISTINCT w.*
      FROM __work w
      JOIN __production p ON w.id = p.work_id
      WHERE p.institution_id = $1
      ORDER BY w.name_ro, w.name_original
    `;

    const result = await pool.query(query, [id]);
    
    
    res.json({
      success: true,
      works: result.rows
    });
  } catch (error) {
    console.error('❌ Error getting works for institution:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to get works for institution' 
    });
  }
});

// GET /works/:id/productions - Get productions that performed a work
router.get('/works/:id/productions', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('📚🎭 Getting productions for work:', id);

    const query = `
      SELECT DISTINCT 
        p.*,
        i.name as institution_name
      FROM __production p
      LEFT JOIN __institution i ON p.institution_id = i.id
      WHERE p.work_id = $1
      ORDER BY p.premiere_date DESC, p.title
    `;

    const result = await pool.query(query, [id]);
    
    console.log(`✅ Found ${result.rows.length} productions for work ${id}`);
    
    res.json({
      success: true,
      productions: result.rows
    });
  } catch (error) {
    console.error('❌ Error getting productions for work:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to get productions for work' 
    });
  }
});

// GET /works/:id/persons - Get persons associated with a work through direct work-author associations
router.get('/works/:id/persons', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('📚👥 Getting persons for work:', id);

    const query = `
      SELECT DISTINCT 
        p.*,
        CONCAT(p.first_name, ' ', p.last_name) as full_name,
        wa.role as person_role,
        wa.role as cast_role
      FROM __person p
      JOIN __work_author wa ON p.id = wa.author_id
      WHERE wa.work_id = $1
      ORDER BY p.last_name, p.first_name
    `;

    const result = await pool.query(query, [id]);
    
    res.json({
      success: true,
      persons: result.rows
    });
  } catch (error) {
    console.error('❌ Error getting persons for work:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to get persons for work' 
    });
  }
});

// ============= REVERSE ASSOCIATION ENDPOINTS FOR INSTITUTIONS =============

// GET /persons/:id/institutions - Get institutions where a person worked
router.get('/persons/:id/institutions', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('👤🏛️ Getting institutions for person:', id);    const query = `
      SELECT DISTINCT 
        i.*,
        COUNT(DISTINCT prod.id) as productions_count
      FROM __institution i
      JOIN __production prod ON i.id = prod.institution_id
      JOIN __cast c ON prod.id = c.production_id
      WHERE c.performer_id = $1
      GROUP BY i.id
      ORDER BY i.name
    `;

    const result = await pool.query(query, [id]);
    
    console.log(`✅ Found ${result.rows.length} institutions for person ${id}`);
    
    res.json({
      success: true,
      institutions: result.rows
    });
  } catch (error) {
    console.error('❌ Error getting institutions for person:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to get institutions for person' 
    });
  }
});

// GET /works/:id/institutions - Get institutions that performed a work
router.get('/works/:id/institutions', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('📚🏛️ Getting institutions for work:', id);    const query = `
      SELECT DISTINCT 
        i.*,
        COUNT(DISTINCT prod.id) as productions_count
      FROM __institution i
      JOIN __production prod ON i.id = prod.institution_id
      WHERE prod.work_id = $1
      GROUP BY i.id
      ORDER BY i.name
    `;

    const result = await pool.query(query, [id]);
    
    
    res.json({
      success: true,
      institutions: result.rows
    });
  } catch (error) {
    console.error('❌ Error getting institutions for work:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to get institutions for work' 
    });  }
});

// ============= HOMEPAGE SETTINGS =============

// Get homepage settings (public endpoint)
router.get('/homepage/settings', async (req, res) => {
  try {
    console.log('🏠 Public homepage settings requested');
    
    const result = await pool.query(`
      SELECT * FROM homepage_settings WHERE id = 1
    `);
    
    let settings;
    if (result.rows.length === 0) {
      // Return default settings if none exist
      settings = {
        id: 1,
        hero_background_image: '/assets/images/bg-hero.jpg',
        recent_section_title: 'Date noi introduse',
        show_latest_items: true
      };
    } else {
      settings = result.rows[0];
    }
      res.json({
      success: true,
      data: settings
    });
  } catch (error) {
    console.error('❌ Error fetching public homepage settings:', error);
    res.json({
      success: true,
      data: {
        id: 1,
        hero_background_image: '/assets/images/bg-hero.jpg',
        recent_section_title: 'Date noi introduse',
        show_latest_items: true,
        use_separate_pages: false
      }
    });
  }
});

// Get latest items for homepage (public endpoint)
router.get('/homepage/latest-items', async (req, res) => {
  try {
    console.log('🏠 Public latest items requested');
    const limit = parseInt(req.query.limit) || 6;
    
    // Get latest items from all entities
    const latestItemsQuery = `
      (        SELECT 
          'person' as type,
          id,
          CONCAT(first_name, ' ', last_name) as title,
          COALESCE(SUBSTRING(biography, 1, 200), 'Persoană din domeniul teatral') as description,
          image_url,
          birth_year::text as date_info,
          'person' as entity_type,
          COALESCE(updated_at, NOW()) as sort_date
        FROM __person 
        WHERE first_name IS NOT NULL AND last_name IS NOT NULL
        ORDER BY COALESCE(updated_at, NOW()) DESC
        LIMIT ${Math.ceil(limit / 4)}
      )
      UNION ALL
      (        SELECT 
          'production' as type,
          id,
          title,
          COALESCE(SUBSTRING(description, 1, 200), 'Producție teatrală') as description,
          image_url,
          premiere_date::text as date_info,
          'production' as entity_type,
          COALESCE(updated_at, premiere_date::timestamp, NOW()) as sort_date
        FROM __production 
        WHERE title IS NOT NULL
        ORDER BY COALESCE(updated_at, premiere_date::timestamp, NOW()) DESC
        LIMIT ${Math.ceil(limit / 4)}
      )
      UNION ALL
      (
        SELECT 
          'work' as type,
          id,
          title,
          COALESCE(SUBSTRING(description, 1, 200), 'Lucrare teatrală') as description,
          image_url,
          genre as date_info,
          'work' as entity_type,
          COALESCE(updated_at, created_at, NOW()) as sort_date
        FROM __work 
        WHERE title IS NOT NULL
        ORDER BY COALESCE(updated_at, created_at, NOW()) DESC
        LIMIT ${Math.ceil(limit / 4)}
      )
      UNION ALL
      (        SELECT 
          'institution' as type,
          id,
          name as title,
          COALESCE(SUBSTRING(description, 1, 200), 'Instituție teatrală') as description,
          image_url,
          address as date_info,
          'institution' as entity_type,
          COALESCE(updated_at, NOW()) as sort_date
        FROM __institution 
        WHERE name IS NOT NULL
        ORDER BY COALESCE(updated_at, NOW()) DESC
        LIMIT ${Math.ceil(limit / 4)}
      )
      ORDER BY sort_date DESC
      LIMIT $1
    `;
    
    const result = await pool.query(latestItemsQuery, [limit]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('❌ Error fetching public latest items:', error);
    res.json({
      success: true,
      data: []
    });
  }
});

// ============= PERSON RELATIONSHIP MANAGEMENT ENDPOINTS =============

// POST /persons/:id/works - Add work association to person
router.post('/persons/:id/works', authenticateToken, requireeditor, async (req, res) => {
  try {
    const { id } = req.params;
    const { workId } = req.body;
    
    console.log(`👤📚 Adding work ${workId} to person ${id}`);

    // Check if person exists
    const personCheck = await pool.query('SELECT id FROM __person WHERE id = $1', [id]);
    if (personCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Person not found'
      });
    }

    // Check if work exists
    const workCheck = await pool.query('SELECT id FROM __work WHERE id = $1', [workId]);
    if (workCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Work not found'
      });
    }

    // Check if association already exists
    const existingAssociation = await pool.query(
      'SELECT id FROM __work_author WHERE work_id = $1 AND author_id = $2',
      [workId, id]
    );

    if (existingAssociation.rows.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Association already exists'
      });
    }

    // Create association in __work_author table
    await pool.query(
      'INSERT INTO __work_author (work_id, author_id, role) VALUES ($1, $2, $3)',
      [workId, id, 'Author']
    );

    console.log(`✅ Successfully added work ${workId} to person ${id}`);

    res.json({
      success: true,
      message: 'Work association added successfully'
    });

  } catch (error) {
    console.error('❌ Error adding work to person:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to add work association'
    });
  }
});

// DELETE /persons/:id/works/:workId - Remove work association from person
router.delete('/persons/:id/works/:workId', authenticateToken, requireeditor, async (req, res) => {
  try {
    const { id, workId } = req.params;
    
    console.log(`👤📚 Removing work ${workId} from person ${id}`);

    // Remove association from __work_author table
    const result = await pool.query(
      'DELETE FROM __work_author WHERE work_id = $1 AND author_id = $2',
      [workId, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        error: 'Association not found'
      });
    }

    console.log(`✅ Successfully removed work ${workId} from person ${id}`);

    res.json({
      success: true,
      message: 'Work association removed successfully'
    });

  } catch (error) {
    console.error('❌ Error removing work from person:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to remove work association'
    });
  }
});

// POST /persons/:id/productions - Add production association to person
router.post('/persons/:id/productions', authenticateToken, requireeditor, async (req, res) => {
  try {
    const { id } = req.params;
    const { productionId } = req.body;
    
    console.log(`👤🎭 Adding production ${productionId} to person ${id}`);
    console.log(`📨 Request details:`, {
      personId: id,
      productionId: productionId,
      body: req.body,
      user: req.user ? req.user.id : 'No user'
    });    // Check if person exists
    console.log(`🔍 Checking if person ${id} exists...`);
    const personCheck = await pool.query('SELECT id, first_name, last_name FROM __person WHERE id = $1', [id]);
    if (personCheck.rows.length === 0) {
      console.log(`❌ Person ${id} not found in database`);
      return res.status(404).json({
        success: false,
        error: `Person with ID ${id} not found`
      });
    }
    console.log(`✅ Person found:`, personCheck.rows[0]);

    // Check if production exists
    console.log(`🔍 Checking if production ${productionId} exists...`);
    const productionCheck = await pool.query('SELECT id, title FROM __production WHERE id = $1', [productionId]);
    if (productionCheck.rows.length === 0) {
      console.log(`❌ Production ${productionId} not found in database`);
      return res.status(404).json({
        success: false,
        error: `Production with ID ${productionId} not found`
      });
    }
    console.log(`✅ Production found:`, productionCheck.rows[0]);    // Check if association already exists
    console.log(`🔍 Checking if association already exists between person ${id} and production ${productionId}...`);
    const existingAssociation = await pool.query(
      'SELECT id FROM __cast WHERE production_id = $1 AND performer_id = $2',
      [productionId, id]
    );

    if (existingAssociation.rows.length > 0) {
      console.log(`❌ Association already exists:`, existingAssociation.rows[0]);
      return res.status(400).json({
        success: false,
        error: `Association between person ${id} and production ${productionId} already exists`
      });
    }
    console.log(`✅ Association does not exist, proceeding with creation...`);    // Create association in __cast table
    console.log(`🔄 Creating association in __cast table...`);
    const insertResult = await pool.query(
      'INSERT INTO __cast (production_id, performer_id, code) VALUES ($1, $2, $3) RETURNING id',
      [productionId, id, 'Participant']
    );
    console.log(`✅ Association created with ID:`, insertResult.rows[0]);

    console.log(`✅ Successfully added production ${productionId} to person ${id}`);

    res.json({
      success: true,
      message: 'Production association added successfully'
    });

  } catch (error) {
    console.error('❌ Error adding production to person:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to add production association'
    });
  }
});

// DELETE /persons/:id/productions/:productionId - Remove production association from person
router.delete('/persons/:id/productions/:productionId', authenticateToken, requireeditor, async (req, res) => {
  try {
    const { id, productionId } = req.params;
    
    console.log(`👤🎭 Removing production ${productionId} from person ${id}`);

    // Remove association from __cast table
    const result = await pool.query(
      'DELETE FROM __cast WHERE production_id = $1 AND performer_id = $2',
      [productionId, id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        error: 'Association not found'
      });
    }

    console.log(`✅ Successfully removed production ${productionId} from person ${id}`);

    res.json({
      success: true,
      message: 'Production association removed successfully'
    });

  } catch (error) {
    console.error('❌ Error removing production from person:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to remove production association'
    });
  }
});

// POST /persons/:id/institutions - Add institution association to person
router.post('/persons/:id/institutions', authenticateToken, requireeditor, async (req, res) => {
  try {
    const { id } = req.params;
    const { institutionId } = req.body;
    
    console.log(`👤🏛️ Adding institution ${institutionId} to person ${id}`);

    // Check if person exists
    const personCheck = await pool.query('SELECT id FROM __person WHERE id = $1', [id]);
    if (personCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Person not found'
      });
    }

    // Check if institution exists
    const institutionCheck = await pool.query('SELECT id FROM __institution WHERE id = $1', [institutionId]);
    if (institutionCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Institution not found'
      });
    }

    // Check if association already exists by looking at existing cast entries
    const existingConnection = await pool.query(`
      SELECT DISTINCT c.id
      FROM __cast c
      JOIN __production p ON c.production_id = p.id
      WHERE p.institution_id = $1 AND c.performer_id = $2
      LIMIT 1
    `, [institutionId, id]);

    if (existingConnection.rows.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'Person is already associated with this institution'
      });
    }

    // Look for an existing production for this institution or create a simple one
    let productionId;
    
    const existingProduction = await pool.query(`
      SELECT id FROM __production 
      WHERE institution_id = $1 
      AND (title LIKE '%Asociere generică%' OR title LIKE '%Generic association%')
      LIMIT 1
    `, [institutionId]);

    if (existingProduction.rows.length > 0) {
      productionId = existingProduction.rows[0].id;
      console.log(`📝 Using existing generic production ${productionId}`);
    } else {
      // Create a simple production entry with minimal required fields
      const currentYear = new Date().getFullYear();
      const productionResult = await pool.query(`
        INSERT INTO __production (title, institution_id) 
        VALUES ($1, $2) 
        RETURNING id
      `, [`Asociere generică ${currentYear}`, institutionId]);

      productionId = productionResult.rows[0].id;
      console.log(`📝 Created new generic production ${productionId}`);
    }

    // Create cast association with minimal fields
    await pool.query(
      'INSERT INTO __cast (production_id, performer_id) VALUES ($1, $2)',
      [productionId, id]
    );

    console.log(`✅ Successfully associated person ${id} with institution ${institutionId}`);

    res.json({
      success: true,
      message: 'Institution association added successfully'
    });
  } catch (error) {
    console.error('❌ Error adding institution to person:', error);
    console.error('❌ Error details:', error.message);
    console.error('❌ Error stack:', error.stack);
    res.status(500).json({
      success: false,
      error: 'Failed to add institution association',
      details: error.message
    });  }
});

// DELETE /persons/:id/institutions/:institutionId - Remove institution association from person
router.delete('/persons/:id/institutions/:institutionId', authenticateToken, requireeditor, async (req, res) => {
  try {
    const { id, institutionId } = req.params;
    
    console.log(`👤🏛️ Removing institution ${institutionId} from person ${id}`);

    // Remove all production associations between person and institution
    const result = await pool.query(`
      DELETE FROM __cast 
      WHERE performer_id = $1 
      AND production_id IN (
        SELECT id FROM __production WHERE institution_id = $2
      )
    `, [id, institutionId]);

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        error: 'Association not found'
      });
    }

    console.log(`✅ Successfully removed institution ${institutionId} from person ${id}`);

    res.json({
      success: true,
      message: 'Institution association removed successfully'
    });

  } catch (error) {
    console.error('❌ Error removing institution from person:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to remove institution association'
    });
  }
});

// Temporary test endpoint for debugging
router.get('/test-work-debug/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('🔍 Testing work debug for ID:', id);
    
    // Test just the work query
    const workQuery = `
      SELECT 
        w.*,
        wc.name as category_name
      FROM __work w
      LEFT JOIN __work_category wc ON w.category_id = wc.id
      WHERE w.id = $1
    `;
    
    const workResult = await pool.query(workQuery, [id]);
    console.log('Work query result:', workResult.rows.length);
    
    // Test the authors query separately
    const authorsQuery = `
      SELECT 
        p.id,
        p.first_name || ' ' || p.last_name as name,
        wa.role
      FROM __work_author wa
      JOIN __person p ON wa.author_id = p.id
      WHERE wa.work_id = $1
    `;
    
    const authorsResult = await pool.query(authorsQuery, [id]);
    console.log('Authors query result:', authorsResult.rows.length);
    
    res.json({
      success: true,
      work: workResult.rows[0] || null,
      authors: authorsResult.rows,
      debug: {
        workFound: workResult.rows.length > 0,
        authorsFound: authorsResult.rows.length
      }
    });
      } catch (error) {
    console.error('❌ Debug error:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// ============= STATISTICS FOR HOMEPAGE =============

// Get general statistics for homepage
router.get('/statistics', async (req, res) => {
  try {
    console.log('📊 Getting general statistics for homepage');
    
    // Get counts for all main entities
    const [personsResult, institutionsResult, productionsResult, worksResult] = await Promise.all([
      pool.query('SELECT COUNT(*) as count FROM __person'),
      pool.query('SELECT COUNT(*) as count FROM __institution'), 
      pool.query('SELECT COUNT(*) as count FROM __production'),
      pool.query('SELECT COUNT(*) as count FROM __work')
    ]);
    
    const statistics = {
      persons: parseInt(personsResult.rows[0].count) || 0,
      institutions: parseInt(institutionsResult.rows[0].count) || 0,
      productions: parseInt(productionsResult.rows[0].count) || 0,
      works: parseInt(worksResult.rows[0].count) || 0
    };
    
    console.log('✅ General statistics retrieved:', statistics);
    
    res.json({
      success: true,
      data: statistics
    });
      } catch (error) {
    console.error('❌ Error fetching general statistics:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch general statistics'
    });
  }
});

// ============= TEMPORARY ADMIN ENDPOINT - CLEANUP SHARED IMAGES =============
// Remove all person-image mappings that are also mapped to productions/works/institutions
router.post('/admin/cleanup-shared-person-images', authenticateToken, requireeditor, async (req, res) => {
  try {
    console.log('🗑️  Admin cleanup: Removing shared person images...');
    
    // Count before    const beforeResult = await pool.query('SELECT COUNT(*) as count FROM __person_image');
    const before = parseInt(beforeResult.rows[0].count);
    
    // Delete all shared images
    const deleteResult = await pool.query(`
      DELETE FROM __person_image pi
      WHERE EXISTS (
        SELECT 1 FROM __production_image pri WHERE pri.image_id::text = pi.image_id::text
      ) OR EXISTS (
        SELECT 1 FROM __work_image wi WHERE wi.image_id::text = pi.image_id::text
      ) OR EXISTS (
        SELECT 1 FROM __institution_image ii WHERE ii.image_id::text = pi.image_id::text
      )
    `);
    
    // Count after
    const afterResult = await pool.query('SELECT COUNT(*) as count FROM __person_image');
    const after = parseInt(afterResult.rows[0].count);
    const deleted = before - after;
    
    console.log(`✅ Cleanup complete: Deleted ${deleted} shared images`);
    console.log(`   Before: ${before} images`);
    console.log(`   After: ${after} images`);
    
    res.json({
      success: true,
      message: 'Shared person images cleaned up successfully',
      stats: {
        before,
        after,
        deleted
      }
    });
  } catch (error) {
    console.error('❌ Error cleaning up shared person images:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to cleanup shared person images'
    });  }
});

// Clean wrong images for a specific person (keep only correct image)
router.post('/admin/cleanup-person-images/:personId', async (req, res) => {
  try {
    const { personId } = req.params;
    const { correctImageId } = req.body;
    
    if (!correctImageId) {
      return res.status(400).json({
        success: false,
        error: 'correctImageId is required in request body'
      });
    }
    
    console.log(`🗑️  Cleanup wrong images for Person ${personId}...`);
    console.log(`   Keeping only: ${correctImageId}`);
    
    // Count before
    const beforeResult = await pool.query(
      'SELECT COUNT(*) as count FROM __person_image WHERE person_id = $1',
      [personId]
    );
    const before = parseInt(beforeResult.rows[0].count);
    
    // Get images that will be deleted (for logging)
    const toDeleteResult = await pool.query(`
      SELECT pi.image_id, f.filename_download
      FROM __person_image pi
      LEFT JOIN directus_files f ON f.id::text = pi.image_id::text
      WHERE pi.person_id = $1 AND pi.image_id != $2
      LIMIT 5
    `, [personId, correctImageId]);
    
    // Delete wrong images
    const deleteResult = await pool.query(`
      DELETE FROM __person_image
      WHERE person_id = $1 AND image_id != $2
    `, [personId, correctImageId]);
    
    // Count after
    const afterResult = await pool.query(
      'SELECT COUNT(*) as count FROM __person_image WHERE person_id = $1',
      [personId]
    );
    const after = parseInt(afterResult.rows[0].count);
    const deleted = before - after;
    
    console.log(`✅ Cleanup complete for Person ${personId}`);
    console.log(`   Before: ${before} images`);
    console.log(`   After: ${after} images`);
    console.log(`   Deleted: ${deleted} images`);
    
    res.json({
      success: true,
      message: `Cleaned up ${deleted} wrong images for Person ${personId}`,
      stats: {
        personId: parseInt(personId),
        before,
        after,
        deleted,
        correctImageId,
        deletedSample: toDeleteResult.rows.map(r => ({
          imageId: r.image_id,
          filename: r.filename_download
        }))
      }
    });  } catch (error) {
    console.error('❌ Error cleaning up person images:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to cleanup person images',
      details: error.message
    });
  }
});

// ==========================================
// RESTORE PERSON 4 IMAGE MAPPING
// ==========================================
router.post('/restore-person-4-image', async (req, res) => {
  try {
    const PERSON_ID = 4;
    const CORRECT_IMAGE_ID = 'bb68ac8c-61fe-4b5d-a6d9-c164e5bfd941';
    
    console.log('🔍 Checking current state for Person 4...');
    
    // Check if mapping exists
    const checkResult = await pool.query(
      'SELECT COUNT(*) FROM __person_image WHERE person_id = $1 AND image_id = $2',
      [PERSON_ID, CORRECT_IMAGE_ID]
    );
    
    const exists = parseInt(checkResult.rows[0].count) > 0;
    
    if (exists) {
      console.log('ℹ️  Mapping already exists!');
      return res.json({
        success: true,
        message: 'Mapping already exists',
        action: 'none',
        personId: PERSON_ID,
        imageId: CORRECT_IMAGE_ID
      });
    }
    
    // Insert the correct mapping
    console.log('📝 Inserting correct mapping...');
    await pool.query(
      `INSERT INTO __person_image (person_id, image_id, title, description, position, rank)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [PERSON_ID, CORRECT_IMAGE_ID, 'Imagine pentru person', 'Imagine pentru person', 0, 100]
    );
    
    console.log('✅ Mapping restored successfully!');
    
    // Verify
    const verifyResult = await pool.query(
      `SELECT pi.image_id, f.filename_download, LENGTH(f.data) as file_size
       FROM __person_image pi
       LEFT JOIN directus_files f ON f.id::text = pi.image_id::text
       WHERE pi.person_id = $1`,
      [PERSON_ID]
    );
    
    res.json({
      success: true,
      message: 'Mapping restored successfully',
      action: 'inserted',
      personId: PERSON_ID,
      imageId: CORRECT_IMAGE_ID,
      verification: verifyResult.rows.map(row => ({
        imageId: row.image_id,
        filename: row.filename_download,
        fileSize: row.file_size ? `${(row.file_size / 1024).toFixed(2)} KB` : 'NO DATA'
      }))
    });
    
  } catch (error) {
    console.error('❌ Error restoring person 4 image:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to restore person 4 image',
      details: error.message
    });
  }
});

// ============= BULK IMAGE CHECK ENDPOINTS =============
// Fast endpoint to check which persons have images (without loading the images themselves)
router.post('/images/check/persons', async (req, res) => {
  try {
    const { ids } = req.body;
    
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.json({ success: true, data: {} });
    }
    
    console.log(`🔍 Checking images for ${ids.length} persons...`);
    
    // Single optimized query to check all persons at once
    const result = await pool.query(`
      SELECT DISTINCT pi.person_id
      FROM __person_image pi
      LEFT JOIN directus_files f ON f.id::text = pi.image_id::text
      WHERE pi.person_id = ANY($1::int[])
        AND f.data IS NOT NULL
        AND length(f.data) > 0
    `, [ids]);
    
    // Convert to a map: { personId: true/false }
    const hasImagesMap = {};
    ids.forEach(id => {
      hasImagesMap[id] = false;
    });
    
    result.rows.forEach(row => {
      hasImagesMap[row.person_id] = true;
    });
    
    console.log(`✅ Checked ${ids.length} persons, ${result.rows.length} have images`);
    
    res.json({ success: true, data: hasImagesMap });
  } catch (error) {
    console.error('❌ Error checking person images:', error);
    res.status(500).json({ success: false, error: 'Failed to check person images' });
  }
});

// Fast endpoint to check which productions have images
router.post('/images/check/productions', async (req, res) => {
  try {
    const { ids } = req.body;
    
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.json({ success: true, data: {} });
    }
    
    console.log(`🔍 Checking images for ${ids.length} productions...`);
    
    const result = await pool.query(`
      SELECT DISTINCT pi.production_id
      FROM __production_image pi
      LEFT JOIN directus_files f ON f.id::text = pi.image_id::text
      WHERE pi.production_id = ANY($1::int[])
        AND f.data IS NOT NULL
        AND length(f.data) > 0
    `, [ids]);
    
    const hasImagesMap = {};
    ids.forEach(id => {
      hasImagesMap[id] = false;
    });
    
    result.rows.forEach(row => {
      hasImagesMap[row.production_id] = true;
    });
    
    console.log(`✅ Checked ${ids.length} productions, ${result.rows.length} have images`);
    
    res.json({ success: true, data: hasImagesMap });
  } catch (error) {
    console.error('❌ Error checking production images:', error);
    res.status(500).json({ success: false, error: 'Failed to check production images' });
  }
});

// Fast endpoint to check which institutions have images
router.post('/images/check/institutions', async (req, res) => {
  try {
    const { ids } = req.body;
    
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.json({ success: true, data: {} });
    }
    
    console.log(`🔍 Checking images for ${ids.length} institutions...`);
    
    const result = await pool.query(`
      SELECT DISTINCT ii.institution_id
      FROM __institution_image ii
      LEFT JOIN directus_files f ON f.id::text = ii.image_id::text
      WHERE ii.institution_id = ANY($1::int[])
        AND f.data IS NOT NULL
        AND length(f.data) > 0
    `, [ids]);
    
    const hasImagesMap = {};
    ids.forEach(id => {
      hasImagesMap[id] = false;
    });
    
    result.rows.forEach(row => {
      hasImagesMap[row.institution_id] = true;
    });
    
    console.log(`✅ Checked ${ids.length} institutions, ${result.rows.length} have images`);
    
    res.json({ success: true, data: hasImagesMap });
  } catch (error) {
    console.error('❌ Error checking institution images:', error);
    res.status(500).json({ success: false, error: 'Failed to check institution images' });
  }
});

// Fast endpoint to check which works have images
router.post('/images/check/works', async (req, res) => {
  try {
    const { ids } = req.body;
    
    if (!Array.isArray(ids) || ids.length === 0) {
      return res.json({ success: true, data: {} });
    }
    
    console.log(`🔍 Checking images for ${ids.length} works...`);
    
    const result = await pool.query(`
      SELECT DISTINCT wi.work_id
      FROM __work_image wi
      LEFT JOIN directus_files f ON f.id::text = wi.image_id::text
      WHERE wi.work_id = ANY($1::int[])
        AND f.data IS NOT NULL
        AND length(f.data) > 0
    `, [ids]);
    
    const hasImagesMap = {};
    ids.forEach(id => {
      hasImagesMap[id] = false;
    });
    
    result.rows.forEach(row => {
      hasImagesMap[row.work_id] = true;
    });
    
    console.log(`✅ Checked ${ids.length} works, ${result.rows.length} have images`);
    
    res.json({ success: true, data: hasImagesMap });
  } catch (error) {
    console.error('❌ Error checking work images:', error);
    res.status(500).json({ success: false, error: 'Failed to check work images' });
  }
});

module.exports = router;
