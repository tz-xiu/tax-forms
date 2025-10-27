/**
 * Tax Forms Engine - Main Application Entry Point
 * Dynamic Australian Tax Reporting Engine
 */

const express = require('express');
const path = require('path');
const config = require('./config/config');

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Import routes
const documentRoutes = require('./routes/documentRoutes');

// API Routes
app.use('/api', documentRoutes);

// Home route - Serve web interface
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    environment: config.server.env,
    timestamp: new Date().toISOString(),
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).send('404 - Not Found');
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    error: 'Something went wrong!',
    message: config.server.env === 'development' ? err.message : undefined,
  });
});

// Start server
const PORT = config.server.port;
const server = app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════════════════╗
║           Tax Forms Engine - Server Started              ║
╚═══════════════════════════════════════════════════════════╝

  🚀 Server running on port ${PORT}
  🌍 Environment: ${config.server.env}
  📍 URL: http://localhost:${PORT}
  
  Press Ctrl+C to stop the server
  `);
});

// Graceful shutdown
const pdfGenerator = require('./services/pdfGenerator');

async function gracefulShutdown(signal) {
  console.log(`\n${signal} signal received: closing server gracefully...`);
  
  // Close HTTP server
  server.close(async () => {
    console.log('HTTP server closed');
    
    // Close PDF generator browser
    try {
      await pdfGenerator.close();
      console.log('PDF generator browser closed');
    } catch (error) {
      console.error('Error closing PDF generator:', error.message);
    }
    
    console.log('Graceful shutdown complete');
    process.exit(0);
  });

  // Force shutdown after 10 seconds
  setTimeout(() => {
    console.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

module.exports = app;
