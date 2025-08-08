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

// Get incomplete content for editor's institution
router.get('/content/incomplete/:type', async (req, res) => {
  try {
    const { type } = req.params;
    const { limit = 10 } = req.query;
    const institutionId = req.user.institution_id;

    if (!institutionId) {
      return res.status(400).json({ 
        success: false, 
        error: 'No institution assigned to editor' 
      });
    }    let query;switch (type) {      case 'persons':
        query = `
          SELECT DISTINCT p.id, p.first_name || ' ' || p.last_name as name, p.biography as description, p.image_url,
                 CASE 
                   WHEN p.biography IS NULL OR p.biography = '' THEN 0 
                   ELSE 1 
                 END +
                 CASE 
                   WHEN p.image_url IS NULL OR p.image_url = '' THEN 0 
                   ELSE 1 
                 END as completion_score
          FROM __person p
          JOIN __cast c ON p.id = c.performer_id
          JOIN __production prod ON c.production_id = prod.id
          WHERE prod.institution_id = $1
            AND (p.biography IS NULL OR p.biography = '' OR p.image_url IS NULL OR p.image_url = '')
          ORDER BY completion_score ASC
          LIMIT $2
        `;
        break;
      case 'productions':
        query = `
          SELECT id, title as name, description, image_url,
                 CASE 
                   WHEN description IS NULL OR description = '' THEN 0 
                   ELSE 1 
                 END +
                 CASE 
                   WHEN image_url IS NULL OR image_url = '' THEN 0 
                   ELSE 1 
                 END as completion_score
          FROM __production
          WHERE institution_id = $1
            AND (description IS NULL OR description = '' OR image_url IS NULL OR image_url = '')
          ORDER BY completion_score ASC
          LIMIT $2
        `;
        break;      case 'works':
        query = `
          SELECT DISTINCT w.id, w.title as name, w.description, w.image_url,
                 CASE 
                   WHEN w.description IS NULL OR w.description = '' THEN 0 
                   ELSE 1 
                 END +
                 CASE 
                   WHEN w.image_url IS NULL OR w.image_url = '' THEN 0 
                   ELSE 1 
                 END as completion_score
          FROM __work w
          JOIN __production prod ON w.id = prod.work_id
          WHERE prod.institution_id = $1
            AND (w.description IS NULL OR w.description = '' OR w.image_url IS NULL OR w.image_url = '')
          ORDER BY completion_score ASC
          LIMIT $2
        `;
        break;
      default:
        return res.status(400).json({ success: false, error: 'Invalid content type' });
    }
    
    const result = await pool.query(query, [institutionId, limit]);
    
    // Calculate completion percentage
    const enrichedData = result.rows.map(item => ({
      ...item,
      completion_percentage: Math.round((item.completion_score / 2) * 100),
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
    const { limit = 10 } = req.query;
    const institutionId = req.user.institution_id;

    if (!institutionId) {
      return res.status(400).json({ 
        success: false, 
        error: 'No institution assigned to editor' 
      });
    }    // Get ALL content from editor's institution for management view - COMPREHENSIVE
    // This includes persons through cast relationships, productions directly, and works through productions
    // Using UNION instead of UNION ALL to eliminate duplicates
    const query = `
      (SELECT DISTINCT p.id, p.first_name || ' ' || p.last_name as name, 'person' as type, 
              NOW() as created_at
       FROM __person p
       JOIN __cast c ON p.id = c.performer_id
       JOIN __production prod ON c.production_id = prod.id
       WHERE prod.institution_id = $1)
      UNION
      (SELECT id, title as name, 'production' as type, 
              NOW() as created_at
       FROM __production 
       WHERE institution_id = $1)
      UNION
      (SELECT DISTINCT w.id, w.title as name, 'work' as type, 
              NOW() as created_at
       FROM __work w
       JOIN __production prod ON w.id = prod.work_id
       WHERE prod.institution_id = $1)
      ORDER BY name
      LIMIT $2
    `;
    const result = await pool.query(query, [institutionId, limit]);
    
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
    }    const query = `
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
