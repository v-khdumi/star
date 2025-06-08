const express = require('express');
const router = express.Router();
const Hall = require('../models/Hall');
const { protect, moderatorOrAdmin } = require('../middleware/auth');

// @route   GET /api/halls
// @desc    Get all halls with optional filtering
// @access  Public
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const sort = req.query.sort || 'nameAsc';
    const filters = {};
    
    if (req.query.name) filters.name = req.query.name;
    if (req.query.institutionId) filters.institutionId = req.query.institutionId;
    
    const result = await Hall.findAll(filters, page, limit, sort);
    res.json(result);
  } catch (err) {
    console.error('Error in GET /api/halls:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

// @route   GET /api/halls/count
// @desc    Get total number of halls
// @access  Public
router.get('/count', async (req, res) => {
  try {
    const count = await Hall.count();
    res.json({ count });
  } catch (err) {
    console.error('Error counting halls:', err);
    res.status(500).json({ message: 'Eroare la numărare săli.' });
  }
});

// @route   GET /api/halls/:id
// @desc    Get hall by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const hall = await Hall.findById(req.params.id);
    if (!hall) {
      return res.status(404).json({ message: 'Sala nu a fost găsită.' });
    }
    res.json(hall);
  } catch (err) {
    console.error('Error fetching hall:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

// @route   POST /api/halls
// @desc    Create new hall
// @access  Protected (Admin/Moderator)
router.post('/', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { name, institutionId, capacity, description, location } = req.body;
    
    if (!name) {
      return res.status(400).json({ message: 'Numele este obligatoriu.' });
    }

    const hall = await Hall.create({ name, institutionId, capacity, description, location });
    res.status(201).json(hall);
  } catch (err) {
    console.error('Error creating hall:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

// @route   PUT /api/halls/:id
// @desc    Update hall
// @access  Protected (Admin/Moderator)
router.put('/:id', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { name, institutionId, capacity, description, location } = req.body;
    
    if (!name) {
      return res.status(400).json({ message: 'Numele este obligatoriu.' });
    }

    const hall = await Hall.updateById(req.params.id, { name, institutionId, capacity, description, location });
    
    if (!hall) {
      return res.status(404).json({ message: 'Sala nu a fost găsită.' });
    }

    res.json(hall);
  } catch (err) {
    console.error('Error updating hall:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

// @route   DELETE /api/halls/:id
// @desc    Delete hall
// @access  Protected (Admin/Moderator)
router.delete('/:id', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const hall = await Hall.deleteById(req.params.id);
    
    if (!hall) {
      return res.status(404).json({ message: 'Sala nu a fost găsită.' });
    }

    res.json({ message: 'Sala a fost ștearsă cu succes.' });
  } catch (err) {
    console.error('Error deleting hall:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

module.exports = router;
