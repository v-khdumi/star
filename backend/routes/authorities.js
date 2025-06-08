const express = require('express');
const router = express.Router();
const Authority = require('../models/Authority');
const { protect, adminOnly } = require('../middleware/auth');

// Get all authorities with optional search
router.get('/', async (req, res) => {
  try {
    const { search, page = 1, limit = 10 } = req.query;
    
    let result;
    if (search) {
      result = await Authority.search(search, parseInt(page), parseInt(limit));
    } else {
      result = await Authority.findAll(parseInt(page), parseInt(limit));
    }
    
    res.json(result);
  } catch (error) {
    console.error('Error fetching authorities:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get authority by ID
router.get('/:id', async (req, res) => {
  try {
    const authority = await Authority.findById(req.params.id);
    if (!authority) {
      return res.status(404).json({ error: 'Authority not found' });
    }
    res.json(authority);
  } catch (error) {
    console.error('Error fetching authority:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get authority by name
router.get('/name/:name', async (req, res) => {
  try {
    const authority = await Authority.findByName(req.params.name);
    if (!authority) {
      return res.status(404).json({ error: 'Authority not found' });
    }
    res.json(authority);
  } catch (error) {
    console.error('Error fetching authority by name:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get users with specific authority
router.get('/:id/users', protect, async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const result = await Authority.getUsers(req.params.id, parseInt(page), parseInt(limit));
    res.json(result);
  } catch (error) {
    console.error('Error fetching users for authority:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get authority statistics
router.get('/stats/overview', protect, adminOnly, async (req, res) => {
  try {
    const statistics = await Authority.getStatistics();
    res.json(statistics);
  } catch (error) {
    console.error('Error fetching authority statistics:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create new authority
router.post('/', protect, adminOnly, async (req, res) => {
  try {
    const authority = await Authority.create(req.body);
    res.status(201).json(authority);
  } catch (error) {
    console.error('Error creating authority:', error);
    if (error.message.includes('required')) {
      return res.status(400).json({ error: error.message });
    }
    if (error.code === '23505') { // Unique constraint violation
      return res.status(409).json({ error: 'Authority name already exists' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update authority
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {
    const authority = await Authority.update(req.params.id, req.body);
    if (!authority) {
      return res.status(404).json({ error: 'Authority not found' });
    }
    res.json(authority);
  } catch (error) {
    console.error('Error updating authority:', error);
    if (error.code === '23505') { // Unique constraint violation
      return res.status(409).json({ error: 'Authority name already exists' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Batch update authorities
router.patch('/batch/update', protect, adminOnly, async (req, res) => {
  try {
    const { authority_ids, updates } = req.body;
    
    if (!Array.isArray(authority_ids) || authority_ids.length === 0) {
      return res.status(400).json({ error: 'authority_ids must be a non-empty array' });
    }
    
    const result = await Authority.batchUpdate(authority_ids, updates);
    res.json({ message: 'Authorities updated successfully', updated_count: result.length });
  } catch (error) {
    console.error('Error batch updating authorities:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete authority
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const deleted = await Authority.delete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Authority not found' });
    }
    res.json({ message: 'Authority deleted successfully' });
  } catch (error) {
    console.error('Error deleting authority:', error);
    if (error.message.includes('being used')) {
      return res.status(409).json({ error: error.message });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Batch delete authorities
router.delete('/batch/delete', protect, adminOnly, async (req, res) => {
  try {
    const { authority_ids } = req.body;
    
    if (!Array.isArray(authority_ids) || authority_ids.length === 0) {
      return res.status(400).json({ error: 'authority_ids must be a non-empty array' });
    }
    
    const deletedCount = await Authority.batchDelete(authority_ids);
    res.json({ message: 'Authorities deleted successfully', deleted_count: deletedCount });
  } catch (error) {
    console.error('Error batch deleting authorities:', error);
    if (error.message.includes('being used')) {
      return res.status(409).json({ error: error.message });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
