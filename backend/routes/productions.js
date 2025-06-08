const express = require('express');
const Production = require('../models/Production');
const Work = require('../models/Work');
const Institution = require('../models/Institution');
const Person = require('../models/Person');
const Group = require('../models/Group');
const { protect, moderatorOrAdmin, moderatorWithInstitution, institutionAccess, filterByInstitution } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// Set up multer storage for image uploads
const storage = multer.diskStorage({
  destination: function(req, file, cb) {
    const uploadDir = path.join(__dirname, '../uploads/productions');
    
    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    cb(null, uploadDir);
  },
  filename: function(req, file, cb) {
    cb(null, `production-${Date.now()}${path.extname(file.originalname)}`);
  }
});

const upload = multer({
  storage: storage,
  fileFilter: function(req, file, cb) {
    const filetypes = /jpeg|jpg|png|gif/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb('Error: Images Only!');
    }
  }
});

// @route   GET /api/productions
// @desc    Get all productions with optional filtering
// @access  Public
router.get('/', filterByInstitution, async (req, res) => {
  try {    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    const filters = {};
    if (req.query.title) filters.title = req.query.title;
    if (req.query.type) filters.type = req.query.type;
    if (req.query.institutionId) filters.institutionId = req.query.institutionId;
    if (req.query.workId) filters.workId = req.query.workId;
    if (req.query.year) filters.year = req.query.year;
    if (req.query.personId) filters.personId = req.query.personId;
    
    // Apply institution filtering for moderators
    if (req.institutionFilter) {
      filters.institutionId = req.institutionFilter;
    }
    
    const result = await Production.findAll(limit, offset, filters);
    res.json(result);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   GET /api/productions/types
// @desc    Get list of all production types
// @access  Public
router.get('/types', async (req, res) => {
  try {
    // These are the allowed production types from the Production model enum
    const productionTypes = [
      'dramatic', 
      'musical', 
      'choreographic', 
      'lyrical', 
      'lyrical-choreographic', 
      'concert-show', 
      'variety-show'
    ];
    res.json(productionTypes);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   GET /api/productions/genres
// @desc    Get list of all production genres
// @access  Public
router.get('/genres', async (req, res) => {
  try {
    // Lista de genuri acceptate (poate fi extinsă după nevoie)
    const genres = [
      'dramă', 'comedie', 'tragedie', 'musical', 'operă', 'balet', 'pantomimă', 'revistă', 'alte genuri'
    ];
    res.json(genres);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   GET /api/productions/count
// @desc    Get total number of productions
// @access  Public
router.get('/count', async (req, res) => {
  try {
    const count = await Production.count();
    res.json({ count });
  } catch (err) {
    res.status(500).json({ message: 'Eroare la numărare spectacole.' });
  }
});

// @route   GET /api/productions/recent
// @desc    Get recent activity (last 5 productions added or modified)
router.get('/recent', async (req, res) => {
  try {
    const recent = await Production.getRecent();
    res.json({ recent });
  } catch (err) {
    res.status(500).json({ message: 'Eroare la activitate recentă.' });
  }
});

// @route   GET /api/productions/:id
// @desc    Get production by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const production = await Production.findByIdWithRelated(req.params.id);
    if (!production) {
      return res.status(404).json({ message: 'Production not found' });
    }
    res.json(production);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   POST /api/productions
// @desc    Create a new production
// @access  Private (Moderator, Admin, or Institution)
router.post('/', protect, moderatorWithInstitution, async (req, res) => {
  try {
    const productionData = req.body;
    productionData.createdBy = req.user.id;
    
    // For moderators, ensure they can only create productions for their assigned institution
    if (req.user.role === 'moderator' && req.user.institution_id) {
      if (!productionData.institutionId) {
        productionData.institutionId = req.user.institution_id;
      } else if (productionData.institutionId !== req.user.institution_id) {
        return res.status(403).json({ 
          message: 'Moderators can only create productions for their assigned institution' 
        });
      }
    }
    
    const production = await Production.create(productionData);
    res.status(201).json(production);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   PUT /api/productions/:id
// @desc    Update a production
// @access  Private (Moderator, Admin, or Institution)
router.put('/:id', protect, moderatorWithInstitution, institutionAccess, async (req, res) => {
  try {
    const productionData = req.body;
    
    // Check if production exists and user has access to it
    const existingProduction = await Production.findById(req.params.id);
    if (!existingProduction) {
      return res.status(404).json({ message: 'Production not found' });
    }
    
    // For moderators, verify they can only update productions from their institution
    if (req.user.role === 'moderator' && req.user.institution_id) {
      if (existingProduction.institution_id !== req.user.institution_id) {
        return res.status(403).json({ 
          message: 'Moderators can only update productions from their assigned institution' 
        });
      }
      
      // Don't allow moderators to change institution_id
      if (productionData.institutionId && productionData.institutionId !== req.user.institution_id) {
        return res.status(403).json({ 
          message: 'Moderators cannot transfer productions to other institutions' 
        });
      }
    }
    
    const production = await Production.update(req.params.id, productionData, req.user.id);
    res.json(production);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   DELETE /api/productions/:id
// @desc    Delete a production
// @access  Private (Moderator, Admin, or Institution)
router.delete('/:id', protect, moderatorWithInstitution, institutionAccess, async (req, res) => {
  try {
    const production = await Production.findById(req.params.id);
    if (!production) {
      return res.status(404).json({ message: 'Production not found' });
    }
    
    // For moderators, verify they can only delete productions from their institution
    if (req.user.role === 'moderator' && req.user.institution_id) {
      if (production.institution_id !== req.user.institution_id) {
        return res.status(403).json({ 
          message: 'Moderators can only delete productions from their assigned institution' 
        });
      }
    }
    
    // Check if user has permission to delete this production
    if (req.user.role !== 'admin' && req.user.role !== 'moderator') {
      if (req.user.role !== 'institution' || req.user.institution?.toString() !== production.institution.toString()) {
        return res.status(403).json({ message: 'Not authorized to delete this production' });
      }
    }
    // Delete production images from filesystem
    if (production.images && production.images.length > 0) {
      for (let image of production.images) {
        const imagePath = path.join(__dirname, '../uploads', image.url);
        if (fs.existsSync(imagePath)) {
          fs.unlinkSync(imagePath);
        }
      }
    }
    // Delete production from database (PostgreSQL)
    await Production.delete(req.params.id);
    res.json({ message: 'Production removed' });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   POST /api/productions/:id/images
// @desc    Upload images for a production
// @access  Private
router.post('/:id/images', protect, upload.array('images', 5), async (req, res) => {
  try {
    const production = await Production.findById(req.params.id);
    
    if (!production) {
      return res.status(404).json({ message: 'Production not found' });
    }
    
    // Check if user has permission
    if (req.user.role !== 'admin' && req.user.role !== 'moderator') {
      if (req.user.role !== 'institution' || req.user.institution?.toString() !== production.institution.toString()) {
        return res.status(403).json({ message: 'Not authorized to update this production' });
      }
    }
    
    const imageFiles = req.files;
    const source = req.body.source || '';
    const imagesArray = [];
    
    imageFiles.forEach(file => {
      const imageUrl = `/uploads/productions/${file.filename}`;
      imagesArray.push({
        url: imageUrl,
        source: source
      });
    });
    
    production.images = [...production.images, ...imagesArray];
    production.updatedBy = req.user.id;
    production.updatedAt = Date.now();
    
    await production.save();
    
    res.json(production);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server Error' });
  }
});

// Hierarchy routes - add before existing routes

// @route   GET /api/productions/:id/children
// @desc    Get child productions
// @access  Public
router.get('/:id/children', async (req, res) => {
  try {
    const children = await Production.findChildren(req.params.id);
    res.json(children.rows);
  } catch (error) {
    console.error('Error fetching child productions:', error);
    res.status(500).json({ 
      error: 'Failed to fetch child productions',
      details: error.message 
    });
  }
});

// @route   GET /api/productions/:id/parent
// @desc    Get parent production
// @access  Public
router.get('/:id/parent', async (req, res) => {
  try {
    const parent = await Production.findParent(req.params.id);
    if (!parent) {
      return res.status(404).json({ error: 'Parent production not found' });
    }
    res.json(parent);
  } catch (error) {
    console.error('Error fetching parent production:', error);
    res.status(500).json({ 
      error: 'Failed to fetch parent production',
      details: error.message 
    });
  }
});

// @route   GET /api/productions/:id/hierarchy
// @desc    Get production hierarchy (ancestors and descendants)
// @access  Public
router.get('/:id/hierarchy', async (req, res) => {
  try {
    const hierarchy = await Production.findHierarchy(req.params.id);
    res.json(hierarchy.rows);
  } catch (error) {
    console.error('Error fetching production hierarchy:', error);
    res.status(500).json({ 
      error: 'Failed to fetch production hierarchy',
      details: error.message 
    });
  }
});

// @route   GET /api/productions/roots
// @desc    Get root productions (top-level, no parents)
// @access  Public
router.get('/roots/list', async (req, res) => {
  try {
    const roots = await Production.findRoots();
    res.json(roots.rows);
  } catch (error) {
    console.error('Error fetching root productions:', error);
    res.status(500).json({ 
      error: 'Failed to fetch root productions',
      details: error.message 
    });
  }
});

// @route   POST /api/productions/:id/validate-parent
// @desc    Check if a production can be set as parent (prevent circular references)
// @access  Private
router.post('/:id/validate-parent', protect, async (req, res) => {
  try {
    const { potentialParentId } = req.body;
    
    if (!potentialParentId) {
      return res.status(400).json({ error: 'Potential parent ID is required' });
    }

    const canBeParent = await Production.canBeParent(req.params.id, potentialParentId);
    res.json({ canBeParent });
  } catch (error) {
    console.error('Error validating parent production:', error);
    res.status(500).json({ 
      error: 'Failed to validate parent production',
      details: error.message 
    });
  }
});

module.exports = router;