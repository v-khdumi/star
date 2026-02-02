const express = require('express');
const pool = require('../config/database');
const PersonService = require('../services/personService');
const ProductionService = require('../services/productionService');
const WorkService = require('../services/workService');
const InstitutionService = require('../services/institutionService');

const router = express.Router();

// ============= IMAGE FILTERING HELPER =============
// Filter duplicate images - prefer JPG > PNG > WebP > TIFF
function filterDuplicateImagesForEntities(images) {
  if (!images || images.length === 0) return images;

  console.log(`\n🔍 [entities] Filtering duplicate images - Input: ${images.length} images`);

  // Group images by "base name" (filename without extension and _original)
  const imageGroups = {};
  
  images.forEach(img => {
    // Use filename from object (not just URL which is /api/files/{id})
    const filename = img.filename || img.url?.split('/').pop() || '';
    
    if (!filename) {
      console.log(`⚠️  Image without filename, skipping:`, img);
      return;
    }
    
    console.log(`   📄 Processing: ${filename}`);
    
    // Remove extension and "_original" to get base name
    let baseName = filename
      .replace(/\.(jpg|jpeg|png|tiff|tif|gif|webp)$/i, '') // Remove extension
      .replace(/_original$/i, ''); // Remove _original
    
    // Normalize (lowercase for comparison)
    baseName = baseName.toLowerCase();
    
    // Determine priority score (higher = more priority)
    let priority = 0;
    
    // Priority 1: Format
    if (/\.(jpg|jpeg)$/i.test(filename)) {
      priority += 100; // JPG/JPEG have max priority
    } else if (/\.png$/i.test(filename)) {
      priority += 80; // PNG in second place
    } else if (/\.webp$/i.test(filename)) {
      priority += 60; // WebP in third place
    } else if (/\.(tiff|tif)$/i.test(filename)) {
      priority += 20; // TIFF/TIF have min priority
    }
    
    // Priority 2: Without _original is better
    if (!/_original\./i.test(filename)) {
      priority += 10; // Bonus for version without _original
    }
    
    console.log(`      Base: "${baseName}", Priority: ${priority}`);
    
    // Add to group or replace if priority is higher
    if (!imageGroups[baseName]) {
      console.log(`      ✅ First image for base "${baseName}"`);
      imageGroups[baseName] = { image: img, priority: priority, filename: filename };
    } else if (imageGroups[baseName].priority < priority) {
      console.log(`      🔄 Replacing ${imageGroups[baseName].filename} (priority ${imageGroups[baseName].priority}) with ${filename} (priority ${priority})`);
      imageGroups[baseName] = { image: img, priority: priority, filename: filename };
    } else {
      console.log(`      ⏭️  Skip - already have ${imageGroups[baseName].filename} with higher priority (${imageGroups[baseName].priority} >= ${priority})`);
    }
  });
  
  // Extract only winning images from each group
  const filteredImages = Object.values(imageGroups).map(group => group.image);
  
  const removedCount = images.length - filteredImages.length;
  console.log(`\n🎯 Result: ${filteredImages.length} images (filtered ${removedCount} duplicates)`);
  
  return filteredImages;
}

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
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;
        const imageFilter = req.query.imageFilter; // 'with-images', 'without-images', or undefined
        
        console.log(`📊 [entities/persons] Fetching persons - page: ${page}, limit: ${limit}, imageFilter: ${imageFilter}`);
        
        const persons = await PersonService.findAll(limit, offset, imageFilter);
        
        // Get total count with same filter
        let countQuery = 'SELECT COUNT(*) FROM __person p';
        if (imageFilter === 'with-images') {
            countQuery += ` WHERE EXISTS (
                SELECT 1 FROM __person_image pi 
                LEFT JOIN directus_files f ON CAST(f.id AS text) = CAST(pi.image_id AS text)
                WHERE pi.person_id = p.id 
                AND f.data IS NOT NULL 
                AND octet_length(f.data) > 0
            )`;
        } else if (imageFilter === 'without-images') {
            countQuery += ` WHERE NOT EXISTS (
                SELECT 1 FROM __person_image pi 
                LEFT JOIN directus_files f ON CAST(f.id AS text) = CAST(pi.image_id AS text)
                WHERE pi.person_id = p.id 
                AND f.data IS NOT NULL 
                AND octet_length(f.data) > 0
            )`;
        }
        const countResult = await pool.query(countQuery);
        const total = parseInt(countResult.rows[0].count);
        
        // Load images for each person
        for (let person of persons) {
            try {
                // NOTA: PostgreSQL 10 interpretează "rank" ca funcție, folosim subquery
                const imageQuery = `
                    SELECT f.id, f.filename_download, pi.image_rank
                    FROM (SELECT person_id, image_id, id as pi_id, COALESCE("rank", 0) as image_rank FROM __person_image) pi
                    LEFT JOIN directus_files f ON CAST(f.id AS text) = CAST(pi.image_id AS text)
                    WHERE pi.person_id = $1
                      AND f.data IS NOT NULL
                      AND octet_length(f.data) > 0
                    ORDER BY pi.image_rank DESC, pi.pi_id ASC
                    LIMIT 1
                `;
                const imageResult = await pool.query(imageQuery, [person.id]);
                
                if (imageResult.rows.length > 0) {
                    const imageFile = imageResult.rows[0];
                    person.image = `/api/files/${imageFile.id}`;
                    person.image_url = `/api/files/${imageFile.id}`;
                }
            } catch (imageError) {
                console.warn(`⚠️ Could not load image for person ${person.id}:`, imageError.message);
            }
        }
        
        console.log(`✅ [entities/persons] Returning ${persons.length} persons (total: ${total})`);
        
        res.json({ 
            success: true, 
            data: persons,
            total,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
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
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;
        const imageFilter = req.query.imageFilter;
        
        console.log(`📊 [entities/productions] Fetching productions - page: ${page}, limit: ${limit}, imageFilter: ${imageFilter}`);
        
        const productions = await ProductionService.findAll(limit, offset, imageFilter);
        
        // Get total count with same filter
        let countQuery = 'SELECT COUNT(*) FROM __production p';
        if (imageFilter === 'with-images') {
            countQuery += ` WHERE EXISTS (
                SELECT 1 FROM __production_image pi 
                LEFT JOIN directus_files f ON CAST(f.id AS text) = CAST(pi.image_id AS text)
                WHERE pi.production_id = p.id 
                AND f.data IS NOT NULL 
                AND octet_length(f.data) > 0
            )`;
        } else if (imageFilter === 'without-images') {
            countQuery += ` WHERE NOT EXISTS (
                SELECT 1 FROM __production_image pi 
                LEFT JOIN directus_files f ON CAST(f.id AS text) = CAST(pi.image_id AS text)
                WHERE pi.production_id = p.id 
                AND f.data IS NOT NULL 
                AND octet_length(f.data) > 0
            )`;
        }
        const countResult = await pool.query(countQuery);
        const total = parseInt(countResult.rows[0].count);
        
        // Load images for each production
        for (let production of productions) {
            try {
                // NOTA: PostgreSQL 10 interpretează "rank" ca funcție, folosim subquery
                const imageQuery = `
                    SELECT f.id, f.filename_download, pi.image_rank
                    FROM (SELECT production_id, image_id, id as pi_id, COALESCE("rank", 0) as image_rank FROM __production_image) pi
                    LEFT JOIN directus_files f ON CAST(f.id AS text) = CAST(pi.image_id AS text)
                    WHERE pi.production_id = $1
                      AND f.data IS NOT NULL
                      AND octet_length(f.data) > 0
                    ORDER BY pi.image_rank DESC, pi.pi_id ASC
                    LIMIT 1
                `;
                const imageResult = await pool.query(imageQuery, [production.id]);
                
                if (imageResult.rows.length > 0) {
                    const imageFile = imageResult.rows[0];
                    production.image = `/api/files/${imageFile.id}`;
                    production.image_url = `/api/files/${imageFile.id}`;
                }
            } catch (imageError) {
                console.warn(`⚠️ Could not load image for production ${production.id}:`, imageError.message);
            }
        }
        
        console.log(`✅ [entities/productions] Returning ${productions.length} productions (total: ${total})`);
        
        res.json({ 
            success: true, 
            data: productions,
            total,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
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
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;
        const imageFilter = req.query.imageFilter;
        
        console.log(`📊 [entities/works] Fetching works - page: ${page}, limit: ${limit}, imageFilter: ${imageFilter}`);
        
        const works = await WorkService.findAll(limit, offset, imageFilter);
        
        // Get total count with same filter
        let countQuery = 'SELECT COUNT(*) FROM __work w';
        if (imageFilter === 'with-images') {
            countQuery += ` WHERE EXISTS (
                SELECT 1 FROM __work_image wi 
                LEFT JOIN directus_files f ON CAST(f.id AS text) = CAST(wi.image_id AS text)
                WHERE wi.work_id = w.id 
                AND f.data IS NOT NULL 
                AND octet_length(f.data) > 0
            )`;
        } else if (imageFilter === 'without-images') {
            countQuery += ` WHERE NOT EXISTS (
                SELECT 1 FROM __work_image wi 
                LEFT JOIN directus_files f ON CAST(f.id AS text) = CAST(wi.image_id AS text)
                WHERE wi.work_id = w.id 
                AND f.data IS NOT NULL 
                AND octet_length(f.data) > 0
            )`;
        }
        const countResult = await pool.query(countQuery);
        const total = parseInt(countResult.rows[0].count);
        
        // Load images for each work
        for (let work of works) {
            try {
                // NOTA: PostgreSQL 10 interpretează "rank" ca funcție, folosim subquery
                const imageQuery = `
                    SELECT f.id, f.filename_download, wi.image_rank
                    FROM (SELECT work_id, image_id, id as wi_id, COALESCE("rank", 0) as image_rank FROM __work_image) wi
                    LEFT JOIN directus_files f ON CAST(f.id AS text) = CAST(wi.image_id AS text)
                    WHERE wi.work_id = $1
                      AND f.data IS NOT NULL
                      AND octet_length(f.data) > 0
                    ORDER BY wi.image_rank DESC, wi.wi_id ASC
                    LIMIT 1
                `;
                const imageResult = await pool.query(imageQuery, [work.id]);
                
                if (imageResult.rows.length > 0) {
                    const imageFile = imageResult.rows[0];
                    work.image = `/api/files/${imageFile.id}`;
                    work.image_url = `/api/files/${imageFile.id}`;
                }
            } catch (imageError) {
                console.warn(`⚠️ Could not load image for work ${work.id}:`, imageError.message);
            }
        }
        
        console.log(`✅ [entities/works] Returning ${works.length} works (total: ${total})`);
        
        res.json({ 
            success: true, 
            data: works,
            total,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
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
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const offset = (page - 1) * limit;
        const imageFilter = req.query.imageFilter;
        
        console.log(`📊 [entities/institutions] Fetching institutions - page: ${page}, limit: ${limit}, imageFilter: ${imageFilter}`);
        
        const institutions = await InstitutionService.findAll(limit, offset, imageFilter);
        
        // Get total count with same filter
        let countQuery = 'SELECT COUNT(*) FROM __institution i';
        if (imageFilter === 'with-images') {
            countQuery += ` WHERE EXISTS (
                SELECT 1 FROM __institution_image ii 
                LEFT JOIN directus_files f ON CAST(f.id AS text) = CAST(ii.image_id AS text)
                WHERE ii.institution_id = i.id 
                AND f.data IS NOT NULL 
                AND octet_length(f.data) > 0
            )`;
        } else if (imageFilter === 'without-images') {
            countQuery += ` WHERE NOT EXISTS (
                SELECT 1 FROM __institution_image ii 
                LEFT JOIN directus_files f ON CAST(f.id AS text) = CAST(ii.image_id AS text)
                WHERE ii.institution_id = i.id 
                AND f.data IS NOT NULL 
                AND octet_length(f.data) > 0
            )`;
        }
        const countResult = await pool.query(countQuery);
        const total = parseInt(countResult.rows[0].count);
        
        // Load images for each institution - GET ALL IMAGES with binary data (including TIFF)
        for (let institution of institutions) {
          try {
            console.log(`🔍 [entities/institutions] Loading images for institution ${institution.id} (${institution.name})...`);
              // Get ALL images from gallery that HAVE binary data
            // NOTA: PostgreSQL 10 interpretează "rank" ca funcție, folosim subquery
            const imageQuery = `
              SELECT ii_sub.id, ii_sub.image_id, ii_sub.title, ii_sub.description, ii_sub.image_rank,
                     f.filename_download, f.type as mime_type, f.filesize
              FROM (SELECT id, institution_id, image_id, title, description, COALESCE("rank", 0) as image_rank FROM __institution_image) ii_sub
              LEFT JOIN directus_files f ON f.id::text = ii_sub.image_id::text
              WHERE ii_sub.institution_id = $1
                AND ii_sub.image_id IS NOT NULL
                AND f.data IS NOT NULL
                AND length(f.data) > 0
              ORDER BY ii_sub.image_rank DESC, ii_sub.id ASC
            `;
            const imageResult = await pool.query(imageQuery, [institution.id]);
            
            let imageUrl = null;
            
            if (imageResult.rows.length > 0) {
              console.log(`   Found ${imageResult.rows.length} images with binary data for institution ${institution.id}`);
              
              // Convert to array of image objects
              const allImages = imageResult.rows.map(img => ({
                url: `/api/files/${img.image_id}`,
                filename: img.filename_download,
                type: img.mime_type
              }));
              
              // Filter duplicates - prefer JPG > PNG > WebP > TIFF
              const filteredImages = filterDuplicateImagesForEntities(allImages);
              
              // Take first (best) image
              if (filteredImages.length > 0) {
                imageUrl = filteredImages[0].url;
                console.log(`✅ [entities/institutions] Best image for ${institution.id}: ${imageUrl} (${filteredImages[0].filename})`);
              }
            } else {
              console.log(`⚠️ [entities/institutions] No images with binary data found for institution ${institution.id}`);
            }
            
            institution.image = imageUrl;
            institution.image_url = imageUrl;
          } catch (imageError) {
            console.warn(`⚠️ [entities/institutions] Could not load image for institution ${institution.id}:`, imageError.message);
            institution.image = null;
            institution.image_url = null;
          }        }
        
        console.log(`✅ [entities/institutions] Returning ${institutions.length} institutions (total: ${total})`);
        
        res.json({ 
            success: true, 
            data: institutions,
            total,
            pagination: {
                page,
                limit,
                total,
                totalPages: Math.ceil(total / limit)
            }
        });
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
