// @ts-nocheck
// @ts-ignore
/* eslint-disable */
// 🔥🔥🔥 v19.0 - FIXED ALL ENTITY FILTERS (Productions, Institutions) 🔥🔥🔥
const GENERAL_VERSION = 'v19.0-ALL-FILTERS-FIX-' + Date.now();
console.log('═'.repeat(80));
console.log('🔥🔥🔥 GENERAL.JS', GENERAL_VERSION, 'MODULE LOADED! 🔥🔥🔥');
console.log('🕐 Timestamp:', new Date().toISOString());
console.log('📁 __filename:', __filename);
console.log('📂 __dirname:', __dirname);
console.log('✅ PRODUCTION FILTERS: genre, season, institution - exact match');
console.log('✅ INSTITUTION FILTERS: city, type, organizationType - exact match');
console.log('✅ SEASON FIX: Now properly filters Sept-June (month-aware)');
console.log('✅ INTERVAL FIX: premiereDateFrom/To now supports year+month');
console.log('✅ ALPHABETICAL SORT: Letters appear before numbers/special chars');
console.log('✅ APPLIES TO: Productions, Works, Persons, Institutions');
console.log('═'.repeat(80));

const express = require('express');
const pool = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const { authenticateToken, requireeditor, requireAdmin } = require('../middleware/auth');
const ProductionService = require('../services/productionService');
const PersonService = require('../services/personService');
const WorkService = require('../services/workService');
const InstitutionService = require('../services/institutionService');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const sharp = require('sharp'); // For image processing

const router = express.Router();

// Configure multer for image uploads
const upload = multer({ 
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    // Allow only image files
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed!'), false);
    }
  }
});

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

// ============= PUBLIC COLOR SETTINGS =============
// This endpoint is PUBLIC - no authentication required
// Colors set by admin should be visible to all users
router.get('/public/colors', async (req, res) => {
  try {
    console.log('🎨 Public color settings requested');
    
    // Ensure app_settings table exists
    await pool.query(`
      CREATE TABLE IF NOT EXISTS app_settings (
        id SERIAL PRIMARY KEY,
        setting_key VARCHAR(100) UNIQUE NOT NULL,
        setting_value JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    const result = await pool.query(`
      SELECT setting_value FROM app_settings WHERE setting_key = 'colors'
    `);
    
    console.log('🎨 Colors query result:', result.rows.length > 0 ? 'Found' : 'Not found');
    
    if (result.rows.length === 0) {
      console.log('🎨 No colors in database, returning null (will use defaults)');
      res.json({
        success: true,
        colors: null // Will use defaults on frontend
      });
    } else {
      const colors = result.rows[0].setting_value;
      console.log('🎨 Returning saved colors, type:', typeof colors, ', keys:', colors ? Object.keys(colors).length : 0);
      res.json({
        success: true,
        colors: colors
      });
    }  } catch (error) {
    console.error('❌ Error fetching public color settings:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============= LOOKUP VALUES ENDPOINT =============
// Returns lookup values from database tables for forms
router.get('/lookup/:table', async (req, res) => {
  try {
    const { table } = req.params;
    console.log('📋 Lookup values requested for table:', table);
    
    // Map of allowed lookup tables to their actual table names
    const allowedTables = {
      'production_type': '__production_type',
      'production_genre': '__production_genre',
      'production_category': '__production_category',
      'language': '__language',
      'performance_type': '__performance_type',
      'country': '__country'
    };
    
    const actualTable = allowedTables[table];
    if (!actualTable) {
      return res.status(400).json({
        success: false,
        error: `Unknown lookup table: ${table}. Allowed tables: ${Object.keys(allowedTables).join(', ')}`
      });
    }
    
    // Query the lookup table
    let query;
    if (actualTable === '__performance_type') {
      query = `SELECT id, name, "rank" FROM ${actualTable} ORDER BY "rank" ASC, name ASC`;
    } else {
      query = `SELECT id, name FROM ${actualTable} ORDER BY name ASC`;
    }
    
    const result = await pool.query(query);
    
    console.log(`✅ Found ${result.rows.length} values for ${table}`);
    
    res.json({
      success: true,
      data: result.rows,
      count: result.rows.length
    });
  } catch (error) {
    console.error('❌ Error fetching lookup values:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============= ALL LOOKUP VALUES ENDPOINT =============
// Returns all lookup values needed for production forms
router.get('/lookup-all', async (req, res) => {
  try {
    console.log('📋 All lookup values requested');
    
    // Fetch all lookup tables in parallel
    const [
      productionTypes,
      productionGenres,
      productionCategories,
      languages,
      performanceTypes
    ] = await Promise.all([
      pool.query('SELECT id, name FROM __production_type ORDER BY name ASC'),
      pool.query('SELECT id, name FROM __production_genre ORDER BY name ASC'),
      pool.query('SELECT id, name FROM __production_category ORDER BY name ASC'),
      pool.query('SELECT id, name FROM __language ORDER BY name ASC'),
      pool.query('SELECT id, name, "rank" FROM __performance_type ORDER BY "rank" ASC, name ASC')
    ]);
    
    console.log(`✅ Lookup values: types=${productionTypes.rows.length}, genres=${productionGenres.rows.length}, categories=${productionCategories.rows.length}, languages=${languages.rows.length}, performanceTypes=${performanceTypes.rows.length}`);
    
    res.json({
      success: true,
      data: {
        productionTypes: productionTypes.rows,
        productionGenres: productionGenres.rows,
        productionCategories: productionCategories.rows,
        languages: languages.rows,
        performanceTypes: performanceTypes.rows
      }
    });
  } catch (error) {
    console.error('❌ Error fetching all lookup values:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============= FILE SERVING ENDPOINT =============

// ============= DEEPZOOM DZI ENDPOINT =============
// Serve DeepZoom Image (DZI) descriptor for OpenSeadragon
router.get('/deepzoom/:id.dzi', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('🔍 DeepZoom DZI request for image:', id);    // Query the file from directus_files table
    const result = await pool.query(`
      SELECT id, width, height, type, filename_download
      FROM directus_files
      WHERE id::text = $1
    `, [id]);

    if (result.rows.length === 0) {
      console.log('❌ Image not found:', id);
      return res.status(404).json({ error: 'Image not found' });
    }

    const file = result.rows[0];
    
    // If we don't have dimensions, use defaults
    const width = file.width || 4000;
    const height = file.height || 3000;
    
    // Generate DZI XML descriptor
    const dziXml = `<?xml version="1.0" encoding="UTF-8"?>
<Image xmlns="http://schemas.microsoft.com/deepzoom/2008"
       Format="jpg"
       Overlap="1"
       TileSize="256">
  <Size Width="${width}" Height="${height}"/>
</Image>`;

    console.log('✅ Serving DZI descriptor for image:', id, `(${width}x${height})`);
    
    res.set('Content-Type', 'application/xml');
    res.send(dziXml);
    
  } catch (error) {
    console.error('❌ Error serving DZI:', error);
    res.status(500).json({ error: 'Failed to serve DZI descriptor' });
  }
});

// Serve DeepZoom tiles
router.get('/deepzoom/:id_files/:level/:col_:row.jpg', async (req, res) => {
  try {
    const { id, level, col, row } = req.params;
    console.log(`🔍 DeepZoom tile request: ${id} - Level:${level} Col:${col} Row:${row}`);
    
    // For now, we'll serve the full image
    // In production, you would generate actual tiles using sharp or similar
    // This is a simplified implementation that serves the full image
    
    // Get the original image
    const result = await pool.query(`      SELECT data, type, filename_disk, storage
      FROM directus_files
      WHERE id::text = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Image not found' });
    }

    const file = result.rows[0];
    
    // Try to serve from binary data first
    if (file.data && file.data.length > 0) {
      res.set('Content-Type', 'image/jpeg');
      return res.send(file.data);
    }
    
    // Fallback: try to find on disk
    const possiblePaths = [
      path.join(__dirname, '../../uploads', file.filename_disk || id),
      path.join(__dirname, '../../../directus/uploads', file.filename_disk || id),
      path.join('/var/directus/uploads', file.filename_disk || id),
      path.join('/app/directus/uploads', file.filename_disk || id)
    ];

    for (const filePath of possiblePaths) {
      if (fs.existsSync(filePath)) {
        console.log('✅ Found tile image on disk:', filePath);
        return res.sendFile(filePath);
      }
    }
    
    // If not found, return 404
    console.log('❌ Tile image not found');
    return res.status(404).json({ error: 'Tile image not found' });
    
  } catch (error) {
    console.error('❌ Error serving DeepZoom tile:', error);
    res.status(500).json({ error: 'Failed to serve tile' });
  }
});

// ============= FILE SERVING ENDPOINT =============

// Serve files from directus_files table
router.get('/files/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('📁 Serving file:', id);    // Query the file from directus_files table - include disk location info
    const result = await pool.query(`
      SELECT data, type, filename_download, filename_disk, filesize, storage
      FROM directus_files
      WHERE id::text = $1
    `, [id]);
    
    if (result.rows.length === 0) {
      console.log('❌ File not found:', id);
      return res.status(404).json({ error: 'File not found' });
    }    const file = result.rows[0];
    const mimeType = file.type || 'application/octet-stream';
    const filename = file.filename_download || `file-${id}`;
    
    // File has binary data - serve it directly
    if (file.data && file.data.length > 0) {
      // Check if file is TIFF - convert to JPEG for browser compatibility
      if (mimeType.includes('tiff') || mimeType.includes('tif')) {
        console.log(`🔄 Converting TIFF to JPEG: ${id} - ${filename}`);
        try {
          const jpegBuffer = await sharp(file.data)
            .jpeg({ quality: 90, mozjpeg: true })
            .toBuffer();
          
          res.setHeader('Content-Type', 'image/jpeg');
          res.setHeader('Content-Length', jpegBuffer.length);
          res.setHeader('Cache-Control', 'public, max-age=31536000');
          res.setHeader('X-Original-Format', 'image/tiff'); // Track conversion
          
          console.log(`✅ Converted TIFF to JPEG from DB: ${id} - ${filename} (${file.data.length} → ${jpegBuffer.length} bytes)`);
          return res.send(jpegBuffer);
        } catch (conversionError) {
          console.error('❌ TIFF conversion failed, serving original:', conversionError);
          // Fallback to original if conversion fails
        }
      }
      
      // Serve from database (non-TIFF or fallback)
      res.setHeader('Content-Type', mimeType);
      res.setHeader('Content-Length', file.filesize || file.data.length);
      res.setHeader('Cache-Control', 'public, max-age=31536000'); // Cache for 1 year
      
      console.log(`✅ Serving file from DB: ${id} - ${filename} (${mimeType}, ${file.data.length} bytes)`);
      return res.send(file.data);
    }      // File has no binary data in DB - try to search in production database first
    console.log(`⚠️ File has no binary data in REDACTED_v2`);
    console.log(`🔍 STEP 1: Attempting to search in production database (${process.env.PRODUCTION_DB_NAME || 'production_arts'})...`);
    
    try {
      console.log(`🔍 STEP 2: Importing getProductionPool...`);
      const { getProductionPool } = require('../config/database');
      console.log(`🔍 STEP 3: Calling getProductionPool()...`);
      const productionPool = getProductionPool();
      console.log(`🔍 STEP 4: Production pool result:`, productionPool ? 'AVAILABLE ✅' : 'NULL ❌');
        if (productionPool) {
        console.log(`🔍 STEP 5: Production pool IS available, executing query...`);
        console.log(`🔍 STEP 6: Querying images table for file id: ${id}`);
          const productionQuery = `
          SELECT 
            id,
            filename_disk,
            filename_download,
            type,
            filesize,
            data
          FROM directus_files 
          WHERE id::text = $1
          LIMIT 1
        `;
        
        console.log(`🔍 STEP 7: Executing production query on directus_files table...`);
        const productionResult = await productionPool.query(productionQuery, [id]);
        console.log(`🔍 STEP 8: Production query returned ${productionResult.rows.length} rows`);
        
        if (productionResult.rows.length > 0) {
          const prodFile = productionResult.rows[0];
          console.log(`🔍 STEP 9: Found file in production_arts_v2!`);
          console.log(`✅ Found file in production_arts_v2: ${prodFile.filename_download}`);
          console.log(`   - Data is null: ${prodFile.data === null}`);
          console.log(`   - Data length: ${prodFile.data ? prodFile.data.length : 0}`);
          
          if (prodFile.data && prodFile.data.length > 0) {
            console.log(`✅✅✅ SUCCESS! Serving file from production_arts_v2: ${prodFile.filename_download} (${prodFile.data.length} bytes)`);
            
            const prodMimeType = prodFile.type || 'application/octet-stream';
            
            // Check if file is TIFF - convert to JPEG for browser compatibility
            if (prodMimeType.includes('tiff') || prodMimeType.includes('tif')) {
              console.log(`🔄 Converting TIFF to JPEG from production_arts_v2: ${prodFile.filename_download}`);
              try {
                const jpegBuffer = await sharp(prodFile.data)
                  .jpeg({ quality: 90, mozjpeg: true })
                  .toBuffer();
                
                res.setHeader('Content-Type', 'image/jpeg');
                res.setHeader('Content-Length', jpegBuffer.length);
                res.setHeader('Cache-Control', 'public, max-age=31536000');
                res.setHeader('X-Original-Format', 'image/tiff');
                res.setHeader('X-Source', 'production_arts_v2');
                
                console.log(`✅ Converted TIFF to JPEG from production_arts_v2: ${prodFile.filename_download} (${prodFile.data.length} → ${jpegBuffer.length} bytes)`);
                return res.send(jpegBuffer);
              } catch (conversionError) {
                console.error('❌ TIFF conversion failed from production_arts_v2:', conversionError);
              }
            }
            
            // Serve non-TIFF file from production_arts_v2
            res.setHeader('Content-Type', prodMimeType);
            res.setHeader('Content-Length', prodFile.filesize || prodFile.data.length);
            res.setHeader('Cache-Control', 'public, max-age=31536000');
            res.setHeader('X-Source', 'production_arts_v2');
            
            console.log(`✅ Serving file from production_arts_v2: ${prodFile.filename_download} (${prodMimeType}, ${prodFile.data.length} bytes)`);
            return res.send(prodFile.data);
          } else {
            console.log(`⚠️ File found in production_arts_v2 but no binary data either`);
          }
        } else {
          console.log(`⚠️ File not found in production_arts_v2`);
        }
      } else {
        console.warn(`⚠️ STEP 5 FAILED: Production pool is NULL - not available for queries`);
      }
    } catch (prodError) {
      console.error(`❌ STEP ERROR: Error querying production_arts_v2:`, prodError);
      console.error(`   Error message:`, prodError.message);
    }
    
    // If still not found in production_arts_v2, try to serve from disk
    if (file.filename_disk) {      // Try multiple possible upload directories
      const possibleDirs = [
        path.join(__dirname, '..', 'uploads'),           // server/uploads
        path.join(__dirname, '..', '..', 'uploads'),     // frontend/uploads
        path.join(__dirname, '..', '..', '..', 'uploads'), // project root/uploads
        path.join(__dirname, '..', '..', 'public', 'uploads'), // frontend/public/uploads
        'C:\\Users\\aadmin\\Downloads\\APLICATIA-VECHE\\STAR\\frontend\\uploads', // Absolute path
        'C:\\Users\\aadmin\\Downloads\\APLICATIA-VECHE\\STAR\\frontend\\public\\uploads', // Absolute public/uploads
        '/var/www/directus/uploads',                     // Directus default on Linux
        'C:\\directus\\uploads'                          // Directus default on Windows
      ];
      
      console.log(`🔍 File has no binary data, searching in ${possibleDirs.length} possible locations for: ${file.filename_disk}`);for (const uploadsDir of possibleDirs) {
        const filePath = path.join(uploadsDir, file.filename_disk);
        console.log(`   🔎 Checking: ${filePath}`);
        
        if (fs.existsSync(filePath)) {
          console.log(`   ✅ FOUND at: ${filePath}`);
          // Check if file is TIFF - convert to JPEG for browser compatibility
          if (mimeType.includes('tiff') || mimeType.includes('tif')) {
            console.log(`🔄 Converting TIFF to JPEG from disk: ${filePath}`);
            try {
              const jpegBuffer = await sharp(filePath)
                .jpeg({ quality: 90, mozjpeg: true })
                .toBuffer();
              
              res.setHeader('Content-Type', 'image/jpeg');
              res.setHeader('Content-Length', jpegBuffer.length);
              res.setHeader('Cache-Control', 'public, max-age=31536000');
              res.setHeader('X-Original-Format', 'image/tiff'); // Track conversion
              
              console.log(`✅ Converted TIFF to JPEG from disk: ${filePath} (${jpegBuffer.length} bytes)`);
              return res.send(jpegBuffer);
            } catch (conversionError) {
              console.error('❌ TIFF conversion failed, serving original:', conversionError);
              // Fallback to original if conversion fails
            }
          }
          
          // Serve from disk (non-TIFF or fallback)
          res.setHeader('Content-Type', mimeType);
          res.setHeader('Cache-Control', 'public, max-age=31536000');
          
          console.log(`✅ Serving file from disk: ${filePath} (${mimeType})`);
          return res.sendFile(filePath);
        }
      }
        console.log(`⚠️ File not found in any of ${possibleDirs.length} directories: ${file.filename_disk}`);
      console.log(`📋 Searched locations:`);
      possibleDirs.forEach((dir, idx) => {
        console.log(`   ${idx + 1}. ${path.join(dir, file.filename_disk)}`);
      });
    }
      // Try external images path (e.g., /var/www/fotoNew for production images)
    const externalImagesPath = process.env.EXTERNAL_IMAGES_PATH || '/var/www/fotoNew';
    if (externalImagesPath) {
      console.log(`🔍 Checking external images path: ${externalImagesPath}`);
      
      // Get the base name from filename_disk (without extension) for external lookup
      const filenameDiskBase = file.filename_disk ? 
        file.filename_disk.replace(/\.[^/.]+$/, '') : null;
      
      console.log(`   Looking for id: ${id}, filename_disk base: ${filenameDiskBase}`);
      
      // Try various filename patterns - both with id and filename_disk
      const possibleExternalPaths = [];
      
      // First try with filename_disk in /var/www/fotoNew structure
      if (filenameDiskBase) {
        possibleExternalPaths.push(
          path.join(externalImagesPath, `${filenameDiskBase}_original.jpg`),
          path.join(externalImagesPath, `${filenameDiskBase}_original.JPG`),
          path.join(externalImagesPath, `${filenameDiskBase}.jpg`),
          path.join(externalImagesPath, `${filenameDiskBase}.JPG`),
          path.join(externalImagesPath, `${filenameDiskBase}.tif`),
          path.join(externalImagesPath, `${filenameDiskBase}.TIF`)
        );
      }
      
      // Also try with id (UUID) as fallback
      possibleExternalPaths.push(
        path.join(externalImagesPath, `${id}_original.jpg`),
        path.join(externalImagesPath, `${id}_original.JPG`),
        path.join(externalImagesPath, `${id}.jpg`),
        path.join(externalImagesPath, `${id}.JPG`),
        path.join(externalImagesPath, `${id}.tif`),
        path.join(externalImagesPath, `${id}.TIF`)
      );
      
      for (const extPath of possibleExternalPaths) {
        if (fs.existsSync(extPath)) {
          console.log(`   ✅ FOUND at external path: ${extPath}`);
          
          const isTiff = extPath.toLowerCase().endsWith('.tif');
          
          if (isTiff) {
            console.log(`🔄 Converting TIFF to JPEG from external path: ${extPath}`);
            try {
              const jpegBuffer = await sharp(extPath)
                .jpeg({ quality: 85, mozjpeg: true })
                .toBuffer();
              
              res.setHeader('Content-Type', 'image/jpeg');
              res.setHeader('Content-Length', jpegBuffer.length);
              res.setHeader('Cache-Control', 'public, max-age=86400');
              res.setHeader('X-Original-Format', 'image/tiff');
              res.setHeader('X-Source', 'external-images');
              
              console.log(`✅ Converted TIFF to JPEG from external: ${extPath} (${jpegBuffer.length} bytes)`);
              return res.send(jpegBuffer);
            } catch (conversionError) {
              console.error('❌ TIFF conversion failed from external:', conversionError);
            }
          } else {
            res.setHeader('Content-Type', 'image/jpeg');
            res.setHeader('Cache-Control', 'public, max-age=86400');
            res.setHeader('X-Source', 'external-images');
            
            console.log(`✅ Serving file from external path: ${extPath}`);
            return res.sendFile(extPath);
          }
        }
      }
      
      console.log(`⚠️ File not found in external images path with any pattern`);
    }
    
    // Neither in DB nor on disk - return placeholder yellow image
    console.log('⚠️ File has no data, returning yellow placeholder for:', id);
    
    // Create a simple yellow placeholder image (1x1 pixel)
    const yellowPixel = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==', 'base64');
    
    // For better visibility, let's create a proper yellow placeholder with Sharp
    try {
      const placeholderBuffer = await sharp({
        create: {
          width: 400,
          height: 300,
          channels: 3,
          background: { r: 255, g: 223, b: 0 } // Yellow color
        }
      })
      .png()
      .toBuffer();
      
      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Content-Length', placeholderBuffer.length);
      res.setHeader('Cache-Control', 'no-cache'); // Don't cache placeholders
      res.setHeader('X-Placeholder', 'true'); // Mark as placeholder
      
      console.log('✅ Returning yellow placeholder image');
      return res.send(placeholderBuffer);
    } catch (placeholderError) {
      console.error('❌ Failed to create placeholder, returning 1x1 yellow pixel:', placeholderError);
      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Content-Length', yellowPixel.length);
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('X-Placeholder', 'true');
      return res.send(yellowPixel);
    }
    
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

// Serve images by ID from directus_files table (database) or fallback to filesystem
router.get('/files/:imageId', async (req, res) => {
  try {
    const { imageId } = req.params;
    console.log('🖼️ Serving image from DB or filesystem:', imageId);    // First, try to get image from database (directus_files table)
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
          const baseFilename = file.filename_download.replace(/\.(tif|tiff)$/i, '');          const jpgQuery = `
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
        
        return res.send(file.data);      } else {
        console.log(`⚠️ Image found in DB but no binary data for: ${imageId} (${file.filename_download})`);
          // 🆕 Try to find image in production database
        console.log(`🔍 STEP 1: Attempting to search in production database (${process.env.PRODUCTION_DB_NAME || 'production_arts'})...`);
        console.log(`🔍 STEP 2: Importing getProductionPool...`);
        const { getProductionPool } = require('../config/database');
        console.log(`🔍 STEP 3: Calling getProductionPool()...`);
        const productionPool = getProductionPool();
        console.log(`🔍 STEP 4: Production pool result:`, productionPool ? 'AVAILABLE ✅' : 'NULL ❌');        console.log(`🔍 STEP 4: Production pool result:`, productionPool ? 'AVAILABLE ✅' : 'NULL ❌');
        
        if (productionPool) {
          console.log(`🔍 STEP 5: Production pool IS available, executing query...`);            console.log(`🔍 STEP 5: Production pool IS available, executing query...`);
          try {            console.log(`🔍 STEP 6: Querying production_arts_v2 for imageId: ${imageId}`);
            const productionQuery = `
              SELECT 
                id,
                filename_download,
                type as mime_type,
                filesize,                data
              FROM directus_files 
              WHERE id::text = $1
              LIMIT 1            `;
            
            console.log(`🔍 STEP 7: Executing production query on directus_files table...`);
            const productionResult = await productionPool.query(productionQuery, [imageId]);
            console.log(`🔍 STEP 8: Production query returned ${productionResult.rows.length} rows`);console.log(`🔍 STEP 8: Production query returned ${productionResult.rows.length} rows`);
            
            if (productionResult.rows.length > 0) {
              const prodFile = productionResult.rows[0];
              console.log(`🔍 STEP 9: Found image in production_arts_v2!`);
              console.log(`✅ Found image in production_arts_v2: ${prodFile.filename_download}`);
              console.log(`   - Data is null: ${prodFile.data === null}`);
              console.log(`   - Data length: ${prodFile.data ? prodFile.data.length : 0}`);
              
              if (prodFile.data && prodFile.data.length > 0) {
                console.log(`✅✅✅ SUCCESS! Serving image from production_arts_v2: ${prodFile.filename_download} (${prodFile.data.length} bytes)`);
                
                // Ensure we have the correct mime type
                let mimeType = prodFile.mime_type || 'image/jpeg';
                if (prodFile.filename_download && prodFile.filename_download.toLowerCase().endsWith('.tif')) {
                  mimeType = 'image/tiff';
                }
                
                // Handle TIFF images
                if (mimeType === 'image/tiff' || prodFile.filename_download.toLowerCase().match(/\.tiff?$/)) {
                  console.log(`⚠️ TIFF image detected: ${prodFile.filename_download}`);                  console.log(`🔄 Attempting to find JPG version in production_arts_v2...`);
                    const baseFilename = prodFile.filename_download.replace(/\.(tif|tiff)$/i, '');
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
                  
                  const jpgResult = await productionPool.query(jpgQuery, [`${baseFilename}.jpg`, `${baseFilename}.jpeg`]);
                  
                  if (jpgResult.rows.length > 0) {
                    const jpgFile = jpgResult.rows[0];
                    console.log(`✅ Found JPG version in production_arts_v2: ${jpgFile.filename_download}`);
                    
                    res.set({
                      'Content-Type': jpgFile.mime_type || 'image/jpeg',
                      'Content-Length': jpgFile.data.length,
                      'Cache-Control': 'public, max-age=31536000',
                      'ETag': jpgFile.id,
                      'Content-Disposition': `inline; filename="${jpgFile.filename_download}"`
                    });
                    
                    return res.send(jpgFile.data);
                  }
                  
                  console.log(`❌ No JPG version found in production_arts_v2 for TIFF: ${prodFile.filename_download}`);
                  return res.status(415).json({ 
                    error: 'TIFF images not supported', 
                    message: 'Browser cannot display TIFF images. Please upload JPG/PNG version.',
                    filename: prodFile.filename_download
                  });
                }
                
                // Set appropriate headers and serve image
                res.set({
                  'Content-Type': mimeType,
                  'Content-Length': prodFile.data.length,
                  'Cache-Control': 'public, max-age=31536000',
                  'ETag': imageId,
                  'Content-Disposition': `inline; filename="${prodFile.filename_download}"`
                });
                
                return res.send(prodFile.data);
              }
            } else {              console.log(`⚠️ Image not found in production_arts_v2 either`);
            }
          } catch (prodError) {
            console.error(`❌ STEP ERROR: Error querying production_arts_v2:`, prodError);
            console.error(`   Error message:`, prodError.message);
            console.error(`   Error stack:`, prodError.stack);
          }
        } else {
          console.warn(`⚠️ STEP 5 FAILED: Production pool is NULL - not available for queries`);
        }
        
        // If still not found, try disk search
        console.log(`   - Searching on disk for: ${file.filename_download}`);
        
        // Try to find the image on disk before falling back to placeholder
        const possiblePaths = [
          path.join(__dirname, '../../uploads', file.filename_download),
          path.join(__dirname, '../../server/data/uploads', file.filename_download),
          path.join(__dirname, '../uploads', file.filename_download)
        ];
        
        for (const diskPath of possiblePaths) {
          if (fs.existsSync(diskPath)) {
            console.log(`✅ Found image on disk: ${diskPath}`);
            const ext = path.extname(diskPath).toLowerCase();
            const mimeTypes = {
              '.jpg': 'image/jpeg',
              '.jpeg': 'image/jpeg',
              '.png': 'image/png',
              '.gif': 'image/gif',
              '.webp': 'image/webp',
              '.tif': 'image/tiff',
              '.tiff': 'image/tiff'
            };
            
            res.set({
              'Content-Type': mimeTypes[ext] || 'image/jpeg',
              'Cache-Control': 'public, max-age=31536000',
              'ETag': imageId
            });
            
            return res.sendFile(diskPath);
          }
        }
        
        console.log(`📷 Image not found on disk, generating yellow placeholder`);
        // Generate yellow placeholder image (400x300 px)
        return generatePlaceholderImage(res, file.filename_download);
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
      // Try external images path (e.g., /var/www/fotoNew for production images)
    const externalImagesPath = process.env.EXTERNAL_IMAGES_PATH || '/var/www/fotoNew';
    if (externalImagesPath) {
      console.log(`🔍 Checking external images path for: ${imageId}`);
      
      // Try various filename patterns
      const possibleExternalPaths = [
        path.join(externalImagesPath, `${imageId}_original.jpg`),
        path.join(externalImagesPath, `${imageId}_original.JPG`),
        path.join(externalImagesPath, `${imageId}.jpg`),
        path.join(externalImagesPath, `${imageId}.JPG`),
        path.join(externalImagesPath, `${imageId}.tif`),
        path.join(externalImagesPath, `${imageId}.TIF`)
      ];
      
      for (const extPath of possibleExternalPaths) {
        if (fs.existsSync(extPath)) {
          console.log(`   ✅ FOUND at external path: ${extPath}`);
          
          const isTiff = extPath.toLowerCase().endsWith('.tif');
          
          if (isTiff) {
            console.log(`🔄 Converting TIFF to JPEG from external path: ${extPath}`);
            try {
              const jpegBuffer = await sharp(extPath)
                .jpeg({ quality: 85, mozjpeg: true })
                .toBuffer();
              
              res.set({
                'Content-Type': 'image/jpeg',
                'Content-Length': jpegBuffer.length,
                'Cache-Control': 'public, max-age=86400',
                'X-Original-Format': 'image/tiff',
                'X-Source': 'external-images'
              });
              
              console.log(`✅ Converted TIFF to JPEG from external: ${extPath} (${jpegBuffer.length} bytes)`);
              return res.send(jpegBuffer);
            } catch (conversionError) {
              console.error('❌ TIFF conversion failed from external:', conversionError);
            }
          } else {
            res.set({
              'Content-Type': 'image/jpeg',
              'Cache-Control': 'public, max-age=86400',
              'X-Source': 'external-images'
            });
            
            console.log(`✅ Serving file from external path: ${extPath}`);
            return res.sendFile(extPath);
          }
        }
      }
      
      console.log(`⚠️ File not found in external images path for: ${imageId}`);
    }

    // If image not found anywhere, serve a placeholder
    console.log('⚠️ Image not found in DB or filesystem, generating yellow placeholder for:', imageId);
    return generatePlaceholderImage(res, imageId);
  } catch (error) {
    console.error('❌ Error serving image from DB/filesystem:', error);
    res.status(500).json({ error: 'Failed to serve image' });
  }
});

// Helper function to generate yellow placeholder image
function generatePlaceholderImage(res, text = 'No Image') {
  // Create a simple SVG placeholder
  const svg = `
<svg width="400" height="300" xmlns="http://www.w3.org/2000/svg">
  <rect width="400" height="300" fill="#FFD700"/>
  <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" 
        font-family="Arial, sans-serif" font-size="16" fill="#333">
    ${text.substring(0, 30)}
  </text>
  <text x="50%" y="60%" dominant-baseline="middle" text-anchor="middle" 
        font-family="Arial, sans-serif" font-size="12" fill="#666">
    Imagine indisponibilă
  </text>
</svg>`;

  res.set({
    'Content-Type': 'image/svg+xml',
    'Cache-Control': 'public, max-age=3600', // Cache for 1 hour
    'Content-Length': Buffer.byteLength(svg)
  });
  
  return res.send(svg);
}

// ============= EXTERNAL IMAGE ENDPOINT =============
// Serve images from external folder structure
// On Linux: direct access to /var/www/fotoNew
// On Windows (dev): SFTP proxy to remote server
router.get('/external-image/:productionId/:filename', async (req, res) => {
  try {
    const { productionId, filename } = req.params;
    const isWindows = process.platform === 'win32';
    
    // Security: sanitize filename to prevent directory traversal
    const sanitizedFilename = path.basename(filename);
    
    console.log(`🖼️ Serving external image: production ${productionId}, file ${sanitizedFilename}`);
    console.log(`   Mode: ${isWindows ? 'SFTP Proxy (Windows dev)' : 'Direct (Linux)'}`);
    
    let imageBuffer = null;
    let filePath = null;
    
    if (isWindows) {
      // ======= WINDOWS DEV MODE: Use SFTP to fetch from remote server =======
      try {
        const { readRemoteFile, remotePathExists } = require('../config/sftp-client');
        
        // Remote path on Linux server
        const remotePath = `/var/www/fotoNew/${productionId}/${sanitizedFilename}`;
        console.log(`   SFTP Remote path: ${remotePath}`);
        
        // Check if file exists on remote
        const exists = await remotePathExists(remotePath);
        if (!exists) {
          console.log(`❌ Remote file not found: ${remotePath}`);
          return res.status(404).json({ error: 'Image not found on remote server' });
        }
        
        // Read file from remote server
        imageBuffer = await readRemoteFile(remotePath);
        filePath = remotePath;
        console.log(`✅ Fetched from remote: ${imageBuffer.length} bytes`);
        
      } catch (sftpError) {
        console.error('❌ SFTP Error:', sftpError.message);
        
        // Fallback: try local folder (in case images were synced)
        const localPath = path.join(__dirname, '../../uploads/fotoNew', String(productionId), sanitizedFilename);
        if (fs.existsSync(localPath)) {
          console.log(`⚠️ SFTP failed, using local fallback: ${localPath}`);
          imageBuffer = fs.readFileSync(localPath);
          filePath = localPath;
        } else {
          return res.status(404).json({ 
            error: 'Image not found',
            details: `SFTP error: ${sftpError.message}` 
          });
        }
      }
    } else {
      // ======= LINUX PRODUCTION MODE: Direct file access =======
      const externalImagesPath = process.env.EXTERNAL_IMAGES_PATH || '/var/www/fotoNew';
      filePath = path.join(externalImagesPath, String(productionId), sanitizedFilename);
      
      console.log(`   Local path: ${filePath}`);
      
      if (!fs.existsSync(filePath)) {
        console.log(`❌ External image not found: ${filePath}`);
        return res.status(404).json({ error: 'Image not found' });
      }
      
      console.log(`✅ Found external image: ${filePath}`);
      imageBuffer = fs.readFileSync(filePath);
    }
    
    // Handle TIFF conversion
    const isTiff = filePath.toLowerCase().endsWith('.tif') || filePath.toLowerCase().endsWith('.tiff');
    
    if (isTiff) {
      console.log(`🔄 Converting TIFF to JPEG`);
      try {
        const jpegBuffer = await sharp(imageBuffer)
          .jpeg({ quality: 85, mozjpeg: true })
          .toBuffer();
        
        res.set({
          'Content-Type': 'image/jpeg',
          'Content-Length': jpegBuffer.length,
          'Cache-Control': 'public, max-age=86400',
          'X-Original-Format': 'image/tiff',
          'X-Source': isWindows ? 'sftp-proxy' : 'external-folder'
        });
        
        return res.send(jpegBuffer);
      } catch (convError) {
        console.error('TIFF conversion error:', convError);
        return res.status(500).json({ error: 'Image conversion failed' });
      }
    }
    
    // Determine content type
    const ext = path.extname(filePath).toLowerCase();
    const contentTypes = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.webp': 'image/webp'
    };
    
    res.set({
      'Content-Type': contentTypes[ext] || 'image/jpeg',
      'Content-Length': imageBuffer.length,
      'Cache-Control': 'public, max-age=86400',
      'X-Source': isWindows ? 'sftp-proxy' : 'external-folder'
    });
    
    return res.send(imageBuffer);
    
  } catch (error) {
    console.error('Error serving external image:', error);
    res.status(500).json({ error: error.message });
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
      // If not found in uploads, try external images path
    if (!imagePath) {
      const externalImagesPath = process.env.EXTERNAL_IMAGES_PATH || '/var/www/fotoNew';
      if (externalImagesPath) {
        console.log(`🔍 Checking external images path for hash: ${imageId}`);
        
        // Try various filename patterns used in legacy system
        const possibleExternalPaths = [
          path.join(externalImagesPath, `${imageId}_original.jpg`),
          path.join(externalImagesPath, `${imageId}_original.JPG`),
          path.join(externalImagesPath, `${imageId}.jpg`),
          path.join(externalImagesPath, `${imageId}.JPG`),
          path.join(externalImagesPath, `${imageId}.tif`),
          path.join(externalImagesPath, `${imageId}.TIF`)
        ];
        
        for (const extPath of possibleExternalPaths) {
          if (fs.existsSync(extPath)) {
            imagePath = extPath;
            console.log(`   ✅ FOUND at external path: ${extPath}`);
            break;
          }
        }
      }
    }
    
    // If image not found, serve a placeholder
    if (!imagePath) {
      console.log('⚠️ Image not found, generating yellow placeholder for:', imageId);
      return generatePlaceholderImage(res, imageId);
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
      '.webp': 'image/webp',
      '.tif': 'image/tiff',
      '.tiff': 'image/tiff'
    };
    
    // If TIFF, convert to JPEG on-the-fly
    if (ext === '.tif' || ext === '.tiff') {
      console.log(`🔄 Converting TIFF to JPEG: ${imagePath}`);
      try {
        const jpegBuffer = await sharp(imagePath)
          .jpeg({ quality: 85, mozjpeg: true })
          .toBuffer();
        
        res.set({
          'Content-Type': 'image/jpeg',
          'Content-Length': jpegBuffer.length,
          'Cache-Control': 'public, max-age=86400',
          'X-Original-Format': 'image/tiff',
          'ETag': imageId
        });
        
        return res.send(jpegBuffer);
      } catch (conversionError) {
        console.error('❌ TIFF conversion failed:', conversionError);
        return generatePlaceholderImage(res, imageId);
      }
    }
    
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
// Get gallery images for a production (from REDACTED_v2 and local uploads)
router.get('/images/gallery/production/:id', async (req, res) => {
  console.log('\n=== PRODUCTION GALLERY ENDPOINT ===');
  console.log('Production ID:', req.params.id);
  
  try {
    const productionId = parseInt(req.params.id);
    
    if (!productionId || isNaN(productionId)) {
      console.log('Invalid production ID');
      return res.status(400).json({
        success: false,
        error: 'Invalid production ID'
      });
    }    const fs = require('fs');
    const path = require('path');
    const uploadsDir = path.join(__dirname, '../uploads/images');
    
    // Determine external images path based on OS
    // On Windows, use a local test folder; on Linux, use the production path
    const isWindows = process.platform === 'win32';
    let externalImagesPath = process.env.EXTERNAL_IMAGES_PATH;
    if (!externalImagesPath) {
      if (isWindows) {
        // On Windows, try a local test folder structure
        externalImagesPath = path.join(__dirname, '../../uploads/fotoNew');
        console.log(`🪟 Windows detected, using local external path: ${externalImagesPath}`);
      } else {
        externalImagesPath = '/var/www/fotoNew';
        console.log(`🐧 Linux detected, using production path: ${externalImagesPath}`);
      }
    }

    // Get all images from __production_image with filename_disk from directus_files
    // Also check if binary data exists in directus_files
    const allImagesQuery = `
      SELECT 
        pi.image_id,
        pi.title,
        pi.description,
        COALESCE(pi.rank, 0) as rank,
        df.filename_disk,
        df.filename_download,
        df.type as file_type,
        CASE WHEN df.data IS NOT NULL AND octet_length(df.data) > 0 THEN true ELSE false END as has_binary_data
      FROM __production_image pi
      LEFT JOIN directus_files df ON pi.image_id::text = df.id::text
      WHERE pi.production_id = $1
      ORDER BY COALESCE(pi.rank, 0) ASC, pi.id ASC
    `;const allImagesResult = await pool.query(allImagesQuery, [productionId]);
    console.log(`Found ${allImagesResult.rows.length} total image records for production ${productionId}`);

    // Build the external folder path for this production
    const productionFolder = path.join(externalImagesPath, String(productionId));
    console.log(`🗂️ External images base path: ${externalImagesPath}`);
    console.log(`🗂️ Production folder path: ${productionFolder}`);
    console.log(`🗂️ Platform: ${process.platform} (${isWindows ? 'Windows - SFTP mode' : 'Linux - Direct mode'})`);
    
    // Check if external folder exists (locally on Linux, via SFTP on Windows)
    let externalFolderExists = false;
    let folderContents = [];
    
    if (isWindows) {
      // ======= WINDOWS DEV MODE: Use SFTP to check remote folder =======
      try {
        const { listRemoteDirectory, remotePathExists } = require('../config/sftp-client');
        const remoteFolderPath = `/var/www/fotoNew/${productionId}`;
        
        console.log(`📡 Checking remote folder via SFTP: ${remoteFolderPath}`);
        
        externalFolderExists = await remotePathExists(remoteFolderPath);
        console.log(`📂 Remote folder exists: ${externalFolderExists}`);
        
        if (externalFolderExists) {
          const remoteFiles = await listRemoteDirectory(remoteFolderPath);
          folderContents = remoteFiles.map(f => f.filename);
          console.log(`📂 Remote folder contents (${folderContents.length} files): ${folderContents.slice(0, 10).join(', ')}${folderContents.length > 10 ? '...' : ''}`);
        }
      } catch (sftpError) {
        console.log(`⚠️ SFTP error checking folder: ${sftpError.message}`);
        // Try local fallback
        try {
          externalFolderExists = fs.existsSync(productionFolder) && fs.statSync(productionFolder).isDirectory();
          if (externalFolderExists) {
            folderContents = fs.readdirSync(productionFolder);
            console.log(`📂 Local fallback folder contents: ${folderContents.join(', ')}`);
          }
        } catch (e) {
          console.log(`❌ Local fallback also failed: ${e.message}`);
        }
      }
    } else {
      // ======= LINUX PRODUCTION MODE: Direct file access =======
      try {
        externalFolderExists = fs.existsSync(productionFolder) && fs.statSync(productionFolder).isDirectory();
        console.log(`📂 External folder exists: ${externalFolderExists}`);
        if (externalFolderExists) {
          folderContents = fs.readdirSync(productionFolder);
          console.log(`📂 Folder contents: ${folderContents.join(', ')}`);
        } else {
          // Check if parent folder exists
          const parentExists = fs.existsSync(externalImagesPath);
          console.log(`📂 Parent folder ${externalImagesPath} exists: ${parentExists}`);
          if (parentExists) {
            try {
              const parentContents = fs.readdirSync(externalImagesPath).slice(0, 10);
              console.log(`📂 Parent folder sample contents: ${parentContents.join(', ')}...`);
            } catch (e) {
              console.log(`📂 Cannot read parent folder: ${e.message}`);
            }
          }
        }
      } catch (e) {
        console.log(`❌ Cannot check external folder: ${e.message}`);
      }
    }

    // Now check each image - look in multiple locations
    const images = [];

    for (const row of allImagesResult.rows) {
      const imageId = row.image_id;
      const filenameDisk = row.filename_disk;
      const localFilePath = path.join(uploadsDir, `${imageId}.jpg`);
      
      // Check if image_id is a UUID or a hash (MD5)
      const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(imageId);
      const isHash = /^[0-9a-f]{32}$/i.test(imageId);
      
      console.log(`  🔍 Processing image ${imageId} (UUID: ${isUUID}, Hash: ${isHash})`);
      
      // 1. Check if local uploaded file exists
      if (fs.existsSync(localFilePath)) {
        console.log(`  ✅ Image ${imageId} found as local uploaded file`);
        images.push({
          id: imageId,
          filename: `${imageId}.jpg`,
          title: row.title || null,
          description: row.description || null,
          type: 'image/jpeg',
          url: `/uploads/images/${imageId}.jpg`,
          image_url: `/uploads/images/${imageId}.jpg`,
          isLocal: true
        });
        continue;
      }
      
      // 2. For hash-based image_id, search in external folder with various extensions
      if (isHash && externalFolderExists && folderContents.length > 0) {
        // Try to find file with this hash as filename (with various extensions)
        const possibleFilenames = [
          `${imageId}.jpg`,
          `${imageId}.jpeg`,
          `${imageId}.tif`,
          `${imageId}.tiff`,
          `${imageId}.png`,
          `${imageId}_original.jpg`,
          `${imageId}_original.tif`
        ];
        
        const foundFilename = possibleFilenames.find(fn => 
          folderContents.some(fc => fc.toLowerCase() === fn.toLowerCase())
        );
        
        if (foundFilename) {
          // Get actual filename with correct case from folderContents
          const actualFilename = folderContents.find(fc => fc.toLowerCase() === foundFilename.toLowerCase());
          console.log(`  ✅ Hash-based image ${imageId} found in external folder as ${actualFilename}`);
          images.push({
            id: imageId,
            filename: actualFilename,
            title: row.title || null,
            description: row.description || null,
            type: actualFilename.match(/\.tiff?$/i) ? 'image/tiff' : 'image/jpeg',
            url: `/api/external-image/${productionId}/${encodeURIComponent(actualFilename)}`,
            image_url: `/api/external-image/${productionId}/${encodeURIComponent(actualFilename)}`,
            isLocal: false,
            isExternal: true
          });
          continue;
        }
      }
        
      // 3. Check if file exists in external folder (by filename_disk from directus_files)
      // Use folderContents array (populated via SFTP on Windows, or fs.readdirSync on Linux)
      if (externalFolderExists && filenameDisk && folderContents.includes(filenameDisk)) {
        console.log(`  ✅ Image ${imageId} found in external folder as ${filenameDisk}`);
        images.push({
          id: imageId,
          filename: filenameDisk,
          title: row.title || row.filename_download || null,
          description: row.description || null,
          type: row.file_type || 'image/jpeg',
          url: `/api/external-image/${productionId}/${encodeURIComponent(filenameDisk)}`,
          image_url: `/api/external-image/${productionId}/${encodeURIComponent(filenameDisk)}`,
          isLocal: false,
          isExternal: true
        });
        continue;
      }
        // 4. For images with binary data in directus_files, serve via /api/files/:id
      if (row.has_binary_data) {
        console.log(`  ✅ Image ${imageId} has binary data in DB - serving via /api/files/${imageId}`);
        images.push({
          id: imageId,
          filename: filenameDisk || `${imageId}.jpg`,
          title: row.title || row.filename_download || null,
          description: row.description || null,
          type: 'image/jpeg', // Will be converted to JPEG by /api/files endpoint
          url: `/api/files/${imageId}`,
          image_url: `/api/files/${imageId}`,
          isLocal: false,
          isFromDatabase: true,
          hasBinaryData: true
        });
        continue;
      }
      
      // 5. Image not found in any location - skip it
      console.log(`  ⚠️ Image ${imageId} not found in any location - SKIPPING`);
    }    // Also scan external folder for any images not in __production_image
    // Use folderContents which was already populated (via SFTP on Windows, or fs.readdirSync on Linux)
    // IMPORTANT: Only add external folder images if we have NO images from DB for this production
    // This avoids duplicates where same image exists both in DB and in external folder
    const hasDbImages = images.length > 0;
    
    if (externalFolderExists && folderContents.length > 0 && !hasDbImages) {
      console.log(`  📂 No DB images found, scanning external folder for images...`);
      try {
        const imageFiles = folderContents.filter(f => 
          /\.(jpg|jpeg|png|gif|webp|tif|tiff)$/i.test(f)
        );
        
        // Add images that are in folder but not already in our list
        const existingFilenames = new Set(images.map(img => img.filename));
        imageFiles.forEach((file, index) => {
          if (!existingFilenames.has(file)) {
            console.log(`  📂 Found extra image in folder: ${file}`);
            images.push({
              id: `ext_${productionId}_${index}`,
              filename: file,
              title: file.replace(/\.[^/.]+$/, ''),
              type: file.toLowerCase().match(/\.tiff?$/i) ? 'image/tiff' : 'image/jpeg',
              url: `/api/external-image/${productionId}/${encodeURIComponent(file)}`,
              image_url: `/api/external-image/${productionId}/${encodeURIComponent(file)}`,
              isLocal: false,
              isExternal: true
            });
          }
        });
      } catch (readError) {
        console.warn(`   Error reading external folder: ${readError.message}`);
      }
    } else if (hasDbImages) {
      console.log(`  ℹ️ Skipping external folder scan - already have ${images.length} images from DB`);
    }

    console.log(`Returning ${images.length} images for production ${productionId}`);
    
    res.json({
      success: true,
      images
    });

  } catch (error) {
    console.error('Error in production gallery endpoint:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============= PERSON GALLERY ENDPOINT =============
// Get gallery images for a person (from REDACTED_v2)
// Supports both legacy directus_files AND new local uploads
router.get('/images/gallery/person/:id', async (req, res) => {
  console.log('\n=== PERSON GALLERY ENDPOINT ===');
  console.log('Person ID:', req.params.id);
  
  try {
    const personId = parseInt(req.params.id);
    
    if (!personId || isNaN(personId)) {
      console.log('Invalid person ID');
      return res.status(400).json({
        success: false,
        error: 'Invalid person ID'
      });
    }

    const images = [];

    // 1. Query pentru imaginile din directus_files (legacy)
    const legacyQuery = `
      SELECT 
        df.id,
        df.filename_download,
        df.title,
        df.type,
        df.width,
        df.height,
        CASE 
          WHEN df.data IS NOT NULL AND octet_length(df.data) > 0 THEN true
          ELSE false
        END as has_data,
        pi.image_rank
      FROM (SELECT person_id, image_id, id as pi_id, COALESCE("rank", 0) as image_rank FROM __person_image) pi
      JOIN directus_files df ON pi.image_id::text = df.id::text
      WHERE pi.person_id = $1
      ORDER BY pi.image_rank DESC, pi.pi_id ASC
    `;

    const legacyResult = await pool.query(legacyQuery, [personId]);
    console.log(`Found ${legacyResult.rows.length} legacy images in directus_files`);
    
    // Add legacy images with binary data
    legacyResult.rows
      .filter(row => row.has_data)
      .forEach(row => {
        images.push({
          id: row.id,
          filename: row.filename_download,
          title: row.title || row.filename_download,
          type: row.type,
          width: row.width,
          height: row.height,
          url: `/api/files/${row.id}`
        });
      });

    // 2. Query pentru imaginile locale (new uploads) - NOT in directus_files
    const localQuery = `
      SELECT 
        pi.image_id,
        pi.title,
        COALESCE(pi."rank", 0) as image_rank
      FROM __person_image pi
      LEFT JOIN directus_files df ON pi.image_id::text = df.id::text
      WHERE pi.person_id = $1 AND df.id IS NULL
      ORDER BY pi."rank" DESC NULLS LAST
    `;

    const localResult = await pool.query(localQuery, [personId]);
    console.log(`Found ${localResult.rows.length} local uploaded images`);
    
    // Add local images
    localResult.rows.forEach(row => {
      images.push({
        id: row.image_id,
        filename: `${row.image_id}.jpg`,
        title: row.title || row.image_id,
        type: 'image/jpeg',
        url: `/uploads/images/${row.image_id}.jpg`
      });
    });

    console.log(`Returning total ${images.length} images for person ${personId}`);
    
    res.json({
      success: true,
      images
    });

  } catch (error) {
    console.error('Error in person gallery endpoint:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============= WORK GALLERY ENDPOINT =============
// Get gallery images for a work (from REDACTED_v2)
// Supports both legacy directus_files AND new local uploads
router.get('/images/gallery/work/:id', async (req, res) => {
  console.log('\n=== WORK GALLERY ENDPOINT ===');
  console.log('Work ID:', req.params.id);
  
  try {
    const workId = parseInt(req.params.id);
    
    if (!workId || isNaN(workId)) {
      console.log('Invalid work ID');
      return res.status(400).json({
        success: false,
        error: 'Invalid work ID'
      });
    }

    const images = [];

    // 1. Query pentru imaginile din directus_files (legacy)
    const legacyQuery = `
      SELECT 
        df.id,
        df.filename_download,
        df.title,
        df.type,
        df.width,
        df.height,
        CASE 
          WHEN df.data IS NOT NULL AND octet_length(df.data) > 0 THEN true
          ELSE false
        END as has_data,
        wi.id as image_position,
        COALESCE(wi."rank", 0) as image_rank
      FROM __work_image wi
      JOIN directus_files df ON wi.image_id::text = df.id::text
      WHERE wi.work_id = $1
      ORDER BY wi."rank" DESC NULLS LAST, wi.id ASC
    `;

    const legacyResult = await pool.query(legacyQuery, [workId]);
    console.log(`Found ${legacyResult.rows.length} legacy images in directus_files`);
    
    // Add legacy images with binary data
    legacyResult.rows
      .filter(row => row.has_data)
      .forEach(row => {
        images.push({
          id: row.id,
          filename: row.filename_download,
          title: row.title || row.filename_download,
          type: row.type,
          width: row.width,
          height: row.height,
          url: `/api/files/${row.id}`
        });
      });

    // 2. Query pentru imaginile locale (new uploads) - NOT in directus_files
    const localQuery = `
      SELECT 
        wi.image_id,
        wi.title,
        COALESCE(wi."rank", 0) as image_rank
      FROM __work_image wi
      LEFT JOIN directus_files df ON wi.image_id::text = df.id::text
      WHERE wi.work_id = $1 AND df.id IS NULL
      ORDER BY wi."rank" DESC NULLS LAST
    `;

    const localResult = await pool.query(localQuery, [workId]);
    console.log(`Found ${localResult.rows.length} local uploaded images`);
    
    // Add local images
    localResult.rows.forEach(row => {
      images.push({
        id: row.image_id,
        filename: `${row.image_id}.jpg`,
        title: row.title || row.image_id,
        type: 'image/jpeg',
        url: `/uploads/images/${row.image_id}.jpg`
      });
    });

    console.log(`Returning total ${images.length} images for work ${workId}`);
    
    res.json({
      success: true,
      images
    });

  } catch (error) {
    console.error('Error in work gallery endpoint:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============= INSTITUTION GALLERY ENDPOINT =============
// Get gallery images for an institution (from REDACTED_v2)
router.get('/images/gallery/institution/:id', async (req, res) => {
  console.log('\n=== INSTITUTION GALLERY ENDPOINT ===');
  console.log('Institution ID:', req.params.id);
  
  try {
    const institutionId = parseInt(req.params.id);
    
    if (!institutionId || isNaN(institutionId)) {
      console.log('Invalid institution ID');
      return res.status(400).json({
        success: false,
        error: 'Invalid institution ID'
      });
    }

    const images = [];

    // 1. Query pentru imaginile din directus_files (legacy)
    const legacyQuery = `
      SELECT 
        df.id,
        df.filename_download,
        df.title,
        df.type,
        df.width,
        df.height,
        CASE
          WHEN df.data IS NOT NULL AND octet_length(df.data) > 0 THEN true
          ELSE false
        END as has_data,
        ii.image_rank
      FROM (SELECT institution_id, image_id, id as ii_id, COALESCE("rank", 0) as image_rank FROM __institution_image) ii
      JOIN directus_files df ON ii.image_id::text = df.id::text
      WHERE ii.institution_id = $1
      ORDER BY ii.image_rank DESC, ii.ii_id ASC
    `;

    const legacyResult = await pool.query(legacyQuery, [institutionId]);
    console.log(`Found ${legacyResult.rows.length} legacy images in directus_files`);
    
    // Add legacy images with binary data
    legacyResult.rows
      .filter(row => row.has_data)
      .forEach(row => {
        images.push({
          id: row.id,
          filename: row.filename_download,
          title: row.title || row.filename_download,
          type: row.type,
          width: row.width,
          height: row.height,
          url: `/api/files/${row.id}`
        });
      });

    // 2. Query pentru imaginile locale (new uploads) - NOT in directus_files
    const localQuery = `
      SELECT 
        ii.image_id,
        ii.title,
        COALESCE(ii."rank", 0) as image_rank
      FROM __institution_image ii
      LEFT JOIN directus_files df ON ii.image_id::text = df.id::text
      WHERE ii.institution_id = $1 AND df.id IS NULL
      ORDER BY ii."rank" DESC NULLS LAST
    `;

    const localResult = await pool.query(localQuery, [institutionId]);
    console.log(`Found ${localResult.rows.length} local uploaded images`);
    
    // Add local images
    localResult.rows.forEach(row => {
      images.push({
        id: row.image_id,
        filename: `${row.image_id}.jpg`,
        title: row.title || row.image_id,
        type: 'image/jpeg',
        url: `/uploads/images/${row.image_id}.jpg`
      });
    });

    console.log(`Returning total ${images.length} images for institution ${institutionId}`);
    
    res.json({
      success: true,
      images
    });

  } catch (error) {
    console.error('Error in institution gallery endpoint:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============= IMAGE UPLOAD ENDPOINT =============
// POST /images/upload - Upload new image to gallery
router.post('/images/upload', authenticateToken, requireeditor, upload.single('image'), async (req, res) => {
  try {
    const { entity_type, entity_id, title, description } = req.body;
    
    console.log('🖼️ Uploading image:', { entity_type, entity_id, title, hasFile: !!req.file });
    
    if (!req.file) {
      return res.status(400).json({ success: false, error: 'No image file provided' });
    }
    
    if (!entity_type || !entity_id) {
      return res.status(400).json({ success: false, error: 'Entity type and ID are required' });
    }
    
    // Validate entity type
    const validEntityTypes = ['production', 'person', 'work', 'institution'];
    if (!validEntityTypes.includes(entity_type)) {
      return res.status(400).json({ success: false, error: 'Invalid entity type' });
    }
    
    // Process image with sharp (resize, optimize)
    let processedImage = req.file.buffer;
    let mimeType = req.file.mimetype;
    
    try {
      // Resize if too large and convert to JPEG for consistency
      const metadata = await sharp(req.file.buffer).metadata();
      
      if (metadata.width > 2000 || metadata.height > 2000) {
        processedImage = await sharp(req.file.buffer)
          .resize(2000, 2000, { fit: 'inside', withoutEnlargement: true })
          .jpeg({ quality: 90 })
          .toBuffer();
        mimeType = 'image/jpeg';
      } else {
        processedImage = await sharp(req.file.buffer)
          .jpeg({ quality: 90 })
          .toBuffer();
        mimeType = 'image/jpeg';
      }
      
      console.log('✅ Image processed:', {
        originalSize: req.file.size,
        processedSize: processedImage.length,
        width: metadata.width,
        height: metadata.height
      });
    } catch (processError) {
      console.warn('⚠️ Could not process image with sharp, using original:', processError.message);
      processedImage = req.file.buffer;
    }
    
    // Generate unique filename
    const timestamp = Date.now();
    const filename = `${entity_type}_${entity_id}_${timestamp}.jpg`;
    
    // Insert into directus_files table
    const fileResult = await pool.query(`
      INSERT INTO directus_files (
        id, filename_download, type, filesize, data, uploaded_on
      ) VALUES (
        gen_random_uuid(), $1, $2, $3, $4, NOW()
      ) RETURNING id, filename_download
    `, [filename, mimeType, processedImage.length, processedImage]);
    
    const fileId = fileResult.rows[0].id;
    
    console.log('✅ Image saved to directus_files:', { fileId, filename });
    
    // Get next rank/position for this entity
    const tableName = `__${entity_type}_image`;
    const entityIdColumn = `${entity_type}_id`;
    
    // Check if table exists
    const tableCheck = await pool.query(`
      SELECT EXISTS (
        SELECT FROM information_schema.tables 
        WHERE table_name = $1
      )
    `, [tableName]);
    
    if (!tableCheck.rows[0].exists) {
      return res.status(500).json({ 
        success: false, 
        error: `Gallery table ${tableName} does not exist` 
      });
    }      // Get max rank
    const rankResult = await pool.query(`
      SELECT COALESCE(MAX(rank), 0) as max_rank 
      FROM ${tableName} 
      WHERE ${entityIdColumn} = $1
    `, [entity_id]);
    
    const nextRank = rankResult.rows[0].max_rank + 1;
    
    // Insert into entity image table
    await pool.query(`
      INSERT INTO ${tableName} (
        ${entityIdColumn}, image_id, title, description, rank, position
      ) VALUES (
        $1, $2, $3, $4, $5, $6
      )
    `, [entity_id, fileId, title || filename, description || '', nextRank, nextRank]);
    
    console.log('✅ Image linked to entity:', { entity_type, entity_id, rank: nextRank });
    
    res.json({
      success: true,
      data: {
        id: fileId,
        filename: filename,
        url: `/api/files/${fileId}`,
        title: title || filename,
        description: description || '',
        size: processedImage.length,
        mimeType: mimeType
      },
      message: 'Image uploaded successfully'
    });
    
  } catch (error) {
    console.error('❌ Error uploading image:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to upload image',
      details: error.message 
    });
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

// Get individual production by ID - uses regex to match ONLY numeric IDs
// This ensures /productions/search and /productions/:id/persons are handled by their specific routes
router.get('/productions/:id(\\d+)', async (req, res) => {
  const { id } = req.params;
  
  console.log('🎯 HIT /productions/:id with ID:', id);
  try {    const result = await pool.query(`
      SELECT
        p.*,
        i.name as institution_name,
        i.city as institution_city,
        i.county as institution_county,
        pt.name as type_name,
        pg.name as genre_name,
        l.name as language_name,
        cat.name as category_name,
        parent.title as parent_title,
        parent.id as parent_production_id
      FROM __production p
      LEFT JOIN __institution i ON p.institution_id = i.id
      LEFT JOIN __production_type pt ON p.type_id = pt.id
      LEFT JOIN __production_genre pg ON p.genre_id = pg.id
      LEFT JOIN __language l ON p.language_id = l.id
      LEFT JOIN __production_category cat ON p.category_id = cat.id
      LEFT JOIN __production parent ON p.parent_id = parent.id
      WHERE p.id = $1
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ 
        success: false, 
        error: 'Production not found' 
      });
    }

    const production = result.rows[0];
    
    // Map joined fields to expected names for frontend compatibility
    if (production.type_name && !production.production_type) {
      production.production_type = production.type_name;
    }
    if (production.genre_name && !production.genre) {
      production.genre = production.genre_name;
    }
    if (production.language_name && !production.language) {
      production.language = production.language_name;
    }
    if (production.category_name && !production.category) {
      production.category = production.category_name;
    }
    
    // Calculate duration from hours/minutes if duration field is empty
    if (!production.duration && (production.hours || production.minutes)) {
      const hours = production.hours || 0;
      const minutes = production.minutes || 0;
      if (hours > 0 && minutes > 0) {
        production.duration = `${hours}h ${minutes}min`;
      } else if (hours > 0) {
        production.duration = `${hours}h`;
      } else if (minutes > 0) {
        production.duration = `${minutes} min`;
      }
    }
    
    // If this is a COUPÉ parent (container), fetch all child productions
    const childrenResult = await pool.query(`
      SELECT 
        p.id,
        p.title,
        p.rank,
        p.premiere_date,
        p.premiere_year,
        w.name_ro as work_title,
        w.author as work_author
      FROM __production p
      LEFT JOIN __work w ON p.work_id = w.id
      WHERE p.parent_id = $1
      ORDER BY p.rank ASC
    `, [id]);
    
    if (childrenResult.rows.length > 0) {
      production.is_coupe_parent = true;
      production.coupe_parts = childrenResult.rows;
    } else {
      production.is_coupe_parent = false;
      production.coupe_parts = [];
    }
    
    // Check if this is a COUPÉ child part
    production.is_coupe_part = !!production.parent_id;
    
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

// Get coupe parts for a production (spectacol coupé functionality)
router.get('/productions/:id/coupe-parts', async (req, res) => {
  try {
    const { id } = req.params;
    console.log(`🎭 Getting coupe parts for production ${id}`);
    
    const result = await pool.query(`
      SELECT 
        p.id,
        p.title,
        p.rank,
        p.premiere_date,
        p.premiere_year,
        p.production_type,
        i.name as institution_name
      FROM __production p
      LEFT JOIN __institution i ON p.institution_id = i.id
      WHERE p.parent_id = $1
      ORDER BY p.rank ASC, p.title ASC
    `, [id]);
    
    console.log(`✅ Found ${result.rows.length} coupe parts`);
    
    res.json({
      success: true,
      parts: result.rows
    });
  } catch (error) {
    console.error('❌ Error getting coupe parts:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Update coupe parts for a production (set parent_id for child productions)
router.put('/productions/:id/coupe-parts', authenticateToken, requireeditor, async (req, res) => {
  try {
    const { id } = req.params;
    const { part_ids } = req.body; // Array of production IDs to set as children
    
    console.log(`🎭 Updating coupe parts for production ${id}:`, part_ids);
    
    // First, remove all existing children (set parent_id to NULL)
    await pool.query(`
      UPDATE __production 
      SET parent_id = NULL 
      WHERE parent_id = $1
    `, [id]);
    
    // Then, set new children
    if (Array.isArray(part_ids) && part_ids.length > 0) {
      // Update each child with parent_id and rank
      for (let i = 0; i < part_ids.length; i++) {
        await pool.query(`
          UPDATE __production 
          SET parent_id = $1, rank = $2 
          WHERE id = $3
        `, [id, i + 1, part_ids[i]]);
      }
    }
    
    console.log(`✅ Updated ${part_ids?.length || 0} coupe parts`);
    
    res.json({
      success: true,
      message: `Updated ${part_ids?.length || 0} coupe parts`
    });
  } catch (error) {
    console.error('❌ Error updating coupe parts:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Search productions (for coupe parts selection and other uses)
router.get('/productions/search', async (req, res) => {
  try {
    const { q, limit = 10 } = req.query;
    
    if (!q || q.length < 2) {
      return res.json({ success: true, data: [] });
    }
    
    console.log(`🔍 Searching productions for: "${q}"`);
    
    const result = await pool.query(`
      SELECT 
        p.id,
        p.title,
        p.premiere_date,
        p.premiere_year,
        p.production_type,
        i.name as institution_name
      FROM __production p
      LEFT JOIN __institution i ON p.institution_id = i.id
      WHERE p.title ILIKE $1
         OR p.title_ro ILIKE $1
         OR p.title_en ILIKE $1
      ORDER BY p.title ASC
      LIMIT $2
    `, [`%${q}%`, parseInt(limit)]);
    
    console.log(`✅ Found ${result.rows.length} productions matching "${q}"`);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('❌ Error searching productions:', error);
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
    console.log('🏛️ User institution_id:', req.user?.institution_id);    const { 
      page = 1, 
      limit = 10000,  // Increased to return ALL matching productions
      search, 
      institution_id,
      // Additional filter parameters
      genre,      type,
      city,      year,
      institution, 
      sort = 'titleAsc',  // Default to A-Z alphabetical (matching frontend)
      order = 'desc' 
    } = req.query;console.log('🔍 [Backend /productions] Received sort parameter:', sort);
    console.log('🔍 [Backend /productions] Received order parameter:', order);
    console.log('🔍 [Backend /productions] All query params:', req.query);
    console.log('🔍 [Backend /productions] Type of sort:', typeof sort);
    console.log('🔍 [Backend /productions] Sort === "titleAsc"?', sort === 'titleAsc');
    console.log('🔍 [Backend /productions] Sort === "titleDesc"?', sort === 'titleDesc');

    // Convert page and limit to integers explicitly
    const pageNum = parseInt(page) || 1;
    const limitNum = parseInt(limit) || 24;
    const offset = (pageNum - 1) * limitNum;
    
    console.log('📄 [Backend /productions] Pagination:', { page: pageNum, limit: limitNum, offset });
    
    // OPTIMIZATION: For very large offsets (>5000), use ID-based approach
    // This is MUCH faster than OFFSET for large page numbers
    const useFastPagination = offset > 5000 && !search && !genre && !type && !city && !year && !institution && !req.query.performanceType && !req.query.season && !req.query.premiereDate;
    
    if (useFastPagination) {
      console.log('🚀 [Backend /productions] Using FAST pagination for large offset:', offset);
    } else if (offset > 10000) {
      console.log('⚠️ [Backend /productions] Large offset detected:', offset, '- query may be slow (filters active, cannot use fast pagination)');
    }
    
    // Check if user is editor and needs institution filtering
    const isEditor = req.user && (req.user.role === 'editor' || req.user.role === 'Editor');
    const userInstitutionId = req.user?.institution_id;
    
    // OPTIMIZED QUERY: Removed correlated subqueries for director/author (will fetch separately)
    let query = `
      SELECT p.id, p.title, p.title_ro, p.title_en, p.premiere_date, p.premiere_year, 
             p.premiere_month, p.year, p.institution_id, p.work_id, p.genre_id, p.type_id,
             p.language_id, p.slug, p.status, p.image_url, p.poster_url,
             COALESCE(p.title, p.title_ro) as display_title,
             i.name as institution_name, 
             i.city as institution_city,
             i.county as institution_county,
             w.name_ro as work_title,
             w.composer as work_composer,
             w.author as author_name,
             pg.name as genre_name, 
             pt.name as type_name,
             l.name as language_name,
             i.city as city,
             pt.name as type,
             COALESCE(pt.name, 'Unknown') as production_type_display
      FROM __production p
      LEFT JOIN __institution i ON p.institution_id = i.id
      LEFT JOIN __work w ON p.work_id = w.id
      LEFT JOIN __production_genre pg ON p.genre_id = pg.id
      LEFT JOIN __production_type pt ON p.type_id = pt.id
      LEFT JOIN __language l ON p.language_id = l.id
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
    }    // Add genre filter - FIXED: Use exact match or specific term, not partial match
    // This prevents "comedie" from matching "tragicomedie", "comedie neagră" etc.
    if (genre) {
      // Check if it's a genre_id (numeric) or genre name (string)
      const genreId = parseInt(genre);
      if (!isNaN(genreId)) {
        // Numeric - filter by genre_id
        query += ` AND p.genre_id = $${paramIndex}`;
        params.push(genreId);
        paramIndex++;
      } else {
        // String - use word boundary matching for exact genre
        // This ensures "comedie" matches "Comedie" but not "Tragicomedie" or "Comedie neagră"
        query += ` AND (
          LOWER(TRIM(pg.name)) = LOWER(TRIM($${paramIndex}))
          OR LOWER(TRIM(p.genre)) = LOWER(TRIM($${paramIndex}))
        )`;
        params.push(genre);
        paramIndex++;
      }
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
    }    // Add year filter - FIXED: Use only integer year columns, avoid casting problematic date strings
    if (year && !isNaN(parseInt(year))) {
      const yearInt = parseInt(year);
      query += ` AND (p.premiere_year = $${paramIndex} OR p.year = $${paramIndex})`;
      params.push(yearInt);
      paramIndex++;
    }    // Add institution name filter (in addition to institution_id)
    // FIXED: Use more precise matching - check if it's an ID or a name
    if (institution) {
      const institutionId = parseInt(institution);
      if (!isNaN(institutionId)) {
        // Numeric - filter by institution_id directly
        query += ` AND p.institution_id = $${paramIndex}`;
        params.push(institutionId);
        paramIndex++;
      } else {
        // String - use exact match on institution name (case-insensitive)
        query += ` AND LOWER(TRIM(i.name)) = LOWER(TRIM($${paramIndex}))`;
        params.push(institution);
        paramIndex++;
      }
    }// Add institution_id filter (if not already filtered for editors)
    if (institution_id && !(isEditor && userInstitutionId)) {
      query += ` AND p.institution_id = $${paramIndex}`;
      params.push(institution_id);
      paramIndex++;
    }    // FIX #12: Add performance type filter (prestație)
    if (req.query.performanceType) {
      const performanceType = req.query.performanceType;
      console.log('🎭 [Backend /productions] Filtering by performance type:', performanceType);
      query += ` AND EXISTS (
        SELECT 1 FROM __performance perf
        LEFT JOIN __performance_type pt ON perf.type_id = pt.id
        WHERE perf.production_id = p.id 
          AND pt.name ILIKE $${paramIndex}
      )`;
      params.push(`%${performanceType}%`);
      paramIndex++;
    }    // Add season filter - supports both single year and season format (YYYY-YYYY)
    // Season format "2023-2024" means productions that premiered between Sept 2023 and June 2024
    // FIXED: Properly filter by month - season starts in September (month 9) and ends in June (month 6)
    // Single year "2023" means productions that premiered in 2023
    if (req.query.season) {
      const season = req.query.season.trim();
      console.log('🎭 [Backend /productions] Filtering by season:', season);
      
      // Check if it's a season range (YYYY-YYYY format)
      if (season.includes('-')) {
        const seasonParts = season.split('-');
        if (seasonParts.length === 2) {
          const startYear = parseInt(seasonParts[0]);
          const endYear = parseInt(seasonParts[1]);
          
          if (!isNaN(startYear) && !isNaN(endYear)) {
            console.log('🎭 [Backend] Filtering by SEASON RANGE:', startYear, '-', endYear);
            // FIXED: Season 2023-2024 includes:
            // - Sept 2023 to Dec 2023 (year=2023, month>=9)
            // - Jan 2024 to June 2024 (year=2024, month<=6)
            // If premiere_month is NULL, we cannot determine the season accurately,
            // so we only include productions where we have month data
            query += ` AND (
              (COALESCE(p.premiere_year, p.year) = $${paramIndex} AND p.premiere_month IS NOT NULL AND p.premiere_month >= 9)
              OR (COALESCE(p.premiere_year, p.year) = $${paramIndex + 1} AND p.premiere_month IS NOT NULL AND p.premiere_month <= 6)
            )`;
            params.push(startYear, endYear);
            paramIndex += 2;
          }
        }
      } else if (!isNaN(parseInt(season))) {
        // Single year filter
        const seasonYear = parseInt(season);
        console.log('🎭 [Backend /productions] Filtering by single year:', seasonYear);
        // FIX: Use COALESCE to properly check premiere_year first, then year
        query += ` AND COALESCE(p.premiere_year, p.year) = $${paramIndex}`;
        params.push(seasonYear);
        paramIndex++;
      }
    }

    // Add premiereDate filter - supports flexible date matching:
    // - Just year (e.g., "1850") - matches all from that year
    // - Year + month (e.g., "1850-03") - matches all from that month  
    // - Full date (e.g., "1850-03-15") - matches exact date
    // Database has: premiere_year (int), premiere_month (int), premiere_date (varchar)
    if (req.query.premiereDate) {
      const premiereDate = req.query.premiereDate;
      console.log('🎭 [Backend /productions] Filtering by premiereDate:', premiereDate);
      
      const dateParts = premiereDate.split('-');
      
      if (dateParts.length === 1 && dateParts[0].length === 4) {
        // Just year - match by premiere_year column
        const year = parseInt(dateParts[0]);
        console.log('🎭 [Backend] Filtering by YEAR only:', year);
        query += ` AND (p.premiere_year = $${paramIndex} OR p.year = $${paramIndex})`;
        params.push(year);
        paramIndex += 1;
      } else if (dateParts.length === 2) {
        // Year + month - use premiere_year AND premiere_month columns
        const year = parseInt(dateParts[0]);
        const month = parseInt(dateParts[1]); // 1-12
        console.log('🎭 [Backend] Filtering by YEAR+MONTH:', year, month);
        // Primary: use premiere_year + premiere_month columns
        // Fallback: try premiere_date patterns
        query += ` AND (
          (p.premiere_year = $${paramIndex} AND p.premiere_month = $${paramIndex + 1})
          OR p.premiere_date LIKE $${paramIndex + 2}
          OR p.premiere_date LIKE $${paramIndex + 3}
          OR p.premiere_date LIKE $${paramIndex + 4}
          OR p.premiere_date LIKE $${paramIndex + 5}
        )`;
        const monthStr = month.toString().padStart(2, '0');
        const yearStr = year.toString();
        params.push(
          year,
          month,
          `${yearStr}-${monthStr}%`,       // YYYY-MM format
          `${yearStr}.${monthStr}%`,       // YYYY.MM format  
          `%.${monthStr}.${yearStr}`,      // DD.MM.YYYY format (end match)
          `${monthStr}.${yearStr}`         // MM.YYYY format
        );
        paramIndex += 6;
      } else if (dateParts.length === 3) {
        // Full date - exact match (handle different formats)
        const year = parseInt(dateParts[0]);
        const month = parseInt(dateParts[1]);
        const day = parseInt(dateParts[2]);
        const yearStr = dateParts[0];
        const monthStr = dateParts[1];
        const dayStr = dateParts[2];
        console.log('🎭 [Backend] Filtering by EXACT DATE:', year, month, day);
        query += ` AND (
          (p.premiere_year = $${paramIndex} AND p.premiere_month = $${paramIndex + 1})
          OR p.premiere_date = $${paramIndex + 2}
          OR p.premiere_date = $${paramIndex + 3}
          OR p.premiere_date = $${paramIndex + 4}
          OR p.premiere_date = $${paramIndex + 5}
        )`;
        params.push(
          year,
          month,
          `${yearStr}-${monthStr}-${dayStr}`,  // YYYY-MM-DD
          `${yearStr}.${monthStr}.${dayStr}`,  // YYYY.MM.DD
          `${dayStr}.${monthStr}.${yearStr}`,  // DD.MM.YYYY
          `${dayStr}-${monthStr}-${yearStr}`   // DD-MM-YYYY
        );
        paramIndex += 6;
      }    }    // NEW: Add time interval filter (premiereDateFrom / premiereDateTo)
    // Supports year-only (YYYY), year-month (YYYY-MM), or full date (YYYY-MM-DD)
    // IMPROVED: Now properly handles year+month combinations
    if (req.query.premiereDateFrom) {
      const dateFrom = req.query.premiereDateFrom;
      console.log('🎭 [Backend /productions] Filtering by premiereDateFrom:', dateFrom);
      
      const fromParts = dateFrom.split('-');
      const fromYear = parseInt(fromParts[0]);
      const fromMonth = fromParts.length >= 2 ? parseInt(fromParts[1]) : null;
      
      if (!isNaN(fromYear)) {
        if (fromMonth && !isNaN(fromMonth)) {
          // Year + Month filter: (year > fromYear) OR (year = fromYear AND month >= fromMonth)
          query += ` AND (
            COALESCE(p.premiere_year, p.year) > $${paramIndex}
            OR (COALESCE(p.premiere_year, p.year) = $${paramIndex} AND COALESCE(p.premiere_month, 1) >= $${paramIndex + 1})
          )`;
          params.push(fromYear, fromMonth);
          paramIndex += 2;
          console.log('🎭 [Backend] premiereDateFrom filter applied: year >=', fromYear, 'month >=', fromMonth);
        } else {
          // Year only filter
          query += ` AND COALESCE(p.premiere_year, p.year) >= $${paramIndex}`;
          params.push(fromYear);
          paramIndex++;
          console.log('🎭 [Backend] premiereDateFrom filter applied: year >=', fromYear);
        }
      }
    }
    
    if (req.query.premiereDateTo) {
      const dateTo = req.query.premiereDateTo;
      console.log('🎭 [Backend /productions] Filtering by premiereDateTo:', dateTo);
      
      const toParts = dateTo.split('-');
      const toYear = parseInt(toParts[0]);
      const toMonth = toParts.length >= 2 ? parseInt(toParts[1]) : null;
      
      if (!isNaN(toYear)) {
        if (toMonth && !isNaN(toMonth)) {
          // Year + Month filter: (year < toYear) OR (year = toYear AND month <= toMonth)
          query += ` AND (
            COALESCE(p.premiere_year, p.year) < $${paramIndex}
            OR (COALESCE(p.premiere_year, p.year) = $${paramIndex} AND COALESCE(p.premiere_month, 12) <= $${paramIndex + 1})
          )`;
          params.push(toYear, toMonth);
          paramIndex += 2;
          console.log('🎭 [Backend] premiereDateTo filter applied: year <=', toYear, 'month <=', toMonth);
        } else {
          // Year only filter
          query += ` AND COALESCE(p.premiere_year, p.year) <= $${paramIndex}`;
          params.push(toYear);
          paramIndex++;
          console.log('🎭 [Backend] premiereDateTo filter applied: year <=', toYear);
        }
      }    }

    // Add sorting
    const validSorts = ['premiere_date', 'title', 'premiere_year', 'id'];
    const validOrders = ['asc', 'desc'];
      console.log('🔍 [Backend /productions SORT] Checking sort conditions...');
    console.log('🔍 [Backend /productions SORT] validSorts.includes(sort):', validSorts.includes(sort));
    console.log('🔍 [Backend /productions SORT] validOrders.includes(order):', validOrders.includes(order));
    console.log('🔍 [Backend /productions SORT] sort === "premiereAsc":', sort === 'premiereAsc');
    console.log('🔍 [Backend /productions SORT] sort === "titleAsc":', sort === 'titleAsc');
    console.log('🔍 [Backend /productions SORT] sort === "titleDesc":', sort === 'titleDesc');
    console.log('🔍 [Backend /productions SORT] sort === "recentlyAdded":', sort === 'recentlyAdded');
    console.log('🔍 [Backend /productions SORT] typeof sort:', typeof sort);
    console.log('🔍 [Backend /productions SORT] sort value (JSON):', JSON.stringify(sort));
    console.log('🔍 [Backend /productions SORT] sort.trim() === "titleAsc":', sort.trim() === 'titleAsc');
    
    if (validSorts.includes(sort) && validOrders.includes(order)) {
      console.log('✅ [Backend /productions SORT] Using legacy sort/order branch');
      query += ` ORDER BY p.${sort} ${order.toUpperCase()} NULLS LAST`;    } else if (sort === 'premiereAsc') {
      console.log('✅ [Backend /productions SORT] Using premiereAsc branch');
      // Chronological sorting by premiere date (ascending - oldest first)
      // Use premiere_year and premiere_month for reliable sorting
      query += ` ORDER BY p.premiere_year ASC NULLS LAST, p.premiere_month ASC NULLS LAST, p.id ASC`;
    } else if (sort === 'premiereDesc') {
      console.log('✅ [Backend /productions SORT] Using premiereDesc branch - NEWEST FIRST');
      // Reverse chronological sorting by premiere date (descending - newest first)
      // Use premiere_year and premiere_month for reliable sorting
      query += ` ORDER BY p.premiere_year DESC NULLS LAST, p.premiere_month DESC NULLS LAST, p.id DESC`;
    } else if (sort === 'titleAsc') {
      console.log('🎯🎯🎯 TITLE ASC BRANCH HIT - NEW CODE v14.0-EXECUTING! 🎯🎯🎯');
      console.log('✅ [Backend /productions SORT] Using titleAsc branch - LETTERS FIRST A-Z!');
      // A-Z: Sort alphabetically, letters first, then numbers/special chars, then NULLs
      query += ` ORDER BY 
        CASE 
          WHEN COALESCE(p.title, p.title_ro) ~ '^[A-Za-zĂÂÎȘȚăâîșț]' THEN 1  -- Letters first
          ELSE 2  -- Numbers and special characters second
        END,
        COALESCE(p.title, p.title_ro) ASC NULLS LAST`;
    } else if (sort === 'titleDesc') {
      console.log('🎯🎯🎯 TITLE DESC BRANCH HIT - NEW CODE v14.0-EXECUTING! 🎯🎯🎯');
      console.log('✅ [Backend /productions SORT] Using titleDesc branch - LETTERS FIRST Z-A!');
      // Z-A: Sort reverse alphabetically, letters first (Z to A), then numbers/special chars, then NULLs
      query += ` ORDER BY 
        CASE 
          WHEN COALESCE(p.title, p.title_ro) ~ '^[A-Za-zĂÂÎȘȚăâîșț]' THEN 0  -- Letters FIRST in reverse
          ELSE 1  -- Numbers and special characters SECOND in reverse
        END ASC,
        COALESCE(p.title, p.title_ro) DESC NULLS LAST`;    } else if (sort === 'recentlyAdded') {
      console.log('✅ [Backend /productions SORT] Using recentlyAdded branch!');
      // Sort by created_at DESC for recently added, fall back to updated_at, then id
      query += ` ORDER BY p.created_at DESC NULLS LAST, p.updated_at DESC NULLS LAST, p.id DESC`;
    } else {
      console.log('⚠️ [Backend /productions SORT] Using DEFAULT branch - chronological DESC!');
      // DEFAULT: Chronological sorting by premiere date (descending - newest first)
      query += ` ORDER BY p.premiere_date DESC NULLS LAST, p.premiere_year DESC NULLS LAST, p.year DESC NULLS LAST, p.id DESC`;
    }

    // Add pagination
    query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limitNum, offset);

    console.log('🔍🔍🔍 EXECUTING MAIN QUERY with', params.length, 'params');
    console.log('📋📋📋 Params:', JSON.stringify(params));
    console.log('📝📝📝 Query preview (first 800 chars):', query.substring(0, 800) + '...');
    
    let result;
    const queryStartTime = Date.now();
    try {
      result = await pool.query(query, params);
      const queryDuration = Date.now() - queryStartTime;
      console.log('✅✅✅ Main query successful! Results:', result.rows.length, 'rows in', queryDuration, 'ms');
      if (queryDuration > 5000) {
        console.log('⚠️ SLOW QUERY WARNING: Query took', queryDuration, 'ms');
      }
    } catch (queryError) {
      const queryDuration = Date.now() - queryStartTime;
      console.error('❌❌❌ Main query FAILED after', queryDuration, 'ms:', queryError.message);
      console.error('❌❌❌ Query error code:', queryError.code);
      
      // Check if it's a timeout error
      if (queryError.code === '57014' || queryError.message.includes('timeout') || queryError.message.includes('canceling statement')) {
        console.error('❌❌❌ QUERY TIMEOUT! Page:', pageNum, 'Offset:', offset);
        return res.status(504).json({ 
          error: 'Query timeout', 
          message: 'Interogarea a durat prea mult. Încercați să navigați la o pagină mai apropiată de început sau să aplicați filtre pentru a reduce numărul de rezultate.',
          code: 'QUERY_TIMEOUT',
          page: pageNum,
          offset: offset
        });
      }
      throw queryError;
    }
    
    // Get total count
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
    }    // Add genre filter to count query - FIXED: Use exact match
    if (genre) {
      const genreId = parseInt(genre);
      if (!isNaN(genreId)) {
        countQuery += ` AND p.genre_id = $${countParamIndex}`;
        countParams.push(genreId);
        countParamIndex++;
      } else {
        countQuery += ` AND (
          LOWER(TRIM(pg.name)) = LOWER(TRIM($${countParamIndex}))
          OR LOWER(TRIM(p.genre)) = LOWER(TRIM($${countParamIndex}))
        )`;
        countParams.push(genre);
        countParamIndex++;
      }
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
    }    // Add year filter to count query - FIXED: Use only integer year columns, avoid casting problematic date strings
    if (year && !isNaN(parseInt(year))) {
      const yearInt = parseInt(year);
      countQuery += ` AND (p.premiere_year = $${countParamIndex} OR p.year = $${countParamIndex})`;
      countParams.push(yearInt);
      countParamIndex++;
    }    // Add institution name filter to count query - FIXED: Use exact match
    if (institution) {
      const institutionId = parseInt(institution);
      if (!isNaN(institutionId)) {
        countQuery += ` AND p.institution_id = $${countParamIndex}`;
        countParams.push(institutionId);
        countParamIndex++;
      } else {
        countQuery += ` AND LOWER(TRIM(i.name)) = LOWER(TRIM($${countParamIndex}))`;
        countParams.push(institution);
        countParamIndex++;
      }
    }// Add institution_id filter to count query (if not already filtered for editors)
    if (institution_id && !(isEditor && userInstitutionId)) {
      countQuery += ` AND p.institution_id = $${countParamIndex}`;
      countParams.push(institution_id);
      countParamIndex++;
    }    // FIX #12: Add performance type filter to count query
    if (req.query.performanceType) {
      const performanceType = req.query.performanceType;
      countQuery += ` AND EXISTS (
        SELECT 1 FROM __performance perf
        LEFT JOIN __performance_type pt ON perf.type_id = pt.id
        WHERE perf.production_id = p.id 
          AND pt.name ILIKE $${countParamIndex}
      )`;
      countParams.push(`%${performanceType}%`);
      countParamIndex++;
    }

    // Add premiereDate filter to count query
    if (req.query.premiereDate) {
      const premiereDate = req.query.premiereDate;
      const dateParts = premiereDate.split('-');
      
      if (dateParts.length === 1 && dateParts[0].length === 4) {
        // Just year - match by premiere_year column
        const year = parseInt(dateParts[0]);
        countQuery += ` AND (p.premiere_year = $${countParamIndex} OR p.year = $${countParamIndex})`;
        countParams.push(year);
        countParamIndex += 1;
      } else if (dateParts.length === 2) {
        // Year + month - use premiere_year AND premiere_month columns
        const year = parseInt(dateParts[0]);
        const month = parseInt(dateParts[1]); // 1-12
        const monthStr = month.toString().padStart(2, '0');
        const yearStr = year.toString();
        countQuery += ` AND (
          (p.premiere_year = $${countParamIndex} AND p.premiere_month = $${countParamIndex + 1})
          OR p.premiere_date LIKE $${countParamIndex + 2}
          OR p.premiere_date LIKE $${countParamIndex + 3}
          OR p.premiere_date LIKE $${countParamIndex + 4}
          OR p.premiere_date LIKE $${countParamIndex + 5}
        )`;
        countParams.push(
          year,
          month,
          `${yearStr}-${monthStr}%`,
          `${yearStr}.${monthStr}%`,
          `%.${monthStr}.${yearStr}`,
          `${monthStr}.${yearStr}`
        );
        countParamIndex += 6;
      } else if (dateParts.length === 3) {
        // Full date
        const year = parseInt(dateParts[0]);
        const month = parseInt(dateParts[1]);
        const yearStr = dateParts[0];
        const monthStr = dateParts[1];
        const dayStr = dateParts[2];
        countQuery += ` AND (
          (p.premiere_year = $${countParamIndex} AND p.premiere_month = $${countParamIndex + 1})
          OR p.premiere_date = $${countParamIndex + 2}
          OR p.premiere_date = $${countParamIndex + 3}
          OR p.premiere_date = $${countParamIndex + 4}
          OR p.premiere_date = $${countParamIndex + 5}
        )`;
        countParams.push(
          year,
          month,
          `${yearStr}-${monthStr}-${dayStr}`,
          `${yearStr}.${monthStr}.${dayStr}`,
          `${dayStr}.${monthStr}.${yearStr}`,
          `${dayStr}-${monthStr}-${yearStr}`
        );        countParamIndex += 6;
      }
    }    // Add season filter to count query - supports both single year and season format (YYYY-YYYY)
    // FIXED: Properly filter by month for seasons
    if (req.query.season) {
      const season = req.query.season.trim();
      console.log('🎭 [Backend /productions] Adding season filter to COUNT:', season);
      
      // Check if it's a season range (YYYY-YYYY format)
      if (season.includes('-')) {
        const seasonParts = season.split('-');
        if (seasonParts.length === 2) {
          const startYear = parseInt(seasonParts[0]);
          const endYear = parseInt(seasonParts[1]);
          
          if (!isNaN(startYear) && !isNaN(endYear)) {
            console.log('🎭 [Backend COUNT] Filtering by SEASON RANGE:', startYear, '-', endYear);
            // FIXED: Season 2023-2024 includes:
            // - Sept 2023 to Dec 2023 (year=2023, month>=9)
            // - Jan 2024 to June 2024 (year=2024, month<=6)
            countQuery += ` AND (
              (COALESCE(p.premiere_year, p.year) = $${countParamIndex} AND COALESCE(p.premiere_month, 1) >= 9)
              OR (COALESCE(p.premiere_year, p.year) = $${countParamIndex + 1} AND COALESCE(p.premiere_month, 12) <= 6)
            )`;
            countParams.push(startYear, endYear);
            countParamIndex += 2;
          }
        }
      } else if (!isNaN(parseInt(season))) {
        // Single year filter
        const seasonYear = parseInt(season);
        console.log('🎭 [Backend COUNT] Filtering by single year:', seasonYear);
        // FIX: Use COALESCE to properly check premiere_year first, then year
        countQuery += ` AND COALESCE(p.premiere_year, p.year) = $${countParamIndex}`;        countParams.push(seasonYear);
        countParamIndex++;
      }
    }    // Add time interval filter to count query (premiereDateFrom / premiereDateTo)
    // IMPROVED: Now properly handles year+month combinations
    if (req.query.premiereDateFrom) {
      const dateFrom = req.query.premiereDateFrom;
      console.log('🎭 [Backend COUNT] Filtering by premiereDateFrom:', dateFrom);
      
      const fromParts = dateFrom.split('-');
      const fromYear = parseInt(fromParts[0]);
      const fromMonth = fromParts.length >= 2 ? parseInt(fromParts[1]) : null;
      
      if (!isNaN(fromYear)) {
        if (fromMonth && !isNaN(fromMonth)) {
          // Year + Month filter
          countQuery += ` AND (
            COALESCE(p.premiere_year, p.year) > $${countParamIndex}
            OR (COALESCE(p.premiere_year, p.year) = $${countParamIndex} AND COALESCE(p.premiere_month, 1) >= $${countParamIndex + 1})
          )`;
          countParams.push(fromYear, fromMonth);
          countParamIndex += 2;
          console.log('🎭 [Backend COUNT] premiereDateFrom filter applied: year >=', fromYear, 'month >=', fromMonth);
        } else {
          // Year only filter
          countQuery += ` AND COALESCE(p.premiere_year, p.year) >= $${countParamIndex}`;
          countParams.push(fromYear);
          countParamIndex++;
          console.log('🎭 [Backend COUNT] premiereDateFrom filter applied: year >=', fromYear);
        }
      }
    }
    
    if (req.query.premiereDateTo) {
      const dateTo = req.query.premiereDateTo;
      console.log('🎭 [Backend COUNT] Filtering by premiereDateTo:', dateTo);
      
      const toParts = dateTo.split('-');
      const toYear = parseInt(toParts[0]);
      const toMonth = toParts.length >= 2 ? parseInt(toParts[1]) : null;
      
      if (!isNaN(toYear)) {
        if (toMonth && !isNaN(toMonth)) {
          // Year + Month filter
          countQuery += ` AND (
            COALESCE(p.premiere_year, p.year) < $${countParamIndex}
            OR (COALESCE(p.premiere_year, p.year) = $${countParamIndex} AND COALESCE(p.premiere_month, 12) <= $${countParamIndex + 1})
          )`;
          countParams.push(toYear, toMonth);
          countParamIndex += 2;
          console.log('🎭 [Backend COUNT] premiereDateTo filter applied: year <=', toYear, 'month <=', toMonth);
        } else {
          // Year only filter
          countQuery += ` AND COALESCE(p.premiere_year, p.year) <= $${countParamIndex}`;
          countParams.push(toYear);
          countParamIndex++;
          console.log('🎭 [Backend COUNT] premiereDateTo filter applied: year <=', toYear);
        }
      }
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);
    
    console.log('📊 PAGINATION DEBUG:', {
      requestedPage: pageNum,
      requestedLimit: limitNum,
      calculatedOffset: offset,
      totalFromDB: total,
      calculatedTotalPages: Math.ceil(total / limitNum),
      actualResultsReturned: result.rows.length
    });
    
    // IMPORTANT: If page is beyond available data, return empty array but valid pagination
    if (result.rows.length === 0 && pageNum > 1 && total > 0) {
      console.log('⚠️ Page', pageNum, 'returned 0 results but total is', total, '- may be beyond last page');
    }

    // OPTIMIZED: Batch load images for all productions in a single query
    const productionIds = result.rows.map(p => p.id);
    let productionImages = {};
    
    if (productionIds.length > 0) {
      const batchImageQuery = `
        SELECT pi.production_id, f.id as file_id, f.filename_download, f.type, 
               COALESCE(pi."rank", 0) as image_rank, pi.id as pi_id
        FROM __production_image pi
        LEFT JOIN directus_files f ON CAST(f.id AS text) = CAST(pi.image_id AS text)
        WHERE pi.production_id = ANY($1::int[])
          AND pi.image_id IS NOT NULL
        ORDER BY pi.production_id, COALESCE(pi."rank", 0) DESC, pi.id ASC
      `;
      
      try {
        const batchImageResult = await pool.query(batchImageQuery, [productionIds]);
        
        // Group images by production_id
        for (const row of batchImageResult.rows) {
          if (!productionImages[row.production_id]) {
            productionImages[row.production_id] = [];
          }
          productionImages[row.production_id].push({
            url: `/api/files/${row.file_id}`,
            filename: row.filename_download,
            type: row.type
          });
        }
      } catch (imgError) {
        console.error('⚠️ Error batch loading images:', imgError.message);
        // Continue without images if there's an error
      }
    }

    // Enrich productions with images and directors
    const enrichedProductions = result.rows.map(production => {
      let imageUrl = null;
      const images = productionImages[production.id];
      
      if (images && images.length > 0) {
        // Filter duplicates (JPG > PNG > WebP > TIFF)
        const filteredImages = filterDuplicateImages(images);
        if (filteredImages.length > 0) {
          imageUrl = filteredImages[0].url;
        }
      }
      
      return {
        ...production,
        image: imageUrl,
        image_url: imageUrl,
        director_name: production.director_name || null // Already from work.author or null
      };
    });

    console.log('✅ Returning', enrichedProductions.length, 'productions for page', pageNum);

    res.json({
      success: true,
      data: enrichedProductions,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum)
      }
    });} catch (error) {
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

// PUT /productions/:id - Update production
router.put('/productions/:id', authenticateToken, requireeditor, async (req, res) => {
  try {
    const { id } = req.params;
    console.log('🎭 Updating production:', id);
    console.log('📝 Update data:', Object.keys(req.body));
    console.log('👤 User updating production:', {
      id: req.user.id,
      email: req.user.email,
      role: req.user.role,
      institution_id: req.user.institution_id
    });

    const production = await ProductionService.update(id, req.body);
    
    if (!production) {
      return res.status(404).json({
        success: false,
        error: 'Production not found'
      });
    }
    
    console.log('✅ Production updated successfully:', production.title);

    res.json({
      success: true,
      data: production,
      message: 'Production updated successfully'
    });

  } catch (error) {
    console.error('❌ Error updating production:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// PUT /productions/:id/cast - Update cast roles for a production
// Handles both __cast (actors with character roles) and __performance (creative team)
router.put('/productions/:id/cast', async (req, res) => {
  try {
    const { id } = req.params;
    const { cast } = req.body;

    console.log(`🎭 Updating cast/performance for production ${id}:`, cast);

    if (!Array.isArray(cast)) {
      return res.status(400).json({
        success: false,
        error: 'Cast data must be an array'
      });
    }

    // Get all performance types for matching
    const performanceTypesResult = await pool.query('SELECT id, name FROM __performance_type');
    const performanceTypes = performanceTypesResult.rows;
    
    // Create a map for quick lookup (lowercase name -> id)
    const performanceTypeMap = {};
    performanceTypes.forEach(pt => {
      performanceTypeMap[pt.name.toLowerCase()] = pt.id;
    });

    // Separate cast (actors) from performance (creative team)
    const castMembers = [];
    const performanceMembers = [];

    for (const member of cast) {
      const { performer_id, production_id, code } = member;
      
      if (!performer_id || !production_id) continue;
      
      // Check if the role matches a performance type
      const roleLower = (code || '').toLowerCase().trim();
      const performanceTypeId = performanceTypeMap[roleLower];
      
      if (performanceTypeId) {
        // This is a creative team member (Regie, Costume, etc.)
        performanceMembers.push({
          performer_id,
          production_id: parseInt(production_id),
          type_id: performanceTypeId
        });
        console.log(`  ✅ Performance: ${code} -> type_id ${performanceTypeId}`);
      } else {
        // This is an actor with a character role
        castMembers.push({
          performer_id,
          production_id: parseInt(production_id),
          character: code || null
        });
        console.log(`  ✅ Cast: character "${code}"`);
      }
    }

    // Start a transaction
    const client = await pool.connect();
    
    try {
      await client.query('BEGIN');

      // Delete existing entries for this production
      await client.query('DELETE FROM __cast WHERE production_id = $1', [id]);
      await client.query('DELETE FROM __performance WHERE production_id = $1 AND performer_id IS NOT NULL', [id]);

      // Insert cast members (actors)
      for (const castMember of castMembers) {
        await client.query(`
          INSERT INTO __cast (performer_id, production_id, character) 
          VALUES ($1, $2, $3)
        `, [castMember.performer_id, castMember.production_id, castMember.character]);
      }

      // Insert performance members (creative team)
      for (const perfMember of performanceMembers) {
        await client.query(`
          INSERT INTO __performance (performer_id, production_id, type_id) 
          VALUES ($1, $2, $3)
        `, [perfMember.performer_id, perfMember.production_id, perfMember.type_id]);
      }

      await client.query('COMMIT');
      
      console.log(`✅ Roles updated for production ${id}: ${castMembers.length} cast, ${performanceMembers.length} performances`);
      
      res.json({
        success: true,
        message: 'Roles updated successfully',
        stats: {
          cast: castMembers.length,
          performance: performanceMembers.length
        }
      });

    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }

  } catch (error) {
    console.error('❌ Error updating production roles:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update roles'
    });
  }
});

// POST /productions/:id/add-performance - Add a single performance (creative team member)
router.post('/productions/:id/add-performance', authenticateToken, requireeditor, async (req, res) => {
  try {
    const { id } = req.params;
    const { performer_id, performance_type } = req.body;
    
    console.log(`🎬 Adding performance to production ${id}:`, { performer_id, performance_type });
    
    if (!performer_id || !performance_type) {
      return res.status(400).json({
        success: false,
        error: 'performer_id and performance_type are required'
      });
    }
    
    // Find the performance type ID
    const typeResult = await pool.query(
      'SELECT id FROM __performance_type WHERE LOWER(name) = LOWER($1)',
      [performance_type]
    );
    
    if (typeResult.rows.length === 0) {
      return res.status(400).json({
        success: false,
        error: `Unknown performance type: ${performance_type}`
      });
    }
    
    const typeId = typeResult.rows[0].id;
    
    // Check if this relationship already exists
    const existingResult = await pool.query(
      'SELECT id FROM __performance WHERE production_id = $1 AND performer_id = $2 AND type_id = $3',
      [id, performer_id, typeId]
    );
    
    if (existingResult.rows.length > 0) {
      return res.json({
        success: true,
        message: 'Performance relationship already exists',
        data: { id: existingResult.rows[0].id }
      });
    }
    
    // Insert the new performance
    const insertResult = await pool.query(
      'INSERT INTO __performance (production_id, performer_id, type_id) VALUES ($1, $2, $3) RETURNING *',
      [id, performer_id, typeId]
    );
    
    console.log(`✅ Performance added successfully:`, insertResult.rows[0]);
    
    res.status(201).json({
      success: true,
      message: 'Performance added successfully',
      data: insertResult.rows[0]
    });
    
  } catch (error) {
    console.error('❌ Error adding performance:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to add performance',
      details: error.message
    });
  }
});

// POST /productions/:id/add-cast - Add a single cast member (actor)
router.post('/productions/:id/add-cast', authenticateToken, requireeditor, async (req, res) => {
  try {
    const { id } = req.params;
    const { performer_id, character } = req.body;
    
    console.log(`🎭 Adding cast to production ${id}:`, { performer_id, character });
    
    if (!performer_id) {
      return res.status(400).json({
        success: false,
        error: 'performer_id is required'
      });
    }
    
    // Check if this relationship already exists
    const existingResult = await pool.query(
      'SELECT id FROM __cast WHERE production_id = $1 AND performer_id = $2',
      [id, performer_id]
    );
    
    if (existingResult.rows.length > 0) {
      return res.json({
        success: true,
        message: 'Cast relationship already exists',
        data: { id: existingResult.rows[0].id }
      });
    }
    
    // Insert the new cast member
    const insertResult = await pool.query(
      'INSERT INTO __cast (production_id, performer_id, character) VALUES ($1, $2, $3) RETURNING *',
      [id, performer_id, character || null]
    );
    
    console.log(`✅ Cast member added successfully:`, insertResult.rows[0]);
    
    res.status(201).json({
      success: true,
      message: 'Cast member added successfully',
      data: insertResult.rows[0]
    });
    
  } catch (error) {
    console.error('❌ Error adding cast member:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to add cast member',
      details: error.message
    });
  }
});

// DELETE /productions/:id/remove-performance/:performerId - Remove a performance (creative team member)
router.delete('/productions/:id/remove-performance/:performerId', authenticateToken, requireeditor, async (req, res) => {
  try {
    const { id, performerId } = req.params;
    const { type } = req.query; // performance_type name
    
    console.log(`🎬 Removing performance from production ${id}:`, { performerId, type });
    
    let deleteQuery = 'DELETE FROM __performance WHERE production_id = $1 AND performer_id = $2';
    const params = [id, performerId];
    
    // If type is specified, also match by type_id
    if (type) {
      const typeResult = await pool.query(
        'SELECT id FROM __performance_type WHERE LOWER(name) = LOWER($1)',
        [type]
      );
      
      if (typeResult.rows.length > 0) {
        deleteQuery += ' AND type_id = $3';
        params.push(typeResult.rows[0].id);
      }
    }
    
    deleteQuery += ' RETURNING *';
    
    const result = await pool.query(deleteQuery, params);
    
    if (result.rows.length === 0) {
      return res.json({
        success: true,
        message: 'Performance relationship not found (may have been already removed)'
      });
    }
    
    console.log(`✅ Performance removed successfully`);
    
    res.json({
      success: true,
      message: 'Performance removed successfully'
    });
    
  } catch (error) {
    console.error('❌ Error removing performance:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to remove performance',
      details: error.message
    });
  }
});

// DELETE /productions/:id/remove-cast/:performerId - Remove a cast member
router.delete('/productions/:id/remove-cast/:performerId', authenticateToken, requireeditor, async (req, res) => {
  try {
    const { id, performerId } = req.params;
    
    console.log(`🎭 Removing cast member from production ${id}:`, performerId);
    
    const result = await pool.query(
      'DELETE FROM __cast WHERE production_id = $1 AND performer_id = $2 RETURNING *',
      [id, performerId]
    );
    
    if (result.rows.length === 0) {
      return res.json({
        success: true,
        message: 'Cast relationship not found (may have been already removed)'
      });
    }
    
    console.log(`✅ Cast member removed successfully`);
    
    res.json({
      success: true,
      message: 'Cast member removed successfully'
    });
    
  } catch (error) {
    console.error('❌ Error removing cast member:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to remove cast member',
      details: error.message
    });
  }
});

// PERSONS CRUD ENDPOINTS

// GET /persons/search - Search persons for autocomplete/dropdown with pagination
// ⚠️ IMPORTANT: This route MUST come BEFORE /persons/:id to avoid conflict
router.get('/persons/search', async (req, res) => {
  const { q, limit = 20, offset = 0 } = req.query;
  const limitNum = Math.min(parseInt(limit) || 20, 100); // Max 100
  const offsetNum = parseInt(offset) || 0;
  
  console.log(`🔍 GET /persons/search: "${q}" (limit: ${limitNum}, offset: ${offsetNum})`);
  
  try {
    // pool is already imported at module level
    
    if (!q || q.trim() === '') {
      // Return recent persons if no search term - with pagination
      const result = await pool.query(`
        SELECT id, first_name, last_name, birth_year, profession
        FROM __person
        ORDER BY updated_at DESC NULLS LAST, created_at DESC NULLS LAST, last_name ASC
        LIMIT $1 OFFSET $2
      `, [limitNum, offsetNum]);
      
      // Get total count for pagination info
      const countResult = await pool.query(`SELECT COUNT(*) FROM __person`);
      const total = parseInt(countResult.rows[0].count);
      
      return res.json({ 
        success: true, 
        data: result.rows,
        total,
        limit: limitNum,
        offset: offsetNum,
        hasMore: offsetNum + result.rows.length < total
      });
    }
    
    const searchTerm = `%${q.toLowerCase()}%`;
    const result = await pool.query(`
      SELECT id, first_name, last_name, birth_year, profession
      FROM __person
      WHERE 
        LOWER(first_name) LIKE $1 OR
        LOWER(last_name) LIKE $1 OR
        LOWER(COALESCE(first_name, '') || ' ' || COALESCE(last_name, '')) LIKE $1
      ORDER BY 
        CASE 
          WHEN LOWER(last_name) LIKE $2 THEN 1
          WHEN LOWER(first_name) LIKE $2 THEN 2
          ELSE 3
        END,
        last_name, first_name
      LIMIT $3 OFFSET $4
    `, [searchTerm, `${q.toLowerCase()}%`, limitNum, offsetNum]);
    
    // Get total count for search results
    const countResult = await pool.query(`
      SELECT COUNT(*) FROM __person
      WHERE 
        LOWER(first_name) LIKE $1 OR
        LOWER(last_name) LIKE $1 OR
        LOWER(COALESCE(first_name, '') || ' ' || COALESCE(last_name, '')) LIKE $1
    `, [searchTerm]);
    const total = parseInt(countResult.rows[0].count);
    
    console.log(`✅ Found ${result.rows.length} persons (total: ${total})`);
    res.json({ 
      success: true, 
      data: result.rows,
      total,
      limit: limitNum,
      offset: offsetNum,
      hasMore: offsetNum + result.rows.length < total
    });
  } catch (error) {
    console.error('❌ Error searching persons:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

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
      hasImages,      // Support legacy 'hasImages' filter
      imageFilter,    // Support new 'imageFilter' parameter ('with-images' | 'without-images')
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
    const countryFilter = country || nationality;    // Check if user is editor and needs institution filtering
    const isEditor = req.user && (req.user.role === 'editor' || req.user.role === 'Editor');
    const userInstitutionId = institutionId || req.user?.institution_id;    let query = `
      SELECT DISTINCT p.*, 
             c.name as country_name,
             p.qualifier as profession,
             CASE 
               WHEN COALESCE(p.last_name, '') ~ '^[A-Za-zĂÂÎȘȚăâîșț]' THEN 1
               ELSE 2
             END as sort_priority,
             EXISTS (
               SELECT 1 FROM __person_image pi
               INNER JOIN directus_files f ON f.id::text = pi.image_id::text
               WHERE pi.person_id = p.id
                 AND f.data IS NOT NULL
                 AND length(f.data) > 0
             ) as has_images,
             (
               SELECT COUNT(*) FROM __person_image pi
               INNER JOIN directus_files f ON f.id::text = pi.image_id::text
               WHERE pi.person_id = p.id
                 AND f.data IS NOT NULL
                 AND length(f.data) > 0
             ) as image_count,
             (
               SELECT string_agg(CONCAT(pv.first_name, ' ', pv.last_name), ', ' ORDER BY pv.rank, pv.id)
               FROM __person_variant pv
               WHERE pv.person_id = p.id
             ) as name_variants
      FROM __person p
      LEFT JOIN __country c ON p.country_id = c.id
      LEFT JOIN __person_variant pv ON pv.person_id = p.id`;
    
    // For editors, add JOIN with productions and cast to filter by institution
    if (isEditor && userInstitutionId) {
      query += `
      INNER JOIN __cast cast ON p.id = cast.performer_id
      INNER JOIN __production prod ON cast.production_id = prod.id`;    }
      query += `
      WHERE 1=1 AND p.id IS NOT NULL`;
    
    // Add hasImages filter using EXISTS subquery (avoids duplicates from JOIN)
    // Support both hasImages (legacy) and imageFilter (new) parameters
    const shouldShowWithImages = hasImages === 'true' || hasImages === true || imageFilter === 'with-images';
    const shouldShowWithoutImages = imageFilter === 'without-images';
    
    if (shouldShowWithImages) {
      console.log('🖼️ Image filter ACTIVE: showing ONLY persons WITH images');
      query += ` AND EXISTS (
        SELECT 1 FROM __person_image pi
        INNER JOIN directus_files f ON f.id::text = pi.image_id::text
        WHERE pi.person_id = p.id
          AND f.data IS NOT NULL 
          AND length(f.data) > 0
      )`;
    } else if (shouldShowWithoutImages) {
      console.log('📷 Image filter ACTIVE: showing ONLY persons WITHOUT images');
      query += ` AND NOT EXISTS (
        SELECT 1 FROM __person_image pi
        INNER JOIN directus_files f ON f.id::text = pi.image_id::text
        WHERE pi.person_id = p.id
          AND f.data IS NOT NULL 
          AND length(f.data) > 0
      )`;
    } else {
      console.log('📷 Image filter is NOT active (showing all persons)');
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
    }    // Add search filter with support for full names, name variants, and first letter of first name
    // Use searchTerm which is name || search
    if (searchTerm || req.query.normalizedSearch) {
      const searchValue = searchTerm || '';
      const normalizedSearchTerm = req.query.normalizedSearch || '';

      // Check if search is in format "LastName FirstInitial" (e.g., "Romanescu A")
      const lastNameInitialMatch = searchValue.match(/^(\S+)\s+([A-Za-zĂÂÎȘȚăâîșț])\.?$/i);
      
      if (lastNameInitialMatch) {
        // Special case: "Romanescu A" should find "Aristizza Romanescu"
        const lastName = lastNameInitialMatch[1];
        const firstInitial = lastNameInitialMatch[2];
        
        query += ` AND (
          (p.last_name ILIKE $${paramIndex} AND LEFT(p.first_name, 1) ILIKE $${paramIndex + 1})
          OR (pv.last_name ILIKE $${paramIndex} AND LEFT(pv.first_name, 1) ILIKE $${paramIndex + 1})
        )`;
        params.push(`%${lastName}%`);
        params.push(`${firstInitial}%`);
        paramIndex += 2;
      } else {
        // Enhanced search: main name, variants, and first letter of first name
        query += ` AND (
          p.first_name ILIKE $${paramIndex} 
          OR p.last_name ILIKE $${paramIndex}
          OR CONCAT(p.first_name, ' ', p.last_name) ILIKE $${paramIndex}
          OR CONCAT(p.last_name, ' ', p.first_name) ILIKE $${paramIndex}
          OR CONCAT(p.last_name, ', ', p.first_name) ILIKE $${paramIndex}
          OR pv.first_name ILIKE $${paramIndex}
          OR pv.last_name ILIKE $${paramIndex}
          OR CONCAT(pv.first_name, ' ', pv.last_name) ILIKE $${paramIndex}
          OR CONCAT(pv.last_name, ' ', pv.first_name) ILIKE $${paramIndex}
          OR LEFT(p.first_name, 1) ILIKE $${paramIndex}
        `;        params.push(`%${searchValue}%`);
        paramIndex++;        // Add normalized search if provided (for matching without diacritics)
        // Using JavaScript normalization for diacritics handling
        if (normalizedSearchTerm) {
          query += ` OR 
            LOWER(p.first_name) ILIKE $${paramIndex}
            OR LOWER(p.last_name) ILIKE $${paramIndex}
            OR LOWER(CONCAT(p.first_name, ' ', p.last_name)) ILIKE $${paramIndex}
            OR LOWER(CONCAT(p.last_name, ' ', p.first_name)) ILIKE $${paramIndex}
            OR LOWER(pv.first_name) ILIKE $${paramIndex}
            OR LOWER(pv.last_name) ILIKE $${paramIndex}
            OR LOWER(CONCAT(pv.first_name, ' ', pv.last_name)) ILIKE $${paramIndex}
          `;
          params.push(`%${normalizedSearchTerm.toLowerCase()}%`);
          paramIndex++;
        }
          query += `)`;
      }
    }

    // Add profession filter (search in qualifier field)
    if (profession) {
      query += ` AND p.qualifier ILIKE $${paramIndex}`;
      params.push(`%${profession}%`);
      paramIndex++;
    }    // Add country filter (use countryFilter which is country || nationality)
    if (countryFilter) {
      query += ` AND c.name ILIKE $${paramIndex}`;
      params.push(`%${countryFilter}%`);
      paramIndex++;
    }

    // Add initial filter (first letter of last_name)
    if (req.query.initial) {
      const initial = req.query.initial.toUpperCase();
      console.log('🔤 [Backend /persons] Filtering by initial:', initial);
      query += ` AND UPPER(LEFT(p.last_name, 1)) = $${paramIndex}`;
      params.push(initial);
      paramIndex++;
    }

    // Add birth_year exact filter - search in birth_year column OR extract from dates field
    // dates field format: "6 iunie 1894, Seliște (Arad) – 31 decembrie 1968, București"
    if (req.query.birth_year && !isNaN(parseInt(req.query.birth_year))) {
      const birthYear = parseInt(req.query.birth_year);
      console.log('🎂 [Backend /persons] Filtering by exact birth_year:', birthYear);
      // Match birth_year column OR extract year from dates field (first 4-digit number)
      query += ` AND (
        p.birth_year = $${paramIndex} 
        OR CAST(SUBSTRING(p.dates FROM '([0-9]{4})') AS INTEGER) = $${paramIndex}
        OR EXTRACT(YEAR FROM p.birth_date) = $${paramIndex}
      )`;
      params.push(birthYear);
      paramIndex++;
    }

    // Add birth_year range filter (from)
    if (req.query.birth_year_from && !isNaN(parseInt(req.query.birth_year_from))) {
      const birthYearFrom = parseInt(req.query.birth_year_from);
      console.log('🎂 [Backend /persons] Filtering by birth_year >= ', birthYearFrom);
      query += ` AND (
        p.birth_year >= $${paramIndex}
        OR CAST(SUBSTRING(p.dates FROM '([0-9]{4})') AS INTEGER) >= $${paramIndex}
        OR EXTRACT(YEAR FROM p.birth_date) >= $${paramIndex}
      )`;
      params.push(birthYearFrom);
      paramIndex++;
    }    // Add birth_year range filter (to)
    if (req.query.birth_year_to && !isNaN(parseInt(req.query.birth_year_to))) {
      const birthYearTo = parseInt(req.query.birth_year_to);
      console.log('🎂 [Backend /persons] Filtering by birth_year <= ', birthYearTo);
      query += ` AND (
        p.birth_year <= $${paramIndex}
        OR CAST(SUBSTRING(p.dates FROM '([0-9]{4})') AS INTEGER) <= $${paramIndex}
        OR EXTRACT(YEAR FROM p.birth_date) <= $${paramIndex}
      )`;
      params.push(birthYearTo);
      paramIndex++;
    }

    // Add century filter - extract century from birth year or dates
    // Supports both Arabic numerals (19, 20) and Roman numerals (XIX, XX)
    if (req.query.century) {
      console.log('📅 [Backend /persons] Century filter received:', req.query.century);
      
      // Helper function to convert Roman numerals to Arabic
      const romanToArabic = (roman) => {
        const romanNumerals = {
          'I': 1, 'V': 5, 'X': 10, 'L': 50, 'C': 100, 'D': 500, 'M': 1000
        };
        let result = 0;
        const upperRoman = roman.toUpperCase();
        for (let i = 0; i < upperRoman.length; i++) {
          const current = romanNumerals[upperRoman[i]];
          const next = romanNumerals[upperRoman[i + 1]];
          if (next && current < next) {
            result -= current;
          } else {
            result += current;
          }
        }
        return result;
      };
      
      let selectedCentury = null;
      
      // First try to match Arabic numerals (e.g., "Sec. 19" or just "19")
      const arabicMatch = req.query.century.match(/(\d+)/);
      if (arabicMatch) {
        selectedCentury = parseInt(arabicMatch[1]);
        console.log('📅 [Backend /persons] Parsed Arabic century:', selectedCentury);
      } else {
        // Try to match Roman numerals after "Sec." or at word boundary
        // Match only valid Roman numeral sequences (at least one X, V, I, L, C, D, M)
        // Use word boundary to avoid matching "c" in "Sec"
        const romanMatch = req.query.century.match(/\b([IVXLCDM]{2,})\b/i) || 
                          req.query.century.match(/[.\s]([IVXLCDM]+)$/i);
        if (romanMatch) {
          selectedCentury = romanToArabic(romanMatch[1]);
          console.log('📅 [Backend /persons] Parsed Roman century:', romanMatch[1], '=', selectedCentury);
        }
      }
      
      if (selectedCentury) {
        console.log('📅 [Backend /persons] Filtering by century:', selectedCentury);
        
        // Calculate year range for the century (e.g., Sec. XIX = 1800-1899)
        const centuryStart = (selectedCentury - 1) * 100;
        const centuryEnd = selectedCentury * 100 - 1;
        console.log('📅 [Backend /persons] Year range:', centuryStart, '-', centuryEnd);
        
        query += ` AND (
          (p.birth_year >= $${paramIndex} AND p.birth_year <= $${paramIndex + 1})
          OR (CAST(SUBSTRING(p.dates FROM '([0-9]{4})') AS INTEGER) >= $${paramIndex} 
              AND CAST(SUBSTRING(p.dates FROM '([0-9]{4})') AS INTEGER) <= $${paramIndex + 1})
          OR (EXTRACT(YEAR FROM p.birth_date) >= $${paramIndex} 
              AND EXTRACT(YEAR FROM p.birth_date) <= $${paramIndex + 1})
        )`;
        params.push(centuryStart, centuryEnd);
        paramIndex += 2;
      } else {
        console.log('⚠️ [Backend /persons] Could not parse century:', req.query.century);
      }
    }

    // Add sorting - ALPHABETICAL WITH LETTERS FIRST FOR PERSONS
    const validSorts = ['id', 'last_name', 'first_name', 'dates'];
    const validOrders = ['asc', 'desc'];
    
    console.log('🔍 [Backend /persons] Received sort parameter:', sort);
    console.log('🔍 [Backend /persons] Sort === "nameAsc"?', sort === 'nameAsc');
    console.log('🔍 [Backend /persons] Sort === "nameDesc"?', sort === 'nameDesc');
      
    if (validSorts.includes(sort) && validOrders.includes(order)) {
      console.log('✅ [Backend /persons SORT] Using legacy sort/order branch');
      query += ` ORDER BY p.${sort} ${order.toUpperCase()}`;    } else if (sort === 'nameAsc') {
      console.log('🎯🎯🎯 PERSONS NAME ASC BRANCH HIT - NEW CODE! 🎯🎯🎯');
      // A-Z: Sort alphabetically by last_name + first_name, letters first, then numbers/special chars, then NULLs
      query += ` ORDER BY 
        sort_priority ASC,
        p.last_name ASC NULLS LAST,
        p.first_name ASC NULLS LAST`;
    } else if (sort === 'nameDesc') {
      console.log('🎯🎯🎯 PERSONS NAME DESC BRANCH HIT - NEW CODE! 🎯🎯🎯');
      // Z-A: Sort reverse alphabetically by last_name + first_name, letters first (Z to A), then numbers/special chars, then NULLs
      query += ` ORDER BY 
        sort_priority ASC,
        p.last_name DESC NULLS LAST,
        p.first_name DESC NULLS LAST`;    } else if (sort === 'recentlyAdded') {
      console.log('✅ [Backend /persons SORT] Using recentlyAdded branch!');
      // Sort by created_at DESC for recently added, fall back to id
      query += ` ORDER BY p.id DESC`;
    } else {
      console.log('⚠️ [Backend /persons SORT] Using DEFAULT branch - last_name ASC!');
      // DEFAULT: Alphabetical by last_name
      query += ` ORDER BY p.last_name ASC`;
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
      INNER JOIN __production prod ON cast.production_id = prod.id`;    }
    
    countQuery += `
      WHERE 1=1 AND p.id IS NOT NULL`;
    
    // Add hasImages/imageFilter filter using EXISTS subquery (for count query)
    // Support both hasImages (legacy) and imageFilter (new) parameters - same as main query
    if (shouldShowWithImages) {
      countQuery += ` AND EXISTS (
        SELECT 1 FROM __person_image pi
        INNER JOIN directus_files f ON f.id::text = pi.image_id::text
        WHERE pi.person_id = p.id
          AND f.data IS NOT NULL 
          AND length(f.data) > 0
      )`;
    } else if (shouldShowWithoutImages) {
      countQuery += ` AND NOT EXISTS (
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
    }

    // Add search filter - use searchTerm which is name || search (same as main query)
    if (searchTerm) {
      countQuery += ` AND (
        p.first_name ILIKE $${countParamIndex} 
        OR p.last_name ILIKE $${countParamIndex}
        OR CONCAT(p.first_name, ' ', p.last_name) ILIKE $${countParamIndex}
        OR CONCAT(p.last_name, ' ', p.first_name) ILIKE $${countParamIndex}
      )`;
      countParams.push(`%${searchTerm}%`);
      countParamIndex++;
    }

    if (profession) {
      countQuery += ` AND p.qualifier ILIKE $${countParamIndex}`;
      countParams.push(`%${profession}%`);
      countParamIndex++;
    }

    // Add country filter - use countryFilter which is country || nationality (same as main query)
    if (countryFilter) {
      countQuery += ` AND c.name ILIKE $${countParamIndex}`;
      countParams.push(`%${countryFilter}%`);
      countParamIndex++;
    }

    // Add initial filter (first letter of last_name)
    if (req.query.initial) {
      const initial = req.query.initial.toUpperCase();
      countQuery += ` AND UPPER(LEFT(p.last_name, 1)) = $${countParamIndex}`;
      countParams.push(initial);
      countParamIndex++;
    }

    // Add birth_year exact filter
    if (req.query.birth_year && !isNaN(parseInt(req.query.birth_year))) {
      const birthYear = parseInt(req.query.birth_year);
      countQuery += ` AND (
        p.birth_year = $${countParamIndex} 
        OR CAST(SUBSTRING(p.dates FROM '([0-9]{4})') AS INTEGER) = $${countParamIndex}
        OR EXTRACT(YEAR FROM p.birth_date) = $${countParamIndex}
      )`;
      countParams.push(birthYear);
      countParamIndex++;
    }

    // Add birth_year range filter (from)
    if (req.query.birth_year_from && !isNaN(parseInt(req.query.birth_year_from))) {
      const birthYearFrom = parseInt(req.query.birth_year_from);
      countQuery += ` AND (
        p.birth_year >= $${countParamIndex}
        OR CAST(SUBSTRING(p.dates FROM '([0-9]{4})') AS INTEGER) >= $${countParamIndex}
        OR EXTRACT(YEAR FROM p.birth_date) >= $${countParamIndex}
      )`;
      countParams.push(birthYearFrom);
      countParamIndex++;
    }    // Add birth_year range filter (to)
    if (req.query.birth_year_to && !isNaN(parseInt(req.query.birth_year_to))) {
      const birthYearTo = parseInt(req.query.birth_year_to);
      countQuery += ` AND (
        p.birth_year <= $${countParamIndex}
        OR CAST(SUBSTRING(p.dates FROM '([0-9]{4})') AS INTEGER) <= $${countParamIndex}
        OR EXTRACT(YEAR FROM p.birth_date) <= $${countParamIndex}
      )`;
      countParams.push(birthYearTo);
      countParamIndex++;
    }

    // Add century filter to count query - supports both Arabic and Roman numerals
    if (req.query.century) {
      // Helper function to convert Roman numerals to Arabic
      const romanToArabic = (roman) => {
        const romanNumerals = {
          'I': 1, 'V': 5, 'X': 10, 'L': 50, 'C': 100, 'D': 500, 'M': 1000
        };
        let result = 0;
        const upperRoman = roman.toUpperCase();
        for (let i = 0; i < upperRoman.length; i++) {
          const current = romanNumerals[upperRoman[i]];
          const next = romanNumerals[upperRoman[i + 1]];
          if (next && current < next) {
            result -= current;
          } else {
            result += current;
          }
        }
        return result;
      };
      
      let selectedCentury = null;
      
      // First try to match Arabic numerals (e.g., "Sec. 19" or just "19")
      const arabicMatch = req.query.century.match(/(\d+)/);
      if (arabicMatch) {
        selectedCentury = parseInt(arabicMatch[1]);
      } else {
        // Try to match Roman numerals after "Sec." or at word boundary
        // Match only valid Roman numeral sequences (at least one X, V, I, L, C, D, M)
        const romanMatch = req.query.century.match(/\b([IVXLCDM]{2,})\b/i) || 
                          req.query.century.match(/[.\s]([IVXLCDM]+)$/i);
        if (romanMatch) {
          selectedCentury = romanToArabic(romanMatch[1]);
        }
      }
      
      if (selectedCentury) {
        const centuryStart = (selectedCentury - 1) * 100;
        const centuryEnd = selectedCentury * 100 - 1;
        
        countQuery += ` AND (
          (p.birth_year >= $${countParamIndex} AND p.birth_year <= $${countParamIndex + 1})
          OR (CAST(SUBSTRING(p.dates FROM '([0-9]{4})') AS INTEGER) >= $${countParamIndex} 
              AND CAST(SUBSTRING(p.dates FROM '([0-9]{4})') AS INTEGER) <= $${countParamIndex + 1})
          OR (EXTRACT(YEAR FROM p.birth_date) >= $${countParamIndex} 
              AND EXTRACT(YEAR FROM p.birth_date) <= $${countParamIndex + 1})
        )`;
        countParams.push(centuryStart, centuryEnd);
        countParamIndex += 2;
      }
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);

    // Transform data to match frontend expectations with image support and caching
    
    const transformedData = await Promise.all(result.rows.map(async (person) => {      // Try to get the person's profile image from __person_image table with caching
      let profileImage = null;
      const cacheKey = `person_image_${person.id}`;
      
      // Check cache first
      if (personImageCache.has(cacheKey)) {
        profileImage = personImageCache.get(cacheKey);
      //  console.log(`🎯 Using cached image for person ${person.id}`);
      } else {
        try {
          // Get ALL images (including TIFF) - filterDuplicateImages will choose best format
          const imageQuery = `
            SELECT f.id, f.filename_disk, f.filename_download, f.type
            FROM __person_image pi
            JOIN directus_files f ON pi.image_id::text = f.id::text
            WHERE pi.person_id = $1::bigint
            ORDER BY pi.position ASC, pi.id ASC
          `;
          const imageResult = await pool.query(imageQuery, [person.id]);
          
          if (imageResult.rows.length > 0) {
            // Convert to format expected by filterDuplicateImages
            const allImages = imageResult.rows.map(img => ({
              url: `/api/files/${img.id}`,
              filename: img.filename_download,
              type: img.type
            }));
            
            // Filter duplicates (JPG > PNG > WebP > TIFF)
            const filteredImages = filterDuplicateImages(allImages);
            
            if (filteredImages.length > 0) {
              profileImage = filteredImages[0].url;
            }
          }
          
          // Cache the result (even if null) to prevent repeated queries
          personImageCache.set(cacheKey, profileImage);
          
        } catch (imageError) {
          console.warn('Could not load image for person', person.id, ':', imageError.message);
          // Cache the null result to prevent repeated queries
          personImageCache.set(cacheKey, null);
        }
      }return {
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
        image: profileImage, // Include profile image if available
        nameVariants: person.name_variants // ✨ Include name variants string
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

// GET /persons/search - Search persons for autocomplete with pagination
// ⚠️ MUST come BEFORE /persons/:id to avoid "search" being treated as ID
router.get('/persons/search', async (req, res) => {
  const { q, limit = 20, offset = 0 } = req.query;
  const limitNum = Math.min(parseInt(limit) || 20, 100); // Max 100
  const offsetNum = parseInt(offset) || 0;
  
  console.log(`🔍 GET /persons/search: "${q}" (limit: ${limitNum}, offset: ${offsetNum})`);
  
  try {
    const pool = getPool();
    
    if (!q || q.trim() === '') {
      // Return recent persons if no search term - with pagination
      const result = await pool.query(`
        SELECT id, first_name, last_name, birth_year, profession, image_url
        FROM __person
        ORDER BY updated_at DESC NULLS LAST, created_at DESC
        LIMIT $1 OFFSET $2
      `, [limitNum, offsetNum]);
      
      // Get total count for pagination info
      const countResult = await pool.query(`SELECT COUNT(*) FROM __person`);
      const total = parseInt(countResult.rows[0].count);
      
      return res.json({ 
        success: true, 
        data: result.rows,
        total,
        limit: limitNum,
        offset: offsetNum,
        hasMore: offsetNum + result.rows.length < total
      });
    }
    
    const searchTerm = `%${q.toLowerCase()}%`;
    const result = await pool.query(`
      SELECT id, first_name, last_name, birth_year, profession, image_url
      FROM __person
      WHERE 
        LOWER(first_name) LIKE $1 OR
        LOWER(last_name) LIKE $1 OR
        LOWER(first_name || ' ' || last_name) LIKE $1
      ORDER BY 
        CASE 
          WHEN LOWER(last_name) LIKE $2 THEN 1
          WHEN LOWER(first_name) LIKE $2 THEN 2
          ELSE 3
        END,
        last_name, first_name
      LIMIT $3 OFFSET $4
    `, [searchTerm, `${q.toLowerCase()}%`, limitNum, offsetNum]);
    
    // Get total count for search results
    const countResult = await pool.query(`
      SELECT COUNT(*) FROM __person
      WHERE 
        LOWER(first_name) LIKE $1 OR
        LOWER(last_name) LIKE $1 OR
        LOWER(first_name || ' ' || last_name) LIKE $1
    `, [searchTerm]);
    const total = parseInt(countResult.rows[0].count);
    
    console.log(`✅ Found ${result.rows.length} persons (total: ${total})`);
    res.json({ 
      success: true, 
      data: result.rows,
      total,
      limit: limitNum,
      offset: offsetNum,
      hasMore: offsetNum + result.rows.length < total
    });
  } catch (error) {
    console.error('❌ Error searching persons:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /persons/:id - Persoană specifică (cu variante nume, prestații, video-uri)
router.get('/persons/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // 1. Get person basic info
    const personQuery = `
      SELECT p.*, c.name as country_name
      FROM __person p
      LEFT JOIN __country c ON p.country_id = c.id
      WHERE p.id = $1
    `;

    // 2. Get name variants
    const variantsQuery = `
      SELECT id, first_name, last_name, rank
      FROM __person_variant
      WHERE person_id = $1
      ORDER BY rank ASC, id ASC
    `;

    // 3. Get performances with production details (institution, premiere date, role)
    const performancesQuery = `
      SELECT DISTINCT
        prod.id as production_id,
        prod.title as production_title,
        prod.premiere_year,
        prod.premiere_date,
        inst.name as institution_name,
        inst.id as institution_id,
        pt.name as performance_type,
        pt.id as performance_type_id,
        c.character as role,
        perf.rank
      FROM __person_performance pp
      LEFT JOIN __performance_type pt ON pp.type_id = pt.id
      LEFT JOIN __performance perf ON perf.performer_id = $1 AND perf.type_id = pp.type_id
      LEFT JOIN __production prod ON perf.production_id = prod.id
      LEFT JOIN __cast c ON c.production_id = prod.id AND c.performer_id = $1
      LEFT JOIN __institution inst ON prod.institution_id = inst.id
      WHERE pp.person_id = $1
      ORDER BY prod.premiere_year DESC NULLS LAST, prod.id DESC
    `;

    // 4. Get videos
    const videosQuery = `
      SELECT id, video_id, title, description, video_url, rank
      FROM __person_video
      WHERE person_id = $1
      ORDER BY rank ASC, id ASC
    `;

    // Execute all queries in parallel
    const [personResult, variantsResult, performancesResult, videosResult] = await Promise.all([
      pool.query(personQuery, [id]),
      pool.query(variantsQuery, [id]),
      pool.query(performancesQuery, [id]),
      pool.query(videosQuery, [id])
    ]);

    if (personResult.rows.length === 0) {
      return res.status(404).json({ error: 'Person not found' });
    }

    // Try to get the person's profile image from __person_image table
    let profileImage = null;
    try {
      const imageQuery = `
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
    }

    // Parse dates field to extract birth_date and death_date
    let birth_date = null;
    let death_date = null;
    
    if (personResult.rows[0].dates) {
      const datesStr = personResult.rows[0].dates;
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

    // Transform name variants
    const nameVariants = variantsResult.rows.map(v => ({
      id: v.id,
      firstName: v.first_name,
      lastName: v.last_name,
      fullName: `${v.first_name || ''} ${v.last_name || ''}`.trim(),
      rank: v.rank
    }));

    // Transform performances (group by production)
    const performances = performancesResult.rows
      .filter(p => p.production_id) // Only include rows with actual productions
      .map(p => ({
        productionId: p.production_id,
        productionTitle: p.production_title,
        premiereYear: p.premiere_year,
        premiereDate: p.premiere_date,
        institutionName: p.institution_name,
        institutionId: p.institution_id,
        performanceType: p.performance_type,
        performanceTypeId: p.performance_type_id,
        role: p.role,
        rank: p.rank
      }));

    // Transform videos
    const videos = videosResult.rows.map(v => ({
      id: v.id,
      videoId: v.video_id,
      title: v.title,
      description: v.description,
      videoUrl: v.video_url,
      rank: v.rank
    }));

    const transformedData = {
      ...personResult.rows[0],
      profession: personResult.rows[0].qualifier, // Map qualifier to profession
      country: personResult.rows[0].country_name, // Map country_name to country
      nationality: personResult.rows[0].country_name, // Use country_name as nationality fallback
      // Map dates field back to separate birth_date and death_date for frontend
      birth_date: birth_date,
      death_date: death_date,
      image: profileImage, // Include profile image if available
      // NEW: Include name variants, performances, and videos
      nameVariants: nameVariants,
      performances: performances,
      videos: videos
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
// PERSON NAME VARIANTS ENDPOINTS
// ====================================

// GET /persons/:id/variants - Get name variants for a person
router.get('/persons/:personId/variants', async (req, res) => {
  try {
    const { personId } = req.params;
    
    const query = `
      SELECT id, first_name, last_name, rank
      FROM __person_variant
      WHERE person_id = $1
      ORDER BY rank ASC, id ASC
    `;
    
    const result = await pool.query(query, [personId]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('❌ Error fetching person name variants:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// POST /persons/:id/variants - Add a name variant
router.post('/persons/:personId/variants', authenticateToken, requireeditor, async (req, res) => {
  try {
    const { personId } = req.params;
    const { first_name, last_name, rank = 0 } = req.body;
    
    if (!first_name && !last_name) {
      return res.status(400).json({
        success: false,
        error: 'At least first_name or last_name is required'
      });
    }
    
    const query = `
      INSERT INTO __person_variant (person_id, first_name, last_name, rank)
      VALUES ($1, $2, $3, $4)
      RETURNING *
    `;
    
    const result = await pool.query(query, [personId, first_name, last_name, rank]);
    
    res.status(201).json({
      success: true,
      data: result.rows[0],
      message: 'Name variant added successfully'
    });
  } catch (error) {
    console.error('❌ Error adding name variant:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// PUT /persons/:personId/variants/:variantId - Update a name variant
router.put('/persons/:personId/variants/:variantId', authenticateToken, requireeditor, async (req, res) => {
  try {
    const { personId, variantId } = req.params;
    const { first_name, last_name, rank } = req.body;
    
    const query = `
      UPDATE __person_variant
      SET first_name = COALESCE($1, first_name),
          last_name = COALESCE($2, last_name),
          rank = COALESCE($3, rank)
      WHERE id = $4 AND person_id = $5
      RETURNING *
    `;
    
    const result = await pool.query(query, [first_name, last_name, rank, variantId, personId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Name variant not found'
      });
    }
    
    res.json({
      success: true,
      data: result.rows[0],
      message: 'Name variant updated successfully'
    });
  } catch (error) {
    console.error('❌ Error updating name variant:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// DELETE /persons/:personId/variants/:variantId - Delete a name variant
router.delete('/persons/:personId/variants/:variantId', authenticateToken, requireeditor, async (req, res) => {
  try {
    const { personId, variantId } = req.params;
    
    const result = await pool.query(
      'DELETE FROM __person_variant WHERE id = $1 AND person_id = $2 RETURNING *',
      [variantId, personId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Name variant not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Name variant deleted successfully'
    });
  } catch (error) {
    console.error('❌ Error deleting name variant:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// ====================================
// PERSON VIDEOS ENDPOINTS
// ====================================

// GET /persons/:personId/videos - Get videos for a person
router.get('/persons/:personId/videos', async (req, res) => {
  try {
    const { personId } = req.params;
    
    const query = `
      SELECT id, video_id, title, description, video_url, rank, created_at
      FROM __person_video
      WHERE person_id = $1
      ORDER BY rank ASC, id ASC
    `;
    
    const result = await pool.query(query, [personId]);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('❌ Error fetching person videos:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// POST /persons/:personId/videos - Add a video
router.post('/persons/:personId/videos', authenticateToken, requireeditor, async (req, res) => {
  try {
    const { personId } = req.params;
    const { video_url, title, description, rank = 0 } = req.body;
    
    if (!video_url) {
      return res.status(400).json({
        success: false,
        error: 'video_url is required'
      });
    }
    
    // Extract video ID from URL (YouTube, Vimeo)
    let video_id = null;
    if (video_url.includes('youtube.com') || video_url.includes('youtu.be')) {
      const match = video_url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/);
      video_id = match ? match[1] : null;
    } else if (video_url.includes('vimeo.com')) {
      const match = video_url.match(/vimeo\.com\/(\d+)/);
      video_id = match ? match[1] : null;
    }
    
    const query = `
      INSERT INTO __person_video (person_id, video_id, video_url, title, description, rank)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;
    
    const result = await pool.query(query, [personId, video_id, video_url, title, description, rank]);
    
    res.status(201).json({
      success: true,
      data: result.rows[0],
      message: 'Video added successfully'
    });
  } catch (error) {
    console.error('❌ Error adding video:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// PUT /persons/:personId/videos/:videoId - Update a video
router.put('/persons/:personId/videos/:videoId', authenticateToken, requireeditor, async (req, res) => {
  try {
    const { personId, videoId } = req.params;
    const { video_url, title, description, rank } = req.body;
    
    // Extract video ID from URL if URL is provided
    let extracted_video_id = null;
    if (video_url) {
      if (video_url.includes('youtube.com') || video_url.includes('youtu.be')) {
        const match = video_url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/);
        extracted_video_id = match ? match[1] : null;
      } else if (video_url.includes('vimeo.com')) {
        const match = video_url.match(/vimeo\.com\/(\d+)/);
        extracted_video_id = match ? match[1] : null;
      }
    }
    
    const query = `
      UPDATE __person_video
      SET video_url = COALESCE($1, video_url),
          video_id = COALESCE($2, video_id),
          title = COALESCE($3, title),
          description = COALESCE($4, description),
          rank = COALESCE($5, rank)
      WHERE id = $6 AND person_id = $7
      RETURNING *
    `;
    
    const result = await pool.query(query, [video_url, extracted_video_id, title, description, rank, videoId, personId]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Video not found'
      });
    }
    
    res.json({
      success: true,
      data: result.rows[0],
      message: 'Video updated successfully'
    });
  } catch (error) {
    console.error('❌ Error updating video:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// DELETE /persons/:personId/videos/:videoId - Delete a video
router.delete('/persons/:personId/videos/:videoId', authenticateToken, requireeditor, async (req, res) => {
  try {
    const { personId, videoId } = req.params;
    
    const result = await pool.query(
      'DELETE FROM __person_video WHERE id = $1 AND person_id = $2 RETURNING *',
      [videoId, personId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Video not found'
      });
    }
    
    res.json({
      success: true,
      message: 'Video deleted successfully'
    });
  } catch (error) {
    console.error('❌ Error deleting video:', error);
    res.status(500).json({ 
      success: false,
      error: error.message 
    });
  }
});

// ====================================
// INSTITUTIONS ENDPOINTS
// ====================================

// GET /institutions - Lista instituții cu filtrare și paginare
// FIX #10: Unified view - includes both institutions AND organizations
// FIX: Added organizationType filter for public/private institutions
router.get('/institutions', optionalAuth, async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 1000, 
      search, 
      city,
      county,
      type,
      organizationType,  // FIX: Filter by public/private
      sort = 'name',
      order = 'asc',
      includeOrganizations = 'true',  // FIX #10: Include organizations by default
      entityType = ''  // Filter by entity_type: 'institution', 'organization', or '' (all)
    } = req.query;

    const offset = (page - 1) * limit;
    
    // Check if __organization table exists
    let organizationTableExists = false;
    try {
      const tableCheck = await pool.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = '__organization'
        ) as exists
      `);
      organizationTableExists = tableCheck.rows[0]?.exists === true;
    } catch (e) {
      console.log('⚠️ Could not check for __organization table:', e.message);
    }
    
    const shouldIncludeOrganizations = (includeOrganizations === 'true' || includeOrganizations === true) && organizationTableExists;
    
    // Check if user is editor and needs institution filtering
    const isEditor = req.user && (req.user.role === 'editor' || req.user.role === 'Editor');
    const userInstitutionId = req.user?.institution_id;
    
    let query;
    const params = [];
    let paramIndex = 1;
    
    // FIX #10: Build unified query for institutions and organizations
    if (shouldIncludeOrganizations) {
      query = `
        WITH unified_entities AS (
          -- Institutions
          SELECT 
            i.id,
            i.name,
            i.name_en,
            COALESCE(it.name, i.type) as type_name,
            i.city,
            i.county,
            i.country,
            i.address,
            i.telephone,
            i.email,
            i.website,
            i.description,
            i.description_en,
            i.image_url,
            i.founded_year,
            i.wikipedia_url,
            i.facebook_url,
            i.instagram_url,
            i.youtube_url,
            i.is_public,
            i.created_at,
            i.updated_at,
            'institution' as entity_type
          FROM __institution i
          LEFT JOIN __institution_type it ON i.type_id = it.id
          
          UNION ALL
          
          -- Organizations (companies, troupes, ensembles)
          SELECT 
            o.id * -1 as id,
            o.name,
            o.name_en,
            COALESCE(o.type, 'Organizație') as type_name,
            o.city,
            NULL as county,
            o.country,
            NULL as address,
            NULL as telephone,
            NULL as email,
            o.website,
            o.description,
            NULL as description_en,
            NULL as image_url,
            o.founded_year,
            NULL as wikipedia_url,
            NULL as facebook_url,
            NULL as instagram_url,
            NULL as youtube_url,
            NULL as is_public,
            o.created_at,
            o.updated_at,
            'organization' as entity_type
          FROM __organization o
        )
        SELECT * FROM unified_entities
        WHERE 1=1`;
    } else {
      query = `
        SELECT i.*, 
               COALESCE(it.name, i.type) as type_name,
               i.city,
               i.county,
               i.is_public,
               'institution' as entity_type
        FROM __institution i
        LEFT JOIN __institution_type it ON i.type_id = it.id
        WHERE 1=1`;
    }
    
    // Add entity type filter
    if (entityType) {
      query += ` AND entity_type = $${paramIndex}`;
      params.push(entityType);
      paramIndex++;
    }
    
    // Add institution filter for editors (only for pure institutions)
    if (isEditor && userInstitutionId && !shouldIncludeOrganizations) {
      query += ` AND id = $${paramIndex}`;
      params.push(userInstitutionId);
      paramIndex++;
    }
      // Add search filter
    if (search) {
      query += ` AND name ILIKE $${paramIndex}`;
      params.push(`%${search}%`);
      paramIndex++;
    }
    
    // FIX: Add city filter - EXACT MATCH (case-insensitive)
    // Changed from partial ILIKE to exact match for correct filtering
    if (city) {
      // Handle comma-separated string from frontend
      let cityArray = city;
      if (typeof city === 'string') {
        cityArray = city.split(',').map(c => c.trim()).filter(c => c);
      }
      
      if (Array.isArray(cityArray) && cityArray.length > 0) {
        // Use exact match (case-insensitive) for each city
        const cityConditions = cityArray.map((c, index) => {
          params.push(c);
          return `LOWER(TRIM(city)) = LOWER(TRIM($${paramIndex + index}))`;
        });
        query += ` AND (${cityConditions.join(' OR ')})`;
        paramIndex += cityArray.length;
        console.log(`🏙️ City filter (exact match): ${cityArray.join(', ')}`);
      }
    }

    // Add county filter (only applies to institutions) - EXACT MATCH
    if (county) {
      query += ` AND LOWER(TRIM(county)) = LOWER(TRIM($${paramIndex}))`;
      params.push(county);
      paramIndex++;
    }

    // FIX: Add type filter - EXACT MATCH (case-insensitive)
    // Changed from partial ILIKE to exact match for correct filtering
    if (type) {
      // Handle comma-separated string from frontend
      let typeArray = type;
      if (typeof type === 'string') {
        typeArray = type.split(',').map(t => t.trim()).filter(t => t);
      }
      
      if (Array.isArray(typeArray) && typeArray.length > 0) {
        // Use exact match (case-insensitive) for each type
        const typeConditions = typeArray.map((t, index) => {
          params.push(t);
          return `LOWER(TRIM(type_name)) = LOWER(TRIM($${paramIndex + index}))`;
        });
        query += ` AND (${typeConditions.join(' OR ')})`;
        paramIndex += typeArray.length;
        console.log(`🎭 Type filter (exact match): ${typeArray.join(', ')}`);
      }
    }
    
    // FIX: Add organizationType filter (public/private)
    if (organizationType) {
      let orgTypeArray = organizationType;
      if (typeof organizationType === 'string') {
        orgTypeArray = organizationType.split(',').map(t => t.trim()).filter(t => t);
      }
      
      if (Array.isArray(orgTypeArray) && orgTypeArray.length > 0) {
        const orgTypeConditions = orgTypeArray.map((ot) => {
          if (ot === 'public') {
            return `is_public = true`;
          } else if (ot === 'private') {
            return `(is_public = false OR is_public IS NULL)`;
          }
          return null;
        }).filter(Boolean);
        
        if (orgTypeConditions.length > 0) {
          query += ` AND (${orgTypeConditions.join(' OR ')})`;
          console.log(`🏛️ Organization type filter: ${orgTypeArray.join(', ')}`);
        }
      }
    }
    
    // Add sorting
    const validSorts = ['id', 'name', 'city', 'county'];
    const validOrders = ['asc', 'desc'];
    
    console.log('🔍 [Backend /institutions] Received sort parameter:', sort, 'includeOrganizations:', shouldIncludeOrganizations);
    
    if (validSorts.includes(sort) && validOrders.includes(order)) {
      query += ` ORDER BY ${sort} ${order.toUpperCase()}`;
    } else if (sort === 'nameAsc') {
      query += ` ORDER BY 
        CASE 
          WHEN name ~ '^[A-Za-zĂÂÎȘȚăâîșț]' THEN 1
          ELSE 2
        END,
        name ASC NULLS LAST`;
    } else if (sort === 'nameDesc') {
      query += ` ORDER BY 
        CASE 
          WHEN name ~ '^[A-Za-zĂÂÎȘȚăâîșț]' THEN 0
          ELSE 1
        END ASC,
        name DESC NULLS LAST`;
    } else if (sort === 'recentlyAdded') {
      query += ` ORDER BY id DESC`;
    } else {
      query += ` ORDER BY name ASC`;
    }

    // Add pagination
    query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    // Get total count with same unified query structure
    let countQuery;
    const countParams = [];
    let countParamIndex = 1;
    
    if (shouldIncludeOrganizations) {
      countQuery = `
        WITH unified_entities AS (
          SELECT i.id as id, i.name, i.city, i.county, COALESCE(it.name, i.type) as type_name, i.is_public, 'institution' as entity_type
          FROM __institution i
          LEFT JOIN __institution_type it ON i.type_id = it.id
          UNION ALL
          SELECT o.id * -1 as id, o.name, o.city, NULL as county, COALESCE(o.type, 'Organizație') as type_name, NULL as is_public, 'organization' as entity_type
          FROM __organization o
        )
        SELECT COUNT(*) FROM unified_entities WHERE 1=1`;
    } else {
      countQuery = `
        SELECT COUNT(DISTINCT i.id) 
        FROM __institution i
        LEFT JOIN __institution_type it ON i.type_id = it.id
        WHERE 1=1`;
    }
    
    // Add same filters for count query
    if (entityType) {
      countQuery += ` AND entity_type = $${countParamIndex}`;
      countParams.push(entityType);
      countParamIndex++;
    }
    
    if (isEditor && userInstitutionId && !shouldIncludeOrganizations) {
      countQuery += ` AND id = $${countParamIndex}`;
      countParams.push(userInstitutionId);
      countParamIndex++;
    }
      if (search) {
      countQuery += ` AND name ILIKE $${countParamIndex}`;
      countParams.push(`%${search}%`);
      countParamIndex++;
    }

    // FIX: Add city filter for count - EXACT MATCH (case-insensitive)
    if (city) {
      let cityArray = city;
      if (typeof city === 'string') {
        cityArray = city.split(',').map(c => c.trim()).filter(c => c);
      }
      
      if (Array.isArray(cityArray) && cityArray.length > 0) {
        const cityConditions = cityArray.map((c, index) => {
          countParams.push(c);
          return `LOWER(TRIM(city)) = LOWER(TRIM($${countParamIndex + index}))`;
        });
        countQuery += ` AND (${cityConditions.join(' OR ')})`;
        countParamIndex += cityArray.length;
      }
    }

    // FIX: Add county filter for count - EXACT MATCH
    if (county) {
      countQuery += ` AND LOWER(TRIM(county)) = LOWER(TRIM($${countParamIndex}))`;
      countParams.push(county);
      countParamIndex++;
    }

    // FIX: Add type filter for count - EXACT MATCH (case-insensitive)
    if (type) {
      let typeArray = type;
      if (typeof type === 'string') {
        typeArray = type.split(',').map(t => t.trim()).filter(t => t);
      }
      
      if (Array.isArray(typeArray) && typeArray.length > 0) {
        const typeConditions = typeArray.map((t, index) => {
          countParams.push(t);
          return `LOWER(TRIM(type_name)) = LOWER(TRIM($${countParamIndex + index}))`;
        });
        countQuery += ` AND (${typeConditions.join(' OR ')})`;
        countParamIndex += typeArray.length;
      }
    }
    
    // FIX: Add organizationType filter for count (public/private)
    if (organizationType) {
      let orgTypeArray = organizationType;
      if (typeof organizationType === 'string') {
        orgTypeArray = organizationType.split(',').map(t => t.trim()).filter(t => t);
      }
      
      if (Array.isArray(orgTypeArray) && orgTypeArray.length > 0) {
        const orgTypeConditions = orgTypeArray.map((ot) => {
          if (ot === 'public') {
            return `is_public = true`;
          } else if (ot === 'private') {
            return `(is_public = false OR is_public IS NULL)`;
          }
          return null;
        }).filter(Boolean);
        
        if (orgTypeConditions.length > 0) {
          countQuery += ` AND (${orgTypeConditions.join(' OR ')})`;
        }
      }
    }
    
    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);console.log(`✅ Found ${result.rows.length} institutions/organizations (total: ${total})`);
    
    // Load images for each institution and create enriched objects
    const enrichedInstitutions = [];
    
    for (let institution of result.rows) {
      try {
        // FIX #10: Skip image loading for organizations (negative IDs)
        if (institution.id < 0) {
          // Organization - no images in __institution_image
          enrichedInstitutions.push({
            ...institution,
            image: null,
            image_url: institution.image_url || null
          });
          continue;
        }
        
        console.log(`🔍 [GET /institutions] Loading images for institution ${institution.id} (${institution.name})...`);
        
        // Get ALL images from gallery that HAVE binary data (including TIFF)
        // NOTA: PostgreSQL 10 interpretează "rank" ca funcție, folosim subquery
        const imageQuery = `
          SELECT ii_sub.id, ii_sub.image_id, ii_sub.title, ii_sub.description, ii_sub.image_rank,
                 f.filename_download, f.type as mime_type, f.filesize,
                 CASE 
                   WHEN f.data IS NOT NULL AND length(f.data) > 0 THEN true
                   ELSE false
                 END as has_binary_data
          FROM (SELECT id, institution_id, image_id, title, description, COALESCE("rank", 0) as image_rank FROM __institution_image) ii_sub
          LEFT JOIN directus_files f ON f.id::text = ii_sub.image_id::text
          WHERE ii_sub.institution_id = $1
            AND ii_sub.image_id IS NOT NULL
            AND f.data IS NOT NULL
            AND length(f.data) > 0
          ORDER BY ii_sub.image_rank DESC, ii_sub.id ASC
        `;
        const imageResult = await pool.query(imageQuery, [institution.id]);
        
        let imageUrl = null;
        
        if (imageResult.rows.length > 0) {
          console.log(`   Found ${imageResult.rows.length} images for institution ${institution.id}`);
          
          // Convert to format expected by filterDuplicateImages
          const allImages = imageResult.rows.map(img => ({
            url: `/api/files/${img.image_id}`,
            filename: img.filename_download,
            type: img.mime_type
          }));
          
          // Filter duplicates (JPG > PNG > WebP > TIFF)
          const filteredImages = filterDuplicateImages(allImages);
          
          // Take first (best) image
          if (filteredImages.length > 0) {
            imageUrl = filteredImages[0].url;
            console.log(`✅ Best image for institution ${institution.id}: ${imageUrl} (${filteredImages[0].filename})`);
          }
        } else {
          console.log(`⚠️ No image mapping found for institution ${institution.id}`);
        }
        
        // Create NEW object with all properties including image
        enrichedInstitutions.push({
          ...institution,
          image: imageUrl,
          image_url: imageUrl
        });
      } catch (imageError) {
        console.warn(`⚠️ Could not load image for institution ${institution.id}:`, imageError.message);
        // Add institution without image on error
        enrichedInstitutions.push({
          ...institution,
          image: null,
          image_url: null
        });
      }
    }

    // Log final response data sample to verify images are included
    console.log(`🔍 [GET /institutions] Sample institution from final response:`, JSON.stringify({
      count: enrichedInstitutions.length,
      firstInstitution: enrichedInstitutions[0] ? {
        id: enrichedInstitutions[0].id,
        name: enrichedInstitutions[0].name,
        image: enrichedInstitutions[0].image,
        image_url: enrichedInstitutions[0].image_url
      } : null
    }));

    res.json({
      success: true,
      data: enrichedInstitutions,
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
    } = req.query;    const offset = (page - 1) * limit;
    
    // Check if user is editor and needs institution filtering
    const isEditor = req.user && (req.user.role === 'editor' || req.user.role === 'Editor');
    const userInstitutionId = req.user?.institution_id;
    
    // Build dynamic query with filters - simplified to avoid GROUP BY issues
    let query = `
      SELECT w.*,
             wc.name as category_name
      FROM __work w
      LEFT JOIN __work_category wc ON w.category_id = wc.id
      WHERE 1=1 AND w.id IS NOT NULL
    `;

    const params = [];
    let paramIndex = 1;
    
    // Add institution filter for editors - FIXED: Filter directly by w.institution_id
    if (isEditor && userInstitutionId) {
      query += ` AND w.institution_id = $${paramIndex}`;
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
    }    // Add sorting - ALPHABETICAL WITH LETTERS FIRST
    const validSorts = ['id', 'name_ro', 'name_original', 'year_written', 'publication_year'];
    const validOrders = ['asc', 'desc'];
    
    console.log('🔍 [Backend /works] Received sort parameter:', sort);
    console.log('🔍 [Backend /works] Sort === "titleAsc"?', sort === 'titleAsc');
    console.log('🔍 [Backend /works] Sort === "titleDesc"?', sort === 'titleDesc');
    
    if (validSorts.includes(sort) && validOrders.includes(order)) {
      console.log('✅ [Backend /works SORT] Using legacy sort/order branch');
      query += ` ORDER BY w.${sort} ${order.toUpperCase()}`;
    } else if (sort === 'titleAsc') {
      console.log('🎯🎯🎯 WORKS TITLE ASC BRANCH HIT - NEW CODE! 🎯🎯🎯');
      // A-Z: Sort alphabetically, letters first, then numbers/special chars, then NULLs
      query += ` ORDER BY 
        CASE 
          WHEN COALESCE(w.name_ro, w.name_original) ~ '^[A-Za-zĂÂÎȘȚăâîșț]' THEN 1  -- Letters first
          ELSE 2  -- Numbers and special characters second
        END,
        COALESCE(w.name_ro, w.name_original) ASC NULLS LAST`;
    } else if (sort === 'titleDesc') {
      console.log('🎯🎯🎯 WORKS TITLE DESC BRANCH HIT - NEW CODE! 🎯🎯🎯');
      // Z-A: Sort reverse alphabetically, letters first (Z to A), then numbers/special chars, then NULLs
      query += ` ORDER BY 
        CASE 
          WHEN COALESCE(w.name_ro, w.name_original) ~ '^[A-Za-zĂÂÎȘȚăâîșț]' THEN 0  -- Letters FIRST in reverse
          ELSE 1  -- Numbers and special characters SECOND in reverse
        END ASC,
        COALESCE(w.name_ro, w.name_original) DESC NULLS LAST`;
    } else if (sort === 'recentlyAdded') {
      console.log('✅ [Backend /works SORT] Using recentlyAdded branch!');
      // Sort by ID DESC for recently added - higher IDs are more recent
      query += ` ORDER BY w.id DESC`;
    } else {
      console.log('⚠️ [Backend /works SORT] Using DEFAULT branch - name_ro ASC!');
      // DEFAULT: Alphabetical by name_ro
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
    let countParamIndex = 1;
    
    // Add institution filter for editors in count query - FIXED
    if (isEditor && userInstitutionId) {
      countQuery += ` AND w.institution_id = $${countParamIndex}`;
      countParams.push(userInstitutionId);
      countParamIndex++;
    }// Add search filter with diacritics normalization for count query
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
      }
        // Get work image using filterDuplicateImages
      let imageUrl = null;
      try {
        // NOTA: PostgreSQL 10 interpretează "rank" ca funcție, folosim subquery
        const imageQuery = `
          SELECT f.id, f.filename_download, f.type, wi.image_rank
          FROM (SELECT work_id, image_id, id as wi_id, COALESCE("rank", 0) as image_rank FROM __work_image) wi
          LEFT JOIN directus_files f ON CAST(f.id AS text) = CAST(wi.image_id AS text)
          WHERE wi.work_id = $1
            AND wi.image_id IS NOT NULL
          ORDER BY wi.image_rank DESC, wi.wi_id ASC
        `;
        const imageResult = await pool.query(imageQuery, [work.id]);
        
        if (imageResult.rows.length > 0) {
          // Convert to format expected by filterDuplicateImages
          const allImages = imageResult.rows.map(img => ({
            url: `/api/files/${img.id}`,
            filename: img.filename_download,
            type: img.type
          }));
          
          // Filter duplicates (JPG > PNG > WebP > TIFF)
          const filteredImages = filterDuplicateImages(allImages);
          
          if (filteredImages.length > 0) {
            imageUrl = filteredImages[0].url;
          }
        }
      } catch (err) {
        console.warn('Could not load image for work', work.id, ':', err.message);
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
        // 🎵 For MUSIC works: derive composer from authors if not explicitly set
        composer: work.composer || (work.category_id === 2 ? authors_names : null),
        composer_name: work.category_id === 2 ? (work.composer || authors_names) : null,
        librettist: work.librettist,
        is_music: work.category_id === 2,
        image: imageUrl,
        image_url: imageUrl,
        imageUrl: imageUrl,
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

    // Validate ID - reject if null, undefined, "null", or non-numeric
    if (!id || id === 'null' || id === 'undefined' || isNaN(parseInt(id, 10))) {
      return res.status(400).json({ 
        success: false,
        error: 'Invalid work ID' 
      });
    }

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
    }    const work = workResult.rows[0];
    const authors = authorsResult.rows.map(author => ({
      id: author.id,
      name: author.name,
      role: author.role
    }));

    // 🎵 For MUSIC works: derive composer from authors if not explicitly set
    // category_id = 2 is "Muzică"
    const isMusicCategory = work.category_id === 2 || work.category_name === 'Muzică';
    let derivedComposer = work.composer;
    let derivedLibrettist = work.librettist;
    
    if (isMusicCategory && authors.length > 0) {
      // If composer field is empty, use first author as composer
      if (!derivedComposer) {
        derivedComposer = authors.map(a => a.name).join(', ');
      }
      // Note: librettist typically needs to be set explicitly as it's different from composer
    }

    // Transform data to match frontend expectations
    const transformedWork = {
      ...work,
      title: work.name_ro,
      originalTitle: work.name_original,
      category: work.category_name,
      authors: authors,
      author_name: authors.length > 0 ? authors.map(a => a.name).join(', ') : null,
      // 🎵 For MUSIC: show "compozitor" label in frontend
      composer_name: isMusicCategory ? (derivedComposer || (authors.length > 0 ? authors.map(a => a.name).join(', ') : null)) : null,
      yearWritten: work.year_written,
      publicationYear: work.publication_year,
      publicationPlace: work.publication_place,
      composer: derivedComposer,        // 🎵 Music category: composer field (derived if needed)
      librettist: derivedLibrettist,    // 🎵 Music category: librettist field
      imageUrl: work.image_url,
      wikipediaUrl: work.wikipedia_url,
      websiteUrl: work.website_url,
      // 🎵 Flag to help frontend know this is a music work
      is_music: isMusicCategory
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
    });    const work = await WorkService.create(req.body);
    
    console.log('✅ Work created successfully:', work.name_ro);
    console.log('🔍 Work object from service:', JSON.stringify(work, null, 2));
    console.log('🔍 Work ID:', work?.id);
    
    if (!work || !work.id) {
      console.error('❌ Work service returned object without ID!');
      return res.status(500).json({
        success: false,
        error: 'Work created but no ID returned from database'
      });
    }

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
router.put('/works/:id', async (req, res) => {  try {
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
      composer,           // 🎵 Music category: composer
      librettist,         // 🎵 Music category: librettist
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
        composer = $16,
        librettist = $17,
        image_url = $18,
        wikipedia_url = $19,
        website_url = $20,
        goodreads_url = $21,
        historical_context = $22,
        literary_analysis = $23,
        reception_impact = $24,
        notable_quotes = $25,
        bibliography = $26,
        updated_at = NOW()
      WHERE id = $27
      RETURNING *
    `;

    const values = [
      name_ro, name_original, category_id, description, description_en,
      short_desc, short_desc_en, genre, language, year_written,
      publication_year, publication_place, publisher, isbn, pages,
      composer, librettist,  // 🎵 New fields for Music category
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
    
    // Validate ID
    if (!id || id === 'null' || id === 'undefined' || isNaN(parseInt(id))) {
      return res.status(400).json({
        success: false,
        error: 'Invalid work ID'
      });
    }
    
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

// ============= VOCABULARY REQUEST ENDPOINT =============

// POST /vocabulary-request - Submit a request for a new vocabulary item
router.post('/vocabulary-request', authenticateToken, async (req, res) => {
  try {
    const { entity_type, request_type, requested_value, description } = req.body;
    const user_id = req.user?.id || null;
    
    console.log('📝 New vocabulary request:', { entity_type, request_type, requested_value, user_id });
    
    // Validate required fields
    if (!requested_value || !requested_value.trim()) {
      return res.status(400).json({ 
        success: false, 
        error: 'Valoarea cerută este obligatorie' 
      });
    }
    
    // Check if vocabulary_requests table exists, create if not
    await pool.query(`
      CREATE TABLE IF NOT EXISTS vocabulary_requests (
        id SERIAL PRIMARY KEY,
        entity_type VARCHAR(50),
        request_type VARCHAR(50),
        requested_value VARCHAR(255) NOT NULL,
        description TEXT,
        status VARCHAR(20) DEFAULT 'pending',
        user_id INTEGER,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    // Check if this value already exists or is pending
    const existingCheck = await pool.query(`
      SELECT * FROM vocabulary_requests 
      WHERE LOWER(requested_value) = LOWER($1) 
        AND entity_type = $2 
        AND request_type = $3
    `, [requested_value.trim(), entity_type, request_type]);
    
    if (existingCheck.rows.length > 0) {
      const existing = existingCheck.rows[0];
      if (existing.status === 'approved') {
        return res.status(409).json({ 
          success: false, 
          error: 'Acest item există deja în sistem' 
        });
      } else if (existing.status === 'pending') {
        return res.status(409).json({ 
          success: false, 
          error: 'Acest item este deja în așteptarea aprobării' 
        });
      }
    }
    
    // Insert the new request
    const result = await pool.query(`
      INSERT INTO vocabulary_requests (entity_type, request_type, requested_value, description, user_id, status)
      VALUES ($1, $2, $3, $4, $5, 'pending')
      RETURNING *
    `, [entity_type, request_type, requested_value.trim(), description || null, user_id]);
    
    console.log('✅ Vocabulary request saved:', result.rows[0]);
    
    res.json({ 
      success: true, 
      message: 'Cererea a fost trimisă cu succes',
      data: result.rows[0] 
    });
    
  } catch (error) {
    console.error('❌ Error submitting vocabulary request:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Eroare la trimiterea cererii' 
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
    let languages = ['Română', 'Engleză', 'Franceză', 'Germană'];    // Get genres - from __production_genre table with ID for precise filtering
    let existingGenres = [];
    try {
      const genresQuery = `
        SELECT DISTINCT pg.id, pg.name as genre 
        FROM __production p
        LEFT JOIN __production_genre pg ON p.genre_id = pg.id
        WHERE pg.name IS NOT NULL AND pg.name != '' 
        ORDER BY pg.name
      `;
      const genresResult = await pool.query(genresQuery);
      existingGenres = genresResult.rows.map(row => ({
        value: row.id.toString(),
        label: row.genre
      }));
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
    `;    const approvedGenresResult = await pool.query(approvedGenresQuery);
    const approvedGenres = approvedGenresResult.rows.map(row => row.requested_value);
    
    // DEBUG: Log approved genres
    console.log('🎭 DEBUG - Approved genres from vocabulary_requests:', approvedGenres);
    console.log('🎭 DEBUG - Approved genres query result rows:', approvedGenresResult.rows.length);
    console.log('🎭 DEBUG - Existing genres from DB:', existingGenres.length);
    
    // Use existingGenres directly (they have {value, label} format with IDs)
    // This enables precise filtering by genre_id instead of partial text match
    genres = existingGenres.sort((a, b) => a.label.localeCompare(b.label));// Get production types - from __production_type table via JOIN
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
    // IMPROVED: Return both id and name for better filtering
    const institutionsQuery = `
      SELECT DISTINCT i.id, i.name 
      FROM __institution i
      INNER JOIN __production p ON p.institution_id = i.id
      WHERE i.name IS NOT NULL AND i.name != ''
      ORDER BY i.name
    `;    const institutionsResult = await pool.query(institutionsQuery);
    const institutions = institutionsResult.rows.map(row => ({
      value: row.id.toString(),
      label: row.name
    }));
    
    // 🔧 BUG FIX: Get years ONLY from integer columns, avoid casting problematic date strings
    const yearsQuery = `
      SELECT DISTINCT year
      FROM (
        -- From premiere_year column
        SELECT premiere_year as year
        FROM __production 
        WHERE premiere_year IS NOT NULL 
          AND premiere_year > 1800 
          AND premiere_year < 2100
        
        UNION
        
        -- From year column
        SELECT year
        FROM __production 
        WHERE year IS NOT NULL 
          AND year > 1800 
          AND year < 2100
      ) years
      ORDER BY year DESC
    `;    const yearsResult = await pool.query(yearsQuery);
    const years = yearsResult.rows
      .map(row => row.year ? parseInt(row.year) : null)
      .filter(year => year && !isNaN(year))
      .map(year => year.toString());
    
    // FIX #12: Get performance types (prestații)
    let performanceTypes = [];
    try {
      const performanceTypesQuery = `
        SELECT DISTINCT name 
        FROM __performance_type 
        WHERE name IS NOT NULL AND name != ''
        ORDER BY name
      `;
      const performanceTypesResult = await pool.query(performanceTypesQuery);
      performanceTypes = performanceTypesResult.rows.map(row => row.name);
      console.log('✅ Loaded performance types:', performanceTypes.length);
    } catch (perfError) {
      console.log('⚠️ Could not fetch performance types:', perfError.message);
    }
    
    // NEW: Generate seasons from premiere_year (since season column is empty)
    // A theatrical season typically runs from September to June
    // So season "2023-2024" includes productions from Sept 2023 to Aug 2024
    let seasons = [];
    try {
      // First check if season column has data
      const seasonColumnQuery = `
        SELECT DISTINCT season 
        FROM __production 
        WHERE season IS NOT NULL AND season != '' AND TRIM(season) != ''
        ORDER BY season DESC
      `;
      const seasonColumnResult = await pool.query(seasonColumnQuery);
      
      if (seasonColumnResult.rows.length > 0) {
        // Use existing season data
        seasons = seasonColumnResult.rows.map(row => row.season);
        console.log('✅ Loaded seasons from season column:', seasons.length);
      } else {
        // Generate seasons from premiere_year
        const yearsForSeasonsQuery = `
          SELECT DISTINCT premiere_year as year
          FROM __production 
          WHERE premiere_year IS NOT NULL 
            AND premiere_year > 1900 
            AND premiere_year <= EXTRACT(YEAR FROM CURRENT_DATE) + 1
          ORDER BY premiere_year DESC
          LIMIT 50
        `;
        const yearsForSeasonsResult = await pool.query(yearsForSeasonsQuery);
        const uniqueYears = yearsForSeasonsResult.rows.map(row => parseInt(row.year));
        
        // Generate season strings (e.g., "2023-2024", "2022-2023")
        const seasonSet = new Set();
        uniqueYears.forEach(year => {
          // Each year can be part of two seasons
          seasonSet.add(`${year-1}-${year}`); // e.g., 2022-2023 for year 2023
          seasonSet.add(`${year}-${year+1}`); // e.g., 2023-2024 for year 2023
        });
        
        // Sort descending and take recent ones
        seasons = Array.from(seasonSet)
          .sort((a, b) => {
            const yearA = parseInt(a.split('-')[0]);
            const yearB = parseInt(b.split('-')[0]);
            return yearB - yearA;
          })
          .slice(0, 30); // Keep last 30 seasons
        
        console.log('✅ Generated seasons from premiere_year:', seasons.length);
      }
    } catch (seasonError) {
      console.log('⚠️ Could not fetch/generate seasons:', seasonError.message);
      // Fallback: generate last 10 seasons
      const currentYear = new Date().getFullYear();
      for (let i = 0; i < 10; i++) {
        seasons.push(`${currentYear - i - 1}-${currentYear - i}`);
      }
    }
    
    console.log('✅ Production filter options:', {
      genres: genres.length,
      types: types.length,
      languages: languages.length,
      cities: cities.length,
      institutions: institutions.length,
      years: years.length,
      performanceTypes: performanceTypes.length,
      seasons: seasons.length
    });
    
    res.json({
      success: true,
      data: {
        genres,
        types,
        languages,
        cities,
        institutions,
        years,
        performanceTypes, // FIX #12: Added performance types
        seasons // NEW: Added seasons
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
    
    // Get ALL categories from __work_category table with IDs
    const categoriesQuery = `
      SELECT wc.id, wc.name 
      FROM __work_category wc
      WHERE wc.name IS NOT NULL AND wc.name != ''
      ORDER BY wc.name
    `;
    const categoriesResult = await pool.query(categoriesQuery);
    
    // Return categories as objects with id and name
    let categories = categoriesResult.rows.map(row => ({
      id: row.id,
      value: row.id,
      name: row.name,
      label: row.name
    }));
    
    // Hardcoded categories to ensure we always have complete list
    const hardcodedCategories = [
      { id: 1, value: 1, name: 'Teatru', label: 'Teatru' },
      { id: 2, value: 2, name: 'Muzică', label: 'Muzică' },
      { id: 3, value: 3, name: 'Operă', label: 'Operă' },
      { id: 4, value: 4, name: 'Operetă', label: 'Operetă' },
      { id: 5, value: 5, name: 'Balet', label: 'Balet' },
      { id: 6, value: 6, name: 'Musical', label: 'Musical' },
      { id: 7, value: 7, name: 'Roman', label: 'Roman' },
      { id: 8, value: 8, name: 'Poezie', label: 'Poezie' },
      { id: 9, value: 9, name: 'Dramă', label: 'Dramă' },
      { id: 10, value: 10, name: 'Nuvelă', label: 'Nuvelă' },
      { id: 11, value: 11, name: 'Eseu', label: 'Eseu' },
      { id: 12, value: 12, name: 'Proză', label: 'Proză' }
    ];
    
    // Merge DB categories with hardcoded ones (DB takes priority for existing IDs)
    const dbCategoryNames = new Set(categories.map(c => c.name.toLowerCase()));
    for (const hc of hardcodedCategories) {
      if (!dbCategoryNames.has(hc.name.toLowerCase())) {
        categories.push(hc);
      }
    }
    
    // Sort alphabetically
    categories.sort((a, b) => a.name.localeCompare(b.name, 'ro'));
    
    console.log('📊 Categories loaded:', categories.length);

    // Get ALL genres from works table - no limits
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
// FIX #10: Include organization types in the unified view
router.get('/filter-options/institutions', async (req, res) => {
  try {
    console.log('🔍 Getting institution filter options...');
    
    // Check if __organization table exists
    let organizationTableExists = false;
    try {
      const tableCheck = await pool.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_schema = 'public' 
          AND table_name = '__organization'
        ) as exists
      `);
      organizationTableExists = tableCheck.rows[0]?.exists === true;
    } catch (e) {
      console.log('⚠️ Could not check for __organization table:', e.message);
    }
    
    let typesQuery, citiesQuery, countriesQuery;
    
    if (organizationTableExists) {
      // Get institution types (from both __institution and __organization)
      typesQuery = `
        SELECT DISTINCT type_name FROM (
          -- Institution types from __institution_type
          SELECT it.name as type_name 
          FROM __institution_type it 
          WHERE it.name IS NOT NULL AND it.name != ''
          
          UNION
          
          -- Direct type field from __institution
          SELECT i.type as type_name
          FROM __institution i
          WHERE i.type IS NOT NULL AND i.type != ''
          
          UNION
          
          -- Organization types
          SELECT COALESCE(o.type, 'Organizație') as type_name
          FROM __organization o
          WHERE o.type IS NOT NULL AND o.type != ''
          
          UNION
          
          -- Add default organization type
          SELECT 'Organizație' as type_name
          UNION
          SELECT 'Trupă' as type_name
          UNION
          SELECT 'Ansamblu' as type_name
          UNION
          SELECT 'Companie' as type_name
        ) types
        ORDER BY type_name
      `;
      
      // Get cities (from both institutions and organizations)
      citiesQuery = `
        SELECT DISTINCT city FROM (
          SELECT city FROM __institution WHERE city IS NOT NULL AND city != ''
          UNION
          SELECT city FROM __organization WHERE city IS NOT NULL AND city != ''
        ) cities
        ORDER BY city
      `;
      
      // Get countries (from both institutions and organizations)
      countriesQuery = `
        SELECT DISTINCT country FROM (
          SELECT country FROM __institution WHERE country IS NOT NULL AND country != ''
          UNION
          SELECT country FROM __organization WHERE country IS NOT NULL AND country != ''
        ) countries
        ORDER BY country
      `;
    } else {
      // Fallback: Only institutions
      typesQuery = `
        SELECT DISTINCT type_name FROM (
          SELECT it.name as type_name 
          FROM __institution_type it 
          WHERE it.name IS NOT NULL AND it.name != ''
          
          UNION
          
          SELECT i.type as type_name
          FROM __institution i
          WHERE i.type IS NOT NULL AND i.type != ''
        ) types
        ORDER BY type_name
      `;
      
      citiesQuery = `
        SELECT DISTINCT city 
        FROM __institution 
        WHERE city IS NOT NULL AND city != ''
        ORDER BY city
      `;
      
      countriesQuery = `
        SELECT DISTINCT country 
        FROM __institution 
        WHERE country IS NOT NULL AND country != ''
        ORDER BY country
      `;
    }
    
    const typesResult = await pool.query(typesQuery);
    // FIX: Return types as {value, label} objects for exact matching
    const types = typesResult.rows.map(row => ({
      value: row.type_name,
      label: row.type_name
    }));
    
    const citiesResult = await pool.query(citiesQuery);
    // FIX: Return cities as {value, label} objects for exact matching
    const cities = citiesResult.rows.map(row => ({
      value: row.city,
      label: row.city
    }));
    
    const countriesResult = await pool.query(countriesQuery);
    // FIX: Return countries as {value, label} objects for exact matching
    const countries = countriesResult.rows.map(row => ({
      value: row.country,
      label: row.country
    }));
    
    // FIX #10: Add entity types for filtering (only if organizations table exists)
    const entityTypes = organizationTableExists ? [
      { value: '', label: 'Toate' },
      { value: 'institution', label: 'Instituții' },
      { value: 'organization', label: 'Organizații' }
    ] : [];
    
    console.log(`✅ Found institution filter options: ${types.length} types, ${cities.length} cities, ${countries.length} countries`);
    
    res.json({
      success: true,
      data: {
        types,
        cities,
        countries,
        entityTypes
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
    
    // Get performance types from __person_performance_type table
    let performanceTypes = [];
    try {
      const performanceTypesQuery = `
        SELECT DISTINCT name 
        FROM __person_performance_type 
        WHERE name IS NOT NULL AND name != ''
        ORDER BY name
      `;
      const performanceTypesResult = await pool.query(performanceTypesQuery);
      performanceTypes = performanceTypesResult.rows.map(row => row.name);
      console.log('✅ Got performance types:', performanceTypes.length);
    } catch (error) {
      console.log('⚠️ Performance types query failed:', error.message);
      performanceTypes = [];
    }
    
    // Get qualifiers - using the same logic as /qualifications endpoint
    let qualifiers = [];
    try {
      const qualifiersQuery = `
        SELECT DISTINCT qualifier 
        FROM __person 
        WHERE qualifier IS NOT NULL 
          AND qualifier != '' 
          AND qualifier != 'Unknown'
          AND LENGTH(TRIM(qualifier)) > 2
        ORDER BY qualifier
      `;
      const qualifiersResult = await pool.query(qualifiersQuery);
      qualifiers = qualifiersResult.rows.map(row => row.qualifier);
      console.log('✅ Got qualifiers:', qualifiers.length);
    } catch (error) {
      console.log('⚠️ Qualifiers query failed:', error.message);
      qualifiers = [];
    }
    
    res.json({
      success: true,
      data: {
        professions,
        countries,
        performanceTypes,
        qualifiers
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
    
    // Get countries from multiple sources: __country table, __person nationality, and approved vocabulary requests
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
      SELECT DISTINCT requested_value as nationality
      FROM vocabulary_requests
      WHERE entity_type = 'person' 
        AND request_type = 'country'
        AND status = 'approved'
        AND requested_value IS NOT NULL
        AND requested_value != ''
      ORDER BY nationality
    `;
    const result = await pool.query(countriesQuery);
    const countries = result.rows.map(row => row.nationality);
    
    console.log('✅ Countries loaded from DB:', countries.length, 'items');
    
    res.json(countries);
  } catch (error) {
    console.error('❌ Error getting countries:', error);
    // Fallback - return empty array, let frontend handle it
    res.status(500).json([]);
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

// ===== BIBLIOGRAPHY ROUTES =====

// Ensure bibliography table exists
const ensureBibliographyTableExists = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS __production_bibliography (
        id SERIAL PRIMARY KEY,
        production_id INTEGER NOT NULL REFERENCES __production(id) ON DELETE CASCADE,
        article_title VARCHAR(500),
        publication_title VARCHAR(500),
        author VARCHAR(255),
        publication_year INTEGER,
        publication_date DATE,
        url TEXT,
        notes TEXT,
        rank INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    // Create index for faster lookups
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_production_bibliography_production_id 
      ON __production_bibliography(production_id)
    `);
    
    console.log('✅ __production_bibliography table ensured');
  } catch (error) {
    console.error('❌ Error creating bibliography table:', error.message);
  }
};

// Call once at startup
ensureBibliographyTableExists();

// GET /productions/:id/bibliography - Get bibliography entries for a production
router.get('/productions/:id/bibliography', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      SELECT *
      FROM __production_bibliography
      WHERE production_id = $1
      ORDER BY rank ASC, publication_year DESC, id DESC
    `, [id]);

    console.log(`✅ Found ${result.rows.length} bibliography entries for production ${id}`);
    
    res.json({
      success: true,
      bibliography: result.rows
    });
  } catch (error) {
    console.error('❌ Error getting bibliography:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to get bibliography' 
    });
  }
});

// POST /productions/:id/bibliography - Add bibliography entry
router.post('/productions/:id/bibliography', authenticateToken, requireeditor, async (req, res) => {
  try {
    const { id } = req.params;
    const { article_title, publication_title, author, publication_year, publication_date, url, notes, rank } = req.body;

    const result = await pool.query(`
      INSERT INTO __production_bibliography 
        (production_id, article_title, publication_title, author, publication_year, publication_date, url, notes, rank)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `, [id, article_title, publication_title, author, publication_year, publication_date, url, notes, rank || 1]);

    console.log(`✅ Added bibliography entry for production ${id}`);
    
    res.json({
      success: true,
      bibliography: result.rows[0]
    });
  } catch (error) {
    console.error('❌ Error adding bibliography:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to add bibliography entry' 
    });
  }
});

// PUT /bibliography/:id - Update bibliography entry
router.put('/bibliography/:id', authenticateToken, requireeditor, async (req, res) => {
  try {
    const { id } = req.params;
    const { article_title, publication_title, author, publication_year, publication_date, url, notes, rank } = req.body;

    const result = await pool.query(`
      UPDATE __production_bibliography
      SET 
        article_title = COALESCE($1, article_title),
        publication_title = COALESCE($2, publication_title),
        author = COALESCE($3, author),
        publication_year = COALESCE($4, publication_year),
        publication_date = COALESCE($5, publication_date),
        url = COALESCE($6, url),
        notes = COALESCE($7, notes),
        rank = COALESCE($8, rank),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $9
      RETURNING *
    `, [article_title, publication_title, author, publication_year, publication_date, url, notes, rank, id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Bibliography entry not found'
      });
    }

    console.log(`✅ Updated bibliography entry ${id}`);
    
    res.json({
      success: true,
      bibliography: result.rows[0]
    });
  } catch (error) {
    console.error('❌ Error updating bibliography:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to update bibliography entry' 
    });
  }
});

// DELETE /bibliography/:id - Delete bibliography entry
router.delete('/bibliography/:id', authenticateToken, requireeditor, async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(`
      DELETE FROM __production_bibliography
      WHERE id = $1
      RETURNING *
    `, [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Bibliography entry not found'
      });
    }

    console.log(`✅ Deleted bibliography entry ${id}`);
    
    res.json({
      success: true,
      message: 'Bibliography entry deleted'
    });
  } catch (error) {
    console.error('❌ Error deleting bibliography:', error);
    res.status(500).json({ 
      success: false,
      error: 'Failed to delete bibliography entry' 
    });
  }
});

// ============= ASSOCIATION ENDPOINTS =============

// DEBUG: Test endpoint to check postgis data directly
router.get('/test-postgis/:productionId', async (req, res) => {
  try {
    const { productionId } = req.params;
    console.log('🔍 DEBUG: Testing data for production:', productionId);
    
    const results = {};
    
    // Test 0: Check current database
    try {
      const r0 = await pool.query('SELECT current_database() as db');
      results.current_database = r0.rows[0].db;
    } catch (e) {
      results.db_error = e.message;
    }
    
    // Test: Check production in public schema
    try {
      const rProd = await pool.query('SELECT id, name_ro, title, title_ro FROM public.__production WHERE id = $1', [productionId]);
      results.production_in_public = rProd.rows.length > 0 ? rProd.rows[0] : 'NOT FOUND';
    } catch (e) {
      results.production_public_error = e.message;
    }
    
    // Test: Check production in postgis schema
    try {
      const rProdPost = await pool.query('SELECT id, name_ro, title, title_ro FROM postgis.__production WHERE id = $1', [productionId]);
      results.production_in_postgis = rProdPost.rows.length > 0 ? rProdPost.rows[0] : 'NOT FOUND';
    } catch (e) {
      results.production_postgis_error = e.message;
    }
    
    // Test: Count performances in PUBLIC schema
    try {
      const r1 = await pool.query('SELECT COUNT(*) as cnt FROM public.__performance WHERE production_id = $1', [productionId]);
      results.performance_count_public = r1.rows[0].cnt;
    } catch (e) {
      results.performance_public_error = e.message;
    }
    
    // Test: Get actual performance data from PUBLIC
    try {
      const r3 = await pool.query(`
        SELECT pf.id, pf.performer_id, p.first_name, p.last_name, pt.name as type_name
        FROM public.__performance pf
        LEFT JOIN public.__person p ON pf.performer_id = p.id
        LEFT JOIN public.__performance_type pt ON pf.type_id = pt.id
        WHERE pf.production_id = $1
        LIMIT 10
      `, [productionId]);
      results.performance_data_public = r3.rows;
    } catch (e) {
      results.performance_data_public_error = e.message;
    }
    
    // Test: Count cast in PUBLIC schema
    try {
      const r2 = await pool.query('SELECT COUNT(*) as cnt FROM public.__cast WHERE production_id = $1', [productionId]);
      results.cast_count_public = r2.rows[0].cnt;
    } catch (e) {
      results.cast_public_error = e.message;
    }
    
    // Test: Get actual cast data from PUBLIC
    try {
      const r4 = await pool.query(`
        SELECT c.id, c.performer_id, c.character, p.first_name, p.last_name
        FROM public.__cast c
        LEFT JOIN public.__person p ON c.performer_id = p.id
        WHERE c.production_id = $1
        LIMIT 10
      `, [productionId]);
      results.cast_data_public = r4.rows;
    } catch (e) {
      results.cast_data_public_error = e.message;
    }
    
    // Test: Count performances in POSTGIS schema
    try {
      const r1p = await pool.query('SELECT COUNT(*) as cnt FROM postgis.__performance WHERE production_id = $1', [productionId]);
      results.performance_count_postgis = r1p.rows[0].cnt;
    } catch (e) {
      results.performance_postgis_error = e.message;
    }
    
    // Test: Get actual performance data from POSTGIS
    try {
      const r3p = await pool.query(`
        SELECT pf.id, pf.performer_id, p.first_name, p.last_name, pt.name as type_name
        FROM postgis.__performance pf
        LEFT JOIN postgis.__person p ON pf.performer_id = p.id
        LEFT JOIN postgis.__performance_type pt ON pf.type_id = pt.id
        WHERE pf.production_id = $1
        LIMIT 10
      `, [productionId]);
      results.performance_data_postgis = r3p.rows;
    } catch (e) {
      results.performance_data_postgis_error = e.message;
    }
    
    // Test: Count cast in POSTGIS schema
    try {
      const r2p = await pool.query('SELECT COUNT(*) as cnt FROM postgis.__cast WHERE production_id = $1', [productionId]);
      results.cast_count_postgis = r2p.rows[0].cnt;
    } catch (e) {
      results.cast_postgis_error = e.message;
    }
    
    // Test: Get actual cast data from POSTGIS
    try {
      const r4p = await pool.query(`
        SELECT c.id, c.performer_id, c.character, p.first_name, p.last_name
        FROM postgis.__cast c
        LEFT JOIN postgis.__person p ON c.performer_id = p.id
        WHERE c.production_id = $1
        LIMIT 10
      `, [productionId]);
      results.cast_data_postgis = r4p.rows;
    } catch (e) {
      results.cast_data_postgis_error = e.message;
    }
    
    console.log('🔍 DEBUG results:', JSON.stringify(results, null, 2));
    res.json({ success: true, debug: results });
  } catch (error) {
    console.error('DEBUG error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /productions/:id/persons - Get persons associated with a production
// Returns BOTH creative team (performances) AND cast (actors with roles)
// IMPORTANT: Searches in BOTH public schema AND postgis schema (for legacy data)
router.get('/productions/:id/persons', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('🎭 Fetching persons for production:', id);
    
    // Helper function to build the persons query for a specific schema
    // Note: postgis schema doesn't have __organization table, so we skip that part
    const buildPersonsQuery = (schema = 'public', includeOrgs = true) => {
      const performancePersonsCTE = `
      performance_persons AS (
        SELECT 
          p.id,
          p.first_name,
          p.last_name,
          p.qualifier,
          pt.name as performance_type,
          pt."rank" as type_rank,
          pf."rank" as performer_rank,
          NULL::text as character_role,
          'performance' as source_type,
          NULL::text as organization_name,
          pt.id as performance_type_id
        FROM ${schema}.__performance pf
        INNER JOIN ${schema}.__person p ON pf.performer_id = p.id
        LEFT JOIN ${schema}.__performance_type pt ON pf.type_id = pt.id
        WHERE pf.production_id = $1 
          AND pf.performer_id IS NOT NULL 
          AND p.id IS NOT NULL
      )`;
      
      const performanceOrgsCTE = includeOrgs ? `,
      performance_orgs AS (
        SELECT 
          o.id * -1 as id,
          o.name as first_name,
          '' as last_name,
          o.type as qualifier,
          pt.name as performance_type,
          pt."rank" as type_rank,
          pf."rank" as performer_rank,
          NULL::text as character_role,
          'organization' as source_type,
          o.name as organization_name,
          pt.id as performance_type_id
        FROM ${schema}.__performance pf
        INNER JOIN ${schema}.__organization o ON pf.organization_id = o.id
        LEFT JOIN ${schema}.__performance_type pt ON pf.type_id = pt.id
        WHERE pf.production_id = $1 
          AND pf.organization_id IS NOT NULL
      )` : '';
      
      const castPersonsCTE = `,
      cast_persons AS (
        SELECT 
          p.id,
          p.first_name,
          p.last_name,
          p.qualifier,
          'Actor' as performance_type,
          999 as type_rank,
          COALESCE(c."rank", c.id) as performer_rank,
          c.character as character_role,
          'cast' as source_type,
          NULL::text as organization_name,
          NULL::integer as performance_type_id
        FROM ${schema}.__cast c
        INNER JOIN ${schema}.__person p ON c.performer_id = p.id
        WHERE c.production_id = $1 
          AND c.performer_id IS NOT NULL 
          AND p.id IS NOT NULL
      )`;
      
      const unionParts = includeOrgs 
        ? 'SELECT * FROM performance_persons UNION ALL SELECT * FROM performance_orgs UNION ALL SELECT * FROM cast_persons'
        : 'SELECT * FROM performance_persons UNION ALL SELECT * FROM cast_persons';
      
      return `
      WITH ${performancePersonsCTE}${performanceOrgsCTE}${castPersonsCTE}
      
      SELECT 
        id,
        first_name,
        last_name,
        qualifier,
        performance_type as role,
        character_role as cast_role,
        qualifier as profession,
        source_type,
        organization_name,
        type_rank,
        performer_rank
      FROM (
        ${unionParts}
      ) AS combined
      WHERE id IS NOT NULL
      ORDER BY 
        type_rank ASC NULLS LAST,
        performer_rank ASC NULLS LAST,
        source_type ASC,
        last_name ASC NULLS LAST, 
        first_name ASC NULLS LAST
    `;
    };
    
    // STEP 1: Try PUBLIC schema FIRST (where most data should be)
    let result = { rows: [] };
    try {
      result = await pool.query(buildPersonsQuery('public', true), [id]);
      console.log('📊 Public schema result:', result.rows.length, 'persons found');
    } catch (publicError) {
      console.log('⚠️ Public schema query failed:', publicError.message);
    }
      // STEP 2: If no results in public, try postgis schema in CURRENT database
    if (result.rows.length === 0) {
      console.log('🔄 No data in public schema, trying REDACTED_v2.postgis schema...');
      try {
        result = await pool.query(buildPersonsQuery('postgis', false), [id]);
        console.log('📊 Postgis schema (current DB) result:', result.rows.length, 'persons found');
      } catch (postgisError) {
        console.log('⚠️ Postgis schema query failed:', postgisError.message);
      }
    }
    
    // STEP 3: If STILL no results, try OLD database 'REDACTED' (star.cimec.ro legacy)
    if (result.rows.length === 0) {
      console.log('🔄 No data in REDACTED_v2, trying OLD database (REDACTED)...');
      try {
        const { getProductionPool } = require('../config/database');
        const oldPool = getProductionPool();
        
        if (oldPool) {
          console.log('📊 Querying OLD database postgis schema...');
          result = await oldPool.query(buildPersonsQuery('postgis', false), [id]);
          console.log('📊 OLD database result:', result.rows.length, 'persons found');
        } else {
          console.log('⚠️ OLD database pool not available');
        }
      } catch (oldDbError) {
        console.log('⚠️ OLD database query failed:', oldDbError.message);
      }
    }
    
    console.log('✅ Final persons result for production', id, ':', result.rows.length, 'persons found');
    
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
// Returns unique persons who worked at this institution, grouped by their primary profession
router.get('/institutions/:id/persons', async (req, res) => {
  try {
    const { id } = req.params;
    console.log('🏛️👥 Getting persons for institution:', id);

    // Query to get unique persons with their professions
    // Uses __person.qualifier or profession as primary role indicator
    const query = `
      WITH institution_persons AS (
        SELECT DISTINCT ON (p.id)
          p.id,
          p.first_name,
          p.last_name,
          p.biography,
          p.biography_en,
          p.birth_year,
          p.death_year,
          p.image_url,
          p.qualifier,
          p.profession,
          p.country_id,
          p.other_names,
          p.sex,
          p.nationality,
          p.dates,
          p.birth_place,
          p.death_place,
          p.education,
          p.awards,
          p.achievements,
          p.career_highlights,
          p.wikipedia_url,
          p.imdb_url,
          p.cinemagia_url,
          CONCAT(p.first_name, ' ', p.last_name) as full_name,
          -- Use qualifier or profession as the primary role
          COALESCE(NULLIF(p.qualifier, ''), NULLIF(p.profession, ''), 'Colaborator') as role,
          -- Count productions for this person at this institution
          (
            SELECT COUNT(DISTINCT prod2.id) 
            FROM __cast c2 
            JOIN __production prod2 ON c2.production_id = prod2.id 
            WHERE c2.performer_id = p.id AND prod2.institution_id = $1
          ) as productions_count
        FROM __person p
        JOIN __cast c ON p.id = c.performer_id
        JOIN __production prod ON c.production_id = prod.id
        WHERE prod.institution_id = $1
        ORDER BY p.id
      )
      SELECT 
        *,
        role as role_description,
        role as primary_role
      FROM institution_persons
      ORDER BY 
        -- Prioritize by role importance
        CASE 
          WHEN role ILIKE '%regizor%' OR role ILIKE '%director%' THEN 1
          WHEN role ILIKE '%dramaturg%' OR role ILIKE '%autor%' THEN 2
          WHEN role ILIKE '%scenograf%' THEN 3
          WHEN role ILIKE '%coregraf%' THEN 4
          WHEN role ILIKE '%actor%' OR role ILIKE '%actriță%' THEN 5
          WHEN role ILIKE '%interpret%' THEN 6
          ELSE 7
        END,
        productions_count DESC,
        last_name, first_name
    `;

    const result = await pool.query(query, [id]);
    
    console.log(`✅ Found ${result.rows.length} unique persons for institution ${id}`);
    if (result.rows.length > 0) {
      console.log('🔍 Sample persons:', result.rows.slice(0, 3).map(p => ({
        name: `${p.first_name} ${p.last_name}`,
        role: p.role,
        productions_count: p.productions_count
      })));
    }
    
    res.json({
      success: true,
      persons: result.rows,
      total: result.rows.length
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
      UNION ALL      (        SELECT 
          'production' as type,
          id,
          title,
          COALESCE(SUBSTRING(description, 1, 200), 'Producție teatrală') as description,
          image_url,
          premiere_date::text as date_info,
          'production' as entity_type,
          COALESCE(
            updated_at, 
            CASE 
              WHEN premiere_date ~ '^\\d{4}-\\d{2}-\\d{2}$' 
              THEN premiere_date::timestamp 
              ELSE NULL 
            END,
            NOW()
          ) as sort_date
        FROM __production 
        WHERE title IS NOT NULL
        ORDER BY COALESCE(
          updated_at, 
          CASE 
            WHEN premiere_date ~ '^\\d{4}-\\d{2}-\\d{2}$' 
            THEN premiere_date::timestamp 
            ELSE NULL 
          END,
          NOW()
        ) DESC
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

// ============= ORGANIZATIONS CRUD ENDPOINTS =============
// FIX #10: Support for companies/organizations in production credits

// GET /organizations - List all organizations with pagination and search
router.get('/organizations', async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 100, 
      search = '',
      type = '',
      sort = 'name',
      order = 'asc'
    } = req.query;

    const offset = (page - 1) * limit;
    let query = 'SELECT * FROM __organization WHERE 1=1';
    const params = [];
    let paramIndex = 1;

    // Search filter
    if (search) {
      query += ` AND (name ILIKE $${paramIndex} OR name_en ILIKE $${paramIndex})`;
      params.push(`%${search}%`);
      paramIndex++;
    }

    // Type filter
    if (type) {
      query += ` AND type ILIKE $${paramIndex}`;
      params.push(`%${type}%`);
      paramIndex++;
    }

    // Sorting
    const validSorts = ['name', 'type', 'founded_year', 'id'];
    const sortColumn = validSorts.includes(sort) ? sort : 'name';
    const sortOrder = order.toLowerCase() === 'desc' ? 'DESC' : 'ASC';
    query += ` ORDER BY ${sortColumn} ${sortOrder}`;

    // Pagination
    query += ` LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
    params.push(limit, offset);

    const result = await pool.query(query, params);

    // Count total
    let countQuery = 'SELECT COUNT(*) FROM __organization WHERE 1=1';
    const countParams = [];
    let countParamIndex = 1;

    if (search) {
      countQuery += ` AND (name ILIKE $${countParamIndex} OR name_en ILIKE $${countParamIndex})`;
      countParams.push(`%${search}%`);
      countParamIndex++;
    }

    if (type) {
      countQuery += ` AND type ILIKE $${countParamIndex}`;
      countParams.push(`%${type}%`);
      countParamIndex++;
    }

    const countResult = await pool.query(countQuery, countParams);
    const total = parseInt(countResult.rows[0].count);

    console.log(`✅ Retrieved ${result.rows.length} organizations (page ${page})`);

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
    console.error('❌ Error fetching organizations:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch organizations' });
  }
});

// GET /organizations/:id - Get single organization
router.get('/organizations/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('SELECT * FROM __organization WHERE id = $1', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Organization not found' });
    }

    console.log(`✅ Retrieved organization: ${result.rows[0].name}`);
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('❌ Error fetching organization:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch organization' });
  }
});

// POST /organizations - Create new organization
router.post('/organizations', authenticateToken, requireeditor, async (req, res) => {
  try {
    const { name, name_en, type, country, city, founded_year, website, description, notes } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, error: 'Organization name is required' });
    }

    const query = `
      INSERT INTO __organization (name, name_en, type, country, city, founded_year, website, description, notes)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `;

    const result = await pool.query(query, [
      name, name_en, type, country, city, founded_year, website, description, notes
    ]);

    console.log(`✅ Created organization: ${result.rows[0].name}`);
    res.status(201).json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('❌ Error creating organization:', error);
    res.status(500).json({ success: false, error: 'Failed to create organization' });
  }
});

// PUT /organizations/:id - Update organization
router.put('/organizations/:id', authenticateToken, requireeditor, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, name_en, type, country, city, founded_year, website, description, notes } = req.body;

    const query = `
      UPDATE __organization 
      SET name = $1, name_en = $2, type = $3, country = $4, city = $5, 
          founded_year = $6, website = $7, description = $8, notes = $9,
          updated_at = CURRENT_TIMESTAMP
      WHERE id = $10
      RETURNING *
    `;

    const result = await pool.query(query, [
      name, name_en, type, country, city, founded_year, website, description, notes, id
    ]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Organization not found' });
    }

    console.log(`✅ Updated organization: ${result.rows[0].name}`);
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('❌ Error updating organization:', error);
    res.status(500).json({ success: false, error: 'Failed to update organization' });
  }
});

// DELETE /organizations/:id - Delete organization
router.delete('/organizations/:id', authenticateToken, requireeditor, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if organization is used in any performances
    const checkQuery = 'SELECT COUNT(*) FROM __performance WHERE organization_id = $1';
    const checkResult = await pool.query(checkQuery, [id]);
    const usageCount = parseInt(checkResult.rows[0].count);

    if (usageCount > 0) {
      return res.status(400).json({
        success: false,
        error: `Cannot delete organization. It is used in ${usageCount} production credits.`
      });
    }

    const result = await pool.query('DELETE FROM __organization WHERE id = $1 RETURNING *', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Organization not found' });
    }

    console.log(`✅ Deleted organization: ${result.rows[0].name}`);
    res.json({ success: true, data: result.rows[0] });
  } catch (error) {
    console.error('❌ Error deleting organization:', error);
    res.status(500).json({ success: false, error: 'Failed to delete organization' });
  }
});

// GET /organizations/types - Get distinct organization types
router.get('/organizations/types', async (req, res) => {
  try {
    const query = `
      SELECT DISTINCT type 
      FROM __organization 
      WHERE type IS NOT NULL AND type != ''
      ORDER BY type
    `;
    const result = await pool.query(query);

    console.log(`✅ Retrieved ${result.rows.length} organization types`);
    res.json({ success: true, data: result.rows.map(r => r.type) });
  } catch (error) {
    console.error('❌ Error fetching organization types:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch organization types' });
  }
});

module.exports = router;
