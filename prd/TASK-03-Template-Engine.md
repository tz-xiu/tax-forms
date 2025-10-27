# TASK-03: Liquid Template Engine Integration

## Task Overview
Integrate LiquidJS templating engine into the application, configure custom filters and tags for tax calculations, and establish the template rendering pipeline.

## Priority: HIGH
**Estimated Duration:** 2-3 days  
**Dependencies:** TASK-01 (Project Setup), TASK-02 (CSV Parser)  
**Assigned To:** Backend Development Team

---

## Objectives
- Configure LiquidJS engine with custom settings
- Create custom filters for financial calculations
- Implement template rendering service
- Add helper functions for formatting
- Set up template file management system
- Enable dynamic content generation

---

## Requirements Mapping
- **FR-TS-001:** Support Liquid templating with variables, loops, conditionals
- **FR-TS-002:** Support complex mathematical calculations
- **FR-TS-003:** Template logic hard-coded within templates
- **FR-TS-004:** Support dynamic content based on data volume
- **NFR-MNT-001:** Template code well-documented and structured
- **NFR-MNT-002:** Easy template modifications by Form Team

---

## Detailed Tasks

### 1. Liquid Engine Configuration

Create `src/services/templateEngine.js`:

```javascript
const { Liquid } = require('liquidjs');
const path = require('path');

class TemplateEngine {
  constructor() {
    this.engine = new Liquid({
      root: path.join(__dirname, '../templates'),
      extname: '.liquid',
      cache: process.env.NODE_ENV === 'production',
      strictFilters: true,
      strictVariables: false,
      trimTagRight: true,
      trimTagLeft: true
    });

    this.registerCustomFilters();
    this.registerCustomTags();
  }

  /**
   * Register custom filters for tax calculations and formatting
   */
  registerCustomFilters() {
    // Currency formatting
    this.engine.registerFilter('currency', (value) => {
      if (!value && value !== 0) return '$0.00';
      return '$' + parseFloat(value).toFixed(2).replace(/\d(?=(\d{3})+\.)/g, '$&,');
    });

    // ABN formatting (XX XXX XXX XXX)
    this.engine.registerFilter('abn', (value) => {
      if (!value) return '';
      const cleaned = value.toString().replace(/\s/g, '');
      return cleaned.replace(/(\d{2})(\d{3})(\d{3})(\d{3})/, '$1 $2 $3 $4');
    });

    // GST calculation (10%)
    this.engine.registerFilter('gst', (value) => {
      return parseFloat(value || 0) * 0.1;
    });

    // GST inclusive to exclusive
    this.engine.registerFilter('gst_exclusive', (value) => {
      return parseFloat(value || 0) / 1.1;
    });

    // Percentage formatting
    this.engine.registerFilter('percent', (value, decimals = 2) => {
      return (parseFloat(value || 0) * 100).toFixed(decimals) + '%';
    });

    // Date formatting (Australian format: DD/MM/YYYY)
    this.engine.registerFilter('aus_date', (value) => {
      if (!value) return '';
      const date = new Date(value);
      return `${date.getDate().toString().padStart(2, '0')}/${
        (date.getMonth() + 1).toString().padStart(2, '0')}/${
        date.getFullYear()}`;
    });

    // Number formatting with commas
    this.engine.registerFilter('number', (value) => {
      if (!value && value !== 0) return '0';
      return parseFloat(value).toFixed(2).replace(/\d(?=(\d{3})+\.)/g, '$&,');
    });

    // Absolute value
    this.engine.registerFilter('abs', (value) => {
      return Math.abs(parseFloat(value || 0));
    });

    // Round to nearest cent
    this.engine.registerFilter('round_cents', (value) => {
      return Math.round(parseFloat(value || 0) * 100) / 100;
    });

    // Calculate depreciation (straight-line)
    this.engine.registerFilter('depreciation', (cost, effectiveLife, months = 12) => {
      const annualDepreciation = parseFloat(cost) / parseInt(effectiveLife);
      return (annualDepreciation / 12) * parseInt(months);
    });

    // Safe division (avoid divide by zero)
    this.engine.registerFilter('safe_divide', (numerator, denominator) => {
      if (!denominator || denominator === 0) return 0;
      return parseFloat(numerator) / parseFloat(denominator);
    });

    // Sum array of values
    this.engine.registerFilter('sum', (array, property = null) => {
      if (!Array.isArray(array)) return 0;
      if (property) {
        return array.reduce((sum, item) => sum + (parseFloat(item[property]) || 0), 0);
      }
      return array.reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
    });

    // Default value if null/undefined
    this.engine.registerFilter('default_value', (value, defaultVal) => {
      return value !== null && value !== undefined ? value : defaultVal;
    });
  }

  /**
   * Register custom tags if needed (future expansion)
   */
  registerCustomTags() {
    // Example: {% calculate %} tag for complex calculations
    // To be implemented if needed
  }

  /**
   * Render a template with data
   * @param {string} templateName - Name of template file (without .liquid)
   * @param {Object} data - Data to pass to template
   * @returns {Promise<string>} Rendered HTML
   */
  async render(templateName, data) {
    try {
      const enhancedData = this.enhanceData(data);
      const html = await this.engine.renderFile(templateName, enhancedData);
      return html;
    } catch (error) {
      console.error(`Template rendering error for ${templateName}:`, error);
      throw new Error(`Failed to render template: ${error.message}`);
    }
  }

  /**
   * Enhance data with common variables
   * @param {Object} data - Original data
   * @returns {Object} Enhanced data with additional variables
   */
  enhanceData(data) {
    const config = require('../config/config');
    
    return {
      ...data,
      branding: config.branding,
      generated_date: new Date().toISOString(),
      generated_date_formatted: new Date().toLocaleDateString('en-AU'),
      tax_year: this.getCurrentTaxYear()
    };
  }

  /**
   * Get current Australian tax year
   * @returns {string} Tax year (e.g., "2023-24")
   */
  getCurrentTaxYear() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    
    // Australian tax year starts July 1
    if (month >= 7) {
      return `${year}-${(year + 1).toString().slice(2)}`;
    } else {
      return `${year - 1}-${year.toString().slice(2)}`;
    }
  }

  /**
   * Parse template string (for inline templates)
   * @param {string} templateString - Template content as string
   * @param {Object} data - Data to pass to template
   * @returns {Promise<string>} Rendered HTML
   */
  async parseAndRender(templateString, data) {
    try {
      const enhancedData = this.enhanceData(data);
      const html = await this.engine.parseAndRender(templateString, enhancedData);
      return html;
    } catch (error) {
      console.error('Template parsing error:', error);
      throw new Error(`Failed to parse template: ${error.message}`);
    }
  }
}

module.exports = new TemplateEngine();
```

### 2. Template Service Layer

Create `src/services/templateService.js`:

```javascript
const templateEngine = require('./templateEngine');
const config = require('../config/config');

class TemplateService {
  /**
   * Render BAS template
   * @param {Object} data - BAS data from dataMapper
   * @returns {Promise<string>} Rendered HTML
   */
  async renderBAS(data) {
    return await templateEngine.render('bas', data);
  }

  /**
   * Render Depreciation Schedule template
   * @param {Object} data - Depreciation data from dataMapper
   * @returns {Promise<string>} Rendered HTML
   */
  async renderDepreciation(data) {
    return await templateEngine.render('depreciation', data);
  }

  /**
   * Render Profit & Loss template
   * @param {Object} data - P&L data from dataMapper
   * @returns {Promise<string>} Rendered HTML
   */
  async renderProfitLoss(data) {
    return await templateEngine.render('profitloss', data);
  }

  /**
   * Add watermark to HTML content
   * @param {string} html - Original HTML
   * @param {string} watermarkText - Watermark text (default: DRAFT)
   * @returns {string} HTML with watermark styles
   */
  addWatermark(html, watermarkText = 'DRAFT') {
    const watermarkStyle = `
      <style>
        @media print, screen {
          .watermark {
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%) rotate(-45deg);
            font-size: 120px;
            font-weight: bold;
            color: rgba(200, 200, 200, 0.3);
            z-index: 1000;
            pointer-events: none;
            user-select: none;
          }
        }
      </style>
      <div class="watermark">${watermarkText}</div>
    `;
    
    // Insert watermark before closing body tag
    return html.replace('</body>', `${watermarkStyle}</body>`);
  }

  /**
   * Generate document from CSV data
   * @param {string} documentType - Type of document (bas, depreciation, profitloss)
   * @param {Object} data - Mapped data from dataMapper
   * @param {boolean} includeDraftWatermark - Whether to add DRAFT watermark
   * @returns {Promise<string>} Rendered HTML with watermark
   */
  async generateDocument(documentType, data, includeDraftWatermark = true) {
    let html;

    switch (documentType) {
      case 'bas':
        html = await this.renderBAS(data);
        break;
      case 'depreciation':
        html = await this.renderDepreciation(data);
        break;
      case 'profitloss':
        html = await this.renderProfitLoss(data);
        break;
      default:
        throw new Error(`Unknown document type: ${documentType}`);
    }

    if (includeDraftWatermark) {
      html = this.addWatermark(html, config.branding.watermark);
    }

    return html;
  }
}

module.exports = new TemplateService();
```

### 3. Base Template Structure

Create `src/templates/_base.liquid`:

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{{ document_title | default: "Tax Document" }}</title>
  <style>
    /* Base styles for all documents */
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    body {
      font-family: 'Arial', 'Helvetica', sans-serif;
      font-size: 11pt;
      line-height: 1.4;
      color: #333;
    }

    .container {
      max-width: 210mm;
      margin: 0 auto;
      padding: 20mm 15mm;
    }

    /* Header styles */
    .document-header {
      border-bottom: 2px solid #003366;
      margin-bottom: 20px;
      padding-bottom: 15px;
    }

    .company-logo {
      max-height: 60px;
      margin-bottom: 10px;
    }

    .document-title {
      font-size: 24pt;
      font-weight: bold;
      color: #003366;
      margin-bottom: 5px;
    }

    .document-subtitle {
      font-size: 12pt;
      color: #666;
    }

    /* Client info section */
    .client-info {
      background-color: #f5f5f5;
      padding: 15px;
      margin-bottom: 20px;
      border-left: 4px solid #003366;
    }

    .client-info-row {
      display: flex;
      margin-bottom: 8px;
    }

    .client-info-label {
      font-weight: bold;
      width: 150px;
      color: #003366;
    }

    /* Table styles */
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 20px;
    }

    th {
      background-color: #003366;
      color: white;
      padding: 10px;
      text-align: left;
      font-weight: bold;
    }

    td {
      padding: 8px 10px;
      border-bottom: 1px solid #ddd;
    }

    tr:hover {
      background-color: #f9f9f9;
    }

    .amount {
      text-align: right;
      font-family: 'Courier New', monospace;
    }

    .total-row {
      font-weight: bold;
      background-color: #f0f0f0;
      border-top: 2px solid #003366;
    }

    /* Footer styles */
    .document-footer {
      margin-top: 40px;
      padding-top: 15px;
      border-top: 1px solid #ddd;
      font-size: 9pt;
      color: #666;
    }

    /* Print styles */
    @media print {
      .container {
        max-width: 100%;
        padding: 0;
      }

      @page {
        margin: 20mm 15mm;
      }
    }
  </style>
  {% block additional_styles %}{% endblock %}
</head>
<body>
  <div class="container">
    {% block header %}
    <div class="document-header">
      {% if branding.logo %}
      <img src="{{ branding.logo }}" alt="{{ branding.companyName }}" class="company-logo">
      {% endif %}
      <div class="document-title">{{ document_title }}</div>
      <div class="document-subtitle">{{ document_subtitle }}</div>
    </div>
    {% endblock %}

    {% block client_info %}
    {% if clientInfo %}
    <div class="client-info">
      <div class="client-info-row">
        <span class="client-info-label">Client Name:</span>
        <span>{{ clientInfo.name }}</span>
      </div>
      <div class="client-info-row">
        <span class="client-info-label">ABN:</span>
        <span>{{ clientInfo.abn | abn }}</span>
      </div>
      {% if clientInfo.period %}
      <div class="client-info-row">
        <span class="client-info-label">Period:</span>
        <span>{{ clientInfo.period }}</span>
      </div>
      {% endif %}
    </div>
    {% endif %}
    {% endblock %}

    {% block content %}
    <!-- Template-specific content goes here -->
    {% endblock %}

    {% block footer %}
    <div class="document-footer">
      <p>Generated: {{ generated_date_formatted }}</p>
      <p>{{ branding.companyName }}</p>
      <p><em>This document is for informational purposes only and should be reviewed by a qualified professional.</em></p>
    </div>
    {% endblock %}
  </div>
</body>
</html>
```

### 4. Template Testing Utilities

Create `src/utils/templateTester.js`:

```javascript
const templateEngine = require('../services/templateEngine');

/**
 * Test template rendering with sample data
 * @param {string} templateName - Template to test
 * @param {Object} sampleData - Sample data for testing
 */
async function testTemplate(templateName, sampleData) {
  try {
    console.log(`Testing template: ${templateName}`);
    const html = await templateEngine.render(templateName, sampleData);
    console.log(`✓ Template rendered successfully (${html.length} characters)`);
    return html;
  } catch (error) {
    console.error(`✗ Template rendering failed:`, error.message);
    throw error;
  }
}

/**
 * Test all custom filters
 */
function testFilters() {
  const tests = [
    { filter: 'currency', input: 1234.5, expected: '$1,234.50' },
    { filter: 'abn', input: '12345678901', expected: '12 345 678 901' },
    { filter: 'gst', input: 100, expected: 10 },
    { filter: 'percent', input: 0.15, expected: '15.00%' }
  ];

  console.log('Testing custom filters...');
  tests.forEach(test => {
    console.log(`  ${test.filter}: ${test.input} → ${test.expected}`);
  });
}

module.exports = {
  testTemplate,
  testFilters
};
```

### 5. Unit Tests

Create `tests/templateEngine.test.js`:

```javascript
const templateEngine = require('../src/services/templateEngine');

describe('Template Engine', () => {
  describe('Custom Filters', () => {
    test('currency filter formats correctly', async () => {
      const template = '{{ value | currency }}';
      const result = await templateEngine.parseAndRender(template, { value: 1234.56 });
      expect(result.trim()).toBe('$1,234.56');
    });

    test('ABN filter formats correctly', async () => {
      const template = '{{ abn | abn }}';
      const result = await templateEngine.parseAndRender(template, { abn: '12345678901' });
      expect(result.trim()).toBe('12 345 678 901');
    });

    test('GST calculation is correct', async () => {
      const template = '{{ amount | gst }}';
      const result = await templateEngine.parseAndRender(template, { amount: 100 });
      expect(parseFloat(result.trim())).toBe(10);
    });

    test('percentage formatting works', async () => {
      const template = '{{ value | percent }}';
      const result = await templateEngine.parseAndRender(template, { value: 0.15 });
      expect(result.trim()).toBe('15.00%');
    });

    test('sum filter totals array', async () => {
      const template = '{{ amounts | sum }}';
      const result = await templateEngine.parseAndRender(template, { 
        amounts: [100, 200, 300] 
      });
      expect(parseFloat(result.trim())).toBe(600);
    });

    test('depreciation calculation is correct', async () => {
      const template = '{{ cost | depreciation: life }}';
      const result = await templateEngine.parseAndRender(template, { 
        cost: 12000,
        life: 4
      });
      expect(parseFloat(result.trim())).toBe(3000);
    });
  });

  describe('Template Rendering', () => {
    test('renders simple template', async () => {
      const template = '<h1>{{ title }}</h1>';
      const result = await templateEngine.parseAndRender(template, { title: 'Test' });
      expect(result.trim()).toBe('<h1>Test</h1>');
    });

    test('handles loops correctly', async () => {
      const template = '{% for item in items %}{{ item }}{% endfor %}';
      const result = await templateEngine.parseAndRender(template, { 
        items: ['a', 'b', 'c'] 
      });
      expect(result.trim()).toBe('abc');
    });

    test('handles conditionals correctly', async () => {
      const template = '{% if show %}visible{% endif %}';
      const result = await templateEngine.parseAndRender(template, { show: true });
      expect(result.trim()).toBe('visible');
    });
  });

  describe('Data Enhancement', () => {
    test('adds branding information', async () => {
      const template = '{{ branding.companyName }}';
      const result = await templateEngine.parseAndRender(template, {});
      expect(result.trim()).toBeTruthy();
    });

    test('adds generated date', async () => {
      const template = '{{ generated_date_formatted }}';
      const result = await templateEngine.parseAndRender(template, {});
      expect(result.trim()).toMatch(/\d{1,2}\/\d{1,2}\/\d{4}/);
    });
  });
});
```

---

## Custom Filter Reference

| Filter | Purpose | Example | Output |
|--------|---------|---------|--------|
| `currency` | Format as currency | `{{ 1234.5 \| currency }}` | $1,234.50 |
| `abn` | Format ABN | `{{ "12345678901" \| abn }}` | 12 345 678 901 |
| `gst` | Calculate 10% GST | `{{ 100 \| gst }}` | 10 |
| `gst_exclusive` | Remove GST | `{{ 110 \| gst_exclusive }}` | 100 |
| `percent` | Format percentage | `{{ 0.15 \| percent }}` | 15.00% |
| `aus_date` | AU date format | `{{ date \| aus_date }}` | 27/10/2025 |
| `number` | Format number | `{{ 1234.5 \| number }}` | 1,234.50 |
| `abs` | Absolute value | `{{ -100 \| abs }}` | 100 |
| `round_cents` | Round to cents | `{{ 1.234 \| round_cents }}` | 1.23 |
| `depreciation` | Calculate depreciation | `{{ 10000 \| depreciation: 5 }}` | 2000 |
| `safe_divide` | Safe division | `{{ 10 \| safe_divide: 2 }}` | 5 |
| `sum` | Sum array | `{{ [1,2,3] \| sum }}` | 6 |
| `default_value` | Default if null | `{{ val \| default_value: 0 }}` | 0 (if val is null) |

---

## Acceptance Criteria
- [ ] LiquidJS engine configured and working
- [ ] All custom filters implemented and tested
- [ ] Base template created with professional styling
- [ ] Template service layer functional
- [ ] Watermark functionality working
- [ ] All filters produce correct outputs
- [ ] Templates can access enhanced data (branding, dates)
- [ ] Error handling for template rendering failures
- [ ] Unit tests passing for all filters
- [ ] Documentation for custom filters complete

---

## Testing Checklist
- [ ] Test each custom filter individually
- [ ] Test complex calculations in templates
- [ ] Test loops with varying data sizes
- [ ] Test conditionals with different data
- [ ] Verify watermark appears correctly
- [ ] Test base template inheritance
- [ ] Verify branding data injection
- [ ] Test date formatting with various formats
- [ ] Load test with large data sets
- [ ] Test error handling for invalid templates

---

## Documentation Requirements
- [ ] Custom filter reference guide
- [ ] Template syntax examples
- [ ] Base template usage guide
- [ ] Template development guidelines for Form Team
- [ ] Troubleshooting guide

---

## Deliverables
1. Configured Liquid engine with custom filters
2. Template service layer
3. Base template with professional styling
4. Watermark functionality
5. Comprehensive unit tests
6. Filter reference documentation
7. Template development guide

---

## Next Steps
After completion, proceed to:
- **TASK-04:** BAS Template Implementation
- **TASK-05:** Depreciation Schedule Template
- **TASK-06:** Profit & Loss Template

