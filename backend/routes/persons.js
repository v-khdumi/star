// filepath: c:\Users\khdumitr\Downloads\repo-star-cemec\backend\routes\persons.js
const express = require('express');
const Person = require('../models/Person');
const { protect, moderatorOrAdmin, moderatorWithInstitution, filterByInstitution } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const router = express.Router();

// Set up multer storage for image uploads
const storage = multer.diskStorage({
  destination: function(req, file, cb) {
    const uploadDir = path.join(__dirname, '../uploads/persons');
    
    // Create directory if it doesn't exist
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    
    cb(null, uploadDir);
  },
  filename: function(req, file, cb) {
    cb(null, `person-${Date.now()}${path.extname(file.originalname)}`);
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

// @route   GET /api/persons
// @desc    Get all persons with optional filtering
// @access  Public
router.get('/', async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const filters = {};
    if (req.query.name) filters.name = req.query.name;
    if (req.query.profession) filters.profession = req.query.profession;
    if (req.query.birthYear) filters.birthYear = req.query.birthYear;
    if (req.query.deathYear) filters.deathYear = req.query.deathYear;
    if (req.query.birthPlace) filters.birthPlace = req.query.birthPlace;
    const result = await Person.findAll(filters, page, limit);
    res.json(result);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   GET /api/persons/count
// @desc    Get total number of persons
// @access  Public
router.get('/count', async (req, res) => {
  try {
    const count = await require('../models/Person').count();
    res.json({ count });
  } catch (err) {
    res.status(500).json({ message: 'Eroare la numărare persoane.' });
  }
});

// @route   GET /api/persons/recent
// @desc    Get recent activity (last 5 added or modified persons)
router.get('/recent', async (req, res) => {
  try {
    const recent = await require('../models/Person').getRecent();
    res.json({ recent });
  } catch (err) {
    res.status(500).json({ message: 'Eroare la activitate recentă.' });
  }
});

// @route   GET /api/persons/professions
// @desc    Get all unique professions
// @access  Public
router.get('/professions', async (req, res) => {
  try {
    const result = await Person.getAllProfessions();
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   GET /api/persons/countries
// @desc    Get all unique countries of activity
// @access  Public
router.get('/countries', async (req, res) => {
  try {
    const result = await Person.getAllCountries();
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   GET /api/persons/first-letters
// @desc    Get all unique first letters of last names
// @access  Public
router.get('/first-letters', async (req, res) => {
  try {
    const result = await Person.getAllFirstLetters();
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   GET /api/persons/:id
// @desc    Get person by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const person = await Person.findByIdWithRelated(req.params.id);
    if (!person) {
      return res.status(404).json({ message: 'Person not found' });
    }
    res.json(person);
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   POST /api/persons
// @desc    Create a new person
// @access  Private (Moderator or Admin)
router.post('/', protect, moderatorWithInstitution, upload.single('image'), async (req, res) => {
  try {
    const personData = req.body;
    console.log('Creating new person with data:', personData);
    
    // Adaugă calea imaginii dacă a fost uploadată
    if (req.file) {
      personData.image = `/uploads/persons/${req.file.filename}`;
    }
    personData.createdBy = req.user.id;
    
    // Log pentru debugging
    console.log('Final person data being sent to model:', {
      ...personData,
      // Logs specific fields we're concerned about
      firstName: personData.firstName,
      lastName: personData.lastName,
      description: personData.description ? (personData.description.length > 50 ? personData.description.substring(0, 50) + '...' : personData.description) : null,
      countries: personData.countries,
      countriesOfActivity: personData.countriesOfActivity,
      qualification: personData.qualification,
      image: personData.image
    });
    
    const person = await Person.create(personData);
    console.log('Person created successfully with ID:', person.id);
    
    res.status(201).json(person);
  } catch (error) {
    console.error('Error creating person:', error);
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

// @route   PUT /api/persons/:id
// @desc    Update a person
// @access  Private (Moderator or Admin)
router.put('/:id', protect, moderatorWithInstitution, upload.single('image'), async (req, res) => {
  try {
    const person = await Person.findById(req.params.id);
    if (!person) {
      return res.status(404).json({ message: 'Person not found' });
    }
    // Construiește personData din req.body
    let personData = { ...req.body };
    // Parsează câmpurile complexe dacă e nevoie
    if (personData.birth && typeof personData.birth === 'string') {
      try { personData.birth = JSON.parse(personData.birth); } catch {}
    }
    if (personData.death && typeof personData.death === 'string') {
      try { personData.death = JSON.parse(personData.death); } catch {}
    }
    if (personData.externalLinks && typeof personData.externalLinks === 'string') {
      try { personData.externalLinks = JSON.parse(personData.externalLinks); } catch {}
    }
    if (personData.professions && typeof personData.professions === 'string') {
      personData.professions = personData.professions.split(',').map(p => p.trim());
    }
    // Gestionează imaginea nouă
    if (req.file) {
      if (person.image) {
        const oldImagePath = path.join(__dirname, '..', person.image);
        if (fs.existsSync(oldImagePath)) {
          fs.unlinkSync(oldImagePath);
        }
      }
      personData.image = `/uploads/persons/${req.file.filename}`;
    }
    // Actualizează
    const updatedPerson = await Person.update(req.params.id, personData, req.user.id);
    res.json(updatedPerson);
  } catch (error) {
    console.error(error.message);
    if (error.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Person not found' });
    }
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   DELETE /api/persons/:id
// @desc    Delete a person
// @access  Private (Moderator or Admin)
router.delete('/:id', protect, moderatorWithInstitution, async (req, res) => {
  try {
    const person = await Person.findById(req.params.id);
    
    if (!person) {
      return res.status(404).json({ message: 'Person not found' });
    }
    
    // Delete image if exists
    if (person.image) {
      const imagePath = path.join(__dirname, '..', person.image);
      if (fs.existsSync(imagePath)) {
        fs.unlinkSync(imagePath);
      }
    }
    
    await Person.delete(req.params.id);
    
    res.json({ message: 'Person removed' });
  } catch (error) {
    console.error(error.message);
    if (error.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Person not found' });
    }
    res.status(500).json({ message: 'Server Error' });
  }
});

module.exports = router;