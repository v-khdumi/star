// Security middleware - protecție împotriva atacurilor comune
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');

// 1. HELMET - Security headers (Updated for HTTP deployment)
const helmetConfig = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdnjs.cloudflare.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "https://cdnjs.cloudflare.com"],
      imgSrc: ["'self'", "data:", "https:", "blob:"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"], // React needs unsafe-eval în dev
      connectSrc: ["'self'", "https://api.openai.com"],
      upgradeInsecureRequests: null, // DISABLE upgrade-insecure-requests for HTTP deployment
    },
  },
  crossOriginEmbedderPolicy: false, // Permite embed imagini externe
  crossOriginResourcePolicy: { policy: "cross-origin" }, // Permite cross-origin resources
  crossOriginOpenerPolicy: false, // DISABLE Cross-Origin-Opener-Policy pentru HTTP
  originAgentCluster: false, // DISABLE Origin-Agent-Cluster pentru a evita avertismentele
  hsts: false, // DISABLE HSTS for HTTP deployment (prevents HTTPS redirect)
});

// 2. RATE LIMITING - Protecție DDoS (VERY PERMISSIVE FOR DEVELOPMENT)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minute
  max: 10000, // Max 10000 requests per IP per 15 min (very high limit)
  message: 'Prea multe cereri de la acest IP, încercați din nou peste 15 minute.',
  standardHeaders: true,
  legacyHeaders: false,
  skip: (req) => {
    // Skip rate limiting pentru majoritatea path-urilor
    return req.path === '/health' || 
           req.path === '/api/health' ||
           req.path.startsWith('/static/') ||
           req.path.startsWith('/manifest.json') ||
           req.path.startsWith('/favicon.ico') ||
           req.path.startsWith('/api/admin/'); // Skip all admin API calls
  }
});

// Rate limiting mai strict pentru autentificare
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minute
  max: 100, // Max 100 încercări de login (very permissive)
  message: 'Prea multe încercări de autentificare, încercați din nou peste 15 minute.',
  skipSuccessfulRequests: true, // Nu contorizează requests-urile de succes
});

// Rate limiting pentru API-uri sensibile
const strictLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5000, // Max 5000 requests (very high for development)
  message: 'Limită de cereri depășită pentru această operațiune.',
});

// 3. SANITIZARE DATE - Protecție SQL/NoSQL injection
const sanitizeData = mongoSanitize({
  replaceWith: '_', // Înlocuiește caractere periculoase cu _
  onSanitize: ({ req, key }) => {
    console.warn(`⚠️ Sanitized ${key} in ${req.path}`);
  },
});

// 4. HPP - Protecție HTTP Parameter Pollution
const hppProtection = hpp({
  whitelist: ['sort', 'fields', 'page', 'limit', 'filter'], // Parametri permisi duplicați
});

// 5. VALIDARE INPUT - Verifică că request body nu e prea mare
const validateRequestSize = (req, res, next) => {
  const contentLength = req.headers['content-length'];
  const maxSize = 50 * 1024 * 1024; // 50MB max (pentru imagini)
  
  if (contentLength && parseInt(contentLength) > maxSize) {
    return res.status(413).json({
      success: false,
      error: 'Request prea mare. Maximum 50MB permis.'
    });
  }
  
  next();
};

// 6. CORS SECURIZAT - Doar originile permise
const getCorsOptions = () => {
  const allowedOrigins = [
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:3002',
    'http://194.102.35.244:8081', // Production server
    'http://194.102.35.244', // Production server without port
    process.env.FRONTEND_URL,
    process.env.PRODUCTION_URL,
  ].filter(Boolean); // Elimină undefined/null

  return {
    origin: (origin, callback) => {
      // Permite requests fără origin (Postman, curl, etc.)
      if (!origin) return callback(null, true);
      
      if (allowedOrigins.indexOf(origin) !== -1) {
        callback(null, true);
      } else {
        console.warn(`⚠️ CORS blocked origin: ${origin}`);
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
    optionsSuccessStatus: 200,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  };
};

// 7. SECURITY LOGGING - Log toate încercările suspecte
const securityLogger = (req, res, next) => {
  // Log requests suspecte
  const suspiciousPatterns = [
    /(\.\.|\/etc\/|\/proc\/|\.\.\/)/i, // Path traversal
    /(union|select|insert|update|delete|drop|create|alter)/i, // SQL injection
    /(<script|javascript:|onerror=|onload=)/i, // XSS
    /(eval\(|setTimeout\(|setInterval\()/i, // Code injection
  ];
  
  const url = req.originalUrl || req.url;
  const body = JSON.stringify(req.body || {});
  const query = JSON.stringify(req.query || {});
  
  const isSuspicious = suspiciousPatterns.some(pattern => 
    pattern.test(url) || pattern.test(body) || pattern.test(query)
  );
  
  if (isSuspicious) {
    console.error('🚨 SUSPICIOUS REQUEST DETECTED:', {
      ip: req.ip,
      method: req.method,
      url,
      userAgent: req.headers['user-agent'],
      timestamp: new Date().toISOString(),
    });
    
    // Opțional: Blochează request-ul
    // return res.status(403).json({ error: 'Forbidden' });
  }
  
  next();
};

module.exports = {
  helmetConfig,
  limiter,
  authLimiter,
  strictLimiter,
  sanitizeData,
  hppProtection,
  validateRequestSize,
  getCorsOptions,
  securityLogger,
};
