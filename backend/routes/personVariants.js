const express = require('express');
const router = express.Router();
const PersonVariant = require('../models/PersonVariant');
const { protect, moderatorOrAdmin } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

// Get all person variants with optional filters
router.get('/', async (req, res) => {
  try {
    const { 
      person_id, 
      variant_type, 
      is_active,
      search,
      page = 1, 
      limit = 10 
    } = req.query;
    
    let result;
    
    if (search) {
      result = await PersonVariant.search(search, parseInt(page), parseInt(limit));
    } else {
      const filters = {};
      if (person_id) filters.person_id = person_id;
      if (variant_type) filters.variant_type = variant_type;
      if (is_active !== undefined) filters.is_active = is_active === 'true';
      
      result = await PersonVariant.findAll(filters, parseInt(page), parseInt(limit));
    }
    
    res.json(result);
  } catch (error) {
    console.error('Error fetching person variants:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get person variant by ID
router.get('/:id', async (req, res) => {
  try {
    const variant = await PersonVariant.findById(req.params.id);
    if (!variant) {
      return res.status(404).json({ error: 'Person variant not found' });
    }
    res.json(variant);
  } catch (error) {
    console.error('Error fetching person variant:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get variants by person ID
router.get('/person/:personId', async (req, res) => {
  try {
    const { active_only = 'false' } = req.query;
    const variants = await PersonVariant.findByPersonId(
      req.params.personId,
      active_only === 'true'
    );
    res.json(variants);
  } catch (error) {
    console.error('Error fetching variants for person:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get variants by type
router.get('/type/:type', async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const result = await PersonVariant.findByType(
      req.params.type,
      parseInt(page),
      parseInt(limit)
    );
    res.json(result);
  } catch (error) {
    console.error('Error fetching variants by type:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get variant types
router.get('/stats/types', async (req, res) => {
  try {
    const types = await PersonVariant.getVariantTypes();
    res.json(types);
  } catch (error) {
    console.error('Error fetching variant types:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get person variant statistics
router.get('/stats/overview', protect, async (req, res) => {
  try {
    const statistics = await PersonVariant.getStatistics();
    res.json(statistics);
  } catch (error) {
    console.error('Error fetching person variant statistics:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create new person variant
router.post('/', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const variant = await PersonVariant.create(req.body);
    res.status(201).json(variant);
  } catch (error) {
    console.error('Error creating person variant:', error);
    if (error.message.includes('required') || error.message.includes('not found')) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update person variant
router.put('/:id', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const variant = await PersonVariant.update(req.params.id, req.body);
    if (!variant) {
      return res.status(404).json({ error: 'Person variant not found' });
    }
    res.json(variant);
  } catch (error) {
    console.error('Error updating person variant:', error);
    if (error.message.includes('not found')) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update ranks for multiple variants
router.patch('/ranks/update', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { rank_updates } = req.body;
    
    if (!Array.isArray(rank_updates) || rank_updates.length === 0) {
      return res.status(400).json({ error: 'rank_updates must be a non-empty array' });
    }
    
    // Validate rank_updates structure
    for (const update of rank_updates) {
      if (!update.id || typeof update.rank !== 'number') {
        return res.status(400).json({ error: 'Each rank_update must have id and rank' });
      }
    }
    
    await PersonVariant.updateRanks(rank_updates);
    res.json({ message: 'Ranks updated successfully' });
  } catch (error) {
    console.error('Error updating variant ranks:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Batch update person variants
router.patch('/batch/update', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { variant_ids, updates } = req.body;
    
    if (!Array.isArray(variant_ids) || variant_ids.length === 0) {
      return res.status(400).json({ error: 'variant_ids must be a non-empty array' });
    }
    
    const result = await PersonVariant.batchUpdate(variant_ids, updates);
    res.json({ message: 'Person variants updated successfully', updated_count: result.length });
  } catch (error) {
    console.error('Error batch updating person variants:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete person variant
router.delete('/:id', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const deleted = await PersonVariant.delete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Person variant not found' });
    }
    res.json({ message: 'Person variant deleted successfully' });
  } catch (error) {
    console.error('Error deleting person variant:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Batch delete person variants
router.delete('/batch/delete', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { variant_ids } = req.body;
    
    if (!Array.isArray(variant_ids) || variant_ids.length === 0) {
      return res.status(400).json({ error: 'variant_ids must be a non-empty array' });
    }
    
    const deletedCount = await PersonVariant.batchDelete(variant_ids);
    res.json({ message: 'Person variants deleted successfully', deleted_count: deletedCount });
  } catch (error) {
    console.error('Error batch deleting person variants:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
