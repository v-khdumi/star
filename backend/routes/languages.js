const express = require('express');
const router = express.Router();
const Language = require('../models/Language');
const { protect, moderatorOrAdmin } = require('../middleware/auth');

// @route   GET /api/languages
// @desc    Get all languages with optional filtering
// @access  Public
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50; // More items for dropdowns
    const sort = req.query.sort || 'nameAsc';
    const filters = {};
    
    if (req.query.name) filters.name = req.query.name;
    
    const result = await Language.findAll(filters, page, limit, sort);
    res.json(result);
  } catch (err) {
    console.error('Error in GET /api/languages:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

// @route   GET /api/languages/count
// @desc    Get total number of languages
// @access  Public
router.get('/count', async (req, res) => {
  try {
    const count = await Language.count();
    res.json({ count });
  } catch (err) {
    console.error('Error counting languages:', err);
    res.status(500).json({ message: 'Eroare la numărare limbi.' });
  }
});

// @route   GET /api/languages/:id
// @desc    Get language by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const language = await Language.findById(req.params.id);
    if (!language) {
      return res.status(404).json({ message: 'Limba nu a fost găsită.' });
    }
    res.json(language);
  } catch (err) {
    console.error('Error fetching language:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

// @route   POST /api/languages
// @desc    Create new language
// @access  Protected (Admin/Moderator)
router.post('/', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { name, code, nativeName } = req.body;
    
    if (!name) {
      return res.status(400).json({ message: 'Numele este obligatoriu.' });
    }

    const language = await Language.create({ name, code, nativeName });
    res.status(201).json(language);
  } catch (err) {
    console.error('Error creating language:', err);
    if (err.code === '23505') { // Unique constraint violation
      res.status(400).json({ message: 'Limba există deja.' });
    } else {
      res.status(500).json({ error: 'Server Error' });
    }
  }
});

// @route   PUT /api/languages/:id
// @desc    Update language
// @access  Protected (Admin/Moderator)
router.put('/:id', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { name, code, nativeName } = req.body;
    
    if (!name) {
      return res.status(400).json({ message: 'Numele este obligatoriu.' });
    }

    const language = await Language.updateById(req.params.id, { name, code, nativeName });
    
    if (!language) {
      return res.status(404).json({ message: 'Limba nu a fost găsită.' });
    }

    res.json(language);
  } catch (err) {
    console.error('Error updating language:', err);
    if (err.code === '23505') { // Unique constraint violation
      res.status(400).json({ message: 'Limba există deja.' });
    } else {
      res.status(500).json({ error: 'Server Error' });
    }
  }
});

// @route   DELETE /api/languages/:id
// @desc    Delete language
// @access  Protected (Admin/Moderator)
router.delete('/:id', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const language = await Language.deleteById(req.params.id);
    
    if (!language) {
      return res.status(404).json({ message: 'Limba nu a fost găsită.' });
    }

    res.json({ message: 'Limba a fost ștearsă cu succes.' });
  } catch (err) {
    console.error('Error deleting language:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

module.exports = router;
