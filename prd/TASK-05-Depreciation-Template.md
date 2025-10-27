# TASK-05: Depreciation Schedule Template Implementation

## Task Overview
Create the Depreciation Schedule Liquid template that generates comprehensive asset depreciation reports using straight-line depreciation method, with dynamic row generation for varying numbers of assets.

## Priority: MEDIUM
**Estimated Duration:** 2-3 days  
**Dependencies:** TASK-02 (CSV Parser), TASK-03 (Template Engine)  
**Assigned To:** Forms Development Team

---

## Objectives
- Create comprehensive depreciation schedule template
- Implement straight-line depreciation calculations
- Support dynamic asset listing (1 to 1000+ assets)
- Calculate annual and monthly depreciation
- Generate summary totals and statistics
- Support multiple asset categories

---

## Requirements Mapping
- **FR-DG-002:** Generate Depreciation Schedules with dynamic asset listing
- **FR-DG-004:** Include professional branding and styling
- **FR-DG-005:** Include "DRAFT" watermark
- **FR-TS-002:** Support complex mathematical calculations
- **FR-TS-004:** Support dynamic content generation based on data volume

---

## Depreciation Background

### Straight-Line Depreciation Method
**Formula:** Annual Depreciation = Asset Cost ÷ Effective Life (years)

**Example:**
- Asset Cost: $12,000
- Effective Life: 4 years
- Annual Depreciation: $12,000 ÷ 4 = $3,000
- Monthly Depreciation: $3,000 ÷ 12 = $250

### ATO Effective Life Guidelines
Common asset effective lives:
- Computers & Software: 4 years
- Office Furniture: 10 years
- Motor Vehicles: 8 years
- Plant & Equipment: 10-15 years
- Buildings: 40 years

### Partial Year Depreciation
If asset purchased mid-year:
- Calculate days owned
- Pro-rata depreciation = (Annual Depreciation ÷ 365) × Days Owned

---

## Detailed Tasks

### 1. Create Depreciation Schedule Template

Create `src/templates/depreciation.liquid`:

```liquid
{% layout "_base.liquid" %}

{% assign document_title = "Depreciation Schedule" %}
{% assign document_subtitle = "Fixed Asset Depreciation Summary" %}

{% block additional_styles %}
<style>
  .depreciation-table {
    font-size: 10pt;
    width: 100%;
    border: 1px solid #003366;
  }

  .depreciation-table th {
    background-color: #003366;
    color: white;
    padding: 8px;
    font-size: 9pt;
    text-align: left;
  }

  .depreciation-table td {
    padding: 6px 8px;
    border-bottom: 1px solid #e0e0e0;
  }

  .asset-row:hover {
    background-color: #f5f9ff;
  }

  .col-code { width: 80px; }
  .col-description { width: 200px; }
  .col-date { width: 90px; text-align: center; }
  .col-cost { width: 100px; text-align: right; }
  .col-life { width: 60px; text-align: center; }
  .col-annual { width: 100px; text-align: right; }
  .col-monthly { width: 100px; text-align: right; }

  .summary-box {
    background-color: #f0f8ff;
    padding: 20px;
    margin-top: 30px;
    border: 2px solid #003366;
  }

  .category-header {
    background-color: #e6f2ff;
    font-weight: bold;
    color: #003366;
  }

  .total-row {
    background-color: #d9e6f2;
    font-weight: bold;
    font-size: 11pt;
    border-top: 2px solid #003366;
  }

  .stats-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 20px;
    margin-top: 20px;
  }

  .stat-card {
    background-color: white;
    padding: 15px;
    border-left: 4px solid #003366;
  }

  .stat-label {
    color: #666;
    font-size: 10pt;
  }

  .stat-value {
    font-size: 16pt;
    font-weight: bold;
    color: #003366;
    margin-top: 5px;
  }
</style>
{% endblock %}

{% block content %}

<!-- Summary Statistics -->
{% assign total_cost = assets | sum: "cost" %}
{% assign total_annual_depreciation = 0 %}
{% assign asset_count = assets | size %}

{% for asset in assets %}
  {% assign annual_dep = asset.cost | divided_by: asset.effective_life %}
  {% assign total_annual_depreciation = total_annual_depreciation | plus: annual_dep %}
{% endfor %}

{% assign total_monthly_depreciation = total_annual_depreciation | divided_by: 12 %}
{% assign average_life = 0 %}
{% if asset_count > 0 %}
  {% assign life_sum = assets | sum: "effective_life" %}
  {% assign average_life = life_sum | divided_by: asset_count %}
{% endif %}

<div class="summary-box">
  <h3 style="margin-bottom: 15px; color: #003366;">Summary Statistics</h3>
  <div class="stats-grid">
    <div class="stat-card">
      <div class="stat-label">Total Assets</div>
      <div class="stat-value">{{ asset_count }}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Total Asset Value</div>
      <div class="stat-value">{{ total_cost | currency }}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Total Annual Depreciation</div>
      <div class="stat-value">{{ total_annual_depreciation | round_cents | currency }}</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Average Effective Life</div>
      <div class="stat-value">{{ average_life | round: 1 }} years</div>
    </div>
  </div>
</div>

<!-- Depreciation Schedule Table -->
<h2 style="margin-top: 30px;">Asset Details</h2>

{% if asset_count == 0 %}
  <div style="background-color: #fff3cd; padding: 15px; margin: 20px 0; border: 1px solid #ffc107;">
    <strong>⚠ No Assets Found:</strong> No depreciable assets were found in the uploaded data.
  </div>
{% else %}
  <table class="depreciation-table">
    <thead>
      <tr>
        <th class="col-code">Code</th>
        <th class="col-description">Description</th>
        <th class="col-date">Purchase Date</th>
        <th class="col-cost">Cost</th>
        <th class="col-life">Life (yrs)</th>
        <th class="col-annual">Annual Depr.</th>
        <th class="col-monthly">Monthly Depr.</th>
      </tr>
    </thead>
    <tbody>
      {% assign running_total_cost = 0 %}
      {% assign running_total_annual = 0 %}
      {% assign running_total_monthly = 0 %}

      {% for asset in assets %}
        {% assign annual_depreciation = asset.cost | divided_by: asset.effective_life | round_cents %}
        {% assign monthly_depreciation = annual_depreciation | divided_by: 12 | round_cents %}
        
        {% assign running_total_cost = running_total_cost | plus: asset.cost %}
        {% assign running_total_annual = running_total_annual | plus: annual_depreciation %}
        {% assign running_total_monthly = running_total_monthly | plus: monthly_depreciation %}

        <tr class="asset-row">
          <td class="col-code">{{ asset.code }}</td>
          <td class="col-description">{{ asset.description }}</td>
          <td class="col-date">{{ asset.purchase_date | aus_date }}</td>
          <td class="col-cost">{{ asset.cost | currency }}</td>
          <td class="col-life">{{ asset.effective_life }}</td>
          <td class="col-annual">{{ annual_depreciation | currency }}</td>
          <td class="col-monthly">{{ monthly_depreciation | currency }}</td>
        </tr>
      {% endfor %}

      <!-- Total Row -->
      <tr class="total-row">
        <td colspan="3" style="text-align: right; padding-right: 20px;">TOTAL:</td>
        <td class="col-cost">{{ running_total_cost | currency }}</td>
        <td class="col-life">—</td>
        <td class="col-annual">{{ running_total_annual | currency }}</td>
        <td class="col-monthly">{{ running_total_monthly | currency }}</td>
      </tr>
    </tbody>
  </table>
{% endif %}

<!-- Grouped by Category (if categories exist) -->
{% if categories %}
<h2 style="margin-top: 40px;">Assets by Category</h2>

{% for category in categories %}
  <h3 style="color: #003366; margin-top: 20px;">{{ category.name }}</h3>
  
  <table class="depreciation-table">
    <thead>
      <tr>
        <th class="col-code">Code</th>
        <th class="col-description">Description</th>
        <th class="col-cost">Cost</th>
        <th class="col-annual">Annual Depr.</th>
      </tr>
    </thead>
    <tbody>
      {% assign category_total_cost = 0 %}
      {% assign category_total_depreciation = 0 %}

      {% for asset in category.assets %}
        {% assign annual_dep = asset.cost | divided_by: asset.effective_life | round_cents %}
        {% assign category_total_cost = category_total_cost | plus: asset.cost %}
        {% assign category_total_depreciation = category_total_depreciation | plus: annual_dep %}

        <tr>
          <td class="col-code">{{ asset.code }}</td>
          <td class="col-description">{{ asset.description }}</td>
          <td class="col-cost">{{ asset.cost | currency }}</td>
          <td class="col-annual">{{ annual_dep | currency }}</td>
        </tr>
      {% endfor %}

      <tr class="category-header">
        <td colspan="2" style="text-align: right; padding-right: 20px;">
          {{ category.name }} Subtotal:
        </td>
        <td class="col-cost">{{ category_total_cost | currency }}</td>
        <td class="col-annual">{{ category_total_depreciation | currency }}</td>
      </tr>
    </tbody>
  </table>
{% endfor %}
{% endif %}

<!-- Methodology Notes -->
<div style="background-color: #f9f9f9; padding: 15px; margin-top: 30px; border-left: 3px solid #003366;">
  <h4 style="margin-bottom: 10px;">Depreciation Methodology</h4>
  <p style="margin-bottom: 5px;"><strong>Method:</strong> Straight-Line Depreciation</p>
  <p style="margin-bottom: 5px;"><strong>Formula:</strong> Annual Depreciation = Asset Cost ÷ Effective Life</p>
  <p style="margin-bottom: 5px;"><strong>Monthly:</strong> Monthly Depreciation = Annual Depreciation ÷ 12</p>
  <p style="margin-top: 10px; font-size: 9pt; color: #666;">
    <em>Note: Effective life estimates are based on ATO guidelines. Actual depreciation may vary based on 
    usage patterns and accounting policies. This schedule uses full-year depreciation for simplicity.</em>
  </p>
</div>

<!-- Tax Implications -->
<div style="background-color: #fff9e6; padding: 15px; margin-top: 20px; border: 1px solid #ffb84d;">
  <h4 style="margin-bottom: 10px;">Tax Deduction Summary</h4>
  <p style="margin-bottom: 10px;">
    The total annual depreciation expense of <strong>{{ total_annual_depreciation | round_cents | currency }}</strong> 
    may be claimed as a tax deduction, subject to ATO rules and eligibility.
  </p>
  <p style="font-size: 9pt; color: #666;">
    <strong>Important:</strong> Consult with a qualified tax professional to confirm eligibility for 
    depreciation deductions. Special rules may apply for certain asset types or business structures.
  </p>
</div>

<!-- Review Checklist -->
<div style="margin-top: 30px;">
  <h3>Review Checklist</h3>
  <div style="background-color: #f9f9f9; padding: 15px; margin-top: 10px;">
    <p>☐ All assets have been included in the schedule</p>
    <p>☐ Purchase dates are accurate</p>
    <p>☐ Asset costs match purchase invoices</p>
    <p>☐ Effective life estimates align with ATO guidelines</p>
    <p>☐ Asset categories are correctly assigned</p>
    <p>☐ Depreciation calculations have been verified</p>
    <p>☐ Schedule reviewed by qualified accountant</p>
  </div>
</div>

{% endblock %}
```

### 2. Enhanced Data Mapper for Depreciation

Update `src/services/dataMapper.js`:

```javascript
/**
 * Map CSV data to Depreciation Schedule template
 * @param {Object} hierarchicalData - Parsed CSV data
 * @returns {Object} Depreciation-specific data structure
 */
mapToDepreciation(hierarchicalData) {
  const assets = this.extractAssets(hierarchicalData);
  const categories = this.groupAssetsByCategory(assets);

  return {
    clientInfo: this.extractClientInfo(hierarchicalData),
    assets: assets,
    categories: categories.length > 0 ? categories : null,
    totals: this.calculateDepreciationTotals(assets)
  };
}

/**
 * Extract and format assets from hierarchical data
 * @param {Object} data - Hierarchical CSV data
 * @returns {Array} Array of asset objects
 */
extractAssets(data) {
  const assets = [];

  if (data.assets && Array.isArray(data.assets)) {
    data.assets.forEach(asset => {
      // Parse other_data JSON if exists
      let parsedData = {};
      if (asset.other_data) {
        try {
          parsedData = JSON.parse(asset.other_data);
        } catch (e) {
          console.warn(`Failed to parse asset other_data: ${e.message}`);
        }
      }

      assets.push({
        code: asset.code || 'N/A',
        description: asset.description || 'Unnamed Asset',
        cost: parseFloat(asset.amount || 0),
        purchase_date: parsedData.purchase_date || asset.period || '',
        effective_life: parseInt(parsedData.effective_life || 10),
        category: asset.category || 'Uncategorized'
      });
    });
  }

  return assets;
}

/**
 * Group assets by category
 * @param {Array} assets - Array of assets
 * @returns {Array} Array of category objects with assets
 */
groupAssetsByCategory(assets) {
  const categoryMap = {};

  assets.forEach(asset => {
    const category = asset.category || 'Uncategorized';
    if (!categoryMap[category]) {
      categoryMap[category] = {
        name: category,
        assets: []
      };
    }
    categoryMap[category].assets.push(asset);
  });

  return Object.values(categoryMap);
}

/**
 * Calculate depreciation totals
 * @param {Array} assets - Array of assets
 * @returns {Object} Total calculations
 */
calculateDepreciationTotals(assets) {
  let totalCost = 0;
  let totalAnnualDepreciation = 0;

  assets.forEach(asset => {
    totalCost += asset.cost;
    totalAnnualDepreciation += asset.cost / asset.effective_life;
  });

  return {
    totalCost: totalCost,
    totalAnnualDepreciation: totalAnnualDepreciation,
    totalMonthlyDepreciation: totalAnnualDepreciation / 12,
    assetCount: assets.length
  };
}
```

### 3. Sample Test Data

Create `samples/depreciation-test-data.json`:

```json
{
  "clientInfo": {
    "name": "Tech Solutions Pty Ltd",
    "abn": "98765432109",
    "period": "2024 Financial Year"
  },
  "assets": [
    {
      "code": "COMP-001",
      "description": "Dell Desktop Computer",
      "cost": 2500.00,
      "purchase_date": "2024-01-15",
      "effective_life": 4,
      "category": "Computer Equipment"
    },
    {
      "code": "COMP-002",
      "description": "MacBook Pro Laptop",
      "cost": 3500.00,
      "purchase_date": "2024-02-20",
      "effective_life": 4,
      "category": "Computer Equipment"
    },
    {
      "code": "FURN-001",
      "description": "Office Desk",
      "cost": 1200.00,
      "purchase_date": "2023-07-01",
      "effective_life": 10,
      "category": "Office Furniture"
    },
    {
      "code": "FURN-002",
      "description": "Ergonomic Office Chair",
      "cost": 800.00,
      "purchase_date": "2023-07-01",
      "effective_life": 10,
      "category": "Office Furniture"
    },
    {
      "code": "VEH-001",
      "description": "Toyota Camry Company Vehicle",
      "cost": 35000.00,
      "purchase_date": "2023-03-15",
      "effective_life": 8,
      "category": "Motor Vehicles"
    }
  ]
}
```

Expected Calculations:
- **Total Assets:** 5
- **Total Cost:** $43,000
- **Total Annual Depreciation:** $5,825.00
  - COMP-001: $625/year
  - COMP-002: $875/year
  - FURN-001: $120/year
  - FURN-002: $80/year
  - VEH-001: $4,375/year

### 4. Unit Tests

Create `tests/depreciationTemplate.test.js`:

```javascript
const templateService = require('../src/services/templateService');
const fs = require('fs').promises;
const path = require('path');

describe('Depreciation Schedule Template', () => {
  let sampleData;

  beforeAll(async () => {
    const dataPath = path.join(__dirname, '../samples/depreciation-test-data.json');
    const dataContent = await fs.readFile(dataPath, 'utf-8');
    sampleData = JSON.parse(dataContent);
  });

  test('renders depreciation template successfully', async () => {
    const html = await templateService.renderDepreciation(sampleData);
    expect(html).toBeTruthy();
    expect(html).toContain('Depreciation Schedule');
  });

  test('displays all assets', async () => {
    const html = await templateService.renderDepreciation(sampleData);
    expect(html).toContain('COMP-001');
    expect(html).toContain('COMP-002');
    expect(html).toContain('FURN-001');
    expect(html).toContain('VEH-001');
  });

  test('calculates annual depreciation correctly', async () => {
    const html = await templateService.renderDepreciation(sampleData);
    // COMP-001: 2500 / 4 = 625
    expect(html).toContain('$625.00');
    // VEH-001: 35000 / 8 = 4375
    expect(html).toContain('$4,375.00');
  });

  test('shows total asset count', async () => {
    const html = await templateService.renderDepreciation(sampleData);
    expect(html).toMatch(/Total Assets.*5/s);
  });

  test('shows total asset value', async () => {
    const html = await templateService.renderDepreciation(sampleData);
    expect(html).toContain('$43,000.00');
  });

  test('formats purchase dates correctly', async () => {
    const html = await templateService.renderDepreciation(sampleData);
    expect(html).toContain('15/01/2024');
  });

  test('handles empty asset list', async () => {
    const emptyData = {
      ...sampleData,
      assets: []
    };
    const html = await templateService.renderDepreciation(emptyData);
    expect(html).toContain('No Assets Found');
  });

  test('groups assets by category', async () => {
    const html = await templateService.renderDepreciation(sampleData);
    expect(html).toContain('Computer Equipment');
    expect(html).toContain('Office Furniture');
    expect(html).toContain('Motor Vehicles');
  });

  test('includes methodology notes', async () => {
    const html = await templateService.renderDepreciation(sampleData);
    expect(html).toContain('Straight-Line Depreciation');
  });

  test('includes review checklist', async () => {
    const html = await templateService.renderDepreciation(sampleData);
    expect(html).toContain('Review Checklist');
  });

  test('calculates monthly depreciation', async () => {
    const html = await templateService.renderDepreciation(sampleData);
    // COMP-001 monthly: 625 / 12 = 52.08
    expect(html).toContain('$52.08');
  });
});
```

### 5. Depreciation Calculator Utility

Create `src/utils/depreciationCalculator.js`:

```javascript
/**
 * Calculate straight-line depreciation
 * @param {number} cost - Asset cost
 * @param {number} effectiveLife - Effective life in years
 * @param {number} months - Months to calculate (default: 12 for annual)
 * @returns {number} Depreciation amount
 */
function calculateStraightLine(cost, effectiveLife, months = 12) {
  const annualDepreciation = cost / effectiveLife;
  return (annualDepreciation / 12) * months;
}

/**
 * Calculate pro-rata depreciation for partial year
 * @param {number} cost - Asset cost
 * @param {number} effectiveLife - Effective life in years
 * @param {Date} purchaseDate - Date asset was purchased
 * @param {Date} endDate - End of financial year
 * @returns {number} Pro-rata depreciation
 */
function calculateProRata(cost, effectiveLife, purchaseDate, endDate) {
  const annualDepreciation = cost / effectiveLife;
  const daysInYear = 365;
  const daysOwned = Math.floor((endDate - purchaseDate) / (1000 * 60 * 60 * 24));
  return (annualDepreciation / daysInYear) * daysOwned;
}

/**
 * Get ATO standard effective life for asset type
 * @param {string} assetType - Type of asset
 * @returns {number} Effective life in years
 */
function getATOEffectiveLife(assetType) {
  const standardLives = {
    'computer': 4,
    'software': 4,
    'furniture': 10,
    'vehicle': 8,
    'building': 40,
    'plant': 15,
    'equipment': 10
  };

  const type = assetType.toLowerCase();
  for (const [key, value] of Object.entries(standardLives)) {
    if (type.includes(key)) {
      return value;
    }
  }

  return 10; // Default to 10 years if unknown
}

module.exports = {
  calculateStraightLine,
  calculateProRata,
  getATOEffectiveLife
};
```

---

## Acceptance Criteria
- [ ] Template renders with dynamic number of assets (0 to 1000+)
- [ ] Straight-line depreciation calculated correctly
- [ ] Annual and monthly depreciation shown
- [ ] Summary statistics accurate
- [ ] Assets grouped by category (when applicable)
- [ ] Professional styling and formatting
- [ ] Draft watermark included
- [ ] Review checklist present
- [ ] Methodology notes included
- [ ] All unit tests pass
- [ ] Handles empty asset list gracefully
- [ ] Purchase dates formatted correctly (Australian format)

---

## Testing Checklist
- [ ] Test with 0 assets
- [ ] Test with 1 asset
- [ ] Test with 100+ assets
- [ ] Test with various effective lives (1-40 years)
- [ ] Test depreciation calculations manually
- [ ] Test category grouping
- [ ] Test date formatting
- [ ] Verify totals accuracy
- [ ] Test PDF generation
- [ ] Test print layout with multi-page

---

## Deliverables
1. Complete Depreciation Schedule template
2. Enhanced data mapper functions
3. Sample test data
4. Unit tests
5. Depreciation calculator utility
6. Documentation for Form Team
7. Sample PDF output

---

## Next Steps
After completion, proceed to:
- **TASK-06:** Profit & Loss Template
- **TASK-07:** PDF Generation Service

