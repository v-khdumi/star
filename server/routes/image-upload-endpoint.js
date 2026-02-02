// Image Upload Endpoint to be inserted in general.js
// Insert this BEFORE the "PUBLIC ABOUT US PAGE" section

// Required dependencies
const express = require('express');
const router = express.Router();
const multer = require('multer');
const sharp = require('sharp');
const pool = require('../config/database'); // Adjust path to your database connection
const { authenticateToken, requireeditor } = require('../middleware/auth'); // Adjust path to your auth middleware

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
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
    }
    
    // Get max rank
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

module.exports = router;
