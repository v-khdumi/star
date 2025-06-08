const express = require('express');
const router = express.Router();
const ProductionReference = require('../models/ProductionReference');
const { protect, moderatorOrAdmin } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

// @route   GET /api/production-references
// @desc    Get all production references with pagination and filtering
// @access  Public
router.get('/', async (req, res) => {
  try {
    const options = {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 50,
      sortBy: req.query.sortBy || 'created_at',
      sortOrder: req.query.sortOrder || 'DESC',
      search: req.query.search || '',
      productionId: req.query.productionId || null
    };

    const result = await ProductionReference.findAll(options);
    res.json(result);
  } catch (error) {
    console.error('Error fetching production references:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/production-references/production/:productionId
// @desc    Get all references for a specific production
// @access  Public
router.get('/production/:productionId', async (req, res) => {
  try {
    const references = await ProductionReference.findByProductionId(req.params.productionId);
    res.json(references);
  } catch (error) {
    console.error('Error fetching production references by production ID:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/production-references/:id
// @desc    Get production reference by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const reference = await ProductionReference.findById(req.params.id);
    
    if (!reference) {
      return res.status(404).json({ message: 'Production reference not found' });
    }

    res.json(reference);
  } catch (error) {
    console.error('Error fetching production reference:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/production-references
// @desc    Create a new production reference
// @access  Private (Admin/Moderator)
router.post('/', protect, authorize(['admin', 'moderator']), async (req, res) => {
  try {
    const { productionId, link, title, description } = req.body;

    if (!productionId || !link) {
      return res.status(400).json({ message: 'Production ID and link are required' });
    }

    // Validate URL format
    try {
      new URL(link);
    } catch (urlError) {
      return res.status(400).json({ message: 'Invalid URL format' });
    }

    const referenceData = {
      productionId: parseInt(productionId),
      link: link.trim(),
      title: title?.trim(),
      description: description?.trim()
    };

    const reference = await ProductionReference.create(referenceData, req.user.id);
    res.status(201).json({
      message: 'Production reference created successfully',
      reference
    });
  } catch (error) {
    console.error('Error creating production reference:', error);
    
    if (error.message === 'Production not found') {
      return res.status(400).json({ message: error.message });
    }
    
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/production-references/:id
// @desc    Update production reference
// @access  Private (Admin/Moderator)
router.put('/:id', protect, authorize(['admin', 'moderator']), async (req, res) => {
  try {
    const { productionId, link, title, description } = req.body;

    const referenceData = {};
    if (productionId !== undefined) referenceData.productionId = parseInt(productionId);
    if (link !== undefined) {
      if (!link.trim()) {
        return res.status(400).json({ message: 'Link cannot be empty' });
      }
      
      // Validate URL format
      try {
        new URL(link.trim());
      } catch (urlError) {
        return res.status(400).json({ message: 'Invalid URL format' });
      }
      
      referenceData.link = link.trim();
    }
    if (title !== undefined) referenceData.title = title?.trim();
    if (description !== undefined) referenceData.description = description?.trim();

    if (Object.keys(referenceData).length === 0) {
      return res.status(400).json({ message: 'No fields to update' });
    }

    const reference = await ProductionReference.update(req.params.id, referenceData, req.user.id);
    res.json({
      message: 'Production reference updated successfully',
      reference
    });
  } catch (error) {
    console.error('Error updating production reference:', error);
    
    if (error.message === 'Production reference not found') {
      return res.status(404).json({ message: error.message });
    }
    
    if (error.message === 'Production not found') {
      return res.status(400).json({ message: error.message });
    }
    
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   DELETE /api/production-references/:id
// @desc    Delete production reference
// @access  Private (Admin/Moderator)
router.delete('/:id', protect, authorize(['admin', 'moderator']), async (req, res) => {
  try {
    const success = await ProductionReference.delete(req.params.id);
    
    if (!success) {
      return res.status(404).json({ message: 'Production reference not found' });
    }

    res.json({ message: 'Production reference deleted successfully' });
  } catch (error) {
    console.error('Error deleting production reference:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   DELETE /api/production-references/production/:productionId
// @desc    Delete all references for a production
// @access  Private (Admin only)
router.delete('/production/:productionId', protect, authorize(['admin']), async (req, res) => {
  try {
    const deletedCount = await ProductionReference.deleteByProductionId(req.params.productionId);
    
    res.json({ 
      message: `${deletedCount} production references deleted successfully`,
      deletedCount 
    });
  } catch (error) {
    console.error('Error deleting production references:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/production-references/:id/exists
// @desc    Check if production reference exists
// @access  Public
router.get('/:id/exists', async (req, res) => {
  try {
    const exists = await ProductionReference.exists(req.params.id);
    res.json({ exists });
  } catch (error) {
    console.error('Error checking if production reference exists:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
