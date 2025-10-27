# TASK-04: Business Activity Statement (BAS) Template Implementation

## Task Overview
Create the Business Activity Statement (BAS) Liquid template that generates ATO-compliant GST reporting documents with accurate calculations and professional formatting.

## Priority: HIGH
**Estimated Duration:** 3-4 days  
**Dependencies:** TASK-02 (CSV Parser), TASK-03 (Template Engine)  
**Assigned To:** Forms Development Team

---

## Objectives
- Create ATO-compliant BAS template
- Implement accurate GST calculations (G1-G11, 1A-1F)
- Generate professional PDF-ready output
- Support quarterly and monthly reporting periods
- Include validation and calculation verification

---

## Requirements Mapping
- **FR-DG-001:** Generate Business Activity Statement with GST calculations
- **FR-DG-004:** Include professional branding and styling
- **FR-DG-005:** Include "DRAFT" watermark
- **FR-TS-002:** Support complex mathematical calculations
- **NFR-REL-001:** Maintain 99.9% calculation accuracy

---

## BAS Background & Calculations

### GST Sections

**G1 - Total Sales (including GST)**
- All sales including GST
- Exports (GST-free) not included here

**G2 - Export Sales (GST-free)**
- Sales to overseas customers
- No GST applicable

**G3 - Other GST-free Sales**
- GST-free domestic sales
- Input-taxed sales

**G10 - Capital Purchases (including GST)**
- Acquisitions of capital items subject to GST

**G11 - Non-Capital Purchases (including GST)**
- Operating expenses subject to GST

### Calculated Fields

**1A - GST on Sales** = (G1 ÷ 11)  
**1B - GST on Purchases** = (G10 + G11) ÷ 11  
**4 - Total Sales** = G1 + G2 + G3  
**1C - Total GST (Refund)** = 1B - 1A (if positive, it's a refund)  
**1D - Total GST (Payable)** = 1A - 1B (if positive, it's payable)

---

## Detailed Tasks

### 1. Create BAS Template

Create `src/templates/bas.liquid`:

```liquid
{% layout "_base.liquid" %}

{% assign document_title = "Business Activity Statement (BAS)" %}
{% assign document_subtitle = "GST Calculation and Reporting" %}

{% block additional_styles %}
<style>
  .bas-table {
    border: 2px solid #003366;
  }

  .bas-table th {
    background-color: #003366;
    color: white;
  }

  .section-header {
    background-color: #e6f2ff;
    font-weight: bold;
    color: #003366;
  }

  .calculation-row {
    background-color: #fff9e6;
  }

  .total-row {
    background-color: #d9e6f2;
    font-weight: bold;
    font-size: 12pt;
  }

  .label-column {
    width: 50px;
    text-align: center;
    font-weight: bold;
    color: #003366;
  }

  .description-column {
    width: 400px;
  }

  .amount-column {
    width: 150px;
    text-align: right;
    font-family: 'Courier New', monospace;
  }

  .instructions {
    background-color: #f9f9f9;
    padding: 10px;
    margin-bottom: 20px;
    border-left: 3px solid #ffb84d;
    font-size: 10pt;
  }

  .warning-box {
    background-color: #fff3cd;
    border: 1px solid #ffc107;
    padding: 10px;
    margin-top: 20px;
  }
</style>
{% endblock %}

{% block content %}

<!-- Instructions -->
<div class="instructions">
  <strong>Instructions:</strong> This BAS calculation is based on the data provided. 
  Please review all figures carefully before lodgment. Ensure all amounts are in Australian Dollars (AUD).
</div>

<!-- GST Calculation Table -->
<h2>GST Calculation</h2>

<table class="bas-table">
  <thead>
    <tr>
      <th class="label-column">Label</th>
      <th class="description-column">Description</th>
      <th class="amount-column">Amount (AUD)</th>
    </tr>
  </thead>
  <tbody>
    <!-- Sales and Income Section -->
    <tr class="section-header">
      <td colspan="3">SALES AND INCOME</td>
    </tr>

    <tr>
      <td class="label-column">G1</td>
      <td class="description-column">Total Sales (including GST)</td>
      <td class="amount-column">{{ gstData.g1 | default_value: 0 | currency }}</td>
    </tr>

    <tr>
      <td class="label-column">G2</td>
      <td class="description-column">Export Sales (GST-free)</td>
      <td class="amount-column">{{ gstData.g2 | default_value: 0 | currency }}</td>
    </tr>

    <tr>
      <td class="label-column">G3</td>
      <td class="description-column">Other GST-free Sales</td>
      <td class="amount-column">{{ gstData.g3 | default_value: 0 | currency }}</td>
    </tr>

    <!-- Calculated: Total Sales -->
    {% assign total_sales = gstData.g1 | default_value: 0 | plus: gstData.g2 | default_value: 0 | plus: gstData.g3 | default_value: 0 %}
    <tr class="calculation-row">
      <td class="label-column">4</td>
      <td class="description-column"><strong>Total Sales (G1 + G2 + G3)</strong></td>
      <td class="amount-column"><strong>{{ total_sales | currency }}</strong></td>
    </tr>

    <!-- Purchases Section -->
    <tr class="section-header">
      <td colspan="3">PURCHASES</td>
    </tr>

    <tr>
      <td class="label-column">G10</td>
      <td class="description-column">Capital Purchases (including GST)</td>
      <td class="amount-column">{{ gstData.g10 | default_value: 0 | currency }}</td>
    </tr>

    <tr>
      <td class="label-column">G11</td>
      <td class="description-column">Non-Capital Purchases (including GST)</td>
      <td class="amount-column">{{ gstData.g11 | default_value: 0 | currency }}</td>
    </tr>

    <!-- GST Calculation Section -->
    <tr class="section-header">
      <td colspan="3">GST CALCULATION</td>
    </tr>

    <!-- 1A: GST on Sales -->
    {% assign gst_on_sales = gstData.g1 | default_value: 0 | divided_by: 11.0 | round_cents %}
    <tr class="calculation-row">
      <td class="label-column">1A</td>
      <td class="description-column">GST on Sales (G1 ÷ 11)</td>
      <td class="amount-column">{{ gst_on_sales | currency }}</td>
    </tr>

    <!-- 1B: GST on Purchases -->
    {% assign total_purchases = gstData.g10 | default_value: 0 | plus: gstData.g11 | default_value: 0 %}
    {% assign gst_on_purchases = total_purchases | divided_by: 11.0 | round_cents %}
    <tr class="calculation-row">
      <td class="label-column">1B</td>
      <td class="description-column">GST on Purchases ((G10 + G11) ÷ 11)</td>
      <td class="amount-column">{{ gst_on_purchases | currency }}</td>
    </tr>

    <!-- Net GST Calculation -->
    {% assign net_gst = gst_on_sales | minus: gst_on_purchases %}
    
    {% if net_gst >= 0 %}
      <!-- GST Payable -->
      <tr class="total-row">
        <td class="label-column">1D</td>
        <td class="description-column">GST PAYABLE TO ATO (1A - 1B)</td>
        <td class="amount-column">{{ net_gst | currency }}</td>
      </tr>
    {% else %}
      <!-- GST Refund -->
      {% assign gst_refund = net_gst | abs %}
      <tr class="total-row">
        <td class="label-column">1C</td>
        <td class="description-column">GST REFUNDABLE FROM ATO (1B - 1A)</td>
        <td class="amount-column">{{ gst_refund | currency }}</td>
      </tr>
    {% endif %}

  </tbody>
</table>

<!-- Summary Box -->
<div style="margin-top: 30px; background-color: #f0f8ff; padding: 20px; border: 2px solid #003366;">
  <h3 style="margin-bottom: 15px; color: #003366;">Summary</h3>
  
  <table style="width: 100%; border: none;">
    <tr>
      <td style="border: none; padding: 5px;"><strong>Period:</strong></td>
      <td style="border: none; padding: 5px;">{{ clientInfo.period }}</td>
    </tr>
    <tr>
      <td style="border: none; padding: 5px;"><strong>Total Sales:</strong></td>
      <td style="border: none; padding: 5px; text-align: right; font-family: 'Courier New', monospace;">
        {{ total_sales | currency }}
      </td>
    </tr>
    <tr>
      <td style="border: none; padding: 5px;"><strong>Total Purchases:</strong></td>
      <td style="border: none; padding: 5px; text-align: right; font-family: 'Courier New', monospace;">
        {{ total_purchases | currency }}
      </td>
    </tr>
    <tr style="border-top: 2px solid #003366;">
      <td style="border: none; padding: 10px 5px 5px 5px;"><strong>
        {% if net_gst >= 0 %}
          GST PAYABLE:
        {% else %}
          GST REFUND:
        {% endif %}
      </strong></td>
      <td style="border: none; padding: 10px 5px 5px 5px; text-align: right; font-family: 'Courier New', monospace; font-size: 14pt; font-weight: bold; color: {% if net_gst >= 0 %}#c00{% else %}#0a0{% endif %};">
        {{ net_gst | abs | currency }}
      </td>
    </tr>
  </table>
</div>

<!-- Verification Checklist -->
<div style="margin-top: 30px;">
  <h3>Pre-Lodgment Checklist</h3>
  <div style="background-color: #f9f9f9; padding: 15px; margin-top: 10px;">
    <p>☐ All sales figures have been verified against accounting records</p>
    <p>☐ All purchase figures have been verified against receipts and invoices</p>
    <p>☐ GST-free sales (G2, G3) have been correctly identified</p>
    <p>☐ Capital purchases (G10) are correctly separated from non-capital purchases (G11)</p>
    <p>☐ All amounts are in Australian Dollars (AUD)</p>
    <p>☐ Calculations have been reviewed by a qualified accountant</p>
  </div>
</div>

<!-- Warning -->
<div class="warning-box">
  <strong>⚠ Important:</strong> This BAS calculation is marked as DRAFT and must be reviewed and approved 
  by a qualified tax professional before lodgment with the ATO. Penalties may apply for incorrect or late lodgment.
</div>

{% endblock %}
```

### 2. Create Sample Data for Testing

Create `samples/bas-test-data.json`:

```json
{
  "clientInfo": {
    "name": "Sample Business Pty Ltd",
    "abn": "12345678901",
    "period": "July - September 2024 (Q1)"
  },
  "gstData": {
    "g1": 220000.00,
    "g2": 50000.00,
    "g3": 5000.00,
    "g10": 33000.00,
    "g11": 44000.00
  }
}
```

Expected Calculations:
- **Total Sales (4):** $275,000.00 (220k + 50k + 5k)
- **GST on Sales (1A):** $20,000.00 (220k ÷ 11)
- **Total Purchases:** $77,000.00 (33k + 44k)
- **GST on Purchases (1B):** $7,000.00 (77k ÷ 11)
- **GST Payable (1D):** $13,000.00 (20k - 7k)

### 3. Create BAS Controller Endpoint

Update `src/routes/documentRoutes.js`:

```javascript
/**
 * POST /api/generate/bas
 * Generate BAS document from CSV
 */
router.post('/generate/bas', upload.single('csvFile'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No CSV file uploaded' });
    }

    // Parse CSV
    const hierarchicalData = await csvParser.parseCSV(req.file.buffer);
    
    // Map to BAS format
    const basData = dataMapper.mapToBAS(hierarchicalData);
    
    // Generate HTML from template
    const html = await templateService.generateDocument('bas', basData, true);
    
    // Return HTML or continue to PDF generation
    res.json({
      success: true,
      message: 'BAS generated successfully',
      html: html
    });

  } catch (error) {
    console.error('BAS generation error:', error);
    res.status(500).json({ 
      error: 'Failed to generate BAS', 
      details: error.message 
    });
  }
});
```

### 4. Unit Tests

Create `tests/basTemplate.test.js`:

```javascript
const templateService = require('../src/services/templateService');
const fs = require('fs').promises;
const path = require('path');

describe('BAS Template', () => {
  let sampleData;

  beforeAll(async () => {
    const dataPath = path.join(__dirname, '../samples/bas-test-data.json');
    const dataContent = await fs.readFile(dataPath, 'utf-8');
    sampleData = JSON.parse(dataContent);
  });

  test('renders BAS template successfully', async () => {
    const html = await templateService.renderBAS(sampleData);
    expect(html).toBeTruthy();
    expect(html).toContain('Business Activity Statement');
  });

  test('includes all G labels', async () => {
    const html = await templateService.renderBAS(sampleData);
    expect(html).toContain('G1');
    expect(html).toContain('G2');
    expect(html).toContain('G3');
    expect(html).toContain('G10');
    expect(html).toContain('G11');
  });

  test('calculates GST on sales correctly (1A)', async () => {
    const html = await templateService.renderBAS(sampleData);
    // G1 = 220,000, GST = 220,000 / 11 = 20,000
    expect(html).toContain('$20,000.00');
  });

  test('calculates GST on purchases correctly (1B)', async () => {
    const html = await templateService.renderBAS(sampleData);
    // G10 + G11 = 77,000, GST = 77,000 / 11 = 7,000
    expect(html).toContain('$7,000.00');
  });

  test('calculates net GST correctly', async () => {
    const html = await templateService.renderBAS(sampleData);
    // Net = 20,000 - 7,000 = 13,000 (payable)
    expect(html).toContain('$13,000.00');
  });

  test('shows payable when GST on sales > purchases', async () => {
    const html = await templateService.renderBAS(sampleData);
    expect(html).toContain('PAYABLE');
  });

  test('shows refund when purchases > sales', async () => {
    const refundData = {
      ...sampleData,
      gstData: {
        g1: 110000,
        g2: 0,
        g3: 0,
        g10: 110000,
        g11: 110000
      }
    };
    const html = await templateService.renderBAS(refundData);
    expect(html).toContain('REFUND');
  });

  test('includes client information', async () => {
    const html = await templateService.renderBAS(sampleData);
    expect(html).toContain('Sample Business Pty Ltd');
    expect(html).toContain('12 345 678 901'); // Formatted ABN
  });

  test('includes period information', async () => {
    const html = await templateService.renderBAS(sampleData);
    expect(html).toContain('July - September 2024');
  });

  test('includes draft watermark', async () => {
    const html = await templateService.generateDocument('bas', sampleData, true);
    expect(html).toContain('DRAFT');
  });

  test('includes pre-lodgment checklist', async () => {
    const html = await templateService.renderBAS(sampleData);
    expect(html).toContain('Pre-Lodgment Checklist');
  });

  test('handles zero values correctly', async () => {
    const zeroData = {
      ...sampleData,
      gstData: {
        g1: 0,
        g2: 0,
        g3: 0,
        g10: 0,
        g11: 0
      }
    };
    const html = await templateService.renderBAS(zeroData);
    expect(html).toBeTruthy();
  });

  test('handles missing optional fields', async () => {
    const minimalData = {
      clientInfo: {
        name: 'Test Business',
        abn: '12345678901'
      },
      gstData: {
        g1: 110000
      }
    };
    const html = await templateService.renderBAS(minimalData);
    expect(html).toBeTruthy();
  });
});
```

### 5. Calculation Validation

Create `src/utils/basValidator.js`:

```javascript
/**
 * Validate BAS calculations
 * @param {Object} gstData - GST data with G values
 * @returns {Object} Validation result with calculations
 */
function validateBASCalculations(gstData) {
  const g1 = parseFloat(gstData.g1 || 0);
  const g2 = parseFloat(gstData.g2 || 0);
  const g3 = parseFloat(gstData.g3 || 0);
  const g10 = parseFloat(gstData.g10 || 0);
  const g11 = parseFloat(gstData.g11 || 0);

  // Calculations
  const totalSales = g1 + g2 + g3;
  const gstOnSales = Math.round((g1 / 11) * 100) / 100;
  const totalPurchases = g10 + g11;
  const gstOnPurchases = Math.round((totalPurchases / 11) * 100) / 100;
  const netGST = gstOnSales - gstOnPurchases;

  // Validation checks
  const warnings = [];
  
  if (g1 < 0) warnings.push('G1 (Total Sales) should not be negative');
  if (g10 < 0) warnings.push('G10 (Capital Purchases) should not be negative');
  if (g11 < 0) warnings.push('G11 (Non-Capital Purchases) should not be negative');
  if (totalSales === 0 && totalPurchases === 0) {
    warnings.push('No sales or purchases reported');
  }

  return {
    calculations: {
      totalSales,
      gstOnSales,
      totalPurchases,
      gstOnPurchases,
      netGST,
      isPayable: netGST > 0,
      isRefund: netGST < 0
    },
    warnings,
    isValid: warnings.length === 0
  };
}

module.exports = {
  validateBASCalculations
};
```

---

## ATO Compliance Notes

### GST Rate
- Current GST rate: **10%** (or 1/11 of GST-inclusive amount)
- Calculation: GST = Amount ÷ 11

### Rounding
- Round to nearest cent (2 decimal places)
- Use standard rounding rules (0.5 rounds up)

### Label Requirements
- Labels must match ATO standards (G1, G2, etc.)
- Descriptions should be clear and match ATO guidance

### Lodgment Periods
- **Monthly:** For businesses with turnover > $20M
- **Quarterly:** Most businesses
- **Annual:** For businesses with turnover < $75K (if registered)

---

## Acceptance Criteria
- [ ] BAS template renders correctly with sample data
- [ ] All G-labels (G1, G2, G3, G10, G11) display correctly
- [ ] GST calculations are accurate (1A, 1B)
- [ ] Net GST calculation correct (payable or refund)
- [ ] Client information displays properly
- [ ] Period information included
- [ ] Professional styling matches requirements
- [ ] Draft watermark appears
- [ ] Pre-lodgment checklist included
- [ ] All unit tests pass
- [ ] Handles zero and missing values gracefully
- [ ] Calculations validated against manual verification

---

## Testing Checklist
- [ ] Test with positive GST (payable scenario)
- [ ] Test with negative GST (refund scenario)
- [ ] Test with zero values
- [ ] Test with missing optional fields
- [ ] Test with large numbers (millions)
- [ ] Test with decimal precision
- [ ] Verify all calculations manually
- [ ] Test PDF generation from HTML
- [ ] Verify watermark visibility
- [ ] Test print layout

---

## Deliverables
1. Complete BAS Liquid template
2. Sample test data
3. BAS generation endpoint
4. Unit tests (100% coverage)
5. Calculation validator
6. Documentation for Form Team
7. Sample PDF output

---

## Next Steps
After completion, proceed to:
- **TASK-05:** Depreciation Schedule Template
- **TASK-06:** Profit & Loss Template
- **TASK-07:** PDF Generation Service

