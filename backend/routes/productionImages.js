const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const ProductionImage = require('../models/ProductionImage');
const { protect, moderatorOrAdmin } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

// Set up multer storage for image uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = path.join(__dirname, '../uploads/productions');
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    cb(null, `production-${Date.now()}${path.extname(file.originalname)}`);
  }
});

const upload = multer({
  storage: storage,
  fileFilter: function (req, file, cb) {
    const filetypes = /jpeg|jpg|png|gif|webp/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb('Error: Only image files are allowed!');
    }
  },
  limits: {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  }
});

// @route   GET /api/production-images
// @desc    Get all production images with pagination and filtering
// @access  Public
router.get('/', async (req, res) => {
  try {
    const options = {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 50,
      sortBy: req.query.sortBy || 'rank',
      sortOrder: req.query.sortOrder || 'ASC',
      search: req.query.search || '',
      productionId: req.query.productionId || null
    };

    const result = await ProductionImage.findAll(options);
    res.json(result);
  } catch (error) {
    console.error('Error fetching production images:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/production-images/production/:productionId
// @desc    Get all images for a specific production
// @access  Public
router.get('/production/:productionId', async (req, res) => {
  try {
    const images = await ProductionImage.findByProductionId(req.params.productionId);
    res.json(images);
  } catch (error) {
    console.error('Error fetching production images by production ID:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/production-images/:id
// @desc    Get production image by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const image = await ProductionImage.findById(req.params.id);
    
    if (!image) {
      return res.status(404).json({ message: 'Production image not found' });
    }

    res.json(image);
  } catch (error) {
    console.error('Error fetching production image:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/production-images
// @desc    Create a new production image (URL-based)
// @access  Private (Admin/Moderator)
router.post('/', protect, authorize(['admin', 'moderator']), async (req, res) => {
  try {
    const { productionId, imageUrl, title, description, position, rank } = req.body;

    if (!productionId || !imageUrl) {
      return res.status(400).json({ message: 'Production ID and image URL are required' });
    }

    // Validate URL format for external images
    if (imageUrl.startsWith('http')) {
      try {
        new URL(imageUrl);
      } catch (urlError) {
        return res.status(400).json({ message: 'Invalid URL format' });
      }
    }

    const imageData = {
      productionId: parseInt(productionId),
      imageUrl: imageUrl.trim(),
      title: title?.trim(),
      description: description?.trim(),
      position: position?.trim(),
      rank: rank ? parseInt(rank) : 0
    };

    const image = await ProductionImage.create(imageData, req.user.id);
    res.status(201).json({
      message: 'Production image created successfully',
      image
    });
  } catch (error) {
    console.error('Error creating production image:', error);
    
    if (error.message === 'Production not found') {
      return res.status(400).json({ message: error.message });
    }
    
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/production-images/upload/:productionId
// @desc    Upload image file for production
// @access  Private (Admin/Moderator)
router.post('/upload/:productionId', protect, authorize(['admin', 'moderator']), upload.single('image'), async (req, res) => {
  try {
    const { productionId } = req.params;
    
    if (!req.file) {
      return res.status(400).json({ message: 'No image file uploaded' });
    }

    const imageData = {
      productionId: parseInt(productionId),
      imageUrl: `/uploads/productions/${req.file.filename}`,
      title: req.body.title?.trim(),
      description: req.body.description?.trim(),
      position: req.body.position?.trim(),
      rank: req.body.rank ? parseInt(req.body.rank) : 0
    };

    const image = await ProductionImage.create(imageData, req.user.id);
    res.status(201).json({
      message: 'Production image uploaded successfully',
      image
    });
  } catch (error) {
    console.error('Error uploading production image:', error);
    
    // Clean up uploaded file if database operation failed
    if (req.file) {
      const filePath = path.join(__dirname, '../uploads/productions', req.file.filename);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
    
    if (error.message === 'Production not found') {
      return res.status(400).json({ message: error.message });
    }
    
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/production-images/:id
// @desc    Update production image
// @access  Private (Admin/Moderator)
router.put('/:id', protect, authorize(['admin', 'moderator']), async (req, res) => {
  try {
    const { productionId, imageUrl, title, description, position, rank } = req.body;

    const imageData = {};
    if (productionId !== undefined) imageData.productionId = parseInt(productionId);
    if (imageUrl !== undefined) {
      imageData.imageUrl = imageUrl.trim();
      
      // Validate URL format for external images
      if (imageUrl.startsWith('http')) {
        try {
          new URL(imageUrl);
        } catch (urlError) {
          return res.status(400).json({ message: 'Invalid URL format' });
        }
      }
    }
    if (title !== undefined) imageData.title = title?.trim();
    if (description !== undefined) imageData.description = description?.trim();
    if (position !== undefined) imageData.position = position?.trim();
    if (rank !== undefined) imageData.rank = parseInt(rank);

    if (Object.keys(imageData).length === 0) {
      return res.status(400).json({ message: 'No fields to update' });
    }

    const image = await ProductionImage.update(req.params.id, imageData, req.user.id);
    res.json({
      message: 'Production image updated successfully',
      image
    });
  } catch (error) {
    console.error('Error updating production image:', error);
    
    if (error.message === 'Production image not found') {
      return res.status(404).json({ message: error.message });
    }
    
    if (error.message === 'Production not found') {
      return res.status(400).json({ message: error.message });
    }
    
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/production-images/ranks
// @desc    Update image ranks/order for multiple images
// @access  Private (Admin/Moderator)
router.put('/ranks', protect, authorize(['admin', 'moderator']), async (req, res) => {
  try {
    const { imageRanks } = req.body;

    if (!Array.isArray(imageRanks) || imageRanks.length === 0) {
      return res.status(400).json({ message: 'Image ranks array is required' });
    }

    // Validate rank data
    for (const item of imageRanks) {
      if (!item.id || typeof item.rank !== 'number') {
        return res.status(400).json({ message: 'Each item must have id and rank properties' });
      }
    }

    await ProductionImage.updateRanks(imageRanks, req.user.id);
    res.json({ message: 'Image ranks updated successfully' });
  } catch (error) {
    console.error('Error updating production image ranks:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   DELETE /api/production-images/:id
// @desc    Delete production image
// @access  Private (Admin only)
router.delete('/:id', protect, authorize(['admin']), async (req, res) => {
  try {
    const success = await ProductionImage.delete(req.params.id);
    
    if (!success) {
      return res.status(404).json({ message: 'Production image not found' });
    }

    res.json({ message: 'Production image deleted successfully' });
  } catch (error) {
    console.error('Error deleting production image:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   DELETE /api/production-images/production/:productionId
// @desc    Delete all images for a production
// @access  Private (Admin only)
router.delete('/production/:productionId', protect, authorize(['admin']), async (req, res) => {
  try {
    const deletedCount = await ProductionImage.deleteByProductionId(req.params.productionId);
    
    res.json({ 
      message: `${deletedCount} production images deleted successfully`,
      deletedCount 
    });
  } catch (error) {
    console.error('Error deleting production images:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/production-images/:id/exists
// @desc    Check if production image exists
// @access  Public
router.get('/:id/exists', async (req, res) => {
  try {
    const exists = await ProductionImage.exists(req.params.id);
    res.json({ exists });
  } catch (error) {
    console.error('Error checking if production image exists:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
