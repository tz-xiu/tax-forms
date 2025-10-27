# PDF Generation Guide

## Quick Start

### Generate a PDF via API

```bash
# Generate BAS PDF
curl -X POST http://localhost:3000/api/generate/bas/pdf \
  -F "csvFile=@samples/sample-bas.csv" \
  -o my-bas.pdf

# Generate Depreciation PDF
curl -X POST http://localhost:3000/api/generate/depreciation/pdf \
  -F "csvFile=@samples/sample-depreciation.csv" \
  -o my-depreciation.pdf

# Generate P&L PDF
curl -X POST http://localhost:3000/api/generate/profitloss/pdf \
  -F "csvFile=@samples/sample-profitloss.csv" \
  -o my-profitloss.pdf
```

### Test Script

Run the automated test script to generate all PDFs:

```bash
npm run test:pdf
# or
node scripts/test-pdf-generation.js
```

This will generate sample PDFs in the `samples/` directory.

---

## API Endpoints

### 1. Generate PDF

**Endpoint:** `POST /api/generate/:type/pdf`

**Parameters:**
- `type`: Document type (`bas`, `depreciation`, `profitloss`)
- `csvFile`: CSV file upload (multipart/form-data)

**Query Parameters:**
- `draft`: Include DRAFT watermark (default: `true`)
- `format`: Page format (default: `A4`)

**Response:**
- Content-Type: `application/pdf`
- PDF file download

**Example:**
```bash
curl -X POST "http://localhost:3000/api/generate/bas/pdf?draft=false&format=A4" \
  -F "csvFile=@data.csv" \
  -o output.pdf
```

---

### 2. Generate HTML Preview

**Endpoint:** `POST /api/generate/:type/preview`

**Parameters:**
- `type`: Document type
- `csvFile`: CSV file upload

**Response:**
- Content-Type: `text/html`
- HTML preview (for browser viewing)

**Example:**
```bash
curl -X POST http://localhost:3000/api/generate/bas/preview \
  -F "csvFile=@data.csv" \
  -o preview.html
```

---

### 3. Batch Generation

**Endpoint:** `POST /api/generate/batch`

**Parameters:**
- `csvFile`: CSV file upload
- `types`: Array of document types (JSON body)

**Response:**
- JSON with generation results

**Example:**
```bash
curl -X POST http://localhost:3000/api/generate/batch \
  -F "csvFile=@data.csv" \
  -F 'types=["bas","depreciation","profitloss"]'
```

---

## Configuration

Edit `src/config/config.js`:

```javascript
pdf: {
  format: 'A4',          // Page format (A4, Letter, etc.)
  margin: {
    top: '20mm',
    right: '15mm',
    bottom: '20mm',
    left: '15mm'
  },
  timeout: 30000,        // Generation timeout (ms)
  displayHeaderFooter: true
}
```

---

## Programmatic Usage

### Generate PDF from Template

```javascript
const pdfGenerator = require('./src/services/pdfGenerator');

// Prepare data
const data = {
  clientInfo: { name: 'ABC Pty Ltd', abn: '12345678901' },
  gstData: { g1: 100000, g2: 0, g3: 5000, g10: 15000, g11: 25000 },
  // ... more data
};

// Generate PDF
const pdfBuffer = await pdfGenerator.generateFromTemplate('bas', data, {
  includeDraftWatermark: true,
  format: 'A4'
});

// Save to file
const fs = require('fs');
fs.writeFileSync('output.pdf', pdfBuffer);
```

### Generate PDF from HTML

```javascript
const html = '<html><body><h1>My Document</h1></body></html>';

const pdfBuffer = await pdfGenerator.generatePDF(html, {
  format: 'A4',
  displayHeaderFooter: true,
  documentTitle: 'My Document',
  margin: {
    top: '20mm',
    right: '15mm',
    bottom: '20mm',
    left: '15mm'
  }
});
```

### Batch Generation

```javascript
const jobs = [
  { templateName: 'bas', data: basData, options: {}, filename: 'bas.pdf' },
  { templateName: 'depreciation', data: depData, options: {}, filename: 'dep.pdf' }
];

const results = await pdfGenerator.generateBatch(jobs);

results.forEach(result => {
  if (result.success) {
    fs.writeFileSync(result.filename, result.pdf);
  } else {
    console.error(`Failed: ${result.filename}`, result.error);
  }
});
```

---

## PDF Features

### Headers
- Document title
- Generation date (Australian format)
- Customizable via options

### Footers
- Company name (from config)
- Page numbering (Page X of Y)
- Customizable via options

### Watermark
- "DRAFT" watermark (configurable)
- Diagonal, semi-transparent
- Can be disabled with `includeDraftWatermark: false`

### Page Format
- Default: A4
- Supported: A4, Letter, Legal, Tabloid, etc.
- Custom sizes supported

---

## Performance

### Benchmarks
- Simple PDF (1 page): ~1-2 seconds
- Medium PDF (5 pages): ~2-3 seconds
- Complex PDF (20 pages): ~3-5 seconds

### Optimization Tips
1. Reuse browser instance (automatic)
2. Generate multiple PDFs in batch
3. Use preview endpoint for quick checks
4. Optimize HTML before generation

---

## Troubleshooting

### PDF Generation Timeout
- Increase timeout in config: `pdf.timeout: 60000`
- Check for large images or complex CSS

### Memory Issues
- Ensure browser closes: `await pdfGenerator.close()`
- Don't generate too many PDFs concurrently
- Use batch endpoint for multiple PDFs

### Poor PDF Quality
- Ensure CSS uses print media queries
- Use high-DPI images
- Check page breaks in long tables

### Missing Content
- Verify template data is complete
- Check for JavaScript errors in HTML
- Use preview endpoint to debug

---

## Testing

### Unit Tests
```bash
npm test -- tests/pdfGenerator.test.js
```

### Manual Tests
```bash
node scripts/test-pdf-generation.js
```

### Integration Tests
```bash
npm test
```

---

## Examples

Sample PDFs are generated in `samples/`:
- `output-bas.pdf` - Business Activity Statement
- `output-depreciation.pdf` - Depreciation Schedule
- `output-profitloss.pdf` - Profit & Loss Statement
- `output-bas-no-watermark.pdf` - BAS without watermark

Sample CSV files:
- `samples/sample-bas.csv`
- `samples/sample-depreciation.csv`
- `samples/sample-profitloss.csv`

---

## Advanced Usage

### Custom Headers/Footers

```javascript
const customHeader = `
  <div style="width: 100%; font-size: 10px; text-align: center;">
    <strong>My Company</strong> - Confidential
  </div>
`;

const pdf = await pdfGenerator.generatePDF(html, {
  headerTemplate: customHeader,
  displayHeaderFooter: true
});
```

### Page Breaks

Add CSS to control page breaks:

```css
@media print {
  .page-break {
    page-break-after: always;
  }
  
  table {
    page-break-inside: avoid;
  }
}
```

### Landscape Orientation

```javascript
const pdf = await pdfGenerator.generatePDF(html, {
  format: 'A4',
  landscape: true
});
```

---

## Support

For issues or questions:
1. Check this guide
2. Review test scripts
3. Check TASK-07-COMPLETION-SUMMARY.md
4. Review unit tests for examples

---

**Last Updated:** October 27, 2024

