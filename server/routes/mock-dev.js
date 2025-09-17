// Development mock data routes for testing the frontend
const express = require('express');
const router = express.Router();

// Mock data for development testing
const mockProductions = [
  {
    id: 1,
    title: 'Romeo și Julieta',
    title_en: 'Romeo and Juliet',
    genre: 'Dramă',
    year: 2023,
    institution_id: 1,
    institution_name: 'Teatrul Național București',
    institution_city: 'București',
    director: 'Ion Popescu',
    cast: 'Ana Maria, Gheorghe Ion',
    description: 'O adaptare modernă a clasicei piese de Shakespeare',
    image_url: 'https://via.placeholder.com/300x400/4f46e5/ffffff?text=Romeo%20și%20Julieta'
  },
  {
    id: 2,
    title: 'O scrisoare pierdută',
    title_en: 'A Lost Letter',
    genre: 'Comedie',
    year: 2023,
    institution_id: 2,
    institution_name: 'Teatrul de Comedie',
    institution_city: 'București',
    director: 'Maria Ionescu',
    cast: 'Vasile Muraru, Elena Stan',
    description: 'Comedia clasică de I.L. Caragiale într-o montare contemporană',
    image_url: 'https://via.placeholder.com/300x400/059669/ffffff?text=O%20scrisoare%20pierdută'
  },
  {
    id: 3,
    title: 'Hamlet',
    title_en: 'Hamlet',
    genre: 'Tragedie',
    year: 2022,
    institution_id: 3,
    institution_name: 'Teatrul Bulandra',
    institution_city: 'București',
    director: 'Andrei Mihalcea',
    cast: 'Bogdan Dumitrache, Maia Morgenstern',
    description: 'Tragedia eternă a prinților Daniei în interpretarea lui Bogdan Dumitrache',
    image_url: 'https://via.placeholder.com/300x400/dc2626/ffffff?text=Hamlet'
  }
];

const mockInstitutions = [
  {
    id: 1,
    name: 'Teatrul Național București',
    name_en: 'National Theatre Bucharest',
    short_name: 'TNB',
    type: 'Teatru',
    founded_year: 1852,
    city: 'București',
    country: 'România',
    description: 'Cea mai importantă instituție teatrală din România',
    address: 'Bd. Nicolae Bălcescu nr. 2',
    phone: '+40 21 314 7171',
    email: 'contact@tnb.ro',
    website: 'https://tnb.ro',
    image_url: 'https://via.placeholder.com/400x300/1e40af/ffffff?text=TNB'
  },
  {
    id: 2,
    name: 'Teatrul de Comedie',
    name_en: 'Comedy Theatre',
    short_name: 'TdC',
    type: 'Teatru',
    founded_year: 1960,
    city: 'București',
    country: 'România',
    description: 'Teatrul specializat în spectacole de comedie',
    address: 'Str. Mândră nr. 28',
    phone: '+40 21 312 4367',
    email: 'contact@teatruldecomedii.ro',
    website: 'https://teatruldecomedii.ro',
    image_url: 'https://via.placeholder.com/400x300/059669/ffffff?text=Comedie'
  },
  {
    id: 3,
    name: 'Teatrul Bulandra',
    name_en: 'Bulandra Theatre',
    short_name: 'Bulandra',
    type: 'Teatru',
    founded_year: 1947,
    city: 'București',
    country: 'România',
    description: 'Unul dintre cele mai prestigioase teatre din România',
    address: 'Bd. Schitu Măgureanu nr. 1',
    phone: '+40 21 312 7540',
    email: 'contact@bulandra.ro',
    website: 'https://bulandra.ro',
    image_url: 'https://via.placeholder.com/400x300/7c3aed/ffffff?text=Bulandra'
  }
];

const mockPersons = [
  {
    id: 1,
    name: 'Ion Caramitru',
    first_name: 'Ion',
    last_name: 'Caramitru',
    birth_date: '1942-03-09',
    death_date: '2021-09-05',
    profession: 'Actor, Regizor',
    biography: 'Unul dintre cei mai importanți actori români, fost director al Teatrului Național București',
    image_url: 'https://via.placeholder.com/300x400/374151/ffffff?text=Ion%20Caramitru'
  },
  {
    id: 2,
    name: 'Maia Morgenstern',
    first_name: 'Maia',
    last_name: 'Morgenstern',
    birth_date: '1962-05-01',
    profession: 'Actriță',
    biography: 'Actriță de teatru și film, cunoscută pentru rolurile din filmele lui Lucian Pintilie',
    image_url: 'https://via.placeholder.com/300x400/be185d/ffffff?text=Maia%20Morgenstern'
  }
];

const mockWorks = [
  {
    id: 1,
    title: 'Romeo și Julieta',
    title_en: 'Romeo and Juliet',
    author: 'William Shakespeare',
    genre: 'Dramă',
    year: 1595,
    description: 'Tragedia de dragoste clasică a literaturii universale',
    content: 'Una dintre cele mai cunoscute piese de teatru din lume...'
  },
  {
    id: 2,
    title: 'O scrisoare pierdută',
    title_en: 'A Lost Letter',
    author: 'I.L. Caragiale',
    genre: 'Comedie',
    year: 1884,
    description: 'Satiră socială despre corupția din societatea românească',
    content: 'Comedia lui Caragiale este o satiră despre politica românească...'
  }
];

// Mock statistics
router.get('/statistics', (req, res) => {
  try {
    console.log('📊 Mock statistics requested');
    res.json({
      success: true,
      data: {
        productions: mockProductions.length,
        institutions: mockInstitutions.length,
        persons: mockPersons.length,
        works: mockWorks.length
      }
    });
  } catch (error) {
    console.error('❌ Mock statistics error:', error);
    res.status(500).json({ success: false, message: 'Error fetching statistics' });
  }
});

// Mock productions
router.get('/productions', (req, res) => {
  try {
    console.log('🎭 Mock productions requested with params:', req.query);
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;
    
    const paginatedProductions = mockProductions.slice(offset, offset + limit);
    
    res.json({
      success: true,
      data: paginatedProductions,
      pagination: {
        page,
        limit,
        total: mockProductions.length,
        pages: Math.ceil(mockProductions.length / limit)
      }
    });
  } catch (error) {
    console.error('❌ Mock productions error:', error);
    res.status(500).json({ success: false, message: 'Error fetching productions' });
  }
});

// Mock production filter options
router.get('/filter-options/productions', (req, res) => {
  try {
    console.log('🔍 Mock production filter options requested');
    res.json({
      success: true,
      data: {
        genres: [
          { id: 1, name: 'Dramă', count: 5 },
          { id: 2, name: 'Comedie', count: 8 },
          { id: 3, name: 'Tragedie', count: 3 },
          { id: 4, name: 'Operă', count: 2 },
          { id: 5, name: 'Balet', count: 1 },
          { id: 6, name: 'Musical', count: 2 }
        ],
        types: [
          { id: 1, name: 'Spectacol teatral', count: 15 },
          { id: 2, name: 'Operă', count: 3 },
          { id: 3, name: 'Balet', count: 2 },
          { id: 4, name: 'Concert', count: 1 },
          { id: 5, name: 'Recital', count: 1 }
        ],
        cities: [
          { name: 'București', count: 12 },
          { name: 'Cluj-Napoca', count: 4 },
          { name: 'Iași', count: 3 },
          { name: 'Timișoara', count: 2 },
          { name: 'Constanța', count: 1 }
        ],
        institutions: [
          { id: 1, name: 'Teatrul Național', count: 8 },
          { id: 2, name: 'Opera Națională', count: 5 },
          { id: 3, name: 'Teatrul Bulandra', count: 4 }
        ],
        years: []
      }
    });
  } catch (error) {
    console.error('❌ Mock production filter options error:', error);
    res.status(500).json({ success: false, message: 'Error fetching filter options' });
  }
});

// Mock institutions
router.get('/institutions', (req, res) => {
  try {
    console.log('🏛️ Mock institutions requested');
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;
    
    const paginatedInstitutions = mockInstitutions.slice(offset, offset + limit);
    
    res.json({
      success: true,
      data: paginatedInstitutions,
      pagination: {
        page,
        limit,
        total: mockInstitutions.length,
        pages: Math.ceil(mockInstitutions.length / limit)
      }
    });
  } catch (error) {
    console.error('❌ Mock institutions error:', error);
    res.status(500).json({ success: false, message: 'Error fetching institutions' });
  }
});

// Mock institution filter options
router.get('/filter-options/institutions', (req, res) => {
  try {
    console.log('🔍 Mock institution filter options requested');
    res.json({
      success: true,
      data: {
        types: [
          { id: 1, name: 'Teatru', count: 12 },
          { id: 2, name: 'Operă', count: 5 },
          { id: 3, name: 'Filarmonică', count: 3 },
          { id: 4, name: 'Universitate', count: 8 },
          { id: 5, name: 'Școală', count: 4 }
        ],
        cities: [
          { name: 'București', count: 15 },
          { name: 'Cluj-Napoca', count: 6 },
          { name: 'Iași', count: 4 },
          { name: 'Timișoara', count: 3 },
          { name: 'Constanța', count: 2 }
        ],
        countries: [
          { name: 'România', count: 28 },
          { name: 'Germania', count: 2 },
          { name: 'Franța', count: 1 },
          { name: 'Italia', count: 1 },
          { name: 'Austria', count: 1 }
        ]
      }
    });
  } catch (error) {
    console.error('❌ Mock institution filter options error:', error);
    res.status(500).json({ success: false, message: 'Error fetching filter options' });
  }
});

// Mock persons
router.get('/persons', (req, res) => {
  try {
    console.log('👥 Mock persons requested');
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;
    
    const paginatedPersons = mockPersons.slice(offset, offset + limit);
    
    res.json({
      success: true,
      data: paginatedPersons,
      pagination: {
        page,
        limit,
        total: mockPersons.length,
        pages: Math.ceil(mockPersons.length / limit)
      }
    });
  } catch (error) {
    console.error('❌ Mock persons error:', error);
    res.status(500).json({ success: false, message: 'Error fetching persons' });
  }
});

// Mock works
router.get('/works', (req, res) => {
  try {
    console.log('📚 Mock works requested');
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const offset = (page - 1) * limit;
    
    const paginatedWorks = mockWorks.slice(offset, offset + limit);
    
    res.json({
      success: true,
      data: paginatedWorks,
      pagination: {
        page,
        limit,
        total: mockWorks.length,
        pages: Math.ceil(mockWorks.length / limit)
      }
    });
  } catch (error) {
    console.error('❌ Mock works error:', error);
    res.status(500).json({ success: false, message: 'Error fetching works' });
  }
});

// Mock homepage settings
router.get('/homepage/settings', (req, res) => {
  try {
    console.log('🏠 Mock homepage settings requested');
    res.json({
      success: true,
      data: {
        hero_title: 'STAR',
        hero_subtitle: 'Repertoriul premierelor teatrale',
        hero_description: 'Explorează colecția digitală completă a artelor spectacolului din România — într-o experiență modernă și accesibilă.',
        show_statistics: true,
        show_recent_items: true,
        show_featured_content: true
      }
    });
  } catch (error) {
    console.error('❌ Mock homepage settings error:', error);
    res.status(500).json({ success: false, message: 'Error fetching homepage settings' });
  }
});

// Mock latest items
router.get('/homepage/latest-items', (req, res) => {
  try {
    console.log('🏠 Mock latest items requested');
    const limit = parseInt(req.query.limit) || 6;
    
    res.json({
      success: true,
      data: []
    });
  } catch (error) {
    console.error('❌ Mock latest items error:', error);
    res.status(500).json({ success: false, message: 'Error fetching latest items' });
  }
});

// Mock authentication endpoints
router.post('/auth/login', (req, res) => {
  try {
    console.log('🔐 Mock login attempt:', req.body);
    const { email, password } = req.body;
    
    // Simple mock authentication
    if (email === 'test@admin.com' && password === 'REDACTED') {
      const mockUser = {
        id: 1,
        email: 'test@admin.com',
        first_name: 'Test',
        last_name: 'Administrator', 
        role: 'admin',
        status: 'approved',
        institution_id: null,
        institution_name: null
      };
      
      const mockToken = 'mock-jwt-token-' + Date.now();
      
      res.json({
        success: true,
        user: mockUser,
        token: mockToken,
        message: 'Autentificare reușită'
      });
    } else if (email === 'editor@test.com' && password === 'editor123') {
      const mockUser = {
        id: 2,
        email: 'editor@test.com',
        first_name: 'Test',
        last_name: 'Editor',
        role: 'editor',
        status: 'approved', 
        institution_id: 1,
        institution_name: 'Teatrul Național București'
      };
      
      const mockToken = 'mock-jwt-token-' + Date.now();
      
      res.json({
        success: true,
        user: mockUser,
        token: mockToken,
        message: 'Autentificare reușită'
      });
    } else {
      res.status(401).json({
        success: false,
        message: 'Email sau parolă incorectă'
      });
    }
  } catch (error) {
    console.error('❌ Mock login error:', error);
    res.status(500).json({ success: false, message: 'Eroare la autentificare' });
  }
});

router.get('/auth/me', (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'No token provided' });
    }
    
    const token = authHeader.substring(7);
    console.log('🔐 Mock auth/me request with token:', token.substring(0, 20) + '...');
    
    // Simple mock token validation
    if (token.startsWith('mock-jwt-token-')) {
      const mockUser = {
        id: 1,
        email: 'test@admin.com',
        first_name: 'Test',
        last_name: 'Administrator',
        role: 'admin',
        status: 'approved',
        institution_id: null,
        institution_name: null
      };
      
      res.json({
        success: true,
        user: mockUser
      });
    } else {
      res.status(401).json({ success: false, message: 'Invalid token' });
    }
  } catch (error) {
    console.error('❌ Mock auth/me error:', error);
    res.status(500).json({ success: false, message: 'Server error' });
  }
});

// Mock production creation endpoint for testing "Adaugă spectacol"
router.post('/productions', (req, res) => {
  try {
    console.log('🎭 Mock create production:', req.body);
    
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ 
        success: false, 
        message: 'Nu sunteți autentificat. Vă rugăm să vă conectați.' 
      });
    }
    
    const token = authHeader.substring(7);
    if (!token.startsWith('mock-jwt-token-')) {
      return res.status(401).json({ 
        success: false, 
        message: 'Token invalid. Vă rugăm să vă conectați din nou.' 
      });
    }
    
    // Simulate successful creation
    const newProduction = {
      id: Date.now(),
      ...req.body,
      created_at: new Date().toISOString()
    };
    
    res.json({
      success: true,
      data: newProduction,
      message: 'Spectacol creat cu succes!'
    });
    
  } catch (error) {
    console.error('❌ Mock create production error:', error);
    res.status(500).json({ success: false, message: 'Eroare la crearea spectacolului' });
  }
});

module.exports = router;