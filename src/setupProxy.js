const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function(app) {
  console.log('🔧 Setting up proxy middleware for /api -> http://localhost:3002');
  
  // First, add a middleware that intercepts all /api requests before history fallback
  app.use('/api', (req, res, next) => {
    console.log('🔍 Pre-proxy middleware intercepted:', req.method, req.url);
    // Prevent history fallback from handling API requests
    req.url = req.originalUrl;
    next();
  });
  
  // Main API proxy - handles all /api requests
  app.use(
    '/api',
    createProxyMiddleware({
      target: 'http://localhost:3002',
      changeOrigin: true,
      secure: false,
      followRedirects: true,
      logLevel: 'debug',
      pathRewrite: (path, req) => {
        console.log('🔄 Path rewrite - Original:', path, 'Rewritten:', path);
        return path; // Keep original path
      },
      onProxyReq: (proxyReq, req, res) => {
        console.log('📤 API Proxy request:', req.method, req.url, '-> http://localhost:3002' + req.url);
        console.log('📤 Headers:', proxyReq.getHeaders());
      },
      onProxyRes: (proxyRes, req, res) => {
        console.log('📥 API Proxy response:', req.method, req.url, '-> Status:', proxyRes.statusCode, 'Content-Type:', proxyRes.headers['content-type']);
      },
      onError: (err, req, res) => {
        console.error('❌ API Proxy error:', req.method, req.url, err.message);
        res.status(500).json({
          success: false,
          error: 'Proxy error',
          message: err.message
        });
      }
    })
  );  // Health check endpoint
  app.use(
    '/health',
    createProxyMiddleware({
      target: 'http://localhost:3002',
      changeOrigin: true,
      secure: false,
      logLevel: 'debug'
    })
  );
};
