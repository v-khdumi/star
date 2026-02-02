/**
 * Video Upload Routes - Complete Implementation
 * Handles video URLs (YouTube, Vimeo, etc.) and direct video file uploads for entity galleries
 */

const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const pool = require('../config/database');
const { authenticateToken, requireeditor } = require('../middleware/auth');

// Configure multer for video file uploads
const videoStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadsDir = path.join(__dirname, '../../uploads/videos');
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const timestamp = Date.now();
    const randomSuffix = Math.random().toString(36).substring(7);
    const hashInput = `video_${timestamp}_${randomSuffix}_${file.originalname}`;
    const fileId = crypto.createHash('md5').update(hashInput).digest('hex');
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${fileId}${ext}`);
  }
});

const videoUpload = multer({
  storage: videoStorage,
  limits: {
    fileSize: 500 * 1024 * 1024 // 500MB max
  },
  fileFilter: (req, file, cb) => {
    const validTypes = [
      'video/mp4', 
      'video/webm', 
      'video/ogg', 
      'video/quicktime', 
      'video/x-msvideo',
      'video/mpeg',
      'video/x-ms-wmv'
    ];
    if (validTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Tip de fișier invalid. Tipuri acceptate: MP4, WebM, OGG, MOV, AVI'));
    }
  }
});

/**
 * Detect video platform from URL
 */
function detectPlatform(url) {
  if (!url) return 'unknown';
  
  const urlLower = url.toLowerCase();
  
  if (urlLower.includes('youtube.com') || urlLower.includes('youtu.be')) {
    return 'youtube';
  }
  if (urlLower.includes('vimeo.com')) {
    return 'vimeo';
  }
  if (urlLower.includes('dailymotion.com')) {
    return 'dailymotion';
  }
  if (urlLower.includes('facebook.com') || urlLower.includes('fb.watch')) {
    return 'facebook';
  }
  
  return 'other';
}

/**
 * Extract video ID from YouTube URL
 */
function extractYouTubeId(url) {
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
    /youtube\.com\/watch\?.*v=([^&\n?#]+)/
  ];
  
  for (const pattern of patterns) {
    const match = url.match(pattern);
    if (match && match[1]) {
      return match[1];
    }
  }
  
  return null;
}

/**
 * Extract video ID from Vimeo URL
 */
function extractVimeoId(url) {
  const match = url.match(/vimeo\.com\/(\d+)/);
  return match ? match[1] : null;
}

/**
 * GET /api/videos/debug/stats
 * Debug endpoint to check video statistics
 */
router.get('/videos/debug/stats', async (req, res) => {
  try {
    console.log('🔍 Video debug stats requested');
    
    // Check __production_video table
    const totalVideos = await pool.query('SELECT COUNT(*) as count FROM __production_video');
    const videosWithUrl = await pool.query('SELECT COUNT(*) as count FROM __production_video WHERE url IS NOT NULL AND url != \'\'');
    const videosWithVideoId = await pool.query('SELECT COUNT(*) as count FROM __production_video WHERE video_id IS NOT NULL AND video_id != \'\'');
    
    // Get sample of videos with URLs
    const sampleVideos = await pool.query(`
      SELECT production_id, url, video_id, platform, title 
      FROM __production_video 
      WHERE url IS NOT NULL AND url != '' 
      ORDER BY production_id 
      LIMIT 10
    `);
    
    // Get productions that have videos
    const productionsWithVideos = await pool.query(`
      SELECT DISTINCT production_id 
      FROM __production_video 
      WHERE url IS NOT NULL AND url != ''
      LIMIT 20
    `);
    
    res.json({
      success: true,
      stats: {
        totalVideos: parseInt(totalVideos.rows[0].count),
        videosWithUrl: parseInt(videosWithUrl.rows[0].count),
        videosWithVideoId: parseInt(videosWithVideoId.rows[0].count)
      },
      sampleVideos: sampleVideos.rows,
      productionsWithVideos: productionsWithVideos.rows.map(r => r.production_id)
    });
  } catch (error) {
    console.error('❌ Video debug stats error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Generate thumbnail URL based on platform
 */
function generateThumbnailUrl(url, platform) {
  switch (platform) {
    case 'youtube': {
      const videoId = extractYouTubeId(url);
      return videoId ? `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg` : null;
    }
    
    case 'vimeo': {
      const videoId = extractVimeoId(url);
      // Vimeo thumbnails require API call, we'll store null and let frontend handle it
      return videoId ? `https://vimeo.com/${videoId}` : null;
    }
    
    default:
      return null;
  }
}

/**
 * POST /api/videos/upload/:entityType/:entityId
 * Add video URL to entity gallery
 */
router.post('/videos/upload/:entityType/:entityId',
  authenticateToken,
  requireeditor,
  async (req, res) => {
    const { entityType, entityId } = req.params;
    const { videoUrl, title, description } = req.body;
    
    console.log('🎥 Video upload request:', {
      entityType,
      entityId,
      videoUrl,
      title,
      user: req.user?.email
    });
    
    try {
      // Validate input
      if (!videoUrl) {
        return res.status(400).json({
          success: false,
          error: 'Video URL is required'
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
      
      // Validate URL format
      try {
        new URL(videoUrl);
      } catch {
        return res.status(400).json({
          success: false,
          error: 'Invalid URL format'
        });
      }
      
      // Check if video table exists
      const tableName = `__${entityType}_video`;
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
          error: `Video table for ${entityType} does not exist. Please create it first.`
        });
      }
      
      // Detect platform and generate metadata
      const platform = detectPlatform(videoUrl);
      const thumbnailUrl = generateThumbnailUrl(videoUrl, platform);
      
      console.log(`  Platform detected: ${platform}`);
      console.log(`  Thumbnail URL: ${thumbnailUrl || 'N/A'}`);
      
      // Get current max rank for this entity
      const rankResult = await pool.query(`
        SELECT COALESCE(MAX(rank), 0) as max_rank 
        FROM ${tableName} 
        WHERE ${entityIdColumn} = $1
      `, [entityId]);
      
      const nextRank = rankResult.rows[0].max_rank + 1;
      
      // Insert video record
      const insertResult = await pool.query(`
        INSERT INTO ${tableName} (
          ${entityIdColumn},
          url,
          title,
          description,
          platform,
          thumbnail_url,
          rank,
          created_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, NOW()
        ) RETURNING *
      `, [
        entityId,
        videoUrl,
        title || 'Video',
        description || '',
        platform,
        thumbnailUrl,
        nextRank
      ]);
      
      const video = insertResult.rows[0];
      
      console.log(`✅ Video added with ID: ${video.id}`);
      
      res.json({
        success: true,
        video: {
          id: video.id,
          url: video.url,
          title: video.title,
          description: video.description,
          platform: video.platform,
          thumbnail_url: video.thumbnail_url,
          rank: video.rank
        },
        message: 'Video adăugat cu succes'
      });
        } catch (error) {
      console.error('❌ Video upload error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to add video',
        details: error.message
      });
    }
  }
);

/**
 * POST /api/videos/file/:entityType/:entityId
 * Upload video FILE to entity gallery (direct file upload)
 */
router.post('/videos/file/:entityType/:entityId',
  authenticateToken,
  requireeditor,
  videoUpload.single('video'),
  async (req, res) => {
    const { entityType, entityId } = req.params;
    const { title, description } = req.body;
    const file = req.file;
    
    console.log('🎥 Video file upload request:', {
      entityType,
      entityId,
      filename: file?.originalname,
      size: file?.size,
      user: req.user?.email
    });
    
    try {
      // Validate file
      if (!file) {
        return res.status(400).json({
          success: false,
          error: 'Nu a fost furnizat niciun fișier video'
        });
      }
      
      // Validate entity type
      const validEntityTypes = ['production', 'person', 'work', 'institution'];
      if (!validEntityTypes.includes(entityType)) {
        // Delete uploaded file
        fs.unlinkSync(file.path);
        return res.status(400).json({
          success: false,
          error: `Tip de entitate invalid: ${entityType}`
        });
      }
      
      // Check if video table exists
      const tableName = `__${entityType}_video`;
      const entityIdColumn = `${entityType}_id`;
      
      const tableCheck = await pool.query(`
        SELECT EXISTS (
          SELECT FROM information_schema.tables 
          WHERE table_name = $1
        )
      `, [tableName]);
      
      if (!tableCheck.rows[0].exists) {
        // Delete uploaded file
        fs.unlinkSync(file.path);
        console.error(`❌ Table ${tableName} does not exist`);
        return res.status(500).json({
          success: false,
          error: `Tabelul video pentru ${entityType} nu există.`
        });
      }
      
      // Generate the video URL (local path)
      const videoUrl = `/uploads/videos/${file.filename}`;
      const videoTitle = title || file.originalname.replace(/\.[^/.]+$/, '');
      
      // Get current max rank for this entity
      const rankResult = await pool.query(`
        SELECT COALESCE(MAX(rank), 0) as max_rank 
        FROM ${tableName} 
        WHERE ${entityIdColumn} = $1
      `, [entityId]);
      
      const nextRank = rankResult.rows[0].max_rank + 1;
      
      // Insert video record
      const insertResult = await pool.query(`
        INSERT INTO ${tableName} (
          ${entityIdColumn},
          url,
          title,
          description,
          platform,
          thumbnail_url,
          rank,
          created_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, NOW()
        ) RETURNING *
      `, [
        entityId,
        videoUrl,
        videoTitle,
        description || '',
        'local', // Platform is 'local' for uploaded files
        null, // No thumbnail for local files (could generate one with ffmpeg later)
        nextRank
      ]);
      
      const video = insertResult.rows[0];
      
      console.log(`✅ Video file uploaded with ID: ${video.id}, path: ${videoUrl}`);
      
      res.json({
        success: true,
        video: {
          id: video.id,
          url: video.url,
          title: video.title,
          description: video.description,
          platform: video.platform,
          thumbnail_url: video.thumbnail_url,
          rank: video.rank,
          filename: file.filename,
          originalName: file.originalname,
          size: file.size
        },
        message: 'Video încărcat cu succes'
      });
      
    } catch (error) {
      console.error('❌ Video file upload error:', error);
      // Try to delete the uploaded file on error
      if (file && file.path) {
        try {
          fs.unlinkSync(file.path);
        } catch (unlinkError) {
          console.error('Failed to delete uploaded file:', unlinkError);
        }
      }
      res.status(500).json({
        success: false,
        error: 'Eroare la încărcarea video-ului',
        details: error.message
      });
    }
  }
);

/**
 * PUT /api/videos/gallery/:videoId/metadata
 * Update video metadata (title, description)
 */
router.put('/videos/gallery/:videoId/metadata',
  authenticateToken,
  requireeditor,
  async (req, res) => {
    const { videoId } = req.params;
    const { title, description } = req.body;
    
    console.log('📝 Update video metadata request:', { videoId, title, description, user: req.user?.email });
    
    try {
      // Find which table contains this video
      const tables = ['production', 'person', 'work', 'institution'];
      let updatedIn = null;
      
      for (const entityType of tables) {
        const tableName = `__${entityType}_video`;
        
        // Check if record exists
        const checkResult = await pool.query(`
          SELECT id FROM ${tableName} WHERE id = $1
        `, [videoId]);
        
        if (checkResult.rows.length > 0) {
          // Update metadata
          await pool.query(`
            UPDATE ${tableName} 
            SET title = $1, description = $2
            WHERE id = $3
          `, [title, description, videoId]);
          
          updatedIn = tableName;
          console.log(`  ✅ Updated metadata in ${tableName}`);
          break;
        }
      }
      
      if (!updatedIn) {
        return res.status(404).json({
          success: false,
          error: 'Video not found'
        });
      }
      
      res.json({
        success: true,
        message: 'Video metadata updated successfully',
        updatedIn
      });
      
    } catch (error) {
      console.error('❌ Error updating video metadata:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to update video metadata',
        details: error.message
      });
    }
  }
);

/**
 * DELETE /api/videos/:videoId
 * Delete video from gallery
 */
router.delete('/videos/:videoId',
  authenticateToken,
  requireeditor,
  async (req, res) => {
    const { videoId } = req.params;
    
    console.log('🗑️ Delete video request:', { videoId, user: req.user?.email });
    
    try {
      // Find which table contains this video
      const tables = ['production', 'person', 'work', 'institution'];
      let deletedFrom = null;
      let videoUrl = null;
      
      for (const entityType of tables) {
        const tableName = `__${entityType}_video`;
        
        // Check if record exists and get its URL
        const checkResult = await pool.query(`
          SELECT id, url, platform FROM ${tableName} WHERE id = $1
        `, [videoId]);
        
        if (checkResult.rows.length > 0) {
          videoUrl = checkResult.rows[0].url;
          const platform = checkResult.rows[0].platform;
          
          // Delete from entity_video table
          await pool.query(`
            DELETE FROM ${tableName} WHERE id = $1
          `, [videoId]);
          
          deletedFrom = tableName;
          console.log(`  ✅ Deleted from ${tableName}`);
          
          // If it's a local video file, delete the file as well
          if (platform === 'local' && videoUrl && videoUrl.startsWith('/uploads/videos/')) {
            const filename = videoUrl.replace('/uploads/videos/', '');
            const filePath = path.join(__dirname, '../../uploads/videos', filename);
            
            if (fs.existsSync(filePath)) {
              try {
                fs.unlinkSync(filePath);
                console.log(`  ✅ Deleted file: ${filename}`);
              } catch (unlinkError) {
                console.error(`  ⚠️ Failed to delete file: ${unlinkError.message}`);
              }
            }
          }
          
          break;
        }
      }
      
      if (!deletedFrom) {
        return res.status(404).json({
          success: false,
          error: 'Video not found in any gallery'
        });
      }
      
      res.json({
        success: true,
        message: 'Video șters cu succes'
      });
      
    } catch (error) {
      console.error('❌ Delete video error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to delete video',
        details: error.message
      });
    }
  }
);

/**
 * GET /api/videos/:entityType/:entityId
 * Get all videos for an entity
 */
router.get('/videos/:entityType/:entityId',
  async (req, res) => {
    const { entityType, entityId } = req.params;
    
    try {
      const validEntityTypes = ['production', 'person', 'work', 'institution'];
      if (!validEntityTypes.includes(entityType)) {
        return res.status(400).json({
          success: false,
          error: `Invalid entity type: ${entityType}`
        });
      }
      
      const tableName = `__${entityType}_video`;
      const entityIdColumn = `${entityType}_id`;
      
      const result = await pool.query(`
        SELECT * FROM ${tableName}
        WHERE ${entityIdColumn} = $1
        ORDER BY rank ASC, created_at DESC
      `, [entityId]);
      
      res.json({
        success: true,
        videos: result.rows,
        count: result.rows.length
      });
      
    } catch (error) {
      console.error('❌ Get videos error:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to get videos',
        details: error.message
      });
    }
  }
);

module.exports = router;
