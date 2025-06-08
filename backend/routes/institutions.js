const express = require('express');
const router = express.Router();
const Institution = require('../models/Institution');
const { protect, moderatorOrAdmin, moderatorWithInstitution, filterByInstitution, adminOnly } = require('../middleware/auth');
const mongoose = require('mongoose');

// @route   GET /api/institutions
// @desc    Get all institutions with optional filtering
// @access  Public
router.get('/', filterByInstitution, async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const sort = req.query.sort || 'nameAsc';
    const filters = {};
    
    if (req.query.name) filters.name = req.query.name;
    if (req.query.type) filters.type = req.query.type;
    if (req.query.foundedYear) filters.foundedYear = req.query.foundedYear;
    
    // For moderators with institution assignment, only show their institution
    if (req.user && req.user.role === 'moderator' && req.user.institution_id) {
      filters.id = req.user.institution_id;
    }
    
    console.log('GET /api/institutions with params:', { 
      page, 
      limit, 
      sort, 
      filters 
    });
    
    const result = await Institution.findAll(filters, page, limit, sort);
    
    console.log(`Found ${result.institutions.length} institutions out of ${result.pagination.total}`);
    
    res.json(result);
  } catch (err) {
    console.error('Error in GET /api/institutions:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

// @route   GET /api/institutions/count
// @desc    Get total number of institutions
// @access  Public
router.get('/count', async (req, res) => {
  try {
    const count = await require('../models/Institution').count();
    res.json({ count });
  } catch (err) {
    res.status(500).json({ message: 'Eroare la numărare instituții.' });
  }
});

// @route   GET /api/institutions/recent
// @desc    Get recent activity (last 5 institutions added or modified)
// @access  Public
router.get('/recent', async (req, res) => {
  try {
    const recent = await require('../models/Institution').getRecent();
    res.json({ recent });
  } catch (err) {
    res.status(500).json({ message: 'Eroare la activitate recentă.' });
  }
});

// @route   GET /api/institutions/:id
// @desc    Get institution by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const institution = await Institution.findByIdWithRelated(req.params.id);
    if (!institution) {
      return res.status(404).json({ message: 'Institution not found' });
    }
    res.json(institution);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   POST /api/institutions
// @desc    Create a new institution
// @access  Private (Admin only)
router.post('/', protect, adminOnly, async (req, res) => {try {    
    // Pre-procesăm datele pentru a ne asigura că sunt în formatul corect
    const institutionData = { 
      ...req.body, 
      createdBy: req.user.id,
      created_at: new Date(),
      updated_at: new Date()
    };
    
    // Logare detaliată pentru depanare
    console.log('Raw institution data received:', JSON.stringify(institutionData, null, 2));
    
    // Validăm datele necesare
    if (!institutionData.name || institutionData.name.trim() === '') {
      return res.status(400).json({ error: 'Numele instituției este obligatoriu' });
    }
    
    // Asigurăm că avem valorile de bază setate
    institutionData.name = institutionData.name.trim();
    
    // Make sure address data is properly structured
    if (institutionData.address && typeof institutionData.address === 'string') {
      // If address is a string, convert it to object structure
      institutionData.address = {
        street: institutionData.address,
        city: institutionData.city || '',
        country: institutionData.country || 'România'
      };
    } else if (!institutionData.address) {
      institutionData.address = {
        street: '',
        city: institutionData.city || '',
        country: institutionData.country || 'România'
      };
    }
    institutionData.type = institutionData.type || 'other';
    
    // Extragem informațiile din structura complexă pentru compatibilitate backend
    if (institutionData.address && typeof institutionData.address === 'object') {
      // Nu trebuie să suprascrim direct proprietățile, pot fi utilizate direct din obiectul nested
      console.log('Received nested address object:', institutionData.address);
      
      // Make sure country is set in the address object
      institutionData.address.country = institutionData.address.country || 'România';
    } else {
      // Inițializăm structura pentru adresă dacă nu există
      institutionData.address = {
        street: institutionData.address || '',
        city: institutionData.city || '',
        country: institutionData.country || 'România',
        postalCode: ''
      };
    }
    
    // Gestiune similară pentru informațiile de contact
    if (institutionData.contact && typeof institutionData.contact === 'object') {
      console.log('Received nested contact object:', institutionData.contact);
    } else {
      institutionData.contact = {
        email: institutionData.contact_email || '',
        phone: institutionData.contact_phone || '',
        website: institutionData.website || ''
      };
    }
    
    // Descriere și alte câmpuri simple
    institutionData.description = institutionData.description || '';
    
    // Sanitizare explicită în controller înainte de a trimite la model
    if (institutionData.foundedYear === '' || institutionData.foundedYear === undefined) {
      institutionData.foundedYear = null;
    } else if (typeof institutionData.foundedYear === 'string') {
      institutionData.foundedYear = parseInt(institutionData.foundedYear, 10);
      if (isNaN(institutionData.foundedYear)) institutionData.foundedYear = null;
    }
    
    if (institutionData.closedYear === '' || institutionData.closedYear === undefined) {
      institutionData.closedYear = null;
    } else if (typeof institutionData.closedYear === 'string') {
      institutionData.closedYear = parseInt(institutionData.closedYear, 10);
      if (isNaN(institutionData.closedYear)) institutionData.closedYear = null;
    }
    
    console.log('Institution data being sent to create:', {
      name: institutionData.name,
      type: institutionData.type,
      foundedYear: institutionData.foundedYear,
      foundedYearType: typeof institutionData.foundedYear,
      address: {
        street: institutionData.address?.street,
        city: institutionData.address?.city,
        country: institutionData.address?.country,
        postalCode: institutionData.address?.postalCode
      },
      contact: {
        email: institutionData.contact?.email,
        phone: institutionData.contact?.phone,
        website: institutionData.contact?.website
      }
    });
    
    try {
      const institution = await Institution.create(institutionData);
      console.log('Institution created successfully:', institution.id);
      res.json(institution);
    } catch (createError) {
      console.error('Error during institution creation:', createError);
      
      // Provide better error messages based on error type
      let statusCode = 500;
      let errorMessage = createError.message || 'Eroare la crearea instituției';
      
      // Check for specific error types
      if (errorMessage.includes('duplicate') || errorMessage.includes('unique violation')) {
        statusCode = 409; // Conflict
        errorMessage = 'O instituție cu aceste date există deja în baza de date';
      } else if (errorMessage.includes('obligatoriu') || errorMessage.includes('required')) {
        statusCode = 400; // Bad Request
        // Keep the original error message as it's descriptive
      }
      
      res.status(statusCode).json({ 
        error: errorMessage,
        details: process.env.NODE_ENV === 'production' ? undefined : createError.stack
      });
    }
  } catch (err) {
    console.error('Error in institution creation route:', err);
    res.status(500).json({ 
      error: 'Eroare de server la procesarea cererii',
      message: err.message
    });
  }
});

// @route   PUT /api/institutions/:id
// @desc    Update an institution
// @access  Private (Admin only)
router.put('/:id', protect, adminOnly, async (req, res) => {
  try {    
    // Logare detaliată pentru depanare
    console.log('Raw update data received:', JSON.stringify(req.body, null, 2));
  
    // Extrag datele din req.body cu structura corectă pentru PostgreSQL
    const {
      name,
      address,
      city,
      country,
      foundedYear,
      closedYear,
      type,
      description,
      contact_email,
      contact_phone,
      website,
      images,
      externalLinks,
      postal_code
    } = req.body;

    // Validare date
    if (!name || name.trim() === '') {
      return res.status(400).json({ error: 'Numele instituției este obligatoriu' });
    }

    // Pre-procesăm datele pentru metoda update
    const institutionFields = {
      name: name.trim(),
      type: type || 'other',
      description: description || '',
      address: address || '',
      city: city || '',
      country: country || 'România',
      postal_code: postal_code || '',
      foundedYear: foundedYear === '' || foundedYear === undefined ? null : 
                  (typeof foundedYear === 'string' ? parseInt(foundedYear, 10) : foundedYear),
      closedYear: closedYear === '' || closedYear === undefined ? null : 
                 (typeof closedYear === 'string' ? parseInt(closedYear, 10) : closedYear),
      contact_email: contact_email || '',
      contact_phone: contact_phone || '',
      website: website || '',
      images: images || [],
      externalLinks: externalLinks || []
    };
    
    // Verificăm că foundedYear și closedYear sunt numere valide sau null
    if (institutionFields.foundedYear && isNaN(institutionFields.foundedYear)) {
      institutionFields.foundedYear = null;
    }
    
    if (institutionFields.closedYear && isNaN(institutionFields.closedYear)) {
      institutionFields.closedYear = null;
    }
    
    console.log('Update institution data:', JSON.stringify(institutionFields, null, 2));
    
    try {
      // Find institution by ID
      let institution = await Institution.findById(req.params.id);

      if (!institution) {
        return res.status(404).json({ error: 'Instituția nu a fost găsită' });
      }

      // Update institution using the correct update method
      institution = await Institution.update(
        req.params.id,
        institutionFields,
        req.user.id
      );

      console.log('Institution updated successfully');
      res.json(institution);
    } catch (updateError) {
      console.error('Error during institution update:', updateError);
      
      // Provide better error messages based on error type
      let statusCode = 500;
      let errorMessage = updateError.message || 'Eroare la actualizarea instituției';
      
      // Check for specific database error codes
      if (updateError.code === '23505') { // Unique violation
        statusCode = 409; // Conflict
        errorMessage = 'O instituție cu aceste date există deja în baza de date';
      } else if (updateError.code === '23503') { // Foreign key violation  
        statusCode = 400; // Bad Request
        errorMessage = 'Referință invalidă în datele introduse';
      } else if (updateError.message.includes('not found')) {
        statusCode = 404; // Not Found
        errorMessage = 'Instituția nu a fost găsită';
      }
      
      res.status(statusCode).json({ 
        error: errorMessage,
        details: process.env.NODE_ENV === 'production' ? undefined : updateError.stack
      });
    }
  } catch (err) {
    console.error('Error in institution update route:', err);
    res.status(500).json({ 
      error: 'Eroare de server la procesarea cererii de actualizare',
      message: err.message 
    });
  }
});

// @route   DELETE /api/institutions/:id
// @desc    Delete an institution
// @access  Private (Admin only)
router.delete('/:id', protect, adminOnly, async (req, res) => {
  try {
    const institution = await Institution.findById(req.params.id);
    if (!institution) {
      return res.status(404).json({ msg: 'Institution not found' });
    }
    
    await Institution.delete(req.params.id);
    res.json({ msg: 'Institution removed' });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
});

// @route   GET /api/institutions/cities
// @desc    Get unique cities from institutions
// @access  Public
router.get('/cities', async (req, res) => {
  try {
    const cities = await Institution.getCities();
    res.json(cities);
  } catch (err) {
    console.error('Error in GET /api/institutions/cities:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

// @route   GET /api/institutions/founded-years  
// @desc    Get unique founded years from institutions
// @access  Public
router.get('/founded-years', async (req, res) => {
  try {
    const years = await Institution.getFoundedYears();
    res.json(years);
  } catch (err) {
    console.error('Error in GET /api/institutions/founded-years:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

// @route   GET /api/institutions/types
// @desc    Get unique types from institutions  
// @access  Public
router.get('/types', async (req, res) => {
  try {
    const types = await Institution.getTypes();
    res.json(types);
  } catch (err) {
    console.error('Error in GET /api/institutions/types:', err);
    res.status(500).json({ error: 'Server Error' });
  }
});

module.exports = router;
