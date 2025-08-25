const express = require('express');
const pool = require('../config/database');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Middleware to check if user is a editor
const requireeditor = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required' });
    }

    // Check if user has editor, moderator or admin role
    if (req.user.role !== 'editor' && 
        req.user.role !== 'Editor' && 
        req.user.role !== 'Moderator' && 
        req.user.role !== 'moderator' && 
        req.user.role !== 'Administrator' && 
        req.user.role !== 'admin') {
      return res.status(403).json({ success: false, error: 'editor, moderator or admin access required' });
    }

    next();
  } catch (error) {
    console.error('Error in editor middleware:', error);
    res.status(500).json({ success: false, error: 'Authorization check failed' });
  }
};

// Apply authentication and editor middleware to all routes
router.use(authenticateToken);
router.use(requireeditor);

// ============= editor DASHBOARD =============

// Get editor dashboard statistics
router.get('/dashboard/stats', async (req, res) => {
  try {
    console.log('📊 editor dashboard stats requested by user:', req.user?.email);
    
    const institutionId = req.user.institution_id;
    
    if (!institutionId) {
      return res.status(400).json({ 
        success: false, 
        error: 'No institution assigned to editor' 
      });
    }    const statsQuery = `
      SELECT 
        (SELECT COUNT(*) FROM __production WHERE institution_id = $1) as productions_count,
        (SELECT COUNT(DISTINCT p.id) 
         FROM __person p 
         JOIN __cast c ON p.id = c.performer_id 
         JOIN __production prod ON c.production_id = prod.id 
         WHERE prod.institution_id = $1) as persons_count,
        (SELECT COUNT(DISTINCT w.id) 
         FROM __work w 
         JOIN __production prod ON w.id = prod.work_id 
         WHERE prod.institution_id = $1) as works_count,
        (SELECT name FROM __institution WHERE id = $1) as institution_name
    `;
    
    const result = await pool.query(statsQuery, [institutionId]);
    const stats = result.rows[0];
    
    const responseData = {
      success: true,
      data: {
        institution: {
          id: institutionId,
          name: stats.institution_name
        },        content: {
          persons: parseInt(stats.persons_count) || 0,
          productions: parseInt(stats.productions_count) || 0,
          works: parseInt(stats.works_count) || 0,
          total: (parseInt(stats.persons_count) || 0) + 
                 (parseInt(stats.productions_count) || 0) + 
                 (parseInt(stats.works_count) || 0)
        }
      }
    };
    
    console.log('📊 Sending editor stats response:', responseData);
    res.json(responseData);
  } catch (error) {
    console.error('Error fetching editor dashboard stats:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch dashboard statistics' });
  }
});

// Get comprehensive incomplete content statistics for editor's institution
router.get('/dashboard/incomplete-stats', async (req, res) => {
  try {
    console.log('📊 Getting comprehensive incomplete content stats for user:', req.user?.email);
    
    const institutionId = req.user.institution_id;
    
    if (!institutionId) {
      return res.status(400).json({ 
        success: false, 
        error: 'No institution assigned to editor' 
      });
    }    // Comprehensive completeness calculation for each content type
    const personsQuery = `
      SELECT 
        COUNT(*) as total_count,
        COUNT(CASE WHEN 
          (p.biography IS NOT NULL AND p.biography != '') AND
          (p.image_url IS NOT NULL AND p.image_url != '') AND
          (p.birth_year IS NOT NULL AND p.birth_year != '') AND
          (p.birth_place IS NOT NULL AND p.birth_place != '') AND
          (p.education IS NOT NULL AND p.education != '') AND
          (p.awards IS NOT NULL AND p.awards != '') AND
          (p.nationality IS NOT NULL AND p.nationality != '')
        THEN 1 END) as complete_count,
        COUNT(CASE WHEN 
          (p.biography IS NULL OR p.biography = '') OR
          (p.image_url IS NULL OR p.image_url = '') OR
          (p.birth_year IS NULL OR p.birth_year = '') OR
          (p.birth_place IS NULL OR p.birth_place = '') OR
          (p.education IS NULL OR p.education = '') OR
          (p.awards IS NULL OR p.awards = '') OR
          (p.nationality IS NULL OR p.nationality = '')
        THEN 1 END) as incomplete_count
      FROM __person p
      JOIN __cast c ON p.id = c.performer_id
      JOIN __production prod ON c.production_id = prod.id
      WHERE prod.institution_id = $1
    `;    const productionsQuery = `
      SELECT 
        COUNT(*) as total_count,
        COUNT(CASE WHEN 
          (synopsis IS NOT NULL AND synopsis != '') AND
          (image_url IS NOT NULL AND image_url != '') AND
          (director IS NOT NULL AND director != '') AND
          (venue IS NOT NULL AND venue != '') AND
          (premiere_date IS NOT NULL AND premiere_date != '') AND
          (production_cast IS NOT NULL AND production_cast != '') AND
          (production_type IS NOT NULL AND production_type != '') AND
          (duration IS NOT NULL AND duration != '') AND
          (genre IS NOT NULL AND genre != '') AND
          (description IS NOT NULL AND description != '')
        THEN 1 END) as complete_count,
        COUNT(CASE WHEN 
          (synopsis IS NULL OR synopsis = '') OR
          (image_url IS NULL OR image_url = '') OR
          (director IS NULL OR director = '') OR
          (venue IS NULL OR venue = '') OR
          (premiere_date IS NULL OR premiere_date = '') OR
          (production_cast IS NULL OR production_cast = '') OR
          (production_type IS NULL OR production_type = '') OR
          (duration IS NULL OR duration = '') OR
          (genre IS NULL OR genre = '') OR
          (description IS NULL OR description = '')
        THEN 1 END) as incomplete_count
      FROM __production
      WHERE institution_id = $1
    `;    const worksQuery = `
      SELECT 
        COUNT(*) as total_count,
        COUNT(CASE WHEN 
          (w.name_ro IS NOT NULL AND w.name_ro != '') AND
          (w.author IS NOT NULL AND w.author != '') AND
          (w.description IS NOT NULL AND w.description != '') AND
          (w.image_url IS NOT NULL AND w.image_url != '') AND
          (w.genre IS NOT NULL AND w.genre != '') AND
          (w.year_written IS NOT NULL) AND
          (w.language IS NOT NULL AND w.language != '') AND
          (w.synopsis IS NOT NULL AND w.synopsis != '') AND
          (w.publication_year IS NOT NULL) AND
          (w.publisher IS NOT NULL AND w.publisher != '') AND
          (w.isbn IS NOT NULL AND w.isbn != '') AND
          (w.pages IS NOT NULL AND w.pages > 0) AND
          (w.literary_analysis IS NOT NULL AND w.literary_analysis != '') AND
          (w.historical_context IS NOT NULL AND w.historical_context != '') AND
          (w.notable_quotes IS NOT NULL AND w.notable_quotes != '') AND
          (w.reception_impact IS NOT NULL AND w.reception_impact != '')
        THEN 1 END) as complete_count,
        COUNT(CASE WHEN 
          (w.name_ro IS NULL OR w.name_ro = '') OR
          (w.author IS NULL OR w.author = '') OR
          (w.description IS NULL OR w.description = '') OR
          (w.image_url IS NULL OR w.image_url = '') OR
          (w.genre IS NULL OR w.genre = '') OR
          (w.year_written IS NULL) OR
          (w.language IS NULL OR w.language = '') OR
          (w.synopsis IS NULL OR w.synopsis = '') OR
          (w.publication_year IS NULL) OR
          (w.publisher IS NULL OR w.publisher = '') OR
          (w.isbn IS NULL OR w.isbn = '') OR
          (w.pages IS NULL OR w.pages <= 0) OR
          (w.literary_analysis IS NULL OR w.literary_analysis = '') OR
          (w.historical_context IS NULL OR w.historical_context = '') OR
          (w.notable_quotes IS NULL OR w.notable_quotes = '') OR
          (w.reception_impact IS NULL OR w.reception_impact = '')
        THEN 1 END) as incomplete_count
      FROM __work w
      JOIN __production prod ON w.id = prod.work_id
      WHERE prod.institution_id = $1
    `;

    // Execute all queries
    const [personsResult, productionsResult, worksResult] = await Promise.all([
      pool.query(personsQuery, [institutionId]),
      pool.query(productionsQuery, [institutionId]),
      pool.query(worksQuery, [institutionId])
    ]);

    const persons = personsResult.rows[0];
    const productions = productionsResult.rows[0];
    const works = worksResult.rows[0];

    const stats = {
      persons: {
        total: parseInt(persons.total_count) || 0,
        complete: parseInt(persons.complete_count) || 0,
        incomplete: parseInt(persons.incomplete_count) || 0,
        completion_percentage: persons.total_count > 0 ? 
          Math.round((parseInt(persons.complete_count) / parseInt(persons.total_count)) * 100) : 0
      },
      productions: {
        total: parseInt(productions.total_count) || 0,
        complete: parseInt(productions.complete_count) || 0,
        incomplete: parseInt(productions.incomplete_count) || 0,
        completion_percentage: productions.total_count > 0 ? 
          Math.round((parseInt(productions.complete_count) / parseInt(productions.total_count)) * 100) : 0
      },
      works: {
        total: parseInt(works.total_count) || 0,
        complete: parseInt(works.complete_count) || 0,
        incomplete: parseInt(works.incomplete_count) || 0,
        completion_percentage: works.total_count > 0 ? 
          Math.round((parseInt(works.complete_count) / parseInt(works.total_count)) * 100) : 0
      }
    };

    // Calculate overall stats
    const totalItems = stats.persons.total + stats.productions.total + stats.works.total;
    const totalComplete = stats.persons.complete + stats.productions.complete + stats.works.complete;
    const totalIncomplete = stats.persons.incomplete + stats.productions.incomplete + stats.works.incomplete;

    const overallStats = {
      total: totalItems,
      complete: totalComplete,
      incomplete: totalIncomplete,
      completion_percentage: totalItems > 0 ? Math.round((totalComplete / totalItems) * 100) : 0
    };

    console.log('📊 Comprehensive incomplete content stats:', { stats, overallStats });
    
    res.json({
      success: true,
      data: {
        breakdown: stats,
        overall: overallStats,
        institution_id: institutionId
      }
    });
  } catch (error) {
    console.error('Error fetching comprehensive incomplete content stats:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch comprehensive incomplete content statistics' });
  }
});

// Get incomplete content for editor's institution
router.get('/content/incomplete/:type', async (req, res) => {
  try {
    const { type } = req.params;
    const institutionId = req.user.institution_id;

    if (!institutionId) {
      return res.status(400).json({ 
        success: false, 
        error: 'No institution assigned to editor' 
      });
    }

    let query;
    
    switch (type) {      case 'persons':        query = `
          SELECT DISTINCT p.id, COALESCE(TRIM(COALESCE(p.first_name, '') || ' ' || COALESCE(p.last_name, '')), 'Fără nume') as name, p.biography as description, p.image_url,
                 -- Calculate completion score for ALL important person fields
                 CASE WHEN p.first_name IS NULL OR p.first_name = '' THEN 0 ELSE 1 END +
                 CASE WHEN p.last_name IS NULL OR p.last_name = '' THEN 0 ELSE 1 END +
                 CASE WHEN p.biography IS NULL OR p.biography = '' THEN 0 ELSE 1 END +
                 CASE WHEN p.image_url IS NULL OR p.image_url = '' THEN 0 ELSE 1 END +
                 CASE WHEN p.birth_year IS NULL OR p.birth_year = '' THEN 0 ELSE 1 END +
                 CASE WHEN p.birth_place IS NULL OR p.birth_place = '' THEN 0 ELSE 1 END +
                 CASE WHEN p.death_year IS NULL OR p.death_year = '' THEN 0 ELSE 1 END +                 CASE WHEN p.education IS NULL OR p.education = '' THEN 0 ELSE 1 END +
                 CASE WHEN p.awards IS NULL OR p.awards = '' THEN 0 ELSE 1 END +                 CASE WHEN p.nationality IS NULL OR p.nationality = '' THEN 0 ELSE 1 END +
                 CASE WHEN p.actor IS NULL OR p.actor = '' THEN 0 ELSE 1 END +
                 CASE WHEN p.birth_year IS NULL OR p.birth_year = '' THEN 0 ELSE 1 END +                 CASE WHEN p.other_names IS NULL OR p.other_names = '' THEN 0 ELSE 1 END +
                 CASE WHEN p.career_highlights IS NULL OR p.career_highlights = '' THEN 0 ELSE 1 END +                 CASE WHEN p.wikipedia_url IS NULL OR p.wikipedia_url = '' THEN 0 ELSE 1 END +
                 CASE WHEN p.imdb_url IS NULL OR p.imdb_url = '' THEN 0 ELSE 1 END +                 CASE WHEN p.sex IS NULL OR p.sex = '' THEN 0 ELSE 1 END as completion_score,
                 17 as total_fields
          FROM __person p
          JOIN __cast c ON p.id = c.performer_id
          JOIN __production prod ON c.production_id = prod.id
          WHERE prod.institution_id = $1
            AND (p.first_name IS NULL OR p.first_name = '' OR 
                 p.last_name IS NULL OR p.last_name = '' OR 
                 p.biography IS NULL OR p.biography = '' OR 
                 p.image_url IS NULL OR p.image_url = '' OR
                 p.birth_year IS NULL OR p.birth_year = '' OR
                 p.birth_place IS NULL OR p.birth_place = '' OR
                 p.death_year IS NULL OR p.death_year = '' OR                 p.education IS NULL OR p.education = '' OR                 p.awards IS NULL OR p.awards = '' OR                 p.nationality IS NULL OR p.nationality = '' OR
                 p.actor IS NULL OR p.actor = '' OR
                 p.birth_year IS NULL OR p.birth_year = '' OR                 p.other_names IS NULL OR p.other_names = '' OR
                 p.career_highlights IS NULL OR p.career_highlights = '' OR                 p.wikipedia_url IS NULL OR p.wikipedia_url = '' OR
                 p.imdb_url IS NULL OR p.imdb_url = '' OR
                 p.sex IS NULL OR p.sex = '')
          ORDER BY completion_score ASC
        `;
        break;
          case 'productions':        query = `
          SELECT id, COALESCE(title, 'Fără titlu') as name, description, image_url,
                 -- Calculate completion score for ALL important fields
                 CASE WHEN title IS NULL OR title = '' THEN 0 ELSE 1 END +
                 CASE WHEN description IS NULL OR description = '' THEN 0 ELSE 1 END +
                 CASE WHEN synopsis IS NULL OR synopsis = '' THEN 0 ELSE 1 END +
                 CASE WHEN image_url IS NULL OR image_url = '' THEN 0 ELSE 1 END +
                 CASE WHEN director IS NULL OR director = '' THEN 0 ELSE 1 END +
                 CASE WHEN premiere_date IS NULL OR premiere_date = '' THEN 0 ELSE 1 END +
                 CASE WHEN venue IS NULL OR venue = '' THEN 0 ELSE 1 END +
                 CASE WHEN production_type IS NULL OR production_type = '' THEN 0 ELSE 1 END +
                 CASE WHEN production_cast IS NULL OR production_cast = '' THEN 0 ELSE 1 END +
                 CASE WHEN writer IS NULL OR writer = '' THEN 0 ELSE 1 END +
                 CASE WHEN duration IS NULL OR duration = '' THEN 0 ELSE 1 END +
                 CASE WHEN genre IS NULL OR genre = '' THEN 0 ELSE 1 END +                 CASE WHEN language IS NULL OR language = '' THEN 0 ELSE 1 END +
                 CASE WHEN program_notes IS NULL OR program_notes = '' THEN 0 ELSE 1 END +
                 CASE WHEN awards IS NULL OR awards = '' THEN 0 ELSE 1 END +
                 CASE WHEN team_members IS NULL OR team_members = '' THEN 0 ELSE 1 END +
                 CASE WHEN season IS NULL OR season = '' THEN 0 ELSE 1 END +
                 CASE WHEN closing_date IS NULL OR closing_date = '' THEN 0 ELSE 1 END as completion_score,
                 18 as total_fields
          FROM __production          WHERE institution_id = $1
            AND (title IS NULL OR title = '' OR 
                 description IS NULL OR description = '' OR 
                 synopsis IS NULL OR synopsis = '' OR
                 image_url IS NULL OR image_url = '' OR
                 director IS NULL OR director = '' OR
                 premiere_date IS NULL OR premiere_date = '' OR
                 venue IS NULL OR venue = '' OR
                 production_type IS NULL OR production_type = '' OR
                 production_cast IS NULL OR production_cast = '' OR
                 writer IS NULL OR writer = '' OR                 duration IS NULL OR duration = '' OR
                 genre IS NULL OR genre = '' OR
                 language IS NULL OR language = '' OR
                 program_notes IS NULL OR program_notes = '' OR
                 awards IS NULL OR awards = '' OR
                 team_members IS NULL OR team_members = '' OR
                 season IS NULL OR season = '' OR
                 closing_date IS NULL OR closing_date = '')
          ORDER BY completion_score ASC
        `;
        break;      case 'works':        query = `
          SELECT DISTINCT w.id, COALESCE(w.name_ro, w.name_original, 'Fără titlu') as name, w.description, w.image_url,
                 CASE WHEN w.name_ro IS NULL OR w.name_ro = '' THEN 0 ELSE 1 END +
                 CASE WHEN w.author IS NULL OR w.author = '' THEN 0 ELSE 1 END +
                 CASE WHEN w.description IS NULL OR w.description = '' THEN 0 ELSE 1 END +
                 CASE WHEN w.image_url IS NULL OR w.image_url = '' THEN 0 ELSE 1 END +
                 CASE WHEN w.genre IS NULL OR w.genre = '' THEN 0 ELSE 1 END +
                 CASE WHEN w.year_written IS NULL THEN 0 ELSE 1 END +
                 CASE WHEN w.language IS NULL OR w.language = '' THEN 0 ELSE 1 END +
                 CASE WHEN w.synopsis IS NULL OR w.synopsis = '' THEN 0 ELSE 1 END +
                 CASE WHEN w.publication_year IS NULL THEN 0 ELSE 1 END +
                 CASE WHEN w.publisher IS NULL OR w.publisher = '' THEN 0 ELSE 1 END +
                 CASE WHEN w.isbn IS NULL OR w.isbn = '' THEN 0 ELSE 1 END +
                 CASE WHEN w.pages IS NULL OR w.pages <= 0 THEN 0 ELSE 1 END +
                 CASE WHEN w.literary_analysis IS NULL OR w.literary_analysis = '' THEN 0 ELSE 1 END +
                 CASE WHEN w.historical_context IS NULL OR w.historical_context = '' THEN 0 ELSE 1 END +
                 CASE WHEN w.notable_quotes IS NULL OR w.notable_quotes = '' THEN 0 ELSE 1 END +
                 CASE WHEN w.reception_impact IS NULL OR w.reception_impact = '' THEN 0 ELSE 1 END as completion_score,
                 16 as total_fields
          FROM __work w
          JOIN __production prod ON w.id = prod.work_id
          WHERE prod.institution_id = $1
            AND (w.name_ro IS NULL OR w.name_ro = '' OR 
                 w.author IS NULL OR w.author = '' OR
                 w.description IS NULL OR w.description = '' OR 
                 w.image_url IS NULL OR w.image_url = '' OR
                 w.genre IS NULL OR w.genre = '' OR
                 w.year_written IS NULL OR
                 w.language IS NULL OR w.language = '' OR
                 w.synopsis IS NULL OR w.synopsis = '' OR
                 w.publication_year IS NULL OR
                 w.publisher IS NULL OR w.publisher = '' OR
                 w.isbn IS NULL OR w.isbn = '' OR
                 w.pages IS NULL OR w.pages <= 0 OR
                 w.literary_analysis IS NULL OR w.literary_analysis = '' OR
                 w.historical_context IS NULL OR w.historical_context = '' OR
                 w.notable_quotes IS NULL OR w.notable_quotes = '' OR
                 w.reception_impact IS NULL OR w.reception_impact = '')
          ORDER BY completion_score ASC
        `;
        break;default:
        return res.status(400).json({ success: false, error: 'Invalid content type' });
    }
    
    const result = await pool.query(query, [institutionId]);
      // Calculate completion percentage
    const enrichedData = result.rows.map(item => ({
      ...item,
      completion_percentage: Math.round((item.completion_score / item.total_fields) * 100),
      type: type
    }));
    
    res.json({
      success: true,
      data: enrichedData
    });
  } catch (error) {
    console.error('Error fetching incomplete content:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch incomplete content' });
  }
});

// Get recent content for editor's institution
router.get('/content/recent', async (req, res) => {
  try {
    const institutionId = req.user.institution_id;

    if (!institutionId) {
      return res.status(400).json({ 
        success: false, 
        error: 'No institution assigned to editor' 
      });
    }    // Get ALL content from editor's institution for management view - COMPREHENSIVE
    // This includes persons through cast relationships, productions directly, and works through productions
    // Using UNION to eliminate duplicates, without problematic created_at references
    const query = `      (SELECT DISTINCT p.id, 
              COALESCE(TRIM(COALESCE(p.first_name, '') || ' ' || COALESCE(p.last_name, '')), 'Fără nume') as name,
              COALESCE(TRIM(COALESCE(p.first_name, '') || ' ' || COALESCE(p.last_name, '')), 'Fără nume') as title, 
              'person' as type, 
              p.biography as description,
              p.birth_year::text as author,
              NULL as director,
              NULL as premiere_date
       FROM __person p
       JOIN __cast c ON p.id = c.performer_id
       JOIN __production prod ON c.production_id = prod.id
       WHERE prod.institution_id = $1)
      UNION      (SELECT id, 
              COALESCE(title, 'Fără titlu') as name,
              COALESCE(title, 'Fără titlu') as title, 
              'production' as type, 
              description,
              NULL as author,
              director,
              premiere_date::text as premiere_date
       FROM __production 
       WHERE institution_id = $1)
      UNION
      (SELECT DISTINCT w.id, 
              COALESCE(w.name_ro, w.name_original, 'Fără titlu') as name,
              COALESCE(w.name_ro, w.name_original, 'Fără titlu') as title,
              'work' as type, 
              w.description,
              w.author as author,
              NULL as director,
              w.year_written::text as premiere_date
       FROM __work w
       JOIN __production prod ON w.id = prod.work_id       
       WHERE prod.institution_id = $1)
      ORDER BY id DESC
    `;
    const result = await pool.query(query, [institutionId]);
    
    console.log(`📊 Found ${result.rows.length} content items for institution ${institutionId}`);
    
    res.json({
      success: true,
      data: result.rows
    });
  } catch (error) {
    console.error('Error fetching recent content:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch recent content' });
  }
});

// ============= SYSTEM HEALTH =============

// Verify editor access
router.get('/verify-access', async (req, res) => {
  try {
    res.json({
      success: true,
      message: 'editor access verified',
      user: {
        id: req.user.id,
        email: req.user.email,
        role: req.user.role,
        institution_id: req.user.institution_id
      }
    });
  } catch (error) {
    console.error('Error verifying editor access:', error);
    res.status(500).json({ success: false, error: 'Failed to verify access' });
  }
});

// ============= FORM FIELDS =============

// Get form fields for an entity type (for editors/moderators)
router.get('/form-fields/:entityType', async (req, res) => {
  try {
    const { entityType } = req.params;
    
    console.log(`📋 Getting form fields for ${entityType} - User: ${req.user?.email} (${req.user?.role})`);
    
    // Validate entity type
    const validEntityTypes = ['person', 'work', 'production', 'institution'];
    if (!validEntityTypes.includes(entityType)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid entity type'
      });
    }

    const query = `
      SELECT 
        field_id,
        entity_type,
        label as field_label,
        field_type,
        required as is_required,
        editable,
        custom,
        options as field_options,
        display_order,
        is_active,
        created_at
      FROM form_fields 
      WHERE entity_type = $1 
      ORDER BY display_order ASC, label ASC
    `;
    
    const result = await pool.query(query, [entityType]);
    
    console.log(`✅ Found ${result.rows.length} form fields for ${entityType}`);
    
    res.json({
      success: true,
      data: result.rows
    });

  } catch (error) {
    console.error('Error getting form fields:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get form fields'
    });
  }
});

module.exports = router;
