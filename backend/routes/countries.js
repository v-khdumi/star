const express = require('express');
const router = express.Router();
const Country = require('../models/Country');
const { protect, moderatorOrAdmin } = require('../middleware/auth');

// @route   GET /api/countries
// @desc    Get all countries with optional filtering
// @access  Public
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50; // More items for dropdowns
    const sort = req.query.sort || 'nameAsc';
    const filters = {};
    
    if (req.query.name) filters.name = req.query.name;
    
    const result = await Country.findAll(filters, page, limit, sort);
    res.json(result);
  } catch (err) {
    console.error('Error in GET /api/countries:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

// @route   GET /api/countries/count
// @desc    Get total number of countries
// @access  Public
router.get('/count', async (req, res) => {
  try {
    const count = await Country.count();
    res.json({ count });
  } catch (err) {
    console.error('Error counting countries:', err);
    res.status(500).json({ message: 'Eroare la numărare țări.' });
  }
});

// @route   GET /api/countries/:id
// @desc    Get country by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const country = await Country.findById(req.params.id);
    if (!country) {
      return res.status(404).json({ message: 'Țara nu a fost găsită.' });
    }
    res.json(country);
  } catch (err) {
    console.error('Error fetching country:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

// @route   POST /api/countries
// @desc    Create new country
// @access  Protected (Admin/Moderator)
router.post('/', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { name, code, nativeName } = req.body;
    
    if (!name) {
      return res.status(400).json({ message: 'Numele este obligatoriu.' });
    }

    const country = await Country.create({ name, code, nativeName });
    res.status(201).json(country);
  } catch (err) {
    console.error('Error creating country:', err);
    if (err.code === '23505') { // Unique constraint violation
      res.status(400).json({ message: 'Țara există deja.' });
    } else {
      res.status(500).json({ error: 'Server Error' });
    }
  }
});

// @route   PUT /api/countries/:id
// @desc    Update country
// @access  Protected (Admin/Moderator)
router.put('/:id', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { name, code, nativeName } = req.body;
    
    if (!name) {
      return res.status(400).json({ message: 'Numele este obligatoriu.' });
    }

    const country = await Country.updateById(req.params.id, { name, code, nativeName });
    
    if (!country) {
      return res.status(404).json({ message: 'Țara nu a fost găsită.' });
    }

    res.json(country);
  } catch (err) {
    console.error('Error updating country:', err);
    if (err.code === '23505') { // Unique constraint violation
      res.status(400).json({ message: 'Țara există deja.' });
    } else {
      res.status(500).json({ error: 'Server Error' });
    }
  }
});

// @route   DELETE /api/countries/:id
// @desc    Delete country
// @access  Protected (Admin/Moderator)
router.delete('/:id', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const country = await Country.deleteById(req.params.id);
    
    if (!country) {
      return res.status(404).json({ message: 'Țara nu a fost găsită.' });
    }

    res.json({ message: 'Țara a fost ștearsă cu succes.' });
  } catch (err) {
    console.error('Error deleting country:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

module.exports = router;
