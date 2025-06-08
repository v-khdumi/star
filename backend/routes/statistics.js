const express = require('express');
const router = express.Router();

// Import models that have count methods
const Production = require('../models/Production');
const Work = require('../models/Work');
const Person = require('../models/Person');
const Institution = require('../models/Institution');

// @route   GET /api/statistics
// @desc    Get general statistics for the application
// @access  Public
router.get('/', async (req, res) => {
  try {
    // Get counts for all main entities
    const [productions, works, persons, institutions] = await Promise.all([
      Production.count(),
      Work.count(),
      Person.count(),
      Institution.count()
    ]);

    const stats = {
      productions,
      works,
      persons,
      institutions
    };

    res.json(stats);
  } catch (error) {
    console.error('Error fetching statistics:', error);
    res.status(500).json({ 
      error: 'Server Error',
      message: 'Failed to fetch statistics'
    });
  }
});

module.exports = router;
