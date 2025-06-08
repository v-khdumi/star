const express = require('express');
const router = express.Router();
const Cast = require('../models/Cast');
const { protect, moderatorOrAdmin } = require('../middleware/auth');

// @route   GET /api/cast
// @desc    Get all cast with optional filtering
// @access  Public
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const sort = req.query.sort || 'orderAsc';
    const filters = {};
    if (req.query.productionId) filters.productionId = req.query.productionId;
    if (req.query.personId) filters.personId = req.query.personId;
    const result = await Cast.findAll(filters, page, limit, sort);
    res.json(result);
  } catch (err) {
    console.error('Error in GET /api/cast:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

// @route   GET /api/cast/count
// @desc    Get total number of cast
// @access  Public
router.get('/count', async (req, res) => {
  try {
    const count = await Cast.count();
    res.json({ count });
  } catch (err) {
    console.error('Error counting cast:', err);
    res.status(500).json({ message: 'Eroare la numărare distribuție.' });
  }
});

// @route   GET /api/cast/:id
// @desc    Get cast by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const cast = await Cast.findById(req.params.id);
    if (!cast) {
      return res.status(404).json({ message: 'Distribuția nu a fost găsită.' });
    }
    res.json(cast);
  } catch (err) {
    console.error('Error fetching cast:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

// @route   POST /api/cast
// @desc    Create new cast
// @access  Protected (Admin/Moderator)
router.post('/', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { productionId, personId, role, order, description } = req.body;
    if (!productionId || !personId) {
      return res.status(400).json({ message: 'ID producție și ID persoană sunt obligatorii.' });
    }
    const cast = await Cast.create({ productionId, personId, role, order, description });
    res.status(201).json(cast);
  } catch (err) {
    console.error('Error creating cast:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

// @route   PUT /api/cast/:id
// @desc    Update cast
// @access  Protected (Admin/Moderator)
router.put('/:id', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { role, order, description } = req.body;
    const cast = await Cast.updateById(req.params.id, { role, order, description });
    if (!cast) {
      return res.status(404).json({ message: 'Distribuția nu a fost găsită.' });
    }
    res.json(cast);
  } catch (err) {
    console.error('Error updating cast:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

// @route   DELETE /api/cast/:id
// @desc    Delete cast
// @access  Protected (Admin/Moderator)
router.delete('/:id', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const cast = await Cast.deleteById(req.params.id);
    if (!cast) {
      return res.status(404).json({ message: 'Distribuția nu a fost găsită.' });
    }
    res.json({ message: 'Distribuția a fost ștearsă cu succes.' });
  } catch (err) {
    console.error('Error deleting cast:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

module.exports = router;
