const express = require('express');
const router = express.Router();
const Performance = require('../models/Performance');
const Production = require('../models/Production');
const { protect, moderatorOrAdmin, moderatorWithInstitution, filterByInstitution } = require('../middleware/auth');

// @route   GET /api/performances
// @desc    Get all performances with optional filtering
// @access  Public
router.get('/', filterByInstitution, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const sort = req.query.sort || 'dateAsc';
    const filters = {};
    
    if (req.query.productionId) filters.productionId = req.query.productionId;
    if (req.query.hallId) filters.hallId = req.query.hallId;
    if (req.query.date) filters.date = req.query.date;
    
    // For moderators with institution assignment, filter by their institution
    if (req.user && req.user.role === 'moderator' && req.user.institution_id) {
      filters.institutionId = req.user.institution_id;
    }
    
    const result = await Performance.findAll(filters, page, limit, sort);
    res.json(result);
  } catch (err) {
    console.error('Error in GET /api/performances:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

// @route   GET /api/performances/count
// @desc    Get total number of performances
// @access  Public
router.get('/count', async (req, res) => {
  try {
    const count = await Performance.count();
    res.json({ count });
  } catch (err) {
    console.error('Error counting performances:', err);
    res.status(500).json({ message: 'Eroare la numărare reprezentații.' });
  }
});

// @route   GET /api/performances/:id
// @desc    Get performance by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const performance = await Performance.findById(req.params.id);
    if (!performance) {
      return res.status(404).json({ message: 'Reprezentația nu a fost găsită.' });
    }
    res.json(performance);
  } catch (err) {
    console.error('Error fetching performance:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

// @route   POST /api/performances
// @desc    Create new performance
// @access  Protected (Admin/Moderator)
router.post('/', protect, moderatorWithInstitution, async (req, res) => {
  try {
    const { productionId, hallId, performanceTypeId, date, time, duration, description, ticketPrice, availableSeats } = req.body;
    
    if (!productionId || !date) {
      return res.status(400).json({ message: 'ID-ul producției și data sunt obligatorii.' });
    }

    // For moderators, verify they can only create performances for productions from their institution
    if (req.user.role === 'moderator' && req.user.institution_id) {
      const production = await Production.findById(productionId);
      if (!production) {
        return res.status(404).json({ message: 'Production not found' });
      }
      
      if (production.institution_id !== req.user.institution_id) {
        return res.status(403).json({ 
          message: 'Moderators can only create performances for productions from their assigned institution' 
        });
      }
    }

    const performance = await Performance.create({ 
      productionId, hallId, performanceTypeId, date, time, duration, description, ticketPrice, availableSeats 
    });
    res.status(201).json(performance);
  } catch (err) {
    console.error('Error creating performance:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

// @route   PUT /api/performances/:id
// @desc    Update performance
// @access  Protected (Admin/Moderator)
router.put('/:id', protect, moderatorWithInstitution, async (req, res) => {
  try {
    const { productionId, hallId, performanceTypeId, date, time, duration, description, ticketPrice, availableSeats } = req.body;
    
    if (!productionId || !date) {
      return res.status(400).json({ message: 'ID-ul producției și data sunt obligatorii.' });
    }

    // Check if performance exists and get current production info
    const existingPerformance = await Performance.findById(req.params.id);
    if (!existingPerformance) {
      return res.status(404).json({ message: 'Reprezentația nu a fost găsită.' });
    }

    // For moderators, verify they can only update performances from their institution
    if (req.user.role === 'moderator' && req.user.institution_id) {
      const currentProduction = await Production.findById(existingPerformance.production_id);
      if (currentProduction && currentProduction.institution_id !== req.user.institution_id) {
        return res.status(403).json({ 
          message: 'Moderators can only update performances from their assigned institution' 
        });
      }

      // If changing production, verify new production is also from their institution
      if (productionId !== existingPerformance.production_id) {
        const newProduction = await Production.findById(productionId);
        if (!newProduction) {
          return res.status(404).json({ message: 'New production not found' });
        }
        
        if (newProduction.institution_id !== req.user.institution_id) {
          return res.status(403).json({ 
            message: 'Moderators can only assign performances to productions from their assigned institution' 
          });
        }
      }
    }

    const performance = await Performance.updateById(req.params.id, { 
      productionId, hallId, performanceTypeId, date, time, duration, description, ticketPrice, availableSeats 
    });
    
    if (!performance) {
      return res.status(404).json({ message: 'Reprezentația nu a fost găsită.' });
    }

    res.json(performance);
  } catch (err) {
    console.error('Error updating performance:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

// @route   DELETE /api/performances/:id
// @desc    Delete performance
// @access  Protected (Admin/Moderator)
router.delete('/:id', protect, moderatorWithInstitution, async (req, res) => {
  try {
    // Check if performance exists and get production info for authorization
    const existingPerformance = await Performance.findById(req.params.id);
    if (!existingPerformance) {
      return res.status(404).json({ message: 'Reprezentația nu a fost găsită.' });
    }

    // For moderators, verify they can only delete performances from their institution
    if (req.user.role === 'moderator' && req.user.institution_id) {
      const production = await Production.findById(existingPerformance.production_id);
      if (production && production.institution_id !== req.user.institution_id) {
        return res.status(403).json({ 
          message: 'Moderators can only delete performances from their assigned institution' 
        });
      }
    }

    const performance = await Performance.deleteById(req.params.id);
    
    if (!performance) {
      return res.status(404).json({ message: 'Reprezentația nu a fost găsită.' });
    }

    res.json({ message: 'Reprezentația a fost ștearsă cu succes.' });
  } catch (err) {
    console.error('Error deleting performance:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

module.exports = router;
