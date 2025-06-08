const express = require('express');
const router = express.Router();
const PerformanceType = require('../models/PerformanceType');
const { protect, moderatorOrAdmin } = require('../middleware/auth');

// @route   GET /api/performance-types
// @desc    Get all performance types with optional filtering
// @access  Public
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50; // More items for dropdowns
    const sort = req.query.sort || 'nameAsc';
    const filters = {};
    
    if (req.query.name) filters.name = req.query.name;
    
    const result = await PerformanceType.findAll(filters, page, limit, sort);
    res.json(result);
  } catch (err) {
    console.error('Error in GET /api/performance-types:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

// @route   GET /api/performance-types/count
// @desc    Get total number of performance types
// @access  Public
router.get('/count', async (req, res) => {
  try {
    const count = await PerformanceType.count();
    res.json({ count });
  } catch (err) {
    console.error('Error counting performance types:', err);
    res.status(500).json({ message: 'Eroare la numărare tipuri reprezentații.' });
  }
});

// @route   GET /api/performance-types/:id
// @desc    Get performance type by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const performanceType = await PerformanceType.findById(req.params.id);
    if (!performanceType) {
      return res.status(404).json({ message: 'Tipul de reprezentație nu a fost găsit.' });
    }
    res.json(performanceType);
  } catch (err) {
    console.error('Error fetching performance type:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

// @route   POST /api/performance-types
// @desc    Create new performance type
// @access  Protected (Admin/Moderator)
router.post('/', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { name, description } = req.body;
    
    if (!name) {
      return res.status(400).json({ message: 'Numele este obligatoriu.' });
    }

    const performanceType = await PerformanceType.create({ name, description });
    res.status(201).json(performanceType);
  } catch (err) {
    console.error('Error creating performance type:', err);
    if (err.code === '23505') { // Unique constraint violation
      res.status(400).json({ message: 'Tipul de reprezentație există deja.' });
    } else {
      res.status(500).json({ error: 'Server Error' });
    }
  }
});

// @route   PUT /api/performance-types/:id
// @desc    Update performance type
// @access  Protected (Admin/Moderator)
router.put('/:id', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { name, description } = req.body;
    
    if (!name) {
      return res.status(400).json({ message: 'Numele este obligatoriu.' });
    }

    const performanceType = await PerformanceType.updateById(req.params.id, { name, description });
    
    if (!performanceType) {
      return res.status(404).json({ message: 'Tipul de reprezentație nu a fost găsit.' });
    }

    res.json(performanceType);
  } catch (err) {
    console.error('Error updating performance type:', err);
    if (err.code === '23505') { // Unique constraint violation
      res.status(400).json({ message: 'Tipul de reprezentație există deja.' });
    } else {
      res.status(500).json({ error: 'Server Error' });
    }
  }
});

// @route   DELETE /api/performance-types/:id
// @desc    Delete performance type
// @access  Protected (Admin/Moderator)
router.delete('/:id', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const performanceType = await PerformanceType.deleteById(req.params.id);
    
    if (!performanceType) {
      return res.status(404).json({ message: 'Tipul de reprezentație nu a fost găsit.' });
    }

    res.json({ message: 'Tipul de reprezentație a fost șters cu succes.' });
  } catch (err) {
    console.error('Error deleting performance type:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

module.exports = router;
