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

// Home route
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Tax Forms Engine</title>
      <style>
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
          max-width: 800px;
          margin: 50px auto;
          padding: 20px;
          background-color: #f5f5f5;
        }
        .container {
          background: white;
          padding: 40px;
          border-radius: 8px;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        h1 {
          color: #2c3e50;
          margin-bottom: 10px;
        }
        .subtitle {
          color: #7f8c8d;
          margin-bottom: 30px;
        }
        .info {
          background: #ecf0f1;
          padding: 15px;
          border-radius: 4px;
          margin: 20px 0;
        }
        .status {
          color: #27ae60;
          font-weight: bold;
        }
        ul {
          list-style-type: none;
          padding: 0;
        }
        li {
          padding: 8px 0;
          border-bottom: 1px solid #ecf0f1;
        }
        li:last-child {
          border-bottom: none;
        }
        .api-endpoint {
          background: #f8f9fa;
          padding: 10px;
          border-left: 3px solid #3498db;
          margin: 10px 0;
          font-family: monospace;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>🧾 Tax Forms Engine</h1>
        <p class="subtitle">Dynamic Australian Tax Reporting Engine</p>
        
        <div class="info">
          <p><span class="status">✓ Server Status:</span> Running</p>
          <p><span class="status">✓ Environment:</span> ${config.server.env}</p>
          <p><span class="status">✓ CSV Parser:</span> Ready</p>
        </div>
        
        <h2>Supported Documents</h2>
        <ul>
          <li>📄 Business Activity Statement (BAS)</li>
          <li>📊 Depreciation Schedule</li>
          <li>💰 Profit & Loss Statement</li>
        </ul>
        
        <h2>API Endpoints</h2>
        <div class="api-endpoint">POST /api/parse-csv?type=[bas|depreciation|profitloss]</div>
        <div class="api-endpoint">POST /api/validate-csv</div>
        <div class="api-endpoint">GET /api/document-types</div>
        <div class="api-endpoint">GET /health</div>
        
        <h2>Technology Stack</h2>
        <ul>
          <li>Node.js + Express</li>
          <li>LiquidJS Template Engine</li>
          <li>Puppeteer PDF Generation</li>
          <li>CSV Data Processing</li>
        </ul>
        
        <p style="margin-top: 30px; color: #7f8c8d; font-size: 14px;">
          Web interface coming soon...
        </p>
      </div>
    </body>
    </html>
  `);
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
