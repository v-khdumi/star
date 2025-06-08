const express = require('express');
const router = express.Router();
const WorkCategory = require('../models/WorkCategory');
const { protect, moderatorOrAdmin } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

// Get all work categories with optional filters and search
router.get('/', async (req, res) => {
  try {
    const { 
      is_active,
      search,
      page = 1, 
      limit = 10 
    } = req.query;
    
    let result;
    
    if (search) {
      result = await WorkCategory.search(search, parseInt(page), parseInt(limit));
    } else {
      const filters = {};
      if (is_active !== undefined) filters.is_active = is_active === 'true';
      
      result = await WorkCategory.findAll(filters, parseInt(page), parseInt(limit));
    }
    
    res.json(result);
  } catch (error) {
    console.error('Error fetching work categories:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get active work categories (simplified endpoint)
router.get('/active', async (req, res) => {
  try {
    const categories = await WorkCategory.getActive();
    res.json(categories);
  } catch (error) {
    console.error('Error fetching active work categories:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get work category by ID
router.get('/:id', async (req, res) => {
  try {
    const category = await WorkCategory.findById(req.params.id);
    if (!category) {
      return res.status(404).json({ error: 'Work category not found' });
    }
    res.json(category);
  } catch (error) {
    console.error('Error fetching work category:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get work category by name
router.get('/name/:name', async (req, res) => {
  try {
    const category = await WorkCategory.findByName(req.params.name);
    if (!category) {
      return res.status(404).json({ error: 'Work category not found' });
    }
    res.json(category);
  } catch (error) {
    console.error('Error fetching work category by name:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get works using specific category
router.get('/:id/works', async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const result = await WorkCategory.getWorks(req.params.id, parseInt(page), parseInt(limit));
    res.json(result);
  } catch (error) {
    console.error('Error fetching works for category:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get work category statistics
router.get('/stats/overview', protect, async (req, res) => {
  try {
    const statistics = await WorkCategory.getStatistics();
    res.json(statistics);
  } catch (error) {
    console.error('Error fetching work category statistics:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create new work category
router.post('/', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const category = await WorkCategory.create(req.body);
    res.status(201).json(category);
  } catch (error) {
    console.error('Error creating work category:', error);
    if (error.message.includes('required')) {
      return res.status(400).json({ error: error.message });
    }
    if (error.code === '23505') { // Unique constraint violation
      return res.status(409).json({ error: 'Work category name already exists' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update work category
router.put('/:id', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const category = await WorkCategory.update(req.params.id, req.body);
    if (!category) {
      return res.status(404).json({ error: 'Work category not found' });
    }
    res.json(category);
  } catch (error) {
    console.error('Error updating work category:', error);
    if (error.code === '23505') { // Unique constraint violation
      return res.status(409).json({ error: 'Work category name already exists' });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Activate work category
router.patch('/:id/activate', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const category = await WorkCategory.activate(req.params.id);
    if (!category) {
      return res.status(404).json({ error: 'Work category not found' });
    }
    res.json(category);
  } catch (error) {
    console.error('Error activating work category:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Deactivate work category
router.patch('/:id/deactivate', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const category = await WorkCategory.deactivate(req.params.id);
    if (!category) {
      return res.status(404).json({ error: 'Work category not found' });
    }
    res.json(category);
  } catch (error) {
    console.error('Error deactivating work category:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Batch update work categories
router.patch('/batch/update', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { category_ids, updates } = req.body;
    
    if (!Array.isArray(category_ids) || category_ids.length === 0) {
      return res.status(400).json({ error: 'category_ids must be a non-empty array' });
    }
    
    const result = await WorkCategory.batchUpdate(category_ids, updates);
    res.json({ message: 'Work categories updated successfully', updated_count: result.length });
  } catch (error) {
    console.error('Error batch updating work categories:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Batch deactivate work categories
router.patch('/batch/deactivate', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { category_ids } = req.body;
    
    if (!Array.isArray(category_ids) || category_ids.length === 0) {
      return res.status(400).json({ error: 'category_ids must be a non-empty array' });
    }
    
    const deactivatedCount = await WorkCategory.batchDeactivate(category_ids);
    res.json({ message: 'Work categories deactivated successfully', deactivated_count: deactivatedCount });
  } catch (error) {
    console.error('Error batch deactivating work categories:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete work category
router.delete('/:id', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const deleted = await WorkCategory.delete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Work category not found' });
    }
    res.json({ message: 'Work category deleted successfully' });
  } catch (error) {
    console.error('Error deleting work category:', error);
    if (error.message.includes('being used')) {
      return res.status(409).json({ error: error.message });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Batch delete work categories
router.delete('/batch/delete', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { category_ids } = req.body;
    
    if (!Array.isArray(category_ids) || category_ids.length === 0) {
      return res.status(400).json({ error: 'category_ids must be a non-empty array' });
    }
    
    const deletedCount = await WorkCategory.batchDelete(category_ids);
    res.json({ message: 'Work categories deleted successfully', deleted_count: deletedCount });
  } catch (error) {
    console.error('Error batch deleting work categories:', error);
    if (error.message.includes('being used')) {
      return res.status(409).json({ error: error.message });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
