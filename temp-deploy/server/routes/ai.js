const express = require('express');
const aiService = require('../services/aiService');
const { authenticateToken } = require('../middleware/auth');
const { getConfigStatus } = require('../config/aiConfig');

const router = express.Router();

// Simple rate limiting for AI endpoints
const requestCounts = new Map();
const RATE_LIMIT_WINDOW = 60000; // 1 minute
const MAX_REQUESTS = 10; // 10 requests per minute per IP

const rateLimit = (req, res, next) => {
  const clientIp = req.ip || req.connection.remoteAddress || 'unknown';
  const now = Date.now();
  
  if (!requestCounts.has(clientIp)) {
    requestCounts.set(clientIp, []);
  }
  
  const requests = requestCounts.get(clientIp);
  
  // Remove old requests outside the window
  const validRequests = requests.filter(timestamp => now - timestamp < RATE_LIMIT_WINDOW);
  
  if (validRequests.length >= MAX_REQUESTS) {
    return res.status(429).json({ 
      error: 'Too many AI requests, please try again later.',
      retryAfter: Math.ceil(RATE_LIMIT_WINDOW / 1000)
    });
  }
  
  validRequests.push(now);
  requestCounts.set(clientIp, validRequests);
  
  next();
};

// Health check endpoint
router.get('/health', authenticateToken, async (req, res) => {
  try {
    const configStatus = getConfigStatus();
    
    if (!configStatus.configured) {
      return res.status(503).json({
        success: false,
        error: 'AI service is not properly configured',
        details: {
          provider: configStatus.provider,
          errors: configStatus.errors,
          hasEndpoint: configStatus.hasEndpoint,
          hasApiKey: configStatus.hasApiKey
        }
      });
    }
    
    res.json({
      success: true,
      message: 'AI service is healthy',
      provider: configStatus.provider,
      configured: true
    });
  } catch (error) {
    console.error('❌ AI health check error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to check AI service health'
    });
  }
});

// AI person autocomplete endpoint
router.post('/autocomplete-person', authenticateToken, rateLimit, async (req, res) => {
  try {
    const { name } = req.body;
    const userId = req.user?.id; // Get userId from authenticated token
    
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return res.status(400).json({ 
        success: false,
        error: 'Person name is required and must be a non-empty string' 
      });
    }

    const result = await aiService.searchPersonByName(name.trim(), userId);
    
    res.json({
      success: true,
      ...result
    });

  } catch (error) {
    console.error('AI Person search error:', error);
    
    // Send more detailed error information
    res.status(500).json({ 
      success: false,
      error: 'Internal server error',
      details: error.message || 'Unknown error occurred',
      timestamp: new Date().toISOString()
    });
  }
});

// AI person search endpoint (alias for autocomplete-person for backward compatibility)
router.post('/search-person', authenticateToken, rateLimit, async (req, res) => {
  try {
    const { query, name } = req.body;
    const personName = query || name; // Support both 'query' and 'name' parameters
    const userId = req.user?.id;
    
    if (!personName || typeof personName !== 'string' || personName.trim().length === 0) {
      return res.status(400).json({ 
        success: false,
        error: 'Person name is required and must be a non-empty string' 
      });
    }

    console.log('🤖 AI Person search for:', personName);

    const result = await aiService.searchPersonByName(personName.trim(), userId);
    
    // Return in the format expected by PersonForm
    res.json({
      success: result.success,
      person: result.data,
      error: result.error
    });

  } catch (error) {
    console.error('AI Person search error:', error);
    
    res.status(500).json({ 
      success: false,
      error: 'Internal server error',
      details: error.message || 'Unknown error occurred',
      timestamp: new Date().toISOString()
    });
  }
});

// AI work autocomplete endpoint - REAL implementation
router.post('/autocomplete-work', authenticateToken, rateLimit, async (req, res) => {
  try {
    const { title } = req.body;
    const userId = req.user?.id; // Get userId from authenticated token
    
    if (!title || typeof title !== 'string' || title.trim().length === 0) {
      return res.status(400).json({ 
        success: false,
        error: 'Work title is required and must be a non-empty string' 
      });
    }

    console.log('🤖 AI Work search for:', title);

    const result = await aiService.searchWorkByTitle(title.trim(), userId);
    
    res.json({
      success: true,
      ...result
    });

  } catch (error) {
    console.error('AI Work search error:', error);
    
    // Send more detailed error information
    res.status(500).json({ 
      success: false,
      error: 'Internal server error',
      details: error.message || 'Unknown error occurred',
      timestamp: new Date().toISOString()
    });
  }
});

// AI production autocomplete endpoint - REAL implementation
router.post('/autocomplete-production', authenticateToken, rateLimit, async (req, res) => {
  try {
    const { title } = req.body;
    const userId = req.user?.id; // Get userId from authenticated token
    
    if (!title || typeof title !== 'string' || title.trim().length === 0) {
      return res.status(400).json({ 
        success: false,
        error: 'Production title is required and must be a non-empty string' 
      });
    }    console.log('🤖 AI Production search for:', title);

    const result = await aiService.searchProductionByTitle(title.trim(), userId);
    
    console.log('🎭 Backend AI Production result:', JSON.stringify(result, null, 2));
    
    res.json({
      success: true,
      ...result
    });

  } catch (error) {
    console.error('AI Production search error:', error);
    
    res.status(500).json({ 
      success: false,
      error: 'Internal server error',
      details: error.message || 'Unknown error occurred',
      timestamp: new Date().toISOString()
    });
  }
});

// AI institution autocomplete endpoint - REAL implementation
router.post('/autocomplete-institution', authenticateToken, rateLimit, async (req, res) => {
  try {
    const { name } = req.body;
    const userId = req.user?.id; // Get userId from authenticated token
    
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return res.status(400).json({ 
        success: false,
        error: 'Institution name is required and must be a non-empty string' 
      });
    }

    console.log('🤖 AI Institution search for:', name);

    const result = await aiService.searchInstitutionByName(name.trim(), userId);
    
    res.json({
      success: true,
      ...result
    });

  } catch (error) {
    console.error('AI Institution search error:', error);
    
    res.status(500).json({ 
      success: false,
      error: 'Internal server error',
      details: error.message || 'Unknown error occurred',
      timestamp: new Date().toISOString()
    });
  }
});

// AI Chatbot endpoint - PUBLIC for all users
router.post('/chat', rateLimit, async (req, res) => {
  try {
    // Check configuration first
    const configStatus = getConfigStatus();
    if (!configStatus.configured) {
      return res.status(503).json({
        success: false,
        error: 'AI service is not configured',
        message: configStatus.errors.join('. ')
      });
    }

    const { message } = req.body;
    const userId = req.user?.id || null; // Get user ID from auth middleware if available, otherwise null
    
    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return res.status(400).json({ 
        success: false,
        error: 'Mesajul este obligatoriu și trebuie să fie un text valid' 
      });
    }

    // Limit message length to prevent abuse
    if (message.trim().length > 1000) {
      return res.status(400).json({ 
        success: false,
        error: 'Mesajul este prea lung. Vă rog să limitați la maximum 1000 de caractere.' 
      });
    }
    
    const result = await aiService.handleChatMessage(message.trim(), userId);
    
    if (result.success) {
      res.json({
        success: true,
        response: result.response,
        timestamp: result.timestamp,
        model: result.model,
        tokens_used: result.tokens_used,
        fallback: result.fallback || false
      });
    } else {
      res.status(500).json({
        success: false,
        error: result.error || 'A apărut o eroare în procesarea mesajului'
      });
    }
    
  } catch (error) {
    console.error('Error in AI chat endpoint:', error);
    res.status(500).json({
      success: false,
      error: 'A apărut o eroare în procesarea mesajului. Vă rog să încercați din nou.'
    });
  }
});

// AI production-specific endpoints

// Generate synopsis for production
router.post('/generate-synopsis', rateLimit, async (req, res) => {
  try {
    const { title, authors, genre, type, year, director, existing_synopsis } = req.body;
    
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'Production title is required' });
    }

    console.log('🤖 AI generating synopsis for:', title);

    // Mock AI response for synopsis generation
    const mockSynopsisData = {
      success: true,
      suggestions: [
        {
          text: `${title} este o poveste captivantă care explorează teme universale prin intermediul unor personaje complexe și bine dezvoltate. Spectacolul aduce în fața publicului o reflecție profundă asupra naturii umane și a societății contemporane.`,
          explanation: 'Sinopsis generală bazată pe titlu și gen'
        },
        {
          text: `Această producție teatrală ${genre ? `de ${genre.toLowerCase()}` : ''} ne invită într-o călătorie emoționantă prin universul creat de ${authors || 'autor'}. Sub regia ${director || 'regizorului'}, spectacolul capătă o nouă dimensiune artistică.`,
          explanation: 'Sinopsis cu focus pe echipa creativă'
        }
      ]
    };

    res.json(mockSynopsisData);
  } catch (error) {
    console.error('AI Synopsis generation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Generate program notes for production
router.post('/generate-program-notes', rateLimit, async (req, res) => {
  try {
    const { title, authors, director, genre, type, year, synopsis, existing_notes } = req.body;
    
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ error: 'Production title is required' });
    }

    console.log('🤖 AI generating program notes for:', title);

    // Mock AI response for program notes generation
    const mockNotesData = {
      success: true,
      suggestions: [
        {
          text: `Note de program pentru "${title}"\n\nContextul istoric și cultural al acestei producții oferă o perspectivă unică asupra temelor abordate. Spectacolul se înscrie în tradiția teatrului românesc, aducând în același timp o abordare contemporană care rezonează cu publicul de astăzi.\n\nRegia ${director || '[regizor]'} propune o interpretare inovatoare care păstrează esența textului original în timp ce adaugă straturi noi de înțeles și emoție.`,
          explanation: 'Note standard de program cu context istoric'
        },
        {
          text: `Despre spectacol:\n\n"${title}" reprezintă o provocare artistică tanto pentru echipa creativă, cât și pentru public. ${genre ? `Genul ${genre.toLowerCase()}` : 'Spectacolul'} permite explorarea unor teme profunde prin mijloace teatrale specifice.\n\nViziunea regizorului se concentrează pe aspectele umane universale, creând un spectacol care transcende barierele temporale și culturale.`,
          explanation: 'Note cu focus pe viziunea artistică'
        }
      ]
    };

    res.json(mockNotesData);
  } catch (error) {
    console.error('AI Program notes generation error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Suggest location for production
router.post('/suggest-location', rateLimit, async (req, res) => {
  try {
    const { title, year, type, genre, venue } = req.body;
    
    console.log('🤖 AI suggesting location for:', title);

    // Mock AI response for location suggestions
    const mockLocationData = [
      {
        venue_name: 'Teatrul Național București',
        hall_name: 'Sala Majestic',
        venue_address: 'Bd. Nicolae Bălcescu nr. 2',
        venue_city: 'București',
        venue_country: 'România',
        venue_website: 'https://www.tnb.ro',
        explanation: 'Locație prestigioasă potrivită pentru producții de anvergură'
      },
      {
        venue_name: 'Teatrul Odeon',
        hall_name: 'Sala Mare',
        venue_address: 'Calea Victoriei nr. 40-42',
        venue_city: 'București',
        venue_country: 'România',
        venue_website: 'https://www.teatrul-odeon.ro',
        explanation: 'Teatru cu tradiție pentru spectacole de calitate'
      }
    ];

    res.json(mockLocationData);
  } catch (error) {
    console.error('AI Location suggestion error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Suggest team for production
router.post('/suggest-team', rateLimit, async (req, res) => {
  try {
    const { title, authors, year, genre, venue, cast, crew } = req.body;
    
    console.log('🤖 AI suggesting team for:', title);

    // Mock AI response for team suggestions
    const mockTeamData = [
      {
        name: 'John Doe',
        role: 'Scenograf',
        explanation: 'Scenograf cu experiență în producții similare'
      },
      {
        name: 'Jane Smith',
        role: 'Designer costume',
        explanation: 'Specialist în costume de epocă'
      },
      {
        name: 'Alexandru Popescu',
        role: 'Designer lumini',
        explanation: 'Expert în design lumini pentru teatru'
      }
    ];

    res.json(mockTeamData);
  } catch (error) {
    console.error('AI Team suggestion error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Suggest external links for production
router.post('/suggest-external-links', rateLimit, async (req, res) => {
  try {
    const { title, authors, director, venue, year, existing_links } = req.body;
    
    console.log('🤖 AI suggesting external links for:', title);

    // Mock AI response for external links
    const mockLinksData = {
      success: true,
      suggestions: [
        {
          field: 'wikipedia_url',
          label: 'Wikipedia',
          url: `https://ro.wikipedia.org/wiki/${encodeURIComponent(title)}`,
          icon: 'fab fa-wikipedia-w',
          explanation: 'Pagina Wikipedia pentru acest spectacol'
        },
        {
          field: 'youtube_url',
          label: 'YouTube',
          url: `https://www.youtube.com/results?search_query=${encodeURIComponent(title + ' teatru')}`,
          icon: 'fab fa-youtube',
          explanation: 'Căutare YouTube pentru fragmente din spectacol'
        }
      ]
    };

    res.json(mockLinksData);
  } catch (error) {
    console.error('AI External links suggestion error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// AI Chat specifically for productions
router.post('/chat-production', rateLimit, async (req, res) => {
  try {
    const { message, sessionId, context } = req.body;
    
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Message is required' });
    }

    console.log('🤖 AI production chat:', message, 'for:', context?.title);    // Use the new AI service for production-specific chat
    const result = await aiService.generateContextualResponse(message, 'production', context);
    
    res.json({
      success: true,
      message: result.message || result.response,
      suggestions: result.suggestions || [],
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('AI Production chat error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Search venues for location suggestions
router.get('/search-venues', async (req, res) => {
  try {
    const { q } = req.query;
    
    if (!q || typeof q !== 'string') {
      return res.status(400).json({ error: 'Search query is required' });
    }

    console.log('🔍 Searching venues for:', q);

    // Mock venue search results
    const mockVenues = [
      {
        name: 'Teatrul Național București',
        address: 'Bd. Nicolae Bălcescu nr. 2',
        city: 'București',
        country: 'România'
      },
      {
        name: 'Teatrul Odeon',
        address: 'Calea Victoriei nr. 40-42',
        city: 'București',
        country: 'România'
      },
      {
        name: 'Teatrul Bulandra',
        address: 'Bd. Schitu Măgureanu nr. 1',
        city: 'București',
        country: 'România'
      }
    ].filter(venue => 
      venue.name.toLowerCase().includes(q.toLowerCase()) ||
      venue.city.toLowerCase().includes(q.toLowerCase())
    );

    res.json(mockVenues);
  } catch (error) {
    console.error('Venue search error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
