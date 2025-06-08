const express = require('express');
const router = express.Router();
const ProductionCategory = require('../models/ProductionCategory');
const { protect, moderatorOrAdmin } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

// @route   GET /api/production-categories
// @desc    Get all production categories with pagination and filtering
// @access  Public
router.get('/', async (req, res) => {
  try {
    const options = {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 50,
      sortBy: req.query.sortBy || 'name',
      sortOrder: req.query.sortOrder || 'ASC',
      search: req.query.search || ''
    };

    const result = await ProductionCategory.findAll(options);
    res.json(result);
  } catch (error) {
    console.error('Error fetching production categories:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/production-categories/dropdown
// @desc    Get production categories for dropdown (id and name only)
// @access  Public
router.get('/dropdown', async (req, res) => {
  try {
    const language = req.query.lang || 'ro';
    const categories = await ProductionCategory.getForDropdown(language);
    res.json(categories);
  } catch (error) {
    console.error('Error fetching production categories for dropdown:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/production-categories/:id
// @desc    Get production category by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const category = await ProductionCategory.findById(req.params.id);
    
    if (!category) {
      return res.status(404).json({ message: 'Production category not found' });
    }

    res.json(category);
  } catch (error) {
    console.error('Error fetching production category:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/production-categories
// @desc    Create a new production category
// @access  Private (Admin/Moderator)
router.post('/', protect, authorize(['admin', 'moderator']), async (req, res) => {
  try {
    const { name, nameEn } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Production category name is required' });
    }

    const categoryData = {
      name: name.trim(),
      nameEn: nameEn?.trim()
    };

    const category = await ProductionCategory.create(categoryData, req.user.id);
    res.status(201).json({
      message: 'Production category created successfully',
      category
    });
  } catch (error) {
    console.error('Error creating production category:', error);
    
    if (error.message.includes('already exists')) {
      return res.status(400).json({ message: error.message });
    }
    
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/production-categories/:id
// @desc    Update production category
// @access  Private (Admin/Moderator)
router.put('/:id', protect, authorize(['admin', 'moderator']), async (req, res) => {
  try {
    const { name, nameEn } = req.body;

    const categoryData = {};
    if (name !== undefined) categoryData.name = name?.trim();
    if (nameEn !== undefined) categoryData.nameEn = nameEn?.trim();

    if (Object.keys(categoryData).length === 0) {
      return res.status(400).json({ message: 'No fields to update' });
    }

    const category = await ProductionCategory.update(req.params.id, categoryData, req.user.id);
    res.json({
      message: 'Production category updated successfully',
      category
    });
  } catch (error) {
    console.error('Error updating production category:', error);
    
    if (error.message === 'Production category not found') {
      return res.status(404).json({ message: error.message });
    }
    
    if (error.message.includes('already exists')) {
      return res.status(400).json({ message: error.message });
    }
    
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   DELETE /api/production-categories/:id
// @desc    Delete production category
// @access  Private (Admin only)
router.delete('/:id', protect, authorize(['admin']), async (req, res) => {
  try {
    const success = await ProductionCategory.delete(req.params.id);
    
    if (!success) {
      return res.status(404).json({ message: 'Production category not found' });
    }

    res.json({ message: 'Production category deleted successfully' });
  } catch (error) {
    console.error('Error deleting production category:', error);
    
    if (error.message.includes('Cannot delete production category')) {
      return res.status(400).json({ message: error.message });
    }
    
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/production-categories/:id/exists
// @desc    Check if production category exists
// @access  Public
router.get('/:id/exists', async (req, res) => {
  try {
    const exists = await ProductionCategory.exists(req.params.id);
    res.json({ exists });
  } catch (error) {
    console.error('Error checking if production category exists:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
