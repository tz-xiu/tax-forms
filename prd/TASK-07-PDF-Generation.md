# TASK-07: PDF Generation Service Implementation

## Task Overview
Implement the PDF generation service using Puppeteer to convert rendered HTML templates into professional, print-ready PDF documents with proper formatting, headers, footers, and page breaks.

## Priority: HIGH
**Estimated Duration:** 2-3 days  
**Dependencies:** TASK-03 (Template Engine), TASK-04/05/06 (All Templates)  
**Assigned To:** Backend Development Team

---

## Objectives
- Integrate Puppeteer for HTML-to-PDF conversion
- Configure PDF layout and formatting
- Add professional headers and footers
- Handle multi-page documents properly
- Implement page numbering
- Optimize PDF file size
- Support custom page sizes and orientations
- Enable download and preview functionality

---

## Requirements Mapping
- **FR-OR-001:** Output documents in PDF format
- **FR-OR-002:** Preserve layout and formatting
- **FR-OR-003:** Support multi-page format with headers/footers
- **NFR-PER-001:** Generate documents within 10 seconds
- **NFR-SEC-002:** Process in memory without persistent storage

---

## Detailed Tasks

### 1. PDF Generation Service

Create `src/services/pdfGenerator.js`:

```javascript
const puppeteer = require('puppeteer');
const config = require('../config/config');

class PDFGenerator {
  constructor() {
    this.browser = null;
  }

  /**
   * Initialize Puppeteer browser instance
   * @returns {Promise<Browser>}
   */
  async initBrowser() {
    if (!this.browser) {
      this.browser = await puppeteer.launch({
        headless: 'new',
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu'
        ]
      });
    }
    return this.browser;
  }

  /**
   * Generate PDF from HTML
   * @param {string} html - HTML content
   * @param {Object} options - PDF generation options
   * @returns {Promise<Buffer>} PDF buffer
   */
  async generatePDF(html, options = {}) {
    const startTime = Date.now();
    
    try {
      const browser = await this.initBrowser();
      const page = await browser.newPage();

      // Set viewport for consistent rendering
      await page.setViewport({
        width: 1200,
        height: 1600,
        deviceScaleFactor: 2
      });

      // Set content and wait for any async resources
      await page.setContent(html, {
        waitUntil: ['load', 'networkidle0'],
        timeout: 30000
      });

      // Configure PDF options
      const pdfOptions = {
        format: options.format || config.pdf.format || 'A4',
        margin: options.margin || config.pdf.margin,
        printBackground: true,
        preferCSSPageSize: false,
        displayHeaderFooter: options.displayHeaderFooter !== false,
        headerTemplate: options.headerTemplate || this.getDefaultHeader(options),
        footerTemplate: options.footerTemplate || this.getDefaultFooter(options)
      };

      // Generate PDF
      const pdfBuffer = await page.pdf(pdfOptions);

      await page.close();

      const duration = Date.now() - startTime;
      console.log(`PDF generated in ${duration}ms`);

      return pdfBuffer;

    } catch (error) {
      console.error('PDF generation error:', error);
      throw new Error(`Failed to generate PDF: ${error.message}`);
    }
  }

  /**
   * Get default header template
   * @param {Object} options - Options with document info
   * @returns {string} HTML header template
   */
  getDefaultHeader(options) {
    const title = options.documentTitle || 'Tax Document';
    const date = new Date().toLocaleDateString('en-AU');

    return `
      <div style="width: 100%; font-size: 9px; padding: 5px 30px; 
                  border-bottom: 1px solid #ccc; display: flex; 
                  justify-content: space-between; color: #666;">
        <span>${title}</span>
        <span>Generated: ${date}</span>
      </div>
    `;
  }

  /**
   * Get default footer template
   * @param {Object} options - Options with document info
   * @returns {string} HTML footer template
   */
  getDefaultFooter(options) {
    const companyName = config.branding.companyName || '';

    return `
      <div style="width: 100%; font-size: 9px; padding: 5px 30px; 
                  border-top: 1px solid #ccc; display: flex; 
                  justify-content: space-between; color: #666;">
        <span>${companyName}</span>
        <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
      </div>
    `;
  }

  /**
   * Generate PDF from template and data
   * @param {string} templateName - Template name (bas, depreciation, profitloss)
   * @param {Object} data - Template data
   * @param {Object} options - PDF options
   * @returns {Promise<Buffer>} PDF buffer
   */
  async generateFromTemplate(templateName, data, options = {}) {
    const templateService = require('./templateService');
    
    // Generate HTML from template
    const html = await templateService.generateDocument(
      templateName, 
      data, 
      options.includeDraftWatermark !== false
    );

    // Set document title based on template
    const titles = {
      bas: 'Business Activity Statement',
      depreciation: 'Depreciation Schedule',
      profitloss: 'Profit & Loss Statement'
    };

    options.documentTitle = titles[templateName] || 'Tax Document';

    // Generate PDF
    return await this.generatePDF(html, options);
  }

  /**
   * Generate multiple PDFs in batch
   * @param {Array} jobs - Array of {templateName, data, options}
   * @returns {Promise<Array>} Array of PDF buffers
   */
  async generateBatch(jobs) {
    const pdfs = [];

    for (const job of jobs) {
      try {
        const pdf = await this.generateFromTemplate(
          job.templateName,
          job.data,
          job.options
        );
        pdfs.push({
          success: true,
          pdf: pdf,
          filename: job.filename || `${job.templateName}.pdf`
        });
      } catch (error) {
        pdfs.push({
          success: false,
          error: error.message,
          filename: job.filename || `${job.templateName}.pdf`
        });
      }
    }

    return pdfs;
  }

  /**
   * Close browser instance
   */
  async close() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  /**
   * Optimize PDF size (placeholder for future implementation)
   * @param {Buffer} pdfBuffer - PDF buffer
   * @returns {Promise<Buffer>} Optimized PDF buffer
   */
  async optimizePDF(pdfBuffer) {
    // Future: Implement PDF compression/optimization
    // For now, return original buffer
    return pdfBuffer;
  }
}

module.exports = new PDFGenerator();
```

### 2. PDF Controller/Routes

Update `src/routes/documentRoutes.js`:

```javascript
const express = require('express');
const router = express.Router();
const upload = require('../controllers/uploadController');
const csvParser = require('../services/csvParser');
const dataMapper = require('../services/dataMapper');
const pdfGenerator = require('../services/pdfGenerator');
const templateService = require('../services/templateService');

/**
 * POST /api/generate/:type/pdf
 * Generate PDF document from CSV
 * @param {string} type - Document type (bas, depreciation, profitloss)
 */
router.post('/generate/:type/pdf', upload.single('csvFile'), async (req, res) => {
  const docType = req.params.type;
  const validTypes = ['bas', 'depreciation', 'profitloss'];

  try {
    // Validate document type
    if (!validTypes.includes(docType)) {
      return res.status(400).json({ 
        error: 'Invalid document type',
        validTypes: validTypes
      });
    }

    // Validate file upload
    if (!req.file) {
      return res.status(400).json({ error: 'No CSV file uploaded' });
    }

    // Parse CSV
    const hierarchicalData = await csvParser.parseCSV(req.file.buffer);

    // Map data to appropriate format
    let templateData;
    switch (docType) {
      case 'bas':
        templateData = dataMapper.mapToBAS(hierarchicalData);
        break;
      case 'depreciation':
        templateData = dataMapper.mapToDepreciation(hierarchicalData);
        break;
      case 'profitloss':
        templateData = dataMapper.mapToProfitLoss(hierarchicalData);
        break;
    }

    // Generate PDF
    const pdfOptions = {
      includeDraftWatermark: req.query.draft !== 'false',
      format: req.query.format || 'A4'
    };

    const pdfBuffer = await pdfGenerator.generateFromTemplate(
      docType,
      templateData,
      pdfOptions
    );

    // Set response headers for PDF download
    const filename = `${docType}_${Date.now()}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', pdfBuffer.length);

    // Send PDF
    res.send(pdfBuffer);

  } catch (error) {
    console.error(`PDF generation error for ${docType}:`, error);
    res.status(500).json({ 
      error: 'Failed to generate PDF',
      details: error.message
    });
  }
});

/**
 * POST /api/generate/:type/preview
 * Generate HTML preview without PDF conversion
 */
router.post('/generate/:type/preview', upload.single('csvFile'), async (req, res) => {
  const docType = req.params.type;

  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No CSV file uploaded' });
    }

    const hierarchicalData = await csvParser.parseCSV(req.file.buffer);

    let templateData;
    switch (docType) {
      case 'bas':
        templateData = dataMapper.mapToBAS(hierarchicalData);
        break;
      case 'depreciation':
        templateData = dataMapper.mapToDepreciation(hierarchicalData);
        break;
      case 'profitloss':
        templateData = dataMapper.mapToProfitLoss(hierarchicalData);
        break;
      default:
        return res.status(400).json({ error: 'Invalid document type' });
    }

    const html = await templateService.generateDocument(docType, templateData, true);

    res.setHeader('Content-Type', 'text/html');
    res.send(html);

  } catch (error) {
    console.error('Preview generation error:', error);
    res.status(500).json({ 
      error: 'Failed to generate preview',
      details: error.message
    });
  }
});

/**
 * POST /api/generate/batch
 * Generate multiple PDFs at once
 */
router.post('/generate/batch', upload.single('csvFile'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No CSV file uploaded' });
    }

    const hierarchicalData = await csvParser.parseCSV(req.file.buffer);

    // Determine which documents to generate (from request body or all)
    const types = req.body.types || ['bas', 'depreciation', 'profitloss'];

    const jobs = [];
    for (const type of types) {
      let templateData;
      switch (type) {
        case 'bas':
          templateData = dataMapper.mapToBAS(hierarchicalData);
          break;
        case 'depreciation':
          templateData = dataMapper.mapToDepreciation(hierarchicalData);
          break;
        case 'profitloss':
          templateData = dataMapper.mapToProfitLoss(hierarchicalData);
          break;
        default:
          continue;
      }

      jobs.push({
        templateName: type,
        data: templateData,
        options: {},
        filename: `${type}_${Date.now()}.pdf`
      });
    }

    const results = await pdfGenerator.generateBatch(jobs);

    // For now, return success/failure info
    // In production, might want to zip multiple PDFs
    res.json({
      success: true,
      generated: results.filter(r => r.success).length,
      total: results.length,
      results: results.map(r => ({
        filename: r.filename,
        success: r.success,
        error: r.error
      }))
    });

  } catch (error) {
    console.error('Batch generation error:', error);
    res.status(500).json({ 
      error: 'Batch generation failed',
      details: error.message
    });
  }
});

module.exports = router;
```

### 3. Graceful Shutdown Handler

Update `src/app.js`:

```javascript
const pdfGenerator = require('./services/pdfGenerator');

// ... existing code ...

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received. Closing gracefully...');
  await pdfGenerator.close();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received. Closing gracefully...');
  await pdfGenerator.close();
  process.exit(0);
});
```

### 4. PDF Configuration

Update `src/config/config.js`:

```javascript
module.exports = {
  // ... existing config ...
  
  pdf: {
    format: 'A4',
    margin: {
      top: '20mm',
      right: '15mm',
      bottom: '20mm',
      left: '15mm'
    },
    timeout: 30000, // 30 seconds
    preferCSSPageSize: false,
    printBackground: true
  }
};
```

### 5. Unit Tests

Create `tests/pdfGenerator.test.js`:

```javascript
const pdfGenerator = require('../src/services/pdfGenerator');
const fs = require('fs').promises;
const path = require('path');

describe('PDF Generator', () => {
  afterAll(async () => {
    await pdfGenerator.close();
  });

  test('generates PDF from simple HTML', async () => {
    const html = '<html><body><h1>Test PDF</h1></body></html>';
    const pdf = await pdfGenerator.generatePDF(html);
    
    expect(pdf).toBeInstanceOf(Buffer);
    expect(pdf.length).toBeGreaterThan(0);
    
    // PDF files start with %PDF
    expect(pdf.toString('utf8', 0, 4)).toBe('%PDF');
  });

  test('generates PDF from BAS template', async () => {
    const dataPath = path.join(__dirname, '../samples/bas-test-data.json');
    const data = JSON.parse(await fs.readFile(dataPath, 'utf-8'));
    
    const pdf = await pdfGenerator.generateFromTemplate('bas', data);
    
    expect(pdf).toBeInstanceOf(Buffer);
    expect(pdf.length).toBeGreaterThan(1000); // Reasonable PDF size
  });

  test('generates PDF from depreciation template', async () => {
    const dataPath = path.join(__dirname, '../samples/depreciation-test-data.json');
    const data = JSON.parse(await fs.readFile(dataPath, 'utf-8'));
    
    const pdf = await pdfGenerator.generateFromTemplate('depreciation', data);
    
    expect(pdf).toBeInstanceOf(Buffer);
    expect(pdf.length).toBeGreaterThan(1000);
  });

  test('generates PDF from P&L template', async () => {
    const dataPath = path.join(__dirname, '../samples/profitloss-test-data.json');
    const data = JSON.parse(await fs.readFile(dataPath, 'utf-8'));
    
    const pdf = await pdfGenerator.generateFromTemplate('profitloss', data);
    
    expect(pdf).toBeInstanceOf(Buffer);
    expect(pdf.length).toBeGreaterThan(1000);
  });

  test('includes headers and footers', async () => {
    const html = '<html><body><h1>Test</h1></body></html>';
    const pdf = await pdfGenerator.generatePDF(html, {
      displayHeaderFooter: true,
      documentTitle: 'Test Document'
    });
    
    expect(pdf).toBeInstanceOf(Buffer);
  });

  test('generates batch PDFs', async () => {
    const jobs = [
      {
        templateName: 'bas',
        data: require('../samples/bas-test-data.json'),
        filename: 'bas.pdf'
      }
    ];

    const results = await pdfGenerator.generateBatch(jobs);
    
    expect(results).toHaveLength(1);
    expect(results[0].success).toBe(true);
    expect(results[0].pdf).toBeInstanceOf(Buffer);
  });

  test('completes within performance requirement', async () => {
    const html = '<html><body><h1>Performance Test</h1></body></html>';
    const startTime = Date.now();
    
    await pdfGenerator.generatePDF(html);
    
    const duration = Date.now() - startTime;
    expect(duration).toBeLessThan(10000); // 10 second requirement
  });

  test('handles large HTML documents', async () => {
    // Generate large HTML
    let largeHTML = '<html><body>';
    for (let i = 0; i < 1000; i++) {
      largeHTML += `<p>Line ${i}: This is a test paragraph.</p>`;
    }
    largeHTML += '</body></html>';

    const pdf = await pdfGenerator.generatePDF(largeHTML);
    
    expect(pdf).toBeInstanceOf(Buffer);
  });

  test('handles errors gracefully', async () => {
    const invalidHTML = '<html><body><unclosed-tag></body></html>';
    
    await expect(
      pdfGenerator.generatePDF(invalidHTML)
    ).rejects.toThrow();
  });
});
```

### 6. Performance Optimization

Create `src/utils/pdfOptimizer.js`:

```javascript
/**
 * Optimize HTML for PDF generation
 * @param {string} html - HTML content
 * @returns {string} Optimized HTML
 */
function optimizeHTML(html) {
  // Remove unnecessary whitespace
  html = html.replace(/\s+/g, ' ');
  
  // Inline critical CSS if external
  // (Future enhancement)
  
  // Remove comments
  html = html.replace(/<!--[\s\S]*?-->/g, '');
  
  return html;
}

/**
 * Add page break hints for better pagination
 * @param {string} html - HTML content
 * @returns {string} HTML with page break hints
 */
function addPageBreakHints(html) {
  // Add CSS for better page breaks
  const pageBreakCSS = `
    <style>
      @media print {
        .page-break {
          page-break-after: always;
        }
        table {
          page-break-inside: avoid;
        }
        tr {
          page-break-inside: avoid;
        }
      }
    </style>
  `;
  
  return html.replace('</head>', `${pageBreakCSS}</head>`);
}

module.exports = {
  optimizeHTML,
  addPageBreakHints
};
```

---

## Performance Benchmarks

Target performance metrics:
- **Simple document (1 page):** < 2 seconds
- **Medium document (5 pages):** < 5 seconds
- **Complex document (20 pages):** < 10 seconds
- **Memory usage:** < 200MB per PDF generation
- **Concurrent requests:** Support 5+ simultaneous generations

---

## Acceptance Criteria
- [ ] PDF generation service working
- [ ] All three templates generate valid PDFs
- [ ] Headers and footers display correctly
- [ ] Page numbering works
- [ ] Multi-page documents paginate properly
- [ ] Draft watermark visible in PDF
- [ ] PDF downloads with correct filename
- [ ] Preview (HTML) endpoint functional
- [ ] Batch generation works
- [ ] Performance within 10-second requirement
- [ ] All unit tests pass
- [ ] Graceful shutdown closes browser
- [ ] No memory leaks

---

## Testing Checklist
- [ ] Generate PDF for each template type
- [ ] Test with single-page documents
- [ ] Test with multi-page documents (20+ pages)
- [ ] Verify PDF file integrity (opens in Adobe Reader, Preview, etc.)
- [ ] Test download functionality
- [ ] Test preview functionality
- [ ] Verify headers/footers on all pages
- [ ] Verify page numbering
- [ ] Test with draft watermark
- [ ] Test without draft watermark
- [ ] Performance test with load
- [ ] Memory leak test (generate 100 PDFs)
- [ ] Test batch generation
- [ ] Test error handling

---

## Security Considerations
- [ ] Validate HTML input to prevent XSS
- [ ] Limit PDF file size
- [ ] Implement timeout for generation
- [ ] Clear browser cache after generation
- [ ] Don't persist PDFs to disk
- [ ] Sanitize filenames

---

## Deliverables
1. PDF generation service
2. PDF routes and endpoints
3. Configuration for PDF options
4. Unit tests
5. Performance optimization utilities
6. Sample generated PDFs
7. Documentation

---

## Next Steps
After completion, proceed to:
- **TASK-08:** Web Interface Development
- **TASK-09:** Integration Testing
- **TASK-10:** Deployment Setup

