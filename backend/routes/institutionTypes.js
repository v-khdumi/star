const express = require('express');
const router = express.Router();
const InstitutionType = require('../models/InstitutionType');
const { protect, moderatorOrAdmin } = require('../middleware/auth');

// @route   GET /api/institution-types
// @desc    Get all institution types with optional filtering
// @access  Public
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50; // More items for dropdowns
    const sort = req.query.sort || 'nameAsc';
    const filters = {};
    
    if (req.query.name) filters.name = req.query.name;
    
    const result = await InstitutionType.findAll(filters, page, limit, sort);
    res.json(result);
  } catch (err) {
    console.error('Error in GET /api/institution-types:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

// @route   GET /api/institution-types/count
// @desc    Get total number of institution types
// @access  Public
router.get('/count', async (req, res) => {
  try {
    const count = await InstitutionType.count();
    res.json({ count });
  } catch (err) {
    console.error('Error counting institution types:', err);
    res.status(500).json({ message: 'Eroare la numărare tipuri instituții.' });
  }
});

// @route   GET /api/institution-types/:id
// @desc    Get institution type by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const institutionType = await InstitutionType.findById(req.params.id);
    if (!institutionType) {
      return res.status(404).json({ message: 'Tipul de instituție nu a fost găsit.' });
    }
    res.json(institutionType);
  } catch (err) {
    console.error('Error fetching institution type:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

// @route   POST /api/institution-types
// @desc    Create new institution type
// @access  Protected (Admin/Moderator)
router.post('/', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { name, description } = req.body;
    
    if (!name) {
      return res.status(400).json({ message: 'Numele este obligatoriu.' });
    }

    const institutionType = await InstitutionType.create({ name, description });
    res.status(201).json(institutionType);
  } catch (err) {
    console.error('Error creating institution type:', err);
    if (err.code === '23505') { // Unique constraint violation
      res.status(400).json({ message: 'Tipul de instituție există deja.' });
    } else {
      res.status(500).json({ error: 'Server Error' });
    }
  }
});

// @route   PUT /api/institution-types/:id
// @desc    Update institution type
// @access  Protected (Admin/Moderator)
router.put('/:id', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { name, description } = req.body;
    
    if (!name) {
      return res.status(400).json({ message: 'Numele este obligatoriu.' });
    }

    const institutionType = await InstitutionType.updateById(req.params.id, { name, description });
    
    if (!institutionType) {
      return res.status(404).json({ message: 'Tipul de instituție nu a fost găsit.' });
    }

    res.json(institutionType);
  } catch (err) {
    console.error('Error updating institution type:', err);
    if (err.code === '23505') { // Unique constraint violation
      res.status(400).json({ message: 'Tipul de instituție există deja.' });
    } else {
      res.status(500).json({ error: 'Server Error' });
    }
  }
});

// @route   DELETE /api/institution-types/:id
// @desc    Delete institution type
// @access  Protected (Admin/Moderator)
router.delete('/:id', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const institutionType = await InstitutionType.deleteById(req.params.id);
    
    if (!institutionType) {
      return res.status(404).json({ message: 'Tipul de instituție nu a fost găsit.' });
    }

    res.json({ message: 'Tipul de instituție a fost șters cu succes.' });
  } catch (err) {
    console.error('Error deleting institution type:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

module.exports = router;
