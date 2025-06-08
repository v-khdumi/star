const express = require('express');
const router = express.Router();
const PersonPerformance = require('../models/PersonPerformance');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/authorize');

// Get all person performances
router.get('/', protect, async (req, res) => {
  try {
    const personPerformances = await PersonPerformance.findAll();
    res.json(personPerformances.rows);
  } catch (error) {
    console.error('Error fetching person performances:', error);
    res.status(500).json({ 
      error: 'Failed to fetch person performances',
      details: error.message 
    });
  }
});

// Get person performance by ID
router.get('/:id', protect, async (req, res) => {
  try {
    const personPerformance = await PersonPerformance.findById(req.params.id);
    if (!personPerformance) {
      return res.status(404).json({ error: 'Person performance not found' });
    }
    res.json(personPerformance);
  } catch (error) {
    console.error('Error fetching person performance:', error);
    res.status(500).json({ 
      error: 'Failed to fetch person performance',
      details: error.message 
    });
  }
});

// Get performance types for a specific person
router.get('/person/:personId', protect, async (req, res) => {
  try {
    const personPerformances = await PersonPerformance.findByPersonId(req.params.personId);
    res.json(personPerformances.rows);
  } catch (error) {
    console.error('Error fetching person performances by person ID:', error);
    res.status(500).json({ 
      error: 'Failed to fetch person performances',
      details: error.message 
    });
  }
});

// Get persons for a specific performance type
router.get('/performance-type/:performanceTypeId', protect, async (req, res) => {
  try {
    const personPerformances = await PersonPerformance.findByPerformanceTypeId(req.params.performanceTypeId);
    res.json(personPerformances.rows);
  } catch (error) {
    console.error('Error fetching persons by performance type:', error);
    res.status(500).json({ 
      error: 'Failed to fetch persons by performance type',
      details: error.message 
    });
  }
});

// Create a new person performance relationship
router.post('/', protect, authorize(['admin', 'editor']), async (req, res) => {
  try {
    const { personId, performanceTypeId } = req.body;
    
    if (!personId || !performanceTypeId) {
      return res.status(400).json({ 
        error: 'Person ID and Performance Type ID are required' 
      });
    }

    const personPerformanceData = {
      personId,
      performanceTypeId,
      createdBy: req.user.id
    };

    const newPersonPerformance = await PersonPerformance.create(personPerformanceData);
    res.status(201).json(newPersonPerformance);
  } catch (error) {
    console.error('Error creating person performance:', error);
    if (error.message.includes('already has this performance type')) {
      return res.status(409).json({ 
        error: 'Person already has this performance type capability',
        details: error.message 
      });
    }
    res.status(500).json({ 
      error: 'Failed to create person performance',
      details: error.message 
    });
  }
});

// Bulk create person performance relationships
router.post('/bulk', protect, authorize(['admin', 'editor']), async (req, res) => {
  try {
    const { personId, performanceTypeIds } = req.body;
    
    if (!personId || !Array.isArray(performanceTypeIds) || performanceTypeIds.length === 0) {
      return res.status(400).json({ 
        error: 'Person ID and Performance Type IDs array are required' 
      });
    }

    const newPersonPerformances = await PersonPerformance.bulkCreate(
      personId, 
      performanceTypeIds, 
      req.user.id
    );
    res.status(201).json(newPersonPerformances);
  } catch (error) {
    console.error('Error bulk creating person performances:', error);
    res.status(500).json({ 
      error: 'Failed to bulk create person performances',
      details: error.message 
    });
  }
});

// Update a person performance relationship
router.put('/:id', protect, authorize(['admin', 'editor']), async (req, res) => {
  try {
    const { personId, performanceTypeId } = req.body;
    
    if (!personId || !performanceTypeId) {
      return res.status(400).json({ 
        error: 'Person ID and Performance Type ID are required' 
      });
    }

    const personPerformanceData = {
      personId,
      performanceTypeId,
      updatedBy: req.user.id
    };

    const updatedPersonPerformance = await PersonPerformance.update(req.params.id, personPerformanceData);
    
    if (!updatedPersonPerformance) {
      return res.status(404).json({ error: 'Person performance not found' });
    }

    res.json(updatedPersonPerformance);
  } catch (error) {
    console.error('Error updating person performance:', error);
    if (error.message.includes('already has this performance type')) {
      return res.status(409).json({ 
        error: 'Person already has this performance type capability',
        details: error.message 
      });
    }
    res.status(500).json({ 
      error: 'Failed to update person performance',
      details: error.message 
    });
  }
});

// Delete a person performance relationship
router.delete('/:id', protect, authorize(['admin', 'editor']), async (req, res) => {
  try {
    const deletedPersonPerformance = await PersonPerformance.delete(req.params.id);
    
    if (!deletedPersonPerformance) {
      return res.status(404).json({ error: 'Person performance not found' });
    }

    res.json({ 
      message: 'Person performance deleted successfully',
      deletedPersonPerformance 
    });
  } catch (error) {
    console.error('Error deleting person performance:', error);
    res.status(500).json({ 
      error: 'Failed to delete person performance',
      details: error.message 
    });
  }
});

// Delete all performance types for a person
router.delete('/person/:personId', protect, authorize(['admin', 'editor']), async (req, res) => {
  try {
    const deletedPersonPerformances = await PersonPerformance.deleteByPersonId(req.params.personId);
    res.json({ 
      message: `Deleted ${deletedPersonPerformances.length} performance type(s) for person`,
      deletedPersonPerformances 
    });
  } catch (error) {
    console.error('Error deleting person performances by person ID:', error);
    res.status(500).json({ 
      error: 'Failed to delete person performances',
      details: error.message 
    });
  }
});

// Get performance statistics
router.get('/statistics/summary', protect, async (req, res) => {
  try {
    const statistics = await PersonPerformance.getStatistics();
    res.json(statistics.rows);
  } catch (error) {
    console.error('Error fetching person performance statistics:', error);
    res.status(500).json({ 
      error: 'Failed to fetch statistics',
      details: error.message 
    });
  }
});

module.exports = router;
