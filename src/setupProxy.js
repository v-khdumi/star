const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function(app) {
  console.log('🔧 Setting up proxy middleware for /api -> http://localhost:3001');
  
  app.use(
    '/api',
    createProxyMiddleware({
      target: 'http://localhost:3001',
      changeOrigin: true,
      secure: false,
      logLevel: 'debug',
      onProxyReq: (proxyReq, req, res) => {
        console.log('📤 Proxy request:', req.method, req.url, '-> http://localhost:3001' + req.url);
      },
      onProxyRes: (proxyRes, req, res) => {
        console.log('📥 Proxy response:', req.method, req.url, '-> Status:', proxyRes.statusCode);
      },
      onError: (err, req, res) => {
        console.error('❌ Proxy error:', req.method, req.url, err.message);
      }
    })
  );
  
  app.use(
    '/health',
    createProxyMiddleware({
      target: 'http://localhost:3001',
      changeOrigin: true,
      secure: false,
      logLevel: 'debug'
    })
  );
};
