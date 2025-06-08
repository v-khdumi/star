const express = require('express');
const router = express.Router();
const Group = require('../models/Group');
const { protect } = require('../middleware/auth');  // Fixed: Import the specific protect middleware
const mongoose = require('mongoose');

// @route   GET /api/groups
// @desc    Get all groups
// @access  Public
router.get('/', async (req, res) => {
  try {
    // Folosește metoda SQL, fără populate
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const filters = {};
    if (req.query.name) filters.name = req.query.name;
    if (req.query.type) filters.type = req.query.type;
    if (req.query.institutionId) filters.institutionId = req.query.institutionId;
    if (req.query.directorId) filters.directorId = req.query.directorId;
    if (req.query.personId) filters.personId = req.query.personId;
    if (req.query.year) filters.year = req.query.year;
    const result = await Group.findAll(filters, page, limit);
    res.json(result);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET /api/groups/:id
// @desc    Get group by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    // Folosește metoda SQL, fără populate
    const group = await Group.findByIdWithRelated(req.params.id);
    if (!group) {
      return res.status(404).json({ msg: 'Group not found' });
    }
    res.json(group);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   POST /api/groups
// @desc    Create a group
// @access  Private
router.post('/', protect, async (req, res) => {
  try {
    const newGroup = new Group({
      ...req.body,
      createdBy: req.user.id,
      updatedBy: req.user.id
    });

    const group = await newGroup.save();
    res.json(group);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   PUT /api/groups/:id
// @desc    Update a group
// @access  Private
router.put('/:id', protect, async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({ msg: 'Group not found' });
    }

    // Update fields
    Object.keys(req.body).forEach(key => {
      group[key] = req.body[key];
    });
    
    group.updatedBy = req.user.id;
    group.updatedAt = Date.now();

    await group.save();
    res.json(group);
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Group not found' });
    }
    res.status(500).send('Server Error');
  }
});

// @route   DELETE /api/groups/:id
// @desc    Delete a group
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const group = await Group.findById(req.params.id);

    if (!group) {
      return res.status(404).json({ msg: 'Group not found' });
    }

    await group.remove();
    res.json({ msg: 'Group removed' });
  } catch (err) {
    console.error(err.message);
    if (err.kind === 'ObjectId') {
      return res.status(404).json({ msg: 'Group not found' });
    }
    res.status(500).send('Server Error');
  }
});

// @route   GET /api/groups/type/:type
// @desc    Get groups by type
// @access  Public
router.get('/type/:type', async (req, res) => {
  try {
    const groups = await Group.find({ type: req.params.type })
      .populate('institution', 'name')
      .populate('director', 'name')
      .sort({ name: 1 });
    res.json(groups);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET /api/groups/institution/:institutionId
// @desc    Get groups by institution
// @access  Public
router.get('/institution/:institutionId', async (req, res) => {
  try {
    const groups = await Group.find({ institution: req.params.institutionId })
      .populate('director', 'name')
      .sort({ name: 1 });
    res.json(groups);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

module.exports = router;