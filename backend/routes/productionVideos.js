const express = require('express');
const router = express.Router();
const ProductionVideo = require('../models/ProductionVideo');
const { protect, moderatorOrAdmin } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

// GET /api/production-videos - Get all production videos with filtering
router.get('/', async (req, res) => {
  try {
    const {
      limit = 50,
      offset = 0,
      video_type,
      featured_only,
      search,
      production_id
    } = req.query;

    const options = {
      limit: parseInt(limit),
      offset: parseInt(offset)
    };

    if (video_type) options.video_type = video_type;
    if (featured_only === 'true') options.featured_only = true;
    if (search) options.search = search;
    if (production_id) {
      // If production_id is specified, use findByProductionId method
      const videos = await ProductionVideo.findByProductionId(production_id, options);
      const total = await ProductionVideo.count({ production_id });
      
      return res.json({
        videos,
        pagination: {
          total,
          limit: options.limit,
          offset: options.offset,
          pages: Math.ceil(total / options.limit)
        }
      });
    }

    const videos = await ProductionVideo.findAll(options);
    const total = await ProductionVideo.count(options);

    res.json({
      videos,
      pagination: {
        total,
        limit: options.limit,
        offset: options.offset,
        pages: Math.ceil(total / options.limit)
      }
    });
  } catch (error) {
    console.error('Error fetching production videos:', error);
    res.status(500).json({
      message: 'Failed to fetch production videos',
      error: error.message
    });
  }
});

// GET /api/production-videos/:id - Get specific production video
router.get('/:id', async (req, res) => {
  try {
    const video = await ProductionVideo.findById(req.params.id);
    
    if (!video) {
      return res.status(404).json({ message: 'Production video not found' });
    }

    res.json(video);
  } catch (error) {
    console.error('Error fetching production video:', error);
    res.status(500).json({
      message: 'Failed to fetch production video',
      error: error.message
    });
  }
});

// GET /api/production-videos/production/:productionId - Get videos for specific production
router.get('/production/:productionId', async (req, res) => {
  try {
    const { limit = 50, offset = 0, featured_only } = req.query;
    
    const options = {
      limit: parseInt(limit),
      offset: parseInt(offset)
    };
    
    if (featured_only === 'true') {
      options.featured_only = true;
    }

    const videos = await ProductionVideo.findByProductionId(req.params.productionId, options);
    const total = await ProductionVideo.count({ production_id: req.params.productionId });

    res.json({
      videos,
      pagination: {
        total,
        limit: options.limit,
        offset: options.offset,
        pages: Math.ceil(total / options.limit)
      }
    });
  } catch (error) {
    console.error('Error fetching production videos:', error);
    res.status(500).json({
      message: 'Failed to fetch production videos',
      error: error.message
    });
  }
});

// POST /api/production-videos - Create new production video (requires admin/moderator auth)
router.post('/', protect, authorize(['admin', 'moderator']), async (req, res) => {
  try {
    const videoData = req.body;

    // Validate required fields
    if (!videoData.production_id || !videoData.video_url) {
      return res.status(400).json({
        message: 'Production ID and video URL are required'
      });
    }

    // Extract video information from URL if not provided
    if (!videoData.video_id && !videoData.video_type) {
      const videoInfo = ProductionVideo.extractVideoInfo(videoData.video_url);
      Object.assign(videoData, videoInfo);
    }

    const video = await ProductionVideo.create(videoData);

    res.status(201).json({
      message: 'Production video created successfully',
      video
    });
  } catch (error) {
    console.error('Error creating production video:', error);
    res.status(500).json({
      message: 'Failed to create production video',
      error: error.message
    });
  }
});

// PUT /api/production-videos/:id - Update production video (requires admin/moderator auth)
router.put('/:id', protect, authorize(['admin', 'moderator']), async (req, res) => {
  try {
    const videoData = req.body;

    // Extract video information from URL if video_url is being updated
    if (videoData.video_url) {
      const videoInfo = ProductionVideo.extractVideoInfo(videoData.video_url);
      Object.assign(videoData, videoInfo);
    }

    const video = await ProductionVideo.update(req.params.id, videoData);

    if (!video) {
      return res.status(404).json({ message: 'Production video not found' });
    }

    res.json({
      message: 'Production video updated successfully',
      video
    });
  } catch (error) {
    console.error('Error updating production video:', error);
    res.status(500).json({
      message: 'Failed to update production video',
      error: error.message
    });
  }
});

// DELETE /api/production-videos/:id - Delete production video (requires admin/moderator auth)
router.delete('/:id', protect, authorize(['admin', 'moderator']), async (req, res) => {
  try {
    const deleted = await ProductionVideo.delete(req.params.id);

    if (!deleted) {
      return res.status(404).json({ message: 'Production video not found' });
    }

    res.json({ message: 'Production video deleted successfully' });
  } catch (error) {
    console.error('Error deleting production video:', error);
    res.status(500).json({
      message: 'Failed to delete production video',
      error: error.message
    });
  }
});

// PUT /api/production-videos/:id/featured - Toggle featured status (requires admin/moderator auth)
router.put('/:id/featured', protect, authorize(['admin', 'moderator']), async (req, res) => {
  try {
    const { is_featured = true } = req.body;
    
    const video = await ProductionVideo.setFeatured(req.params.id, is_featured);

    if (!video) {
      return res.status(404).json({ message: 'Production video not found' });
    }

    res.json({
      message: `Production video ${is_featured ? 'marked as featured' : 'unfeatured'} successfully`,
      video
    });
  } catch (error) {
    console.error('Error updating featured status:', error);
    res.status(500).json({
      message: 'Failed to update featured status',
      error: error.message
    });
  }
});

// PUT /api/production-videos/production/:productionId/ranking - Update video rankings (requires admin/moderator auth)
router.put('/production/:productionId/ranking', protect, authorize(['admin', 'moderator']), async (req, res) => {
  try {
    const { rankings } = req.body;

    if (!Array.isArray(rankings)) {
      return res.status(400).json({
        message: 'Rankings must be an array of {id, rank} objects'
      });
    }

    await ProductionVideo.updateRanking(req.params.productionId, rankings);

    res.json({ message: 'Video rankings updated successfully' });
  } catch (error) {
    console.error('Error updating video rankings:', error);
    res.status(500).json({
      message: 'Failed to update video rankings',
      error: error.message
    });
  }
});

// DELETE /api/production-videos/production/:productionId - Delete all videos for production (requires admin auth)
router.delete('/production/:productionId', protect, authorize(['admin']), async (req, res) => {
  try {
    const deletedCount = await ProductionVideo.deleteByProductionId(req.params.productionId);

    res.json({
      message: `${deletedCount} production videos deleted successfully`,
      deletedCount
    });
  } catch (error) {
    console.error('Error deleting production videos:', error);
    res.status(500).json({
      message: 'Failed to delete production videos',
      error: error.message
    });
  }
});

// POST /api/production-videos/batch - Create multiple videos (requires admin/moderator auth)
router.post('/batch', protect, authorize(['admin', 'moderator']), async (req, res) => {
  try {
    const { videos } = req.body;

    if (!Array.isArray(videos)) {
      return res.status(400).json({
        message: 'Videos must be an array'
      });
    }

    const createdVideos = [];
    const errors = [];

    for (let i = 0; i < videos.length; i++) {
      try {
        const videoData = videos[i];

        // Validate required fields
        if (!videoData.production_id || !videoData.video_url) {
          errors.push(`Video ${i + 1}: Production ID and video URL are required`);
          continue;
        }

        // Extract video information from URL if not provided
        if (!videoData.video_id && !videoData.video_type) {
          const videoInfo = ProductionVideo.extractVideoInfo(videoData.video_url);
          Object.assign(videoData, videoInfo);
        }

        const video = await ProductionVideo.create(videoData);
        createdVideos.push(video);
      } catch (error) {
        errors.push(`Video ${i + 1}: ${error.message}`);
      }
    }

    res.status(201).json({
      message: `${createdVideos.length} videos created successfully`,
      videos: createdVideos,
      errors: errors.length > 0 ? errors : undefined
    });
  } catch (error) {
    console.error('Error creating videos:', error);
    res.status(500).json({
      message: 'Failed to create videos',
      error: error.message
    });
  }
});

// GET /api/production-videos/extract-info - Extract video info from URL
router.get('/extract-info', async (req, res) => {
  try {
    const { url } = req.query;

    if (!url) {
      return res.status(400).json({ message: 'URL parameter is required' });
    }

    const videoInfo = ProductionVideo.extractVideoInfo(url);

    res.json(videoInfo);
  } catch (error) {
    console.error('Error extracting video info:', error);
    res.status(500).json({
      message: 'Failed to extract video info',
      error: error.message
    });
  }
});

module.exports = router;
