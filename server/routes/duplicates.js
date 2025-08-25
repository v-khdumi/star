const express = require('express');
const pool = require('../config/database');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// Apply authentication middleware to all duplicate routes
router.use(authenticateToken);
router.use(requireAdmin);

// Add request logging for all routes
router.use((req, res, next) => {
  console.log(`🔍 Duplicates route accessed: ${req.method} ${req.path} with params:`, req.params);
  next();
});

// ============= DUPLICATE DETECTION ENDPOINTS =============

// Get duplicate persons
router.get('/persons', async (req, res) => {
  try {
    console.log('🔍 Detecting duplicate persons...');
    
    const query = `
      WITH person_duplicates AS (
        SELECT 
          p1.id as id1,
          p2.id as id2,
          p1.first_name || ' ' || p1.last_name as name1,
          p2.first_name || ' ' || p2.last_name as name2,
          p1.dates as dates1,
          p2.dates as dates2,
          p1.qualifier as profession1,
          p2.qualifier as profession2,
          c1.name as country1,
          c2.name as country2,
          p1.biography as biography1,
          p2.biography as biography2,
          p1.image_url as image1,
          p2.image_url as image2,
          -- Similarity score calculation
          CASE 
            WHEN p1.dates = p2.dates THEN 3
            WHEN p1.dates IS NOT NULL AND p2.dates IS NOT NULL 
                 AND (p1.dates LIKE '%' || SPLIT_PART(p2.dates, ' - ', 1) || '%' 
                      OR p2.dates LIKE '%' || SPLIT_PART(p1.dates, ' - ', 1) || '%') THEN 2
            ELSE 0
          END +
          CASE 
            WHEN LOWER(p1.qualifier) = LOWER(p2.qualifier) THEN 2
            WHEN p1.qualifier IS NOT NULL AND p2.qualifier IS NOT NULL 
                 AND (LOWER(p1.qualifier) LIKE '%' || LOWER(p2.qualifier) || '%' 
                      OR LOWER(p2.qualifier) LIKE '%' || LOWER(p1.qualifier) || '%') THEN 1
            ELSE 0
          END +
          CASE 
            WHEN p1.country_id = p2.country_id THEN 1
            ELSE 0
          END as similarity_score
        FROM __person p1
        JOIN __person p2 ON p1.id < p2.id 
        LEFT JOIN __country c1 ON p1.country_id = c1.id
        LEFT JOIN __country c2 ON p2.country_id = c2.id
        WHERE LOWER(p1.first_name) = LOWER(p2.first_name) 
          AND LOWER(p1.last_name) = LOWER(p2.last_name)
      )
      SELECT * FROM person_duplicates 
      WHERE similarity_score >= 2
      ORDER BY similarity_score DESC, name1
    `;
    
    const result = await pool.query(query);
    
    // Group duplicates by similarity
    const duplicateGroups = [];
    const processedIds = new Set();
    
    for (const row of result.rows) {
      if (!processedIds.has(row.id1) && !processedIds.has(row.id2)) {
        duplicateGroups.push({
          id: `persons_${row.id1}_${row.id2}`,
          type: 'persons',
          similarity_score: row.similarity_score,
          entities: [
            {
              id: row.id1,
              name: row.name1,
              dates: row.dates1,
              profession: row.profession1,
              country: row.country1,
              biography: row.biography1 ? row.biography1.substring(0, 150) + '...' : null,
              image_url: row.image1
            },
            {
              id: row.id2,
              name: row.name2,
              dates: row.dates2,
              profession: row.profession2,
              country: row.country2,
              biography: row.biography2 ? row.biography2.substring(0, 150) + '...' : null,
              image_url: row.image2
            }
          ],
          recommendations: generatePersonRecommendations(row)
        });
        
        processedIds.add(row.id1);
        processedIds.add(row.id2);
      }
    }
    
    console.log(`✅ Found ${duplicateGroups.length} potential person duplicate groups`);
    
    res.json({
      success: true,
      data: duplicateGroups,
      total: duplicateGroups.length
    });
    
  } catch (error) {
    console.error('❌ Error detecting person duplicates:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to detect person duplicates' 
    });
  }
});

// Get duplicate productions
router.get('/productions', async (req, res) => {
  try {
    console.log('🔍 Detecting duplicate productions...');    const query = `
      SELECT DISTINCT
        p1.id as id1,
        p2.id as id2,
        p1.title as title1,
        p2.title as title2,
        p1.premiere_date as premiere1,
        p2.premiere_date as premiere2,
        i1.name as institution1,
        i2.name as institution2,
        p1.director as director1,
        p2.director as director2,
        p1.description as description1,
        p2.description as description2,
        p1.image_url as image1,
        p2.image_url as image2,
        5 as similarity_score  -- Fixed high score for exact title matches
      FROM __production p1
      JOIN __production p2 ON p1.id < p2.id 
        AND LOWER(TRIM(p1.title)) = LOWER(TRIM(p2.title))
      LEFT JOIN __institution i1 ON p1.institution_id = i1.id
      LEFT JOIN __institution i2 ON p2.institution_id = i2.id
      WHERE p1.title IS NOT NULL 
        AND p2.title IS NOT NULL
        AND LENGTH(TRIM(p1.title)) > 3  -- Skip very short titles
      ORDER BY p1.title
      LIMIT 50
    `;
    
    const result = await pool.query(query);
    
    // Group duplicates
    const duplicateGroups = [];
    const processedIds = new Set();
    
    for (const row of result.rows) {
      if (!processedIds.has(row.id1) && !processedIds.has(row.id2)) {
        duplicateGroups.push({
          id: `productions_${row.id1}_${row.id2}`,
          type: 'productions',
          similarity_score: row.similarity_score,
          entities: [
            {
              id: row.id1,
              title: row.title1,
              premiere_date: row.premiere1,
              institution: row.institution1,
              director: row.director1,
              description: row.description1 ? row.description1.substring(0, 150) + '...' : null,
              image_url: row.image1
            },
            {
              id: row.id2,
              title: row.title2,
              premiere_date: row.premiere2,
              institution: row.institution2,
              director: row.director2,
              description: row.description2 ? row.description2.substring(0, 150) + '...' : null,
              image_url: row.image2
            }
          ],
          recommendations: generateProductionRecommendations(row)
        });
        
        processedIds.add(row.id1);
        processedIds.add(row.id2);
      }
    }
    
    console.log(`✅ Found ${duplicateGroups.length} potential production duplicate groups`);
    
    res.json({
      success: true,
      data: duplicateGroups,
      total: duplicateGroups.length
    });
    
  } catch (error) {
    console.error('❌ Error detecting production duplicates:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to detect production duplicates' 
    });
  }
});

// Get duplicate works
router.get('/works', async (req, res) => {
  try {
    console.log('🔍 Detecting duplicate works...');
    
    const query = `
      WITH work_duplicates AS (
        SELECT 
          w1.id as id1,
          w2.id as id2,
          w1.name_ro as title1,
          w2.name_ro as title2,
          w1.name_original as original1,
          w2.name_original as original2,
          w1.year_written as year1,
          w2.year_written as year2,
          w1.genre as genre1,
          w2.genre as genre2,
          w1.language as language1,
          w2.language as language2,
          w1.description as description1,
          w2.description as description2,
          w1.image_url as image1,
          w2.image_url as image2,
          -- Similarity score calculation
          CASE 
            WHEN LOWER(w1.name_ro) = LOWER(w2.name_ro) THEN 4
            WHEN LOWER(w1.name_ro) LIKE '%' || LOWER(w2.name_ro) || '%' 
                 OR LOWER(w2.name_ro) LIKE '%' || LOWER(w1.name_ro) || '%' THEN 2
            ELSE 0
          END +
          CASE 
            WHEN w1.name_original IS NOT NULL AND w2.name_original IS NOT NULL
                 AND LOWER(w1.name_original) = LOWER(w2.name_original) THEN 3
            ELSE 0
          END +
          CASE 
            WHEN w1.year_written = w2.year_written THEN 2
            ELSE 0
          END +
          CASE 
            WHEN LOWER(w1.genre) = LOWER(w2.genre) THEN 1
            ELSE 0
          END as similarity_score
        FROM __work w1
        JOIN __work w2 ON w1.id < w2.id 
        WHERE w1.name_ro IS NOT NULL AND w2.name_ro IS NOT NULL
      )
      SELECT * FROM work_duplicates 
      WHERE similarity_score >= 3
      ORDER BY similarity_score DESC, title1
    `;
    
    const result = await pool.query(query);
    
    // Group duplicates
    const duplicateGroups = [];
    const processedIds = new Set();
    
    for (const row of result.rows) {
      if (!processedIds.has(row.id1) && !processedIds.has(row.id2)) {
        duplicateGroups.push({
          id: `works_${row.id1}_${row.id2}`,
          type: 'works',
          similarity_score: row.similarity_score,
          entities: [
            {
              id: row.id1,
              title: row.title1,
              original_title: row.original1,
              year_written: row.year1,
              genre: row.genre1,
              language: row.language1,
              description: row.description1 ? row.description1.substring(0, 150) + '...' : null,
              image_url: row.image1
            },
            {
              id: row.id2,
              title: row.title2,
              original_title: row.original2,
              year_written: row.year2,
              genre: row.genre2,
              language: row.language2,
              description: row.description2 ? row.description2.substring(0, 150) + '...' : null,
              image_url: row.image2
            }
          ],
          recommendations: generateWorkRecommendations(row)
        });
        
        processedIds.add(row.id1);
        processedIds.add(row.id2);
      }
    }
    
    console.log(`✅ Found ${duplicateGroups.length} potential work duplicate groups`);
    
    res.json({
      success: true,
      data: duplicateGroups,
      total: duplicateGroups.length
    });
    
  } catch (error) {
    console.error('❌ Error detecting work duplicates:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to detect work duplicates' 
    });
  }
});

// Get duplicate institutions
router.get('/institutions', async (req, res) => {
  try {
    console.log('🔍 Detecting duplicate institutions...');
    
    const query = `
      WITH institution_duplicates AS (
        SELECT 
          i1.id as id1,
          i2.id as id2,
          i1.name as name1,
          i2.name as name2,
          i1.city as city1,
          i2.city as city2,
          i1.address as address1,
          i2.address as address2,
          i1.email as email1,
          i2.email as email2,
          i1.telephone as phone1,
          i2.telephone as phone2,
          i1.description as description1,
          i2.description as description2,
          i1.image_url as image1,
          i2.image_url as image2,
          -- Similarity score calculation
          CASE 
            WHEN LOWER(i1.name) = LOWER(i2.name) THEN 4
            WHEN LOWER(i1.name) LIKE '%' || LOWER(i2.name) || '%' 
                 OR LOWER(i2.name) LIKE '%' || LOWER(i1.name) || '%' THEN 2
            ELSE 0
          END +
          CASE 
            WHEN LOWER(i1.city) = LOWER(i2.city) THEN 2
            ELSE 0
          END +
          CASE 
            WHEN i1.address IS NOT NULL AND i2.address IS NOT NULL
                 AND LOWER(i1.address) = LOWER(i2.address) THEN 3
            ELSE 0
          END +
          CASE 
            WHEN i1.email IS NOT NULL AND i2.email IS NOT NULL
                 AND LOWER(i1.email) = LOWER(i2.email) THEN 2
            ELSE 0
          END as similarity_score
        FROM __institution i1
        JOIN __institution i2 ON i1.id < i2.id 
        WHERE i1.name IS NOT NULL AND i2.name IS NOT NULL
      )
      SELECT * FROM institution_duplicates 
      WHERE similarity_score >= 3
      ORDER BY similarity_score DESC, name1
    `;
    
    const result = await pool.query(query);
    
    // Group duplicates
    const duplicateGroups = [];
    const processedIds = new Set();
    
    for (const row of result.rows) {
      if (!processedIds.has(row.id1) && !processedIds.has(row.id2)) {
        duplicateGroups.push({
          id: `institutions_${row.id1}_${row.id2}`,
          type: 'institutions',
          similarity_score: row.similarity_score,
          entities: [
            {
              id: row.id1,
              name: row.name1,
              city: row.city1,
              address: row.address1,
              email: row.email1,
              phone: row.phone1,
              description: row.description1 ? row.description1.substring(0, 150) + '...' : null,
              image_url: row.image1
            },
            {
              id: row.id2,
              name: row.name2,
              city: row.city2,
              address: row.address2,
              email: row.email2,
              phone: row.phone2,
              description: row.description2 ? row.description2.substring(0, 150) + '...' : null,
              image_url: row.image2
            }
          ],
          recommendations: generateInstitutionRecommendations(row)
        });
        
        processedIds.add(row.id1);
        processedIds.add(row.id2);
      }
    }
    
    console.log(`✅ Found ${duplicateGroups.length} potential institution duplicate groups`);
    
    res.json({
      success: true,
      data: duplicateGroups,
      total: duplicateGroups.length
    });
    
  } catch (error) {
    console.error('❌ Error detecting institution duplicates:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to detect institution duplicates' 
    });
  }
});

// Get all duplicates summary - OPTIMIZED VERSION
router.get('/summary', async (req, res) => {
  try {
    console.log('📊 Getting duplicates summary (optimized)...');
    
    // Simplified and faster queries with LIMIT for performance
    const getPersonsCount = async () => {
      try {
        // Only check exact name matches for speed
        const query = `
          SELECT COUNT(*) as total
          FROM (
            SELECT LOWER(first_name) as fn, LOWER(last_name) as ln
            FROM __person 
            WHERE first_name IS NOT NULL AND last_name IS NOT NULL
            GROUP BY LOWER(first_name), LOWER(last_name)
            HAVING COUNT(*) > 1
            LIMIT 1000
          ) duplicates
        `;
        
        const result = await pool.query(query);
        return parseInt(result.rows[0].total);
      } catch (error) {
        console.error('Error getting persons count:', error);
        return 0;
      }
    };
    
    const getProductionsCount = async () => {
      try {
        // Only exact title matches for speed
        const query = `
          SELECT COUNT(*) as total
          FROM (
            SELECT LOWER(TRIM(title)) as title_lower
            FROM __production 
            WHERE title IS NOT NULL AND LENGTH(TRIM(title)) > 3
            GROUP BY LOWER(TRIM(title))
            HAVING COUNT(*) > 1
            LIMIT 1000
          ) duplicates
        `;
        
        const result = await pool.query(query);
        return parseInt(result.rows[0].total);
      } catch (error) {
        console.error('Error getting productions count:', error);
        return 0;
      }
    };
    
    const getWorksCount = async () => {
      try {
        // Only exact name matches for speed
        const query = `
          SELECT COUNT(*) as total
          FROM (
            SELECT LOWER(name_ro) as name_lower
            FROM __work 
            WHERE name_ro IS NOT NULL
            GROUP BY LOWER(name_ro)
            HAVING COUNT(*) > 1
            LIMIT 1000
          ) duplicates
        `;
        
        const result = await pool.query(query);
        return parseInt(result.rows[0].total);
      } catch (error) {
        console.error('Error getting works count:', error);
        return 0;
      }
    };
    
    const getInstitutionsCount = async () => {
      try {
        // Only exact name matches for speed
        const query = `
          SELECT COUNT(*) as total
          FROM (
            SELECT LOWER(name) as name_lower
            FROM __institution 
            WHERE name IS NOT NULL
            GROUP BY LOWER(name)
            HAVING COUNT(*) > 1
            LIMIT 1000
          ) duplicates
        `;
        
        const result = await pool.query(query);
        return parseInt(result.rows[0].total);
      } catch (error) {
        console.error('Error getting institutions count:', error);
        return 0;
      }
    };

    // Execute all counts in parallel with timeout protection
    const [personsTotal, productionsTotal, worksTotal, institutionsTotal] = await Promise.allSettled([
      Promise.race([
        getPersonsCount(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 5000))
      ]),
      Promise.race([
        getProductionsCount(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 5000))
      ]),
      Promise.race([
        getWorksCount(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 5000))
      ]),
      Promise.race([
        getInstitutionsCount(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 5000))
      ])
    ]);

    // Extract results or use 0 if failed/timeout
    const persons = personsTotal.status === 'fulfilled' ? personsTotal.value : 0;
    const productions = productionsTotal.status === 'fulfilled' ? productionsTotal.value : 0;
    const works = worksTotal.status === 'fulfilled' ? worksTotal.value : 0;
    const institutions = institutionsTotal.status === 'fulfilled' ? institutionsTotal.value : 0;

    // Simple priority distribution (estimated)
    const estimatePriorities = (total) => {
      return {
        high_priority: Math.round(total * 0.3), // 30% high
        medium_priority: Math.round(total * 0.5), // 50% medium  
        low_priority: Math.round(total * 0.2) // 20% low
      };
    };

    const personsPriorities = estimatePriorities(persons);
    const productionsPriorities = estimatePriorities(productions);
    const worksPriorities = estimatePriorities(works);
    const institutionsPriorities = estimatePriorities(institutions);
    
    const summary = {
      persons: {
        total: persons,
        ...personsPriorities
      },
      productions: {
        total: productions,
        ...productionsPriorities
      },
      works: {
        total: works,
        ...worksPriorities
      },
      institutions: {
        total: institutions,
        ...institutionsPriorities
      },
      totals: {
        total: persons + productions + works + institutions,
        high_priority: personsPriorities.high_priority + productionsPriorities.high_priority + worksPriorities.high_priority + institutionsPriorities.high_priority,
        medium_priority: personsPriorities.medium_priority + productionsPriorities.medium_priority + worksPriorities.medium_priority + institutionsPriorities.medium_priority,
        low_priority: personsPriorities.low_priority + productionsPriorities.low_priority + worksPriorities.low_priority + institutionsPriorities.low_priority
      }
    };
    
    console.log(`✅ Duplicates summary (optimized):`, summary);
    
    res.json({
      success: true,
      data: summary
    });
    
  } catch (error) {
    console.error('❌ Error getting duplicates summary:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to get duplicates summary' 
    });
  }
});

// ============= RECOMMENDATION FUNCTIONS =============

function generatePersonRecommendations(duplicate) {
  const recommendations = [];
  
  if (duplicate.similarity_score >= 6) {
    recommendations.push({
      type: 'merge',
      priority: 'high',
      message: 'Persoanele sunt foarte similare și ar trebui unite.',
      action: 'Păstrați înregistrarea cu cele mai complete date și ștergeți duplicatul.'
    });
  } else if (duplicate.similarity_score >= 4) {
    recommendations.push({
      type: 'review',
      priority: 'medium',
      message: 'Verificați manual dacă sunt aceeași persoană.',
      action: 'Comparați biografiile și datele pentru a confirma identitatea.'
    });
  } else {
    recommendations.push({
      type: 'investigate',
      priority: 'low',
      message: 'Posibilă duplicare - necesită investigație.',
      action: 'Verificați contextul și relațiile pentru a determina dacă sunt persoane diferite.'
    });
  }
  
  return recommendations;
}

function generateProductionRecommendations(duplicate) {
  const recommendations = [];
  
  if (duplicate.similarity_score >= 7) {
    recommendations.push({
      type: 'merge',
      priority: 'high',
      message: 'Producțiile sunt foarte similare - probabil duplicat.',
      action: 'Verificați dacă sunt aceeași producție și uniți înregistrările.'
    });
  } else if (duplicate.similarity_score >= 5) {
    recommendations.push({
      type: 'review',
      priority: 'medium',
      message: 'Producții similare - verificați manual.',
      action: 'Comparați datele de premieră, instituțiile și echipele pentru confirmare.'
    });
  } else {
    recommendations.push({
      type: 'investigate',
      priority: 'low',
      message: 'Titluri similare - pot fi producții diferite.',
      action: 'Verificați contextul pentru a confirma că sunt producții separate.'
    });
  }
  
  return recommendations;
}

function generateWorkRecommendations(duplicate) {
  const recommendations = [];
  
  if (duplicate.similarity_score >= 7) {
    recommendations.push({
      type: 'merge',
      priority: 'high',
      message: 'Lucrările sunt foarte similare - probabil duplicat.',
      action: 'Verificați autorii și detaliile pentru a confirma și uni înregistrările.'
    });
  } else if (duplicate.similarity_score >= 5) {
    recommendations.push({
      type: 'review',
      priority: 'medium',
      message: 'Lucrări similare - verificați manual.',
      action: 'Comparați autorii, edițiile și contextul pentru confirmare.'
    });
  } else {
    recommendations.push({
      type: 'investigate',
      priority: 'low',
      message: 'Titluri similare - pot fi ediții sau adaptări diferite.',
      action: 'Verificați dacă sunt opere separate sau versiuni ale aceleiași lucrări.'
    });
  }
  
  return recommendations;
}

function generateInstitutionRecommendations(duplicate) {
  const recommendations = [];
  
  if (duplicate.similarity_score >= 8) {
    recommendations.push({
      type: 'merge',
      priority: 'high',
      message: 'Instituțiile sunt foarte similare - probabil duplicat.',
      action: 'Verificați adresele și contactele pentru a confirma și uni înregistrările.'
    });
  } else if (duplicate.similarity_score >= 5) {
    recommendations.push({
      type: 'review',
      priority: 'medium',
      message: 'Instituții similare - verificați manual.',
      action: 'Comparați adresele, contactele și istoricul pentru confirmare.'
    });
  } else {
    recommendations.push({
      type: 'investigate',
      priority: 'low',
      message: 'Nume similare - pot fi instituții separate.',
      action: 'Verificați dacă sunt entități diferite cu nume similare.'
    });
  }
    return recommendations;
}

// ============= DELETE ENDPOINTS =============

// Delete a person
router.delete('/persons/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log(`🗑️ Deleting person with ID: ${id}`);
    
    // Check if person exists
    const checkQuery = 'SELECT id, first_name, last_name FROM __person WHERE id = $1';
    const checkResult = await pool.query(checkQuery, [id]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Person not found'
      });
    }
    
    const person = checkResult.rows[0];
    console.log(`🔍 Found person: ${person.first_name} ${person.last_name}`);
    
    // Delete the person
    const deleteQuery = 'DELETE FROM __person WHERE id = $1';
    await pool.query(deleteQuery, [id]);
    
    console.log(`✅ Successfully deleted person: ${person.first_name} ${person.last_name}`);
    
    res.json({
      success: true,
      message: `Person "${person.first_name} ${person.last_name}" has been deleted successfully`
    });
    
  } catch (error) {
    console.error('❌ Error deleting person:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete person'
    });
  }
});

// Delete a production
router.delete('/productions/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log(`🗑️ Deleting production with ID: ${id}`);
    
    // Check if production exists
    const checkQuery = 'SELECT id, title FROM __production WHERE id = $1';
    const checkResult = await pool.query(checkQuery, [id]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Production not found'
      });
    }
    
    const production = checkResult.rows[0];
    console.log(`🔍 Found production: ${production.title}`);
    
    // Delete the production
    const deleteQuery = 'DELETE FROM __production WHERE id = $1';
    await pool.query(deleteQuery, [id]);
    
    console.log(`✅ Successfully deleted production: ${production.title}`);
    
    res.json({
      success: true,
      message: `Production "${production.title}" has been deleted successfully`
    });
    
  } catch (error) {
    console.error('❌ Error deleting production:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete production'
    });
  }
});

// Delete a work
router.delete('/works/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log(`🗑️ Deleting work with ID: ${id}`);
    
    // Check if work exists
    const checkQuery = 'SELECT id, name_ro FROM __work WHERE id = $1';
    const checkResult = await pool.query(checkQuery, [id]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Work not found'
      });
    }
    
    const work = checkResult.rows[0];
    console.log(`🔍 Found work: ${work.name_ro}`);
    
    // Delete the work
    const deleteQuery = 'DELETE FROM __work WHERE id = $1';
    await pool.query(deleteQuery, [id]);
    
    console.log(`✅ Successfully deleted work: ${work.name_ro}`);
    
    res.json({
      success: true,
      message: `Work "${work.name_ro}" has been deleted successfully`
    });
    
  } catch (error) {
    console.error('❌ Error deleting work:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete work'
    });
  }
});

// Delete an institution
router.delete('/institutions/:id', async (req, res) => {
  try {
    const { id } = req.params;
    console.log(`🗑️ Deleting institution with ID: ${id}`);
    
    // Check if institution exists
    const checkQuery = 'SELECT id, name FROM __institution WHERE id = $1';
    const checkResult = await pool.query(checkQuery, [id]);
    
    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Institution not found'
      });
    }
    
    const institution = checkResult.rows[0];
    console.log(`🔍 Found institution: ${institution.name}`);
    
    // Delete the institution
    const deleteQuery = 'DELETE FROM __institution WHERE id = $1';
    await pool.query(deleteQuery, [id]);
    
    console.log(`✅ Successfully deleted institution: ${institution.name}`);
    
    res.json({
      success: true,
      message: `Institution "${institution.name}" has been deleted successfully`
    });
    
  } catch (error) {
    console.error('❌ Error deleting institution:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete institution'
    });  }
});

// ============= ORPHAN ITEMS DETECTION ENDPOINTS =============

// Get orphan productions (not associated with institutions)
router.get('/orphans/productions-without-institutions', async (req, res) => {
  try {
    console.log('🔍 Detecting productions without institutions...');
    console.log('🔧 Request details:', {
      method: req.method,
      path: req.path,
      url: req.url,
      originalUrl: req.originalUrl,
      user: req.user ? { id: req.user.id, role: req.user.role } : 'No user'
    });    const query = `
      SELECT 
        p.id,
        p.title,
        p.premiere_date,
        p.closing_date,
        p.description,
        p.created_by,
        p.updated_at,
        COALESCE(p.institution_id, 0) as institution_id,
        i.name as institution_name
      FROM __production p
      LEFT JOIN __institution i ON p.institution_id = i.id
      WHERE (p.institution_id IS NULL OR p.institution_id = 0)
      ORDER BY p.premiere_date DESC NULLS LAST
      LIMIT 500
    `;
    
    const result = await pool.query(query);
    
    console.log(`✅ Found ${result.rows.length} orphan productions without institutions`);
      res.json({
      success: true,      data: result.rows.map(row => ({
        id: row.id,
        title: row.title,
        premiere_date: row.premiere_date,
        closing_date: row.closing_date,
        description: row.description,
        created_by: row.created_by,
        updated_at: row.updated_at,
        issue: 'Neasociat cu o instituție',
        type: 'production_without_institution'
      }))
    });
      } catch (error) {
    console.error('❌ Error detecting orphan productions:', error);
    console.error('❌ Full error details:', {
      message: error.message,
      stack: error.stack,
      code: error.code,
      hint: error.hint
    });
    res.status(500).json({
      success: false,
      error: 'Failed to detect orphan productions'
    });
  }
});

// Get orphan productions (not associated with persons or institutions)
router.get('/orphans/productions-isolated', async (req, res) => {
  try {
    console.log('🔍 Detecting completely isolated productions...');
    console.log('🔧 Request details:', {
      method: req.method,
      path: req.path,
      url: req.url,
      originalUrl: req.originalUrl,
      user: req.user ? { id: req.user.id, role: req.user.role } : 'No user'
    });    const query = `
      SELECT DISTINCT
        p.id,
        p.title,
        p.premiere_date,
        p.closing_date,
        p.description,
        p.created_by,
        p.updated_at,
        0 as person_count
      FROM __production p
      LEFT JOIN __institution i ON p.institution_id = i.id
      LEFT JOIN __cast c ON p.id = c.production_id
      WHERE (p.institution_id IS NULL OR p.institution_id = 0)
        AND c.performer_id IS NULL
      GROUP BY p.id, p.title, p.premiere_date, p.closing_date, p.description, p.created_by, p.updated_at
      ORDER BY p.premiere_date DESC NULLS LAST
      LIMIT 500
    `;
    
    const result = await pool.query(query);
    
    console.log(`✅ Found ${result.rows.length} completely isolated productions`);
      res.json({
      success: true,      data: result.rows.map(row => ({
        id: row.id,
        title: row.title,
        premiere_date: row.premiere_date,
        closing_date: row.closing_date,
        description: row.description,
        created_by: row.created_by,
        updated_at: row.updated_at,
        person_count: row.person_count,
        issue: 'Neasociat cu instituții sau persoane',
        type: 'production_completely_isolated'
      }))
    });
      } catch (error) {
    console.error('❌ Error detecting isolated productions:', error);
    console.error('❌ Full error details:', {
      message: error.message,
      stack: error.stack,
      code: error.code,
      hint: error.hint
    });
    res.status(500).json({
      success: false,
      error: 'Failed to detect isolated productions'
    });
  }
});

// Get orphan works (without associated productions)
router.get('/orphans/works-without-productions', async (req, res) => {
  try {
    console.log('🔍 Detecting works without associated productions...');
    console.log('🔧 Request details:', {
      method: req.method,
      path: req.path,
      url: req.url,
      originalUrl: req.originalUrl,
      user: req.user ? { id: req.user.id, role: req.user.role } : 'No user'
    });
      const query = `
      SELECT 
        w.id,
        w.name_ro,
        w.year_written,
        w.category_id,
        w.genre,
        w.author,
        w.created_at,
        w.updated_at,
        0 as production_count      FROM __work w
      LEFT JOIN __production p ON w.id = p.work_id
      WHERE p.id IS NULL
      ORDER BY w.year_written DESC NULLS LAST
      LIMIT 500
    `;
    
    const result = await pool.query(query);
    
    console.log(`✅ Found ${result.rows.length} orphan works without productions`);
    
    res.json({
      success: true,
      data: result.rows.map(row => ({
        id: row.id,
        name: row.name_ro,
        year_written: row.year_written,
        category_id: row.category_id,
        genre: row.genre,
        author: row.author,
        created_at: row.created_at,
        updated_at: row.updated_at,
        production_count: row.production_count,
        issue: 'Fără spectacole asociate',
        type: 'work_without_productions'
      }))
    });
      } catch (error) {
    console.error('❌ Error detecting orphan works:', error);
    console.error('❌ Full error details:', {
      message: error.message,
      stack: error.stack,
      code: error.code,
      hint: error.hint
    });
    res.status(500).json({
      success: false,
      error: 'Failed to detect orphan works'
    });
  }
});

// Get orphan items summary
router.get('/orphans/summary', async (req, res) => {
  try {
    console.log('🔍 Getting orphan items summary...');
    console.log('🔧 Request details:', {
      method: req.method,
      path: req.path,
      url: req.url,
      originalUrl: req.originalUrl,
      user: req.user ? { id: req.user.id, role: req.user.role } : 'No user'
    });
    
    // Productions without institutions
    const productionsWithoutInstitutions = await pool.query(`
      SELECT COUNT(*) as count
      FROM __production p
      WHERE p.institution_id IS NULL OR p.institution_id = 0
    `);
    
    // Completely isolated productions
    const isolatedProductions = await pool.query(`
      SELECT COUNT(DISTINCT p.id) as count
      FROM __production p
      LEFT JOIN __institution i ON p.institution_id = i.id
      LEFT JOIN __cast c ON p.id = c.production_id
      WHERE (p.institution_id IS NULL OR p.institution_id = 0)
        AND c.performer_id IS NULL
    `);
    
    // Works without productions
    const worksWithoutProductions = await pool.query(`
      SELECT COUNT(w.id) as count
      FROM __work w
      LEFT JOIN __production p ON w.id = p.work_id
      WHERE p.id IS NULL
    `);
    
    const summary = {
      productions_without_institutions: {
        total: parseInt(productionsWithoutInstitutions.rows[0].count),
        description: 'Spectacole neasociate cu instituții'
      },
      productions_isolated: {
        total: parseInt(isolatedProductions.rows[0].count),
        description: 'Spectacole complet izolate (fără instituții sau persoane)'
      },
      works_without_productions: {
        total: parseInt(worksWithoutProductions.rows[0].count),
        description: 'Lucrări fără spectacole asociate'
      }
    };
    
    console.log('✅ Orphan items summary:', summary);
    
    res.json({
      success: true,
      data: summary
    });
    
  } catch (error) {
    console.error('❌ Error getting orphan items summary:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get orphan items summary'
    });
  }
});

module.exports = router;
