const express = require('express');
const pool = require('../config/database');
const PersonService = require('../services/personService');
const ProductionService = require('../services/productionService');
const WorkService = require('../services/workService');
const InstitutionService = require('../services/institutionService');

const router = express.Router();

// PERSON ROUTES
router.post('/persons', async (req, res) => {
    try {
        const person = await PersonService.create(req.body);
        res.status(201).json({ success: true, data: person });
    } catch (error) {
        console.error('Error creating person:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

router.put('/persons/:id', async (req, res) => {
    try {
        const person = await PersonService.update(req.params.id, req.body);
        if (!person) {
            return res.status(404).json({ success: false, error: 'Person not found' });
        }
        res.json({ success: true, data: person });
    } catch (error) {
        console.error('Error updating person:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

router.get('/persons/:id', async (req, res) => {
    try {
        const person = await PersonService.findById(req.params.id);
        if (!person) {
            return res.status(404).json({ success: false, error: 'Person not found' });
        }
        res.json({ success: true, data: person });
    } catch (error) {
        console.error('Error finding person:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

router.get('/persons', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 100;
        const offset = parseInt(req.query.offset) || 0;
        const persons = await PersonService.findAll(limit, offset);
        res.json({ success: true, data: persons });
    } catch (error) {
        console.error('Error finding persons:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

router.delete('/persons/:id', async (req, res) => {
    try {
        const person = await PersonService.delete(req.params.id);
        if (!person) {
            return res.status(404).json({ success: false, error: 'Person not found' });
        }
        res.json({ success: true, data: person });
    } catch (error) {
        console.error('Error deleting person:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// PRODUCTION ROUTES
router.post('/productions', async (req, res) => {
    try {
        const production = await ProductionService.create(req.body);
        res.status(201).json({ success: true, data: production });
    } catch (error) {
        console.error('Error creating production:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

router.put('/productions/:id', async (req, res) => {
    try {
        const production = await ProductionService.update(req.params.id, req.body);
        if (!production) {
            return res.status(404).json({ success: false, error: 'Production not found' });
        }
        res.json({ success: true, data: production });
    } catch (error) {
        console.error('Error updating production:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

router.get('/productions/:id', async (req, res) => {
    try {
        console.log('🌐 Route handler - GET /productions/:id called with:', {
            paramId: req.params.id,
            paramType: typeof req.params.id,
            fullPath: req.path,
            baseUrl: req.baseUrl
        });
        
        const production = await ProductionService.findById(req.params.id);
        
        console.log('📦 Service returned:', {
            hasProduction: !!production,
            productionData: production ? { id: production.id, title: production.title } : null
        });
        
        if (!production) {
            console.log('⚠️ Returning 404 - Production not found');
            return res.status(404).json({ success: false, error: 'Production not found' });
        }
        
        console.log('✅ Returning 200 - Production found');
        res.json({ success: true, data: production });
    } catch (error) {
        console.error('❌ Route handler error:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

router.get('/productions', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 100;
        const offset = parseInt(req.query.offset) || 0;
        const productions = await ProductionService.findAll(limit, offset);
        res.json({ success: true, data: productions });
    } catch (error) {
        console.error('Error finding productions:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

router.delete('/productions/:id', async (req, res) => {
    try {
        const production = await ProductionService.delete(req.params.id);
        if (!production) {
            return res.status(404).json({ success: false, error: 'Production not found' });
        }
        res.json({ success: true, data: production });
    } catch (error) {
        console.error('Error deleting production:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// WORK ROUTES
router.post('/works', async (req, res) => {
    try {
        const work = await WorkService.create(req.body);
        res.status(201).json({ success: true, data: work });
    } catch (error) {
        console.error('Error creating work:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

router.put('/works/:id', async (req, res) => {
    try {
        const work = await WorkService.update(req.params.id, req.body);
        if (!work) {
            return res.status(404).json({ success: false, error: 'Work not found' });
        }
        res.json({ success: true, data: work });
    } catch (error) {
        console.error('Error updating work:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

router.get('/works/:id', async (req, res) => {
    try {
        const work = await WorkService.findById(req.params.id);
        if (!work) {
            return res.status(404).json({ success: false, error: 'Work not found' });
        }
        res.json({ success: true, data: work });
    } catch (error) {
        console.error('Error finding work:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

router.get('/works', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 100;
        const offset = parseInt(req.query.offset) || 0;
        const works = await WorkService.findAll(limit, offset);
        res.json({ success: true, data: works });
    } catch (error) {
        console.error('Error finding works:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

router.delete('/works/:id', async (req, res) => {
    try {
        const work = await WorkService.delete(req.params.id);
        if (!work) {
            return res.status(404).json({ success: false, error: 'Work not found' });
        }
        res.json({ success: true, data: work });
    } catch (error) {
        console.error('Error deleting work:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// INSTITUTION ROUTES
router.post('/institutions', async (req, res) => {
    try {
        const institution = await InstitutionService.create(req.body);
        res.status(201).json({ success: true, data: institution });
    } catch (error) {
        console.error('Error creating institution:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

router.put('/institutions/:id', async (req, res) => {
    try {
        const institution = await InstitutionService.update(req.params.id, req.body);
        if (!institution) {
            return res.status(404).json({ success: false, error: 'Institution not found' });
        }
        res.json({ success: true, data: institution });
    } catch (error) {
        console.error('Error updating institution:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

router.get('/institutions/:id', async (req, res) => {
    try {
        const institution = await InstitutionService.findById(req.params.id);
        if (!institution) {
            return res.status(404).json({ success: false, error: 'Institution not found' });
        }
        res.json({ success: true, data: institution });
    } catch (error) {
        console.error('Error finding institution:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

router.get('/institutions', async (req, res) => {
    try {
        console.log(`🚀 [entities/institutions] ENDPOINT HIT - Processing institutions request...`);
        const limit = parseInt(req.query.limit) || 100;
        const offset = parseInt(req.query.offset) || 0;
        const institutions = await InstitutionService.findAll(limit, offset);
        
        console.log(`📊 [entities/institutions] Got ${institutions.length} institutions from service`);
        
        // Load images for each institution
        for (let institution of institutions) {
          try {
            console.log(`🔍 [entities/institutions] Loading image for institution ${institution.id} (${institution.name})...`);
            
            const imageQuery = `
              SELECT f.id, f.filename_download
              FROM __institution_image ii
              LEFT JOIN directus_files f ON CAST(f.id AS text) = CAST(ii.image_id AS text)
              WHERE ii.institution_id = $1
                AND f.data IS NOT NULL
                AND octet_length(f.data) > 0
              ORDER BY ii.rank DESC, ii.position ASC
              LIMIT 1
            `;
            const imageResult = await pool.query(imageQuery, [institution.id]);
            
            if (imageResult.rows.length > 0) {
              const imageFile = imageResult.rows[0];
              institution.image = `/api/files/${imageFile.id}`;
              institution.image_url = `/api/files/${imageFile.id}`;
              console.log(`✅ [entities/institutions] Loaded image for institution ${institution.id}: ${institution.image}`);
            } else {
              console.log(`⚠️ [entities/institutions] No valid image found for institution ${institution.id}`);
            }
          } catch (imageError) {
            console.warn(`⚠️ [entities/institutions] Could not load image for institution ${institution.id}:`, imageError.message);
          }        }
        
        console.log(`🔥 [entities/institutions] FINAL RESPONSE - returning ${institutions.length} institutions`);
        console.log(`🔥 [entities/institutions] First institution sample:`, institutions[0] ? {
          id: institutions[0].id,
          name: institutions[0].name,
          image: institutions[0].image,
          image_url: institutions[0].image_url
        } : 'No institutions');
        
        res.json({ success: true, data: institutions });
    } catch (error) {
        console.error('Error finding institutions:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

router.delete('/institutions/:id', async (req, res) => {
    try {
        const institution = await InstitutionService.delete(req.params.id);
        if (!institution) {
            return res.status(404).json({ success: false, error: 'Institution not found' });
        }
        res.json({ success: true, data: institution });
    } catch (error) {
        console.error('Error deleting institution:', error);
        res.status(500).json({ success: false, error: error.message });
    }
});

// Test endpoint for auto-table creation
router.post('/test-auto-create', async (req, res) => {
    try {
        console.log('🧪 Testing auto-table creation system...');
        
        // Test creating a person with dynamic data
        const testPersonData = {
            first_name: 'Test',
            last_name: 'Person',
            dates: '1980-2020',
            qualifier: 'Actor de test',
            biography: 'Biografie test pentru sistem',
            new_custom_field: 'Această coloană nu există încă', // This will be auto-created
            dynamicFields: {
                biography: 'Bio din dynamic fields',
                awards: 'Premiu pentru testare',
                website: 'https://test-person.com'
            }
        };
        
        console.log('📝 Creating test person with auto-table creation...');
        const person = await PersonService.create(testPersonData);
        
        console.log('✅ Test completed successfully');
        res.json({ 
            success: true, 
            message: 'Auto-table creation test completed successfully',
            data: person 
        });
        
    } catch (error) {
        console.error('❌ Test failed:', error);
        res.status(500).json({ 
            success: false, 
            error: error.message,
            stack: error.stack 
        });
    }
});

module.exports = router;
