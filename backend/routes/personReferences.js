const express = require('express');
const router = express.Router();
const PersonReference = require('../models/PersonReference');
const { protect, moderatorOrAdmin } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

// Get all person references with optional filters
router.get('/', async (req, res) => {
  try {
    const { 
      person_id, 
      reference_type, 
      is_active,
      search,
      page = 1, 
      limit = 10 
    } = req.query;
    
    let result;
    
    if (search) {
      result = await PersonReference.search(search, parseInt(page), parseInt(limit));
    } else {
      const filters = {};
      if (person_id) filters.person_id = person_id;
      if (reference_type) filters.reference_type = reference_type;
      if (is_active !== undefined) filters.is_active = is_active === 'true';
      
      result = await PersonReference.findAll(filters, parseInt(page), parseInt(limit));
    }
    
    res.json(result);
  } catch (error) {
    console.error('Error fetching person references:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get person reference by ID
router.get('/:id', async (req, res) => {
  try {
    const reference = await PersonReference.findById(req.params.id);
    if (!reference) {
      return res.status(404).json({ error: 'Person reference not found' });
    }
    res.json(reference);
  } catch (error) {
    console.error('Error fetching person reference:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get references by person ID
router.get('/person/:personId', async (req, res) => {
  try {
    const { active_only = 'false' } = req.query;
    const references = await PersonReference.findByPersonId(
      req.params.personId,
      active_only === 'true'
    );
    res.json(references);
  } catch (error) {
    console.error('Error fetching references for person:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get references by type
router.get('/type/:type', async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const result = await PersonReference.findByType(
      req.params.type,
      parseInt(page),
      parseInt(limit)
    );
    res.json(result);
  } catch (error) {
    console.error('Error fetching references by type:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get reference types
router.get('/stats/types', async (req, res) => {
  try {
    const types = await PersonReference.getReferenceTypes();
    res.json(types);
  } catch (error) {
    console.error('Error fetching reference types:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get person reference statistics
router.get('/stats/overview', protect, async (req, res) => {
  try {
    const statistics = await PersonReference.getStatistics();
    res.json(statistics);
  } catch (error) {
    console.error('Error fetching person reference statistics:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create new person reference
router.post('/', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const reference = await PersonReference.create(req.body);
    res.status(201).json(reference);
  } catch (error) {
    console.error('Error creating person reference:', error);
    if (error.message.includes('required') || error.message.includes('not found')) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update person reference
router.put('/:id', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const reference = await PersonReference.update(req.params.id, req.body);
    if (!reference) {
      return res.status(404).json({ error: 'Person reference not found' });
    }
    res.json(reference);
  } catch (error) {
    console.error('Error updating person reference:', error);
    if (error.message.includes('not found')) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update ranks for multiple references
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
    
    await PersonReference.updateRanks(rank_updates);
    res.json({ message: 'Ranks updated successfully' });
  } catch (error) {
    console.error('Error updating reference ranks:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Batch update person references
router.patch('/batch/update', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { reference_ids, updates } = req.body;
    
    if (!Array.isArray(reference_ids) || reference_ids.length === 0) {
      return res.status(400).json({ error: 'reference_ids must be a non-empty array' });
    }
    
    const result = await PersonReference.batchUpdate(reference_ids, updates);
    res.json({ message: 'Person references updated successfully', updated_count: result.length });
  } catch (error) {
    console.error('Error batch updating person references:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete person reference
router.delete('/:id', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const deleted = await PersonReference.delete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Person reference not found' });
    }
    res.json({ message: 'Person reference deleted successfully' });
  } catch (error) {
    console.error('Error deleting person reference:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Batch delete person references
router.delete('/batch/delete', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { reference_ids } = req.body;
    
    if (!Array.isArray(reference_ids) || reference_ids.length === 0) {
      return res.status(400).json({ error: 'reference_ids must be a non-empty array' });
    }
    
    const deletedCount = await PersonReference.batchDelete(reference_ids);
    res.json({ message: 'Person references deleted successfully', deleted_count: deletedCount });
  } catch (error) {
    console.error('Error batch deleting person references:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
