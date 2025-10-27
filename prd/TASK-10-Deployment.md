# TASK-10: Deployment, Documentation & Maintenance Setup

## Task Overview
Prepare the application for production deployment, create comprehensive documentation, set up monitoring, and establish maintenance procedures.

## Priority: HIGH
**Estimated Duration:** 3-4 days  
**Dependencies:** TASK-09 (Integration Testing)  
**Assigned To:** DevOps Team & Development Team

---

## Objectives
- Prepare production deployment configuration
- Create comprehensive documentation
- Set up monitoring and logging
- Establish backup and recovery procedures
- Create user guides and training materials
- Define maintenance workflows
- Deploy to production environment
- Conduct user acceptance testing (UAT)

---

## Requirements Mapping
- **NFR-REL-002:** 99.5% uptime during business hours
- **NFR-MNT-001:** Well-documented code and structure
- **NFR-MNT-002:** Easy template modifications

---

## Detailed Tasks

### 1. Production Configuration

Create `.env.production`:

```env
NODE_ENV=production
PORT=3000

# Server Configuration
MAX_FILE_SIZE=10485760
UPLOAD_TIMEOUT=30000

# PDF Configuration
PDF_TIMEOUT=30000
PDF_FORMAT=A4

# Security
RATE_LIMIT_WINDOW=900000
RATE_LIMIT_MAX_REQUESTS=100

# Monitoring
LOG_LEVEL=info
ENABLE_MONITORING=true
```

Create `ecosystem.config.js` (PM2):

```javascript
module.exports = {
  apps: [{
    name: 'tax-forms-engine',
    script: './src/app.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'development'
    },
    env_production: {
      NODE_ENV: 'production'
    },
    error_file: './logs/error.log',
    out_file: './logs/out.log',
    log_date_format: 'YYYY-MM-DD HH:mm:ss',
    merge_logs: true,
    max_memory_restart: '500M',
    autorestart: true,
    watch: false,
    max_restarts: 10,
    min_uptime: '10s'
  }]
};
```

### 2. Logging and Monitoring

Create `src/utils/logger.js`:

```javascript
const winston = require('winston');
const path = require('path');

// Define log levels
const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4
};

// Define log colors
const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'white'
};

winston.addColors(colors);

// Create logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  levels,
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.splat(),
    winston.format.json()
  ),
  transports: [
    // Write errors to error.log
    new winston.transports.File({
      filename: path.join(__dirname, '../../logs/error.log'),
      level: 'error',
      maxsize: 5242880, // 5MB
      maxFiles: 5
    }),
    // Write all logs to combined.log
    new winston.transports.File({
      filename: path.join(__dirname, '../../logs/combined.log'),
      maxsize: 5242880,
      maxFiles: 5
    })
  ]
});

// Console logging in development
if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.combine(
      winston.format.colorize({ all: true }),
      winston.format.simple()
    )
  }));
}

module.exports = logger;
```

Create `src/middleware/requestLogger.js`:

```javascript
const logger = require('../utils/logger');

function requestLogger(req, res, next) {
  const startTime = Date.now();

  // Log request
  logger.http(`${req.method} ${req.path}`, {
    ip: req.ip,
    userAgent: req.get('user-agent')
  });

  // Log response
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    logger.http(`${req.method} ${req.path} ${res.statusCode} ${duration}ms`);
  });

  next();
}

module.exports = requestLogger;
```

### 3. Health Check Endpoint

Create `src/routes/healthRoutes.js`:

```javascript
const express = require('express');
const router = express.Router();
const pdfGenerator = require('../services/pdfGenerator');

/**
 * GET /health
 * Basic health check
 */
router.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV
  });
});

/**
 * GET /health/detailed
 * Detailed health check with component status
 */
router.get('/health/detailed', async (req, res) => {
  const health = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV,
    components: {
      server: 'ok',
      pdfGenerator: 'unknown',
      templates: 'unknown'
    },
    memory: process.memoryUsage(),
    cpu: process.cpuUsage()
  };

  // Test PDF generator
  try {
    await pdfGenerator.initBrowser();
    health.components.pdfGenerator = 'ok';
  } catch (error) {
    health.components.pdfGenerator = 'error';
    health.status = 'degraded';
  }

  // Test template engine
  try {
    const templateService = require('../services/templateService');
    await templateService.renderBAS({ clientInfo: {}, gstData: {} });
    health.components.templates = 'ok';
  } catch (error) {
    health.components.templates = 'error';
    health.status = 'degraded';
  }

  res.json(health);
});

module.exports = router;
```

### 4. Rate Limiting

Create `src/middleware/rateLimiter.js`:

```javascript
const rateLimit = require('express-rate-limit');

// Create rate limiter for PDF generation
const pdfLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // 20 requests per window
  message: 'Too many PDF generation requests, please try again later.',
  standardHeaders: true,
  legacyHeaders: false
});

// Create rate limiter for API endpoints
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many requests, please try again later.'
});

module.exports = {
  pdfLimiter,
  apiLimiter
};
```

### 5. Docker Configuration

Create `Dockerfile`:

```dockerfile
FROM node:18-alpine

# Install dependencies for Puppeteer
RUN apk add --no-cache \
    chromium \
    nss \
    freetype \
    harfbuzz \
    ca-certificates \
    ttf-freefont

# Set Puppeteer to use installed Chromium
ENV PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true \
    PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser

# Create app directory
WORKDIR /usr/src/app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy app source
COPY . .

# Create logs directory
RUN mkdir -p logs

# Expose port
EXPOSE 3000

# Start application
CMD ["node", "src/app.js"]
```

Create `docker-compose.yml`:

```yaml
version: '3.8'

services:
  tax-forms-app:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - PORT=3000
    volumes:
      - ./logs:/usr/src/app/logs
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
```

### 6. User Documentation

Create `docs/USER_GUIDE.md`:

```markdown
# Tax Reporting Engine - User Guide

## Table of Contents
1. [Introduction](#introduction)
2. [Getting Started](#getting-started)
3. [Preparing Your CSV Files](#preparing-your-csv-files)
4. [Generating Documents](#generating-documents)
5. [Understanding Generated Reports](#understanding-generated-reports)
6. [Troubleshooting](#troubleshooting)

## Introduction

The Tax Reporting Engine is a web-based tool that automatically generates professional tax documents from CSV data files. It supports three types of documents:

- **Business Activity Statement (BAS)** - GST calculations and reporting
- **Depreciation Schedule** - Asset depreciation summaries
- **Profit & Loss Statement** - Financial performance reports

## Getting Started

### Accessing the System

1. Open your web browser
2. Navigate to: `http://[your-server-address]:3000`
3. You will see the Tax Reporting Engine homepage

### System Requirements

- Modern web browser (Chrome, Firefox, Safari, Edge)
- Internet connection
- CSV files prepared according to the format specifications

## Preparing Your CSV Files

### CSV Format Specifications

All CSV files must follow this structure:

```csv
section,category,code,description,amount,period,other_data
```

### BAS CSV Example

```csv
section,category,code,description,amount,period
client_info,identity,abn,12345678901,,2024-Q1
client_info,identity,name,"Your Company Pty Ltd",,2024-Q1
income,sales,g1,Total Sales,100000.00,2024-Q1
income,export,g2,GST Free Exports,0.00,2024-Q1
expenses,purchases,g10,Capital Purchases,15000.00,2024-Q1
expenses,purchases,g11,Non-Capital Purchases,25000.00,2024-Q1
```

### Depreciation Schedule CSV Example

```csv
section,category,code,description,amount,period,other_data
client_info,identity,abn,12345678901,,2024
client_info,identity,name,"Your Company Pty Ltd",,2024
assets,equipment,COMP001,Computer,2500.00,2024,"{""purchase_date"":""2024-01-15"",""effective_life"":4}"
assets,furniture,DESK001,Office Desk,1200.00,2024,"{""purchase_date"":""2024-02-01"",""effective_life"":10}"
```

## Generating Documents

### Step-by-Step Process

1. **Upload CSV File**
   - Click the upload zone or drag-and-drop your CSV file
   - Maximum file size: 10MB
   - Only CSV files are accepted

2. **Select Document Type**
   - Choose the type of document you want to generate
   - Options: BAS, Depreciation Schedule, or Profit & Loss

3. **Configure Options**
   - Check "Include DRAFT watermark" if this is a review copy
   - Uncheck for final documents

4. **Preview (Optional)**
   - Click "Preview HTML" to see the document before generating PDF
   - Review all calculations and formatting

5. **Generate PDF**
   - Click "Generate PDF"
   - Wait for processing (typically 5-10 seconds)
   - PDF will automatically download to your Downloads folder

## Understanding Generated Reports

### Business Activity Statement (BAS)

The BAS report includes:
- All GST calculations (G1, G2, G3, G10, G11)
- Calculated GST amounts (1A, 1B)
- Net GST payable or refundable
- Summary section
- Pre-lodgment checklist

**Important:** All BAS documents must be reviewed by a qualified accountant before lodgment.

### Depreciation Schedule

The schedule shows:
- Complete asset listing
- Annual and monthly depreciation
- Total depreciation expense
- Assets grouped by category
- Summary statistics

### Profit & Loss Statement

The P&L includes:
- Income by category
- Cost of Goods Sold
- Gross Profit and margin
- Operating expenses by category
- Net profit/loss
- Financial ratios and KPIs

## Troubleshooting

### Common Issues

**Issue:** File upload fails  
**Solution:** Ensure file is CSV format and under 10MB

**Issue:** PDF generation takes too long  
**Solution:** Large files may take up to 15 seconds. Please wait.

**Issue:** Calculations seem incorrect  
**Solution:** Verify CSV data is accurate. All amounts should be numeric.

**Issue:** Missing data in report  
**Solution:** Check CSV has all required fields and correct section/category codes

### Support

For technical support, contact:
- Email: [support-email]
- Phone: [support-phone]
- Documentation: [documentation-url]
```

Create `docs/ADMIN_GUIDE.md`:

```markdown
# Tax Reporting Engine - Administrator Guide

## Installation

### Prerequisites
- Node.js 18 or higher
- npm 9 or higher
- 2GB RAM minimum
- 10GB disk space

### Installation Steps

1. Clone repository
2. Install dependencies: `npm install`
3. Configure environment variables
4. Run migrations (if applicable)
5. Start application: `npm start`

## Configuration

### Environment Variables
[List all environment variables and their purposes]

### Template Management
[Guide for updating templates]

## Monitoring

### Health Checks
- Endpoint: `/health`
- Detailed: `/health/detailed`

### Logs
- Location: `./logs/`
- Error log: `error.log`
- Combined log: `combined.log`

### Performance Metrics
- Monitor PDF generation times
- Track concurrent requests
- Monitor memory usage

## Maintenance

### Regular Tasks
- Review logs weekly
- Monitor disk space
- Check error rates
- Update dependencies monthly

### Template Updates
[Instructions for Form Team to update templates]

## Backup and Recovery
[Backup procedures]

## Troubleshooting
[Common issues and solutions]
```

### 7. Deployment Scripts

Create `scripts/deploy.sh`:

```bash
#!/bin/bash

echo "Starting deployment process..."

# Pull latest code
git pull origin master

# Install dependencies
npm ci --only=production

# Run tests
npm test

# Build if needed
# npm run build

# Restart application with PM2
pm2 restart tax-forms-engine

# Check health
sleep 5
curl -f http://localhost:3000/health || exit 1

echo "Deployment completed successfully!"
```

Create `scripts/backup.sh`:

```bash
#!/bin/bash

BACKUP_DIR="/backup/tax-forms"
DATE=$(date +%Y%m%d_%H%M%S)

# Create backup directory
mkdir -p $BACKUP_DIR

# Backup templates
tar -czf $BACKUP_DIR/templates_$DATE.tar.gz src/templates/

# Backup configurations
tar -czf $BACKUP_DIR/config_$DATE.tar.gz src/config/

# Backup logs (last 7 days)
find logs/ -mtime -7 -type f -exec tar -czf $BACKUP_DIR/logs_$DATE.tar.gz {} +

echo "Backup completed: $BACKUP_DIR"
```

### 8. README Updates

Create comprehensive `README.md`:

```markdown
# Australian Tax Reporting Engine

Dynamic tax document generation system using Liquid templating.

## Features

- Generate Business Activity Statements (BAS)
- Create Depreciation Schedules
- Produce Profit & Loss Statements
- Professional PDF output
- Draft watermark support
- Web-based interface

## Quick Start

```bash
# Install dependencies
npm install

# Configure environment
cp .env.example .env

# Start development server
npm run dev

# Open browser
open http://localhost:3000
```

## Documentation

- [User Guide](docs/USER_GUIDE.md)
- [Administrator Guide](docs/ADMIN_GUIDE.md)
- [API Documentation](docs/API.md)
- [Template Development Guide](docs/TEMPLATE_GUIDE.md)

## Testing

```bash
# Run all tests
npm test

# Run with coverage
npm test -- --coverage
```

## Deployment

```bash
# Production deployment
npm run deploy

# Using Docker
docker-compose up -d
```

## License

[Your License]

## Support

For support, email support@example.com
```

---

## Acceptance Criteria
- [ ] Production configuration complete
- [ ] Logging and monitoring implemented
- [ ] Health check endpoints working
- [ ] Rate limiting configured
- [ ] Docker configuration created
- [ ] User guide completed
- [ ] Admin guide completed
- [ ] API documentation complete
- [ ] Template guide for Form Team
- [ ] Deployment scripts tested
- [ ] Backup procedures documented
- [ ] Application deployed to production
- [ ] UAT completed successfully
- [ ] Monitoring dashboard operational

---

## Deployment Checklist
- [ ] Review all configuration settings
- [ ] Test in staging environment
- [ ] Run full test suite
- [ ] Update all documentation
- [ ] Configure monitoring and alerts
- [ ] Set up log rotation
- [ ] Configure backups
- [ ] Test health checks
- [ ] Test rate limiting
- [ ] Verify SSL/TLS certificates (if applicable)
- [ ] Configure firewall rules
- [ ] Set up PM2 or process manager
- [ ] Deploy to production
- [ ] Smoke test production
- [ ] Monitor for 24 hours
- [ ] Conduct UAT with stakeholders
- [ ] Sign-off from stakeholders

---

## Deliverables
1. Production configuration files
2. Logging and monitoring setup
3. Health check implementation
4. Docker configuration
5. Complete documentation suite
6. Deployment scripts
7. Backup and recovery procedures
8. Production deployment
9. UAT sign-off
10. Handover to operations team

---

## Post-Deployment Tasks
- [ ] Monitor system for 48 hours
- [ ] Address any production issues
- [ ] Collect user feedback
- [ ] Schedule training sessions
- [ ] Plan first maintenance window
- [ ] Review and optimize performance
- [ ] Update documentation based on feedback

---

## Success Metrics

Track these metrics post-deployment:
- System uptime (target: 99.5%)
- Average PDF generation time (target: < 10s)
- Error rate (target: < 0.1%)
- User satisfaction score
- Number of documents generated
- Support tickets

## Maintenance Schedule

- **Daily:** Monitor logs and alerts
- **Weekly:** Review error logs, check disk space
- **Monthly:** Update dependencies, review security
- **Quarterly:** Performance optimization review
- **Annually:** Major version updates, ATO compliance review

