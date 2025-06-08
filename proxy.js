const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const path = require('path');
const app = express();

// Servește fișierele statice din directorul curent
app.use(express.static('./'));

// Configurează proxy pentru API-uri
app.use('/api', createProxyMiddleware({ 
  target: 'https://star.cimec.ro',
  changeOrigin: true,
  secure: false,
  onProxyRes: function(proxyRes, req, res) {
    // Log pentru a vedea cererile și răspunsurile
    console.log(`[API Proxy] ${req.method} ${req.url} -> ${proxyRes.statusCode}`);
  }
}));

// Pentru toate celelalte cereri, servește index.html
app.get('*', (req, res) => {
  res.sendFile(path.resolve('./index.html'));
});

// Pornește serverul pe portul 4200
const PORT = 4200;
app.listen(PORT, () => {
  console.log(`Server pornit pe http://localhost:${PORT}`);
  console.log(`API proxy configurat pentru https://star.cimec.ro`);
});
