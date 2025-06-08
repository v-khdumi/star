const express = require('express');
const router = express.Router();
const StagePlay = require('../models/StagePlay');
const { protect, moderatorOrAdmin } = require('../middleware/auth');

// Get all stage plays with optional filters
router.get('/', async (req, res) => {
  try {
    const { 
      production_id, 
      hall_id, 
      status, 
      premiere_only,
      date_from, 
      date_to,
      page = 1, 
      limit = 10 
    } = req.query;
    
    const filters = {};
    if (production_id) filters.production_id = production_id;
    if (hall_id) filters.hall_id = hall_id;
    if (status) filters.status = status;
    if (premiere_only === 'true') filters.premiere = true;
    if (date_from) filters.date_from = date_from;
    if (date_to) filters.date_to = date_to;
    
    const stagePlays = await StagePlay.findAll(filters, parseInt(page), parseInt(limit));
    res.json(stagePlays);
  } catch (error) {
    console.error('Error fetching stage plays:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get stage play by ID
router.get('/:id', async (req, res) => {
  try {
    const stagePlay = await StagePlay.findById(req.params.id);
    if (!stagePlay) {
      return res.status(404).json({ error: 'Stage play not found' });
    }
    res.json(stagePlay);
  } catch (error) {
    console.error('Error fetching stage play:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get stage plays by production ID
router.get('/production/:productionId', async (req, res) => {
  try {
    const stagePlays = await StagePlay.findByProductionId(req.params.productionId);
    res.json(stagePlays);
  } catch (error) {
    console.error('Error fetching stage plays for production:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get stage plays by hall ID
router.get('/hall/:hallId', async (req, res) => {
  try {
    const stagePlays = await StagePlay.findByHallId(req.params.hallId);
    res.json(stagePlays);
  } catch (error) {
    console.error('Error fetching stage plays for hall:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get stage play statistics
router.get('/:id/statistics', async (req, res) => {
  try {
    const statistics = await StagePlay.getStatistics(req.params.id);
    if (!statistics) {
      return res.status(404).json({ error: 'Stage play not found' });
    }
    res.json(statistics);
  } catch (error) {
    console.error('Error fetching stage play statistics:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create new stage play
router.post('/', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const stagePlay = await StagePlay.create(req.body);
    res.status(201).json(stagePlay);
  } catch (error) {
    console.error('Error creating stage play:', error);
    if (error.message.includes('Production not found') || 
        error.message.includes('Hall not found')) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update stage play
router.put('/:id', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const stagePlay = await StagePlay.update(req.params.id, req.body);
    if (!stagePlay) {
      return res.status(404).json({ error: 'Stage play not found' });
    }
    res.json(stagePlay);
  } catch (error) {
    console.error('Error updating stage play:', error);
    if (error.message.includes('Production not found') || 
        error.message.includes('Hall not found')) {
      return res.status(400).json({ error: error.message });
    }
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update stage play status
router.patch('/:id/status', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    if (!['scheduled', 'performed', 'cancelled', 'postponed'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }
    
    const stagePlay = await StagePlay.updateStatus(req.params.id, status);
    if (!stagePlay) {
      return res.status(404).json({ error: 'Stage play not found' });
    }
    res.json(stagePlay);
  } catch (error) {
    console.error('Error updating stage play status:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Update ticket sales
router.patch('/:id/tickets', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { tickets_sold } = req.body;
    if (typeof tickets_sold !== 'number' || tickets_sold < 0) {
      return res.status(400).json({ error: 'Invalid tickets sold count' });
    }
    
    const stagePlay = await StagePlay.updateTicketsSold(req.params.id, tickets_sold);
    if (!stagePlay) {
      return res.status(404).json({ error: 'Stage play not found' });
    }
    res.json(stagePlay);
  } catch (error) {
    console.error('Error updating tickets sold:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Batch update stage plays
router.patch('/batch/update', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { stage_play_ids, updates } = req.body;
    
    if (!Array.isArray(stage_play_ids) || stage_play_ids.length === 0) {
      return res.status(400).json({ error: 'stage_play_ids must be a non-empty array' });
    }
    
    const result = await StagePlay.batchUpdate(stage_play_ids, updates);
    res.json({ message: 'Stage plays updated successfully', updated_count: result.length });
  } catch (error) {
    console.error('Error batch updating stage plays:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Delete stage play
router.delete('/:id', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const deleted = await StagePlay.delete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Stage play not found' });
    }
    res.json({ message: 'Stage play deleted successfully' });
  } catch (error) {
    console.error('Error deleting stage play:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Batch delete stage plays
router.delete('/batch/delete', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const { stage_play_ids } = req.body;
    
    if (!Array.isArray(stage_play_ids) || stage_play_ids.length === 0) {
      return res.status(400).json({ error: 'stage_play_ids must be a non-empty array' });
    }
    
    const deletedCount = await StagePlay.batchDelete(stage_play_ids);
    res.json({ message: 'Stage plays deleted successfully', deleted_count: deletedCount });
  } catch (error) {
    console.error('Error batch deleting stage plays:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
