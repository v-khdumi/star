// Global Error Handler - capturează toate erorile și le loghează uniform
const errorHandler = (err, req, res, next) => {
  // Log error details
  console.error('🚨 ERROR:', {
    message: err.message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
    url: req.originalUrl,
    method: req.method,
    ip: req.ip,
    timestamp: new Date().toISOString(),
  });

  // Determine status code
  const statusCode = err.statusCode || err.status || 500;
  
  // Determine error message
  let message = err.message || 'Internal Server Error';
  
  // Don't expose internal errors in production
  if (statusCode === 500 && process.env.NODE_ENV === 'production') {
    message = 'A apărut o eroare. Vă rugăm încercați din nou.';
  }
  
  // Send error response
  res.status(statusCode).json({
    success: false,
    error: message,
    ...(process.env.NODE_ENV === 'development' && {
      stack: err.stack,
      details: err,
    }),
  });
};

// Not Found Handler - pentru rute inexistente
const notFoundHandler = (req, res) => {
  console.warn('⚠️ 404 NOT FOUND:', req.originalUrl);
  res.status(404).json({
    success: false,
    error: `Route nu există: ${req.method} ${req.originalUrl}`,
  });
};

// Async Error Wrapper - wrappuie funcții async pentru a prinde erorile
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

module.exports = {
  errorHandler,
  notFoundHandler,
  asyncHandler,
};
