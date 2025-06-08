/**
 * AI Form Pre-completion Routes
 * 
 * Enhanced API endpoints for intelligent form pre-completion using Azure OpenAI
 * and external web crawling for institutions, works, productions, and persons.
 */

const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const aiFormPrecompletionService = require('../services/aiFormPrecompletionService');

/**
 * @route POST /api/ai-precompletion/person
 * @description Search and pre-complete person form data using AI
 * @access Private
 */
router.post('/person', protect, async (req, res) => {
  try {
    const { 
      name, 
      sources = ['wikipedia', 'imdb', 'cinemagia'],
      options = {}
    } = req.body;

    if (!name || name.trim().length < 2) {
      return res.status(400).json({ 
        message: "Numele persoanei este obligatoriu (minimum 2 caractere)" 
      });
    }

    console.log(`🔍 AI Person Search: "${name}" with sources: ${sources.join(', ')}`);

    const personData = await aiFormPrecompletionService.searchPersonData(
      name.trim(), 
      sources, 
      options
    );

    console.log(`✅ Person data found with confidence: ${personData.confidence}`);

    res.json({
      success: true,
      data: personData,
      searchTerm: name,
      sources: sources,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ AI person pre-completion error:', error.message);
    res.status(500).json({
      success: false,
      message: "Eroare la căutarea datelor persoanei",
      error: error.message,
      searchTerm: req.body.name || null
    });
  }
});

/**
 * @route POST /api/ai-precompletion/institution
 * @description Search and pre-complete institution form data using AI
 * @access Private
 */
router.post('/institution', protect, async (req, res) => {
  try {
    const { 
      name, 
      sources = ['wikipedia', 'cimec', 'culturadata'],
      options = {}
    } = req.body;

    if (!name || name.trim().length < 3) {
      return res.status(400).json({ 
        message: "Numele instituției este obligatoriu (minimum 3 caractere)" 
      });
    }

    console.log(`🔍 AI Institution Search: "${name}" with sources: ${sources.join(', ')}`);

    const institutionData = await aiFormPrecompletionService.searchInstitutionData(
      name.trim(), 
      sources, 
      options
    );

    console.log(`✅ Institution data found with confidence: ${institutionData.confidence}`);

    res.json({
      success: true,
      data: institutionData,
      searchTerm: name,
      sources: sources,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ AI institution pre-completion error:', error.message);
    res.status(500).json({
      success: false,
      message: "Eroare la căutarea datelor instituției",
      error: error.message,
      searchTerm: req.body.name || null
    });
  }
});

/**
 * @route POST /api/ai-precompletion/work
 * @description Search and pre-complete work form data using AI
 * @access Private
 */
router.post('/work', protect, async (req, res) => {
  try {
    const { 
      title, 
      author = null,
      sources = ['wikipedia', 'goodreads', 'worldcat'],
      options = {}
    } = req.body;

    if (!title || title.trim().length < 2) {
      return res.status(400).json({ 
        message: "Titlul lucrării este obligatoriu (minimum 2 caractere)" 
      });
    }

    console.log(`🔍 AI Work Search: "${title}"${author ? ` by ${author}` : ''} with sources: ${sources.join(', ')}`);

    const workData = await aiFormPrecompletionService.searchWorkData(
      title.trim(), 
      author ? author.trim() : null,
      sources, 
      options
    );

    console.log(`✅ Work data found with confidence: ${workData.confidence}`);

    res.json({
      success: true,
      data: workData,
      searchTerm: title,
      author: author,
      sources: sources,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ AI work pre-completion error:', error.message);
    res.status(500).json({
      success: false,
      message: "Eroare la căutarea datelor lucrării",
      error: error.message,
      searchTerm: req.body.title || null
    });
  }
});

/**
 * @route POST /api/ai-precompletion/production
 * @description Search and pre-complete production form data using AI
 * @access Private
 */
router.post('/production', protect, async (req, res) => {
  try {
    const { 
      title, 
      institution = null,
      sources = ['wikipedia', 'teatrulnational', 'imdb'],
      options = {}
    } = req.body;

    if (!title || title.trim().length < 2) {
      return res.status(400).json({ 
        message: "Titlul producției este obligatoriu (minimum 2 caractere)" 
      });
    }

    console.log(`🔍 AI Production Search: "${title}"${institution ? ` at ${institution}` : ''} with sources: ${sources.join(', ')}`);

    const productionData = await aiFormPrecompletionService.searchProductionData(
      title.trim(), 
      institution ? institution.trim() : null,
      sources, 
      options
    );

    console.log(`✅ Production data found with confidence: ${productionData.confidence}`);

    res.json({
      success: true,
      data: productionData,
      searchTerm: title,
      institution: institution,
      sources: sources,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ AI production pre-completion error:', error.message);
    res.status(500).json({
      success: false,
      message: "Eroare la căutarea datelor producției",
      error: error.message,
      searchTerm: req.body.title || null
    });
  }
});

/**
 * @route POST /api/ai-precompletion/bulk-search
 * @description Bulk search for multiple entities at once
 * @access Private
 */
router.post('/bulk-search', protect, async (req, res) => {
  try {
    const { searches } = req.body;

    if (!Array.isArray(searches) || searches.length === 0) {
      return res.status(400).json({ 
        message: "Lista de căutări este obligatorie" 
      });
    }

    if (searches.length > 10) {
      return res.status(400).json({ 
        message: "Maximum 10 căutări simultane permise" 
      });
    }

    console.log(`🔍 AI Bulk Search: ${searches.length} items`);

    const results = await Promise.allSettled(
      searches.map(async (search) => {
        const { type, query, sources, options } = search;
        
        switch (type) {
          case 'person':
            return await aiFormPrecompletionService.searchPersonData(query, sources, options);
          case 'institution':
            return await aiFormPrecompletionService.searchInstitutionData(query, sources, options);
          case 'work':
            return await aiFormPrecompletionService.searchWorkData(query, search.author, sources, options);
          case 'production':
            return await aiFormPrecompletionService.searchProductionData(query, search.institution, sources, options);
          default:
            throw new Error(`Unknown search type: ${type}`);
        }
      })
    );

    const processedResults = results.map((result, index) => ({
      index,
      search: searches[index],
      success: result.status === 'fulfilled',
      data: result.status === 'fulfilled' ? result.value : null,
      error: result.status === 'rejected' ? result.reason.message : null
    }));

    console.log(`✅ Bulk search completed: ${processedResults.filter(r => r.success).length}/${searches.length} successful`);

    res.json({
      success: true,
      results: processedResults,
      summary: {
        total: searches.length,
        successful: processedResults.filter(r => r.success).length,
        failed: processedResults.filter(r => !r.success).length
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ AI bulk search error:', error.message);
    res.status(500).json({
      success: false,
      message: "Eroare la căutarea în masă",
      error: error.message
    });
  }
});

/**
 * @route GET /api/ai-precompletion/sources
 * @description Get available search sources for each entity type
 * @access Private
 */
router.get('/sources', protect, async (req, res) => {
  try {
    const sources = {
      person: {
        available: ['wikipedia', 'imdb', 'cinemagia', 'britannica'],
        default: ['wikipedia', 'imdb', 'cinemagia'],
        descriptions: {
          wikipedia: 'Wikipedia (română și engleză)',
          imdb: 'Internet Movie Database',
          cinemagia: 'Cinemagia.ro (filme românești)',
          britannica: 'Encyclopedia Britannica'
        }
      },
      institution: {
        available: ['wikipedia', 'cimec', 'culturadata', 'official'],
        default: ['wikipedia', 'cimec', 'culturadata'],
        descriptions: {
          wikipedia: 'Wikipedia (română)',
          cimec: 'CIMEC - Institutul de Memorie Culturală',
          culturadata: 'CulturaData.ro',
          official: 'Site-uri oficiale ale instituțiilor'
        }
      },
      work: {
        available: ['wikipedia', 'goodreads', 'worldcat', 'biblioteca'],
        default: ['wikipedia', 'goodreads', 'worldcat'],
        descriptions: {
          wikipedia: 'Wikipedia (română și engleză)',
          goodreads: 'Goodreads.com',
          worldcat: 'WorldCat Library Database',
          biblioteca: 'Biblioteci române online'
        }
      },
      production: {
        available: ['wikipedia', 'teatrulnational', 'imdb', 'cinemagia'],
        default: ['wikipedia', 'teatrulnational', 'imdb'],
        descriptions: {
          wikipedia: 'Wikipedia (română)',
          teatrulnational: 'Teatrele naționale românești',
          imdb: 'Internet Movie Database',
          cinemagia: 'Cinemagia.ro'
        }
      }
    };

    res.json({
      success: true,
      sources: sources,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('❌ Error getting sources:', error.message);
    res.status(500).json({
      success: false,
      message: "Eroare la obținerea surselor disponibile",
      error: error.message
    });
  }
});

/**
 * @route GET /api/ai-precompletion/health
 * @description Health check for AI pre-completion service
 * @access Private
 */
router.get('/health', protect, async (req, res) => {
  try {
    // Check Azure OpenAI configuration
    const azureConfigured = !!(process.env.AZURE_OPENAI_ENDPOINT && process.env.AZURE_OPENAI_API_KEY);
    
    // Test a simple AI call (optional, can be disabled in production)
    let aiServiceWorking = false;
    try {
      // Minimal test call
      if (azureConfigured) {
        await aiFormPrecompletionService.searchPersonData('Test Person', ['wikipedia'], { testMode: true });
        aiServiceWorking = true;
      }
    } catch (error) {
      console.log('AI service test failed (this is expected for test calls)');
    }

    const status = {
      service: 'AI Form Pre-completion',
      status: azureConfigured ? 'operational' : 'configuration-missing',
      azure_openai: {
        configured: azureConfigured,
        endpoint: !!process.env.AZURE_OPENAI_ENDPOINT,
        api_key: !!process.env.AZURE_OPENAI_API_KEY,
        deployment: process.env.AZURE_OPENAI_DEPLOYMENT_NAME || 'not-set'
      },
      supported_entities: ['person', 'institution', 'work', 'production'],
      features: {
        single_search: true,
        bulk_search: true,
        external_sources: true,
        confidence_scoring: true,
        data_validation: true
      },
      timestamp: new Date().toISOString()
    };

    res.json({
      success: true,
      health: status
    });

  } catch (error) {
    console.error('❌ Health check error:', error.message);
    res.status(500).json({
      success: false,
      message: "Eroare la verificarea stării serviciului",
      error: error.message
    });
  }
});

module.exports = router;
