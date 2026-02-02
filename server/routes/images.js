/**
 * Image Upload Routes - Complete Implementation
 * Handles multiple image uploads with proper integration
 */

const express = require('express');
const router = express.Router();
const multer = require('multer');
const sharp = require('sharp');
const pool = require('../config/database');
const { authenticateToken, requireeditor } = require('../middleware/auth');

// Configure multer for memory storage with multiple files
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB per file
    files: 10 // Max 10 files at once
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

/**
 * POST /api/images/upload/:entityType/:entityId
 * Upload multiple images to entity gallery
 */
router.post('/images/upload/:entityType/:entityId', 
  authenticateToken, 
  requireeditor, 
  upload.array('images', 10), // Accept multiple files with field name 'images'
  async (req, res) => {
    const { entityType, entityId } = req.params;
    const files = req.files;
    
    console.log('🖼️ Image upload request:', { 
      entityType, 
      entityId, 
      filesCount: files?.length || 0,
      user: req.user?.email
    });
    
    try {
      // Validate input
      if (!files || files.length === 0) {
        return res.status(400).json({ 
          success: false, 
          error: 'No image files provided' 
        });
      }
      
      // Validate entity type
      const validEntityTypes = ['production', 'person', 'work', 'institution'];
      if (!validEntityTypes.includes(entityType)) {
        return res.status(400).json({ 
          success: false, 
          error: `Invalid entity type: ${entityType}` 
        });
      }
      
      // Check if entity table exists
      const tableName = `__${entityType}_image`;
      const entityIdColumn = `${entityType}_id`;
      
      const tableCheck = await pool.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_name = $1
        )
      `, [tableName]);
      
      if (!tableCheck.rows[0].exists) {
        console.error(`❌ Table ${tableName} does not exist`);
        return res.status(500).json({ 
          success: false, 
          error: `Gallery table for ${entityType} does not exist. Please create it first.` 
        });
      }
      
      // Get current max rank for this entity
      const rankResult = await pool.query(`
        SELECT COALESCE(MAX(rank), 0) as max_rank 
        FROM ${tableName} 
        WHERE ${entityIdColumn} = $1
      `, [entityId]);
      
      let nextRank = rankResult.rows[0].max_rank + 1;
      
      const uploadedFiles = [];
      const errors = [];
      
      // Process each file
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        try {
          console.log(`📤 Processing file ${i + 1}/${files.length}:`, {
            originalName: file.originalname,
            size: file.size,
            mimeType: file.mimetype
          });
            // Process image with sharp
          let processedImage = file.buffer;
          let metadata;
          
          try {
            metadata = await sharp(file.buffer).metadata();
            
            console.log(`  Original dimensions: ${metadata.width}x${metadata.height}`);
            
            // Resize if too large and optimize
            if (metadata.width > 2000 || metadata.height > 2000) {
              processedImage = await sharp(file.buffer)
                .resize(2000, 2000, { 
                  fit: 'inside', 
                  withoutEnlargement: true 
                })
                .jpeg({ quality: 90 })
                .toBuffer();
              
              console.log(`  Resized to max 2000x2000`);            } else {
              processedImage = await sharp(file.buffer)
                .jpeg({ quality: 90 })
                .toBuffer();
            }
            
            console.log(`  Processed size: ${processedImage.length} bytes`);
            
          } catch (sharpError) {
            console.warn(`  ⚠️ Sharp processing failed, using original:`, sharpError.message);
            processedImage = file.buffer;
            metadata = { width: 0, height: 0 };
          }
            // Generate unique filename (MD5-style hash like existing images)
          const crypto = require('crypto');
          const timestamp = Date.now();
          const randomSuffix = Math.random().toString(36).substring(7);
          
          // Create a hash similar to existing image_ids (32 char hex string)
          const hashInput = `${entityType}_${entityId}_${file.originalname}_${timestamp}_${randomSuffix}`;
          const fileId = crypto.createHash('md5').update(hashInput).digest('hex');
          
          const filename = `${fileId}.jpg`;
            // Save image to disk in uploads directory
          const fs = require('fs');
          const path = require('path');
          // Use path relative to server directory (works in both local and Docker)
          // __dirname is /app/routes, so we go up one level to /app, then into uploads/images
          const uploadsDir = path.join(__dirname, '../uploads/images');
          
          // Create directory if it doesn't exist
          if (!fs.existsSync(uploadsDir)) {
            fs.mkdirSync(uploadsDir, { recursive: true });
          }
          const filePath = path.join(uploadsDir, filename);
          fs.writeFileSync(filePath, processedImage);
          
          console.log(`  ✅ Saved image to disk: ${filename}`);
          
          // Create title from original filename
          const imageTitle = file.originalname.replace(/\.[^/.]+$/, '');
          
          // Insert into entity image table
          await pool.query(`
            INSERT INTO ${tableName} (
              ${entityIdColumn}, 
              image_id, 
              title, 
              rank
            ) VALUES (
              $1, $2, $3, $4
            )
          `, [entityId, fileId, imageTitle, nextRank]);
          
          console.log(`  ✅ Linked to ${tableName} with rank ${nextRank}`);
            uploadedFiles.push({
            id: fileId,
            filename: filename,
            url: `/uploads/images/${fileId}.jpg`,
            image_url: `/uploads/images/${fileId}.jpg`,
            title: imageTitle,
            size: processedImage.length,
            width: metadata.width,
            height: metadata.height
          });
          
          nextRank++;
          
        } catch (fileError) {
          console.error(`  ❌ Error processing file ${file.originalname}:`, fileError);
          errors.push({
            filename: file.originalname,
            error: fileError.message
          });
        }
      }
      
      // Return response
      if (uploadedFiles.length > 0) {
        console.log(`✅ Successfully uploaded ${uploadedFiles.length} files`);
        
        res.json({
          success: true,
          files: uploadedFiles,
          file: uploadedFiles[0], // For backward compatibility
          count: uploadedFiles.length,
          errors: errors.length > 0 ? errors : undefined,
          message: `${uploadedFiles.length} ${uploadedFiles.length === 1 ? 'imagine încărcată' : 'imagini încărcate'} cu succes${errors.length > 0 ? ` (${errors.length} erori)` : ''}`
        });
      } else {
        console.error('❌ No files were uploaded successfully');
        res.status(500).json({
          success: false,
          error: 'Failed to upload any images',
          errors: errors
        });
      }
      
    } catch (error) {
      console.error('❌ Upload error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to upload images',
        details: error.message
      });
    }
  }
);

/**
 * DELETE /api/images/gallery/:imageId
 * Delete image from gallery
 */
router.delete('/images/gallery/:imageId',
  authenticateToken,
  requireeditor,
  async (req, res) => {
    const { imageId } = req.params;
    
    console.log('🗑️ Delete image request:', { imageId, user: req.user?.email });
    
    try {
      // Find which table contains this image
      const tables = ['production', 'person', 'work', 'institution'];
      let deletedFrom = null;
      
      for (const entityType of tables) {
        const tableName = `__${entityType}_image`;
        
        // Check if record exists
        const checkResult = await pool.query(`
          SELECT id FROM ${tableName} WHERE image_id = $1
        `, [imageId]);
        
        if (checkResult.rows.length > 0) {
          // Delete from entity_image table
          await pool.query(`
            DELETE FROM ${tableName} WHERE image_id = $1
          `, [imageId]);
          
          deletedFrom = tableName;
          console.log(`  ✅ Deleted from ${tableName}`);
          break;
        }
      }
      
      if (!deletedFrom) {
        return res.status(404).json({
          success: false,
          error: 'Image not found in any gallery'
        });
      }
      
      // Optionally delete from directus_files
      // (commented out to keep file for potential reuse)
      /*
      await pool.query(`
        DELETE FROM directus_files WHERE id = $1
      `, [imageId]);
      console.log(`  ✅ Deleted from directus_files`);
      */
      
      res.json({
        success: true,
        message: 'Image deleted successfully'
      });
      
    } catch (error) {
      console.error('❌ Delete error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to delete image',
        details: error.message
      });
    }
  }
);

/**
 * GET /api/images/:imageId
 * Serve image file by ID
 * Checks multiple locations:
 * 1. External images path (production: /var/www/fotoNew) - for production images
 * 2. Uploads directory (uploads/images) - for new uploads
 */
router.get('/images/:imageId', async (req, res) => {
  const { imageId } = req.params;
  
  try {
    const fs = require('fs');
    const path = require('path');
    
    // Get external images path from environment (production: /var/www/fotoNew)
    const externalImagesPath = process.env.EXTERNAL_IMAGES_PATH;
    
    // Define possible file locations and extensions to check
    const possiblePaths = [];
    
    // 1. Check external images path first (production images organized by folders)
    if (externalImagesPath) {
      // Format: {hash}_original.jpg or {hash}_original.JPG
      possiblePaths.push(path.join(externalImagesPath, `${imageId}_original.jpg`));
      possiblePaths.push(path.join(externalImagesPath, `${imageId}_original.JPG`));
      // Also try direct filename
      possiblePaths.push(path.join(externalImagesPath, `${imageId}.jpg`));
      possiblePaths.push(path.join(externalImagesPath, `${imageId}.JPG`));
      // TIFF files (convert to jpg on-the-fly if needed)
      possiblePaths.push(path.join(externalImagesPath, `${imageId}.tif`));
      possiblePaths.push(path.join(externalImagesPath, `${imageId}.TIF`));
    }
      // 2. Check uploads directory (new uploads)
    const uploadsDir = path.join(__dirname, '../uploads/images');
    possiblePaths.push(path.join(uploadsDir, `${imageId}.jpg`));
    
    // Find the first existing file
    let foundPath = null;
    let isTiff = false;
    
    for (const testPath of possiblePaths) {
      if (fs.existsSync(testPath)) {
        foundPath = testPath;
        isTiff = testPath.toLowerCase().endsWith('.tif');
        break;
      }
    }
    
    if (foundPath) {
      // If TIFF, convert to JPEG on-the-fly using sharp
      if (isTiff) {
        try {
          const sharp = require('sharp');
          const jpegBuffer = await sharp(foundPath)
            .jpeg({ quality: 85 })
            .toBuffer();
          
          res.set('Content-Type', 'image/jpeg');
          res.set('Cache-Control', 'public, max-age=86400'); // Cache for 24 hours
          res.send(jpegBuffer);
          return;
        } catch (tiffError) {
          console.error(`❌ Error converting TIFF ${imageId}:`, tiffError.message);
          // Fall through to 404
        }
      } else {
        // Serve the image directly
        res.set('Cache-Control', 'public, max-age=86400'); // Cache for 24 hours
        res.sendFile(foundPath);
        return;
      }
    }
    
    // Image not found - return placeholder or 404
    console.warn(`⚠️ Image not found: ${imageId}`);
    console.warn(`  Checked paths: ${possiblePaths.join(', ')}`);
    res.status(404).json({
      success: false,
      error: 'Image not found',
      message: 'This image may be from the old system and needs to be migrated'
    });
    
  } catch (error) {
    console.error('❌ Error serving image:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to serve image'
    });
  }
});

/**
 * GET /api/images/:imageId/thumbnail
 * Serve thumbnail version of image (resized to max 300px)
 */
router.get('/images/:imageId/thumbnail', async (req, res) => {
  const { imageId } = req.params;
  const size = parseInt(req.query.size) || 300;
  
  try {
    const fs = require('fs');
    const path = require('path');
    
    // Get external images path from environment
    const externalImagesPath = process.env.EXTERNAL_IMAGES_PATH;
    
    // Define possible file locations
    const possiblePaths = [];
    
    if (externalImagesPath) {
      possiblePaths.push(path.join(externalImagesPath, `${imageId}_original.jpg`));
      possiblePaths.push(path.join(externalImagesPath, `${imageId}_original.JPG`));
      possiblePaths.push(path.join(externalImagesPath, `${imageId}.jpg`));
      possiblePaths.push(path.join(externalImagesPath, `${imageId}.JPG`));
      possiblePaths.push(path.join(externalImagesPath, `${imageId}.tif`));
      possiblePaths.push(path.join(externalImagesPath, `${imageId}.TIF`));
    }
      const uploadsDir = path.join(__dirname, '../uploads/images');
    possiblePaths.push(path.join(uploadsDir, `${imageId}.jpg`));
    
    // Find existing file
    let foundPath = null;
    for (const testPath of possiblePaths) {
      if (fs.existsSync(testPath)) {
        foundPath = testPath;
        break;
      }
    }
    
    if (foundPath) {
      // Generate thumbnail using sharp
      const thumbnailBuffer = await sharp(foundPath)
        .resize(size, size, { 
          fit: 'inside', 
          withoutEnlargement: true 
        })
        .jpeg({ quality: 80 })
        .toBuffer();
      
      res.set('Content-Type', 'image/jpeg');
      res.set('Cache-Control', 'public, max-age=604800'); // Cache for 7 days
      res.send(thumbnailBuffer);
      return;
    }
      res.status(404).json({
      success: false,
      error: 'Image not found'
    });
    
  } catch (error) {
    console.error('❌ Error generating thumbnail:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate thumbnail'
    });
  }
});

/**
 * PUT /api/images/gallery/:imageId/metadata
 * Update image title and description
 */
router.put('/images/gallery/:imageId/metadata',
  authenticateToken,
  requireeditor,
  async (req, res) => {
    const { imageId } = req.params;
    const { title, description } = req.body;
    
    console.log('✏️ Update image metadata request:', { 
      imageId, 
      title, 
      description,
      user: req.user?.email 
    });
    
    try {
      // Find which table contains this image and update it
      const tables = ['production', 'person', 'work', 'institution'];
      let updatedIn = null;
      let updatedRecord = null;
      
      for (const entityType of tables) {
        const tableName = `__${entityType}_image`;
        
        // Check if record exists
        const checkResult = await pool.query(`
          SELECT id, title, description FROM ${tableName} WHERE image_id = $1
        `, [imageId]);
        
        if (checkResult.rows.length > 0) {
          // Update the record
          const updateResult = await pool.query(`
            UPDATE ${tableName} 
            SET title = $1, description = $2
            WHERE image_id = $3
            RETURNING id, image_id, title, description
          `, [title || null, description || null, imageId]);
          
          updatedIn = tableName;
          updatedRecord = updateResult.rows[0];
          console.log(`  ✅ Updated in ${tableName}:`, updatedRecord);
          break;
        }
      }
      
      if (!updatedIn) {
        return res.status(404).json({
          success: false,
          error: 'Image not found in any gallery'
        });
      }
      
      res.json({
        success: true,
        message: 'Metadata updated successfully',
        image: updatedRecord
      });
      
    } catch (error) {
      console.error('❌ Update metadata error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update image metadata',
        details: error.message
      });
    }
  }
);

/**
 * PUT /api/videos/gallery/:videoId/metadata
 * Update video title and description
 */
router.put('/videos/gallery/:videoId/metadata',
  authenticateToken,
  requireeditor,
  async (req, res) => {
    const { videoId } = req.params;
    const { title, description } = req.body;
    
    console.log('✏️ Update video metadata request:', { 
      videoId, 
      title, 
      description,
      user: req.user?.email 
    });
    
    try {
      // Find which table contains this video and update it
      const tables = ['production', 'person', 'work', 'institution'];
      let updatedIn = null;
      let updatedRecord = null;
      
      for (const entityType of tables) {
        const tableName = `__${entityType}_video`;
        
        // Check if table exists first
        const tableCheck = await pool.query(`
          SELECT EXISTS (
            SELECT FROM information_schema.tables 
            WHERE table_name = $1
          )
        `, [tableName]);
        
        if (!tableCheck.rows[0].exists) {
          continue;
        }
        
        // Check if record exists
        const checkResult = await pool.query(`
          SELECT id, title, description FROM ${tableName} WHERE id = $1
        `, [videoId]);
        
        if (checkResult.rows.length > 0) {
          // Update the record
          const updateResult = await pool.query(`
            UPDATE ${tableName} 
            SET title = $1, description = $2
            WHERE id = $3
            RETURNING id, title, description
          `, [title || null, description || null, videoId]);
          
          updatedIn = tableName;
          updatedRecord = updateResult.rows[0];
          console.log(`  ✅ Updated video in ${tableName}:`, updatedRecord);
          break;
        }
      }
      
      if (!updatedIn) {
        return res.status(404).json({
          success: false,
          error: 'Video not found in any gallery'
        });
      }
      
      res.json({
        success: true,
        message: 'Video metadata updated successfully',
        video: updatedRecord
      });
      
    } catch (error) {
      console.error('❌ Update video metadata error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update video metadata',
        details: error.message
      });
    }
  }
);

module.exports = router;
