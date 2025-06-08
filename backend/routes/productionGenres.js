const express = require('express');
const router = express.Router();
const ProductionGenre = require('../models/ProductionGenre');
const { protect, moderatorOrAdmin } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

// @route   GET /api/production-genres
// @desc    Get all production genres with pagination and filtering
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

    const result = await ProductionGenre.findAll(options);
    res.json(result);
  } catch (error) {
    console.error('Error fetching production genres:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/production-genres/dropdown
// @desc    Get production genres for dropdown (id and name only)
// @access  Public
router.get('/dropdown', async (req, res) => {
  try {
    const language = req.query.lang || 'ro';
    const genres = await ProductionGenre.getForDropdown(language);
    res.json(genres);
  } catch (error) {
    console.error('Error fetching production genres for dropdown:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/production-genres/:id
// @desc    Get production genre by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const genre = await ProductionGenre.findById(req.params.id);
    
    if (!genre) {
      return res.status(404).json({ message: 'Production genre not found' });
    }

    res.json(genre);
  } catch (error) {
    console.error('Error fetching production genre:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/production-genres/code/:code
// @desc    Get production genre by code
// @access  Public
router.get('/code/:code', async (req, res) => {
  try {
    const genre = await ProductionGenre.findByCode(req.params.code);
    
    if (!genre) {
      return res.status(404).json({ message: 'Production genre not found' });
    }

    res.json(genre);
  } catch (error) {
    console.error('Error fetching production genre by code:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   POST /api/production-genres
// @desc    Create a new production genre
// @access  Private (Admin/Moderator)
router.post('/', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { code, name, nameEn } = req.body;

    if (!name) {
      return res.status(400).json({ message: 'Production genre name is required' });
    }

    const genreData = {
      code: code?.trim(),
      name: name.trim(),
      nameEn: nameEn?.trim()
    };

    const genre = await ProductionGenre.create(genreData, req.user.id);
    res.status(201).json({
      message: 'Production genre created successfully',
      genre
    });
  } catch (error) {
    console.error('Error creating production genre:', error);
    
    if (error.message.includes('already exists')) {
      return res.status(400).json({ message: error.message });
    }
    
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   PUT /api/production-genres/:id
// @desc    Update production genre
// @access  Private (Admin/Moderator)
router.put('/:id', protect, authorize(['admin', 'moderator']), async (req, res) => {
  try {
    const { code, name, nameEn } = req.body;

    const genreData = {};
    if (code !== undefined) genreData.code = code?.trim();
    if (name !== undefined) genreData.name = name?.trim();
    if (nameEn !== undefined) genreData.nameEn = nameEn?.trim();

    if (Object.keys(genreData).length === 0) {
      return res.status(400).json({ message: 'No fields to update' });
    }

    const genre = await ProductionGenre.update(req.params.id, genreData, req.user.id);
    res.json({
      message: 'Production genre updated successfully',
      genre
    });
  } catch (error) {
    console.error('Error updating production genre:', error);
    
    if (error.message === 'Production genre not found') {
      return res.status(404).json({ message: error.message });
    }
    
    if (error.message.includes('already exists')) {
      return res.status(400).json({ message: error.message });
    }
    
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   DELETE /api/production-genres/:id
// @desc    Delete production genre
// @access  Private (Admin only)
router.delete('/:id', protect, authorize(['admin']), async (req, res) => {
  try {
    const success = await ProductionGenre.delete(req.params.id);
    
    if (!success) {
      return res.status(404).json({ message: 'Production genre not found' });
    }

    res.json({ message: 'Production genre deleted successfully' });
  } catch (error) {
    console.error('Error deleting production genre:', error);
    
    if (error.message.includes('Cannot delete production genre')) {
      return res.status(400).json({ message: error.message });
    }
    
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// @route   GET /api/production-genres/:id/exists
// @desc    Check if production genre exists
// @access  Public
router.get('/:id/exists', async (req, res) => {
  try {
    const exists = await ProductionGenre.exists(req.params.id);
    res.json({ exists });
  } catch (error) {
    console.error('Error checking if production genre exists:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
