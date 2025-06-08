const express = require('express');
const Work = require('../models/Work');
const Person = require('../models/Person');
const { protect, moderatorOrAdmin } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// Set up multer storage for image uploads
const storage = multer.diskStorage({
  destination: function(req, file, cb) {
    const uploadDir = path.join(__dirname, '../uploads/works');
    
    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    cb(null, uploadDir);
  },
  filename: function(req, file, cb) {
    cb(null, `work-${Date.now()}${path.extname(file.originalname)}`);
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

// @route   GET /api/works
// @desc    Get all works with optional filtering
// @access  Public
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const filters = {};
    if (req.query.title) filters.title = req.query.title;
    if (req.query.type) filters.type = req.query.type;
    if (req.query.publicationYear) filters.publicationYear = req.query.publicationYear;
    if (req.query.author) filters.author = req.query.author;
    const result = await Work.findAll(filters, page, limit);
    res.json(result);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   GET /api/works/literaryTypes
// @desc    Get list of all literary types
// @access  Public
router.get('/literaryTypes', async (req, res) => {
  try {
    // These are the allowed literary types from the Work model enum
    const literaryTypes = [
      'poezie', 'proză', 'dramaturgie', 'eseu', 'roman', 
      'nuvelă', 'schiță', 'poveste', 'povestire', 'tragedie', 
      'comedie', 'dramă', 'melodramă', 'libret', 'altele'
    ];
    
    res.json(literaryTypes);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   GET /api/works/count
// @desc    Get total number of works
// @access  Public
router.get('/count', async (req, res) => {
  try {
    const count = await require('../models/Work').count();
    res.json({ count });
  } catch (err) {
    res.status(500).json({ message: 'Eroare la numărare lucrări.' });
  }
});

// @route   GET /api/works/recent
// @desc    Get recent activity (last 5 works added or modified)
// @access  Public
router.get('/recent', async (req, res) => {
  try {
    const recent = await require('../models/Work').getRecent();
    res.json({ recent });
  } catch (err) {
    res.status(500).json({ message: 'Eroare la activitate recentă.' });
  }
});

// @route   GET /api/works/:id
// @desc    Get work by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const work = await Work.findByIdWithRelated(req.params.id);
    if (!work) {
      return res.status(404).json({ message: 'Work not found' });
    }
    res.json(work);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   POST /api/works
// @desc    Create a new work
// @access  Private (Moderator or Admin)
router.post('/', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const workData = req.body;
    workData.createdBy = req.user.id;
    const work = await Work.create(workData);
    res.status(201).json(work);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   PUT /api/works/:id
// @desc    Update a work
// @access  Private (Moderator or Admin)
router.put('/:id', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const workData = req.body;
    const work = await Work.update(req.params.id, workData, req.user.id);
    res.json(work);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   DELETE /api/works/:id
// @desc    Delete a work
// @access  Private (Moderator or Admin)
router.delete('/:id', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const work = await Work.findById(req.params.id);
    if (!work) {
      return res.status(404).json({ message: 'Work not found' });
    }
    // Delete work images from filesystem
    if (work.images && work.images.length > 0) {
      for (let image of work.images) {
        const imagePath = path.join(__dirname, '../uploads', image.url);
        if (fs.existsSync(imagePath)) {
          fs.unlinkSync(imagePath);
        }
      }
    }
    // Delete work from database (PostgreSQL)
    await Work.delete(req.params.id);
    res.json({ message: 'Work removed' });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   POST /api/works/:id/images
// @desc    Upload images for a work
// @access  Private/Moderator
router.post('/:id/images', protect, moderatorOrAdmin, upload.array('images', 5), async (req, res) => {
  try {
    const work = await Work.findById(req.params.id);

    if (!work) {
      return res.status(404).json({ message: 'Work not found' });
    }

    const imageFiles = req.files;
    const source = req.body.source || '';
    const imagesArray = [];

    imageFiles.forEach(file => {
      const imageUrl = `/uploads/works/${file.filename}`;
      imagesArray.push({
        url: imageUrl,
        source: source
      });
    });

    work.images = [...work.images, ...imagesArray];
    work.updatedBy = req.user._id;
    work.updatedAt = Date.now();

    await work.save();

    res.json(work);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// @route   POST /api/works/:id/externalLinks
// @desc    Add external links to a work (digital libraries, etc)
// @access  Private/Moderator
router.post('/:id/externalLinks', protect, moderatorOrAdmin, async (req, res) => {
  try {
    const work = await Work.findById(req.params.id);

    if (!work) {
      return res.status(404).json({ message: 'Work not found' });
    }

    const { url, description } = req.body;

    if (!url) {
      return res.status(400).json({ message: 'URL is required' });
    }

    work.externalLinks.push({
      url,
      description: description || ''
    });

    work.updatedBy = req.user._id;
    work.updatedAt = Date.now();

    await work.save();

    res.json(work);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

module.exports = router;