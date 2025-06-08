const express = require('express');
const router = express.Router();
const WorkPerformance = require('../models/WorkPerformance');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

// Get all work performances
router.get('/', protect, async (req, res) => {
  try {
    const workPerformances = await WorkPerformance.findAll();
    res.json(workPerformances.rows);
  } catch (error) {
    console.error('Error fetching work performances:', error);
    res.status(500).json({ 
      error: 'Failed to fetch work performances',
      details: error.message 
    });
  }
});

// Search work performances with filters
router.get('/search', protect, async (req, res) => {
  try {
    const filters = {
      workTitle: req.query.workTitle,
      performerName: req.query.performerName,
      performanceTypeId: req.query.performanceTypeId
    };

    const workPerformances = await WorkPerformance.search(filters);
    res.json(workPerformances.rows);
  } catch (error) {
    console.error('Error searching work performances:', error);
    res.status(500).json({ 
      error: 'Failed to search work performances',
      details: error.message 
    });
  }
});

// Get work performance by ID
router.get('/:id', protect, async (req, res) => {
  try {
    const workPerformance = await WorkPerformance.findById(req.params.id);
    if (!workPerformance) {
      return res.status(404).json({ error: 'Work performance not found' });
    }
    res.json(workPerformance);
  } catch (error) {
    console.error('Error fetching work performance:', error);
    res.status(500).json({ 
      error: 'Failed to fetch work performance',
      details: error.message 
    });
  }
});

// Get performances for a specific work
router.get('/work/:workId', protect, async (req, res) => {
  try {
    const workPerformances = await WorkPerformance.findByWorkId(req.params.workId);
    res.json(workPerformances.rows);
  } catch (error) {
    console.error('Error fetching work performances by work ID:', error);
    res.status(500).json({ 
      error: 'Failed to fetch work performances',
      details: error.message 
    });
  }
});

// Get works for a specific performer
router.get('/performer/:performerId', protect, async (req, res) => {
  try {
    const workPerformances = await WorkPerformance.findByPerformerId(req.params.performerId);
    res.json(workPerformances.rows);
  } catch (error) {
    console.error('Error fetching work performances by performer ID:', error);
    res.status(500).json({ 
      error: 'Failed to fetch work performances',
      details: error.message 
    });
  }
});

// Get performances by performance type
router.get('/performance-type/:performanceTypeId', protect, async (req, res) => {
  try {
    const workPerformances = await WorkPerformance.findByPerformanceTypeId(req.params.performanceTypeId);
    res.json(workPerformances.rows);
  } catch (error) {
    console.error('Error fetching work performances by performance type:', error);
    res.status(500).json({ 
      error: 'Failed to fetch work performances',
      details: error.message 
    });
  }
});

// Create a new work performance relationship
router.post('/', protect, authorize(['admin', 'editor']), async (req, res) => {
  try {
    const { 
      workId, 
      performerId, 
      performanceTypeId, 
      personVariantId, 
      rank, 
      notes 
    } = req.body;
    
    if (!workId || !performerId || !performanceTypeId) {
      return res.status(400).json({ 
        error: 'Work ID, Performer ID, and Performance Type ID are required' 
      });
    }

    const workPerformanceData = {
      workId,
      performerId,
      performanceTypeId,
      personVariantId,
      rank,
      notes,
      createdBy: req.user.id
    };

    const newWorkPerformance = await WorkPerformance.create(workPerformanceData);
    res.status(201).json(newWorkPerformance);
  } catch (error) {
    console.error('Error creating work performance:', error);
    res.status(500).json({ 
      error: 'Failed to create work performance',
      details: error.message 
    });
  }
});

// Bulk create work performance relationships
router.post('/bulk', protect, authorize(['admin', 'editor']), async (req, res) => {
  try {
    const { workId, performances } = req.body;
    
    if (!workId || !Array.isArray(performances) || performances.length === 0) {
      return res.status(400).json({ 
        error: 'Work ID and performances array are required' 
      });
    }

    // Validate each performance object
    for (const performance of performances) {
      if (!performance.performerId || !performance.performanceTypeId) {
        return res.status(400).json({ 
          error: 'Each performance must have performerId and performanceTypeId' 
        });
      }
    }

    const newWorkPerformances = await WorkPerformance.bulkCreate(
      workId, 
      performances, 
      req.user.id
    );
    res.status(201).json(newWorkPerformances);
  } catch (error) {
    console.error('Error bulk creating work performances:', error);
    res.status(500).json({ 
      error: 'Failed to bulk create work performances',
      details: error.message 
    });
  }
});

// Update a work performance relationship
router.put('/:id', protect, authorize(['admin', 'editor']), async (req, res) => {
  try {
    const { 
      workId, 
      performerId, 
      performanceTypeId, 
      personVariantId, 
      rank, 
      notes 
    } = req.body;
    
    if (!workId || !performerId || !performanceTypeId) {
      return res.status(400).json({ 
        error: 'Work ID, Performer ID, and Performance Type ID are required' 
      });
    }

    const workPerformanceData = {
      workId,
      performerId,
      performanceTypeId,
      personVariantId,
      rank,
      notes,
      updatedBy: req.user.id
    };

    const updatedWorkPerformance = await WorkPerformance.update(req.params.id, workPerformanceData);
    
    if (!updatedWorkPerformance) {
      return res.status(404).json({ error: 'Work performance not found' });
    }

    res.json(updatedWorkPerformance);
  } catch (error) {
    console.error('Error updating work performance:', error);
    res.status(500).json({ 
      error: 'Failed to update work performance',
      details: error.message 
    });
  }
});

// Delete a work performance relationship
router.delete('/:id', protect, authorize(['admin', 'editor']), async (req, res) => {
  try {
    const deletedWorkPerformance = await WorkPerformance.delete(req.params.id);
    
    if (!deletedWorkPerformance) {
      return res.status(404).json({ error: 'Work performance not found' });
    }

    res.json({ 
      message: 'Work performance deleted successfully',
      deletedWorkPerformance 
    });
  } catch (error) {
    console.error('Error deleting work performance:', error);
    res.status(500).json({ 
      error: 'Failed to delete work performance',
      details: error.message 
    });
  }
});

// Delete all performances for a work
router.delete('/work/:workId', protect, authorize(['admin', 'editor']), async (req, res) => {
  try {
    const deletedWorkPerformances = await WorkPerformance.deleteByWorkId(req.params.workId);
    res.json({ 
      message: `Deleted ${deletedWorkPerformances.length} performance(s) for work`,
      deletedWorkPerformances 
    });
  } catch (error) {
    console.error('Error deleting work performances by work ID:', error);
    res.status(500).json({ 
      error: 'Failed to delete work performances',
      details: error.message 
    });
  }
});

// Delete all performances for a performer
router.delete('/performer/:performerId', protect, authorize(['admin', 'editor']), async (req, res) => {
  try {
    const deletedWorkPerformances = await WorkPerformance.deleteByPerformerId(req.params.performerId);
    res.json({ 
      message: `Deleted ${deletedWorkPerformances.length} performance(s) for performer`,
      deletedWorkPerformances 
    });
  } catch (error) {
    console.error('Error deleting work performances by performer ID:', error);
    res.status(500).json({ 
      error: 'Failed to delete work performances',
      details: error.message 
    });
  }
});

// Get work performance statistics
router.get('/statistics/works', protect, async (req, res) => {
  try {
    const statistics = await WorkPerformance.getWorkStatistics();
    res.json(statistics.rows);
  } catch (error) {
    console.error('Error fetching work performance statistics:', error);
    res.status(500).json({ 
      error: 'Failed to fetch work statistics',
      details: error.message 
    });
  }
});

// Get performer performance statistics
router.get('/statistics/performers', protect, async (req, res) => {
  try {
    const statistics = await WorkPerformance.getPerformerStatistics();
    res.json(statistics.rows);
  } catch (error) {
    console.error('Error fetching performer performance statistics:', error);
    res.status(500).json({ 
      error: 'Failed to fetch performer statistics',
      details: error.message 
    });
  }
});

module.exports = router;
