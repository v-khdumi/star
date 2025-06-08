const express = require('express');
const router = express.Router();
const ProductionType = require('../models/ProductionType');
const { protect, moderatorOrAdmin } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

// @route   GET /api/production-types
// @desc    Get all production types with pagination and filtering
// @access  Public
router.get('/', async (req, res) => {
  try {
    const options = {
      page: parseInt(req.query.page) || 1,
      limit: parseInt(req.query.limit) || 50,
      sortBy: req.query.sortBy || 'name',
      sortOrder: req.query.sortOrder || 'ASC',
      search: req.query.search || '',
      code: req.query.code || ''
    };

    const result = await ProductionType.findAll(options);
    res.json(result);
  } catch (error) {
    console.error('Error fetching production types:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/production-types/dropdown
// @desc    Get production types for dropdown (id and name only)
// @access  Public
router.get('/dropdown', async (req, res) => {
  try {
    const language = req.query.lang || 'ro';
    const types = await ProductionType.getForDropdown(language);
    res.json(types);
  } catch (error) {
    console.error('Error fetching production types for dropdown:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/production-types/:id
// @desc    Get production type by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const type = await ProductionType.findById(req.params.id);
    
    if (!type) {
      return res.status(404).json({ message: 'Production type not found' });
    }

    res.json(type);
  } catch (error) {
    console.error('Error fetching production type:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/production-types/code/:code
// @desc    Get production type by code
// @access  Public
router.get('/code/:code', async (req, res) => {
  try {
    const type = await ProductionType.findByCode(req.params.code);
    
    if (!type) {
      return res.status(404).json({ message: 'Production type not found' });
    }

    res.json(type);
  } catch (error) {
    console.error('Error fetching production type by code:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/production-types
// @desc    Create a new production type
// @access  Private (Admin/Moderator)
router.post('/', protect, authorize(['admin', 'moderator']), async (req, res) => {
  try {
    const { code, name, nameEn } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Production type name is required' });
    }

    const typeData = {
      code: code?.trim(),
      name: name.trim(),
      nameEn: nameEn?.trim()
    };

    const type = await ProductionType.create(typeData, req.user.id);
    res.status(201).json({
      message: 'Production type created successfully',
      type
    });
  } catch (error) {
    console.error('Error creating production type:', error);
    
    if (error.message.includes('already exists')) {
      return res.status(400).json({ message: error.message });
    }
    
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/production-types/:id
// @desc    Update production type
// @access  Private (Admin/Moderator)
router.put('/:id', protect, authorize(['admin', 'moderator']), async (req, res) => {
  try {
    const { code, name, nameEn } = req.body;

    const typeData = {};
    if (code !== undefined) typeData.code = code?.trim();
    if (name !== undefined) typeData.name = name?.trim();
    if (nameEn !== undefined) typeData.nameEn = nameEn?.trim();

    if (Object.keys(typeData).length === 0) {
      return res.status(400).json({ message: 'No fields to update' });
    }

    const type = await ProductionType.update(req.params.id, typeData, req.user.id);
    res.json({
      message: 'Production type updated successfully',
      type
    });
  } catch (error) {
    console.error('Error updating production type:', error);
    
    if (error.message === 'Production type not found') {
      return res.status(404).json({ message: error.message });
    }
    
    if (error.message.includes('already exists')) {
      return res.status(400).json({ message: error.message });
    }
    
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   DELETE /api/production-types/:id
// @desc    Delete production type
// @access  Private (Admin only)
router.delete('/:id', protect, authorize(['admin']), async (req, res) => {
  try {
    const success = await ProductionType.delete(req.params.id);
    
    if (!success) {
      return res.status(404).json({ message: 'Production type not found' });
    }

    res.json({ message: 'Production type deleted successfully' });
  } catch (error) {
    console.error('Error deleting production type:', error);
    
    if (error.message.includes('Cannot delete production type')) {
      return res.status(400).json({ message: error.message });
    }
    
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/production-types/:id/exists
// @desc    Check if production type exists
// @access  Public
router.get('/:id/exists', async (req, res) => {
  try {
    const exists = await ProductionType.exists(req.params.id);
    res.json({ exists });
  } catch (error) {
    console.error('Error checking if production type exists:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
