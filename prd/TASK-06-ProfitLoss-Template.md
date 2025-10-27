# TASK-06: Profit & Loss Statement Template Implementation

## Task Overview
Create the Profit & Loss (P&L) Statement Liquid template that generates comprehensive financial performance reports with income categorization, expense breakdown, and net profit calculations.

## Priority: MEDIUM
**Estimated Duration:** 2-3 days  
**Dependencies:** TASK-02 (CSV Parser), TASK-03 (Template Engine)  
**Assigned To:** Forms Development Team

---

## Objectives
- Create professional P&L statement template
- Categorize income by type (sales, interest, other)
- Break down expenses by category
- Calculate gross profit and net profit
- Support comparative periods (year-over-year)
- Generate financial ratios and KPIs
- Provide visual percentage indicators

---

## Requirements Mapping
- **FR-DG-003:** Generate detailed Profit & Loss statements
- **FR-DG-004:** Include professional branding and styling
- **FR-DG-005:** Include "DRAFT" watermark
- **FR-TS-002:** Support complex mathematical calculations
- **FR-TS-004:** Support dynamic content based on data volume

---

## P&L Background

### Standard P&L Structure

```
INCOME
├── Revenue from Sales
├── Other Income
├── Interest Income
└── TOTAL INCOME

COST OF GOODS SOLD (COGS)
├── Direct Materials
├── Direct Labor
└── GROSS PROFIT (Income - COGS)

OPERATING EXPENSES
├── Administrative Expenses
├── Marketing & Advertising
├── Rent & Utilities
├── Salaries & Wages
├── Professional Fees
├── Depreciation
└── Other Expenses

NET PROFIT BEFORE TAX (Gross Profit - Operating Expenses)
Tax Expense
NET PROFIT AFTER TAX
```

### Key Metrics
- **Gross Profit Margin** = (Gross Profit ÷ Revenue) × 100%
- **Net Profit Margin** = (Net Profit ÷ Revenue) × 100%
- **Operating Expense Ratio** = (Operating Expenses ÷ Revenue) × 100%

---

## Detailed Tasks

### 1. Create Profit & Loss Template

Create `src/templates/profitloss.liquid`:

```liquid
{% layout "_base.liquid" %}

{% assign document_title = "Profit & Loss Statement" %}
{% assign document_subtitle = "Statement of Financial Performance" %}

{% block additional_styles %}
<style>
  .pl-table {
    width: 100%;
    border-collapse: collapse;
  }

  .pl-table td {
    padding: 8px 10px;
    border-bottom: 1px solid #e0e0e0;
  }

  .section-header {
    background-color: #003366;
    color: white;
    font-weight: bold;
    font-size: 12pt;
    padding: 10px;
  }

  .category-header {
    background-color: #e6f2ff;
    font-weight: bold;
    color: #003366;
    padding-left: 20px;
  }

  .line-item {
    padding-left: 40px;
    font-size: 10pt;
  }

  .subtotal-row {
    background-color: #f5f5f5;
    font-weight: bold;
    border-top: 1px solid #003366;
  }

  .total-row {
    background-color: #d9e6f2;
    font-weight: bold;
    font-size: 12pt;
    border-top: 2px solid #003366;
    border-bottom: 2px solid #003366;
  }

  .grand-total {
    background-color: #003366;
    color: white;
    font-weight: bold;
    font-size: 13pt;
    border-top: 3px solid #003366;
  }

  .amount-col {
    text-align: right;
    width: 150px;
    font-family: 'Courier New', monospace;
  }

  .description-col {
    width: auto;
  }

  .positive-amount {
    color: #006400;
  }

  .negative-amount {
    color: #c00;
  }

  .metric-box {
    background-color: white;
    border: 1px solid #ddd;
    padding: 15px;
    margin: 10px 0;
    border-left: 4px solid #003366;
  }

  .metric-label {
    font-size: 10pt;
    color: #666;
  }

  .metric-value {
    font-size: 18pt;
    font-weight: bold;
    color: #003366;
    margin-top: 5px;
  }

  .metrics-grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 15px;
    margin: 20px 0;
  }

  .percentage-bar {
    background-color: #e0e0e0;
    height: 8px;
    border-radius: 4px;
    margin-top: 5px;
    overflow: hidden;
  }

  .percentage-fill {
    background-color: #003366;
    height: 100%;
    transition: width 0.3s ease;
  }
</style>
{% endblock %}

{% block content %}

<!-- Calculate Totals -->
{% assign total_income = income | sum: "amount" %}
{% assign total_cogs = cogs | sum: "amount" %}
{% assign gross_profit = total_income | minus: total_cogs %}
{% assign total_expenses = expenses | sum: "amount" %}
{% assign net_profit_before_tax = gross_profit | minus: total_expenses %}
{% assign tax_expense = tax.amount | default_value: 0 %}
{% assign net_profit_after_tax = net_profit_before_tax | minus: tax_expense %}

<!-- Calculate Margins -->
{% assign gross_margin = 0 %}
{% assign net_margin = 0 %}
{% assign expense_ratio = 0 %}

{% if total_income > 0 %}
  {% assign gross_margin = gross_profit | safe_divide: total_income %}
  {% assign net_margin = net_profit_after_tax | safe_divide: total_income %}
  {% assign expense_ratio = total_expenses | safe_divide: total_income %}
{% endif %}

<!-- Key Metrics -->
<div class="metrics-grid">
  <div class="metric-box">
    <div class="metric-label">Total Revenue</div>
    <div class="metric-value positive-amount">{{ total_income | currency }}</div>
  </div>
  <div class="metric-box">
    <div class="metric-label">Gross Profit</div>
    <div class="metric-value {% if gross_profit >= 0 %}positive-amount{% else %}negative-amount{% endif %}">
      {{ gross_profit | currency }}
    </div>
    <div class="percentage-bar">
      <div class="percentage-fill" style="width: {{ gross_margin | percent }};"></div>
    </div>
    <small>{{ gross_margin | percent: 1 }} margin</small>
  </div>
  <div class="metric-box">
    <div class="metric-label">Net Profit</div>
    <div class="metric-value {% if net_profit_after_tax >= 0 %}positive-amount{% else %}negative-amount{% endif %}">
      {{ net_profit_after_tax | currency }}
    </div>
    <div class="percentage-bar">
      <div class="percentage-fill" style="width: {{ net_margin | percent }};"></div>
    </div>
    <small>{{ net_margin | percent: 1 }} margin</small>
  </div>
</div>

<!-- Main P&L Table -->
<table class="pl-table">
  <!-- INCOME SECTION -->
  <tr class="section-header">
    <td colspan="2">INCOME</td>
  </tr>

  {% if income.size > 0 %}
    {% assign income_by_category = income | group_by: "category" %}
    
    {% for category_group in income_by_category %}
      <tr class="category-header">
        <td colspan="2">{{ category_group.name | capitalize }}</td>
      </tr>
      
      {% for item in category_group.items %}
        <tr>
          <td class="description-col line-item">{{ item.description }}</td>
          <td class="amount-col">{{ item.amount | currency }}</td>
        </tr>
      {% endfor %}
    {% endfor %}
  {% else %}
    <tr>
      <td class="line-item" colspan="2"><em>No income recorded</em></td>
    </tr>
  {% endif %}

  <tr class="total-row">
    <td class="description-col">TOTAL INCOME</td>
    <td class="amount-col">{{ total_income | currency }}</td>
  </tr>

  <!-- COST OF GOODS SOLD -->
  {% if cogs.size > 0 %}
    <tr class="section-header">
      <td colspan="2">COST OF GOODS SOLD</td>
    </tr>

    {% for item in cogs %}
      <tr>
        <td class="description-col line-item">{{ item.description }}</td>
        <td class="amount-col">{{ item.amount | currency }}</td>
      </tr>
    {% endfor %}

    <tr class="subtotal-row">
      <td class="description-col">TOTAL COST OF GOODS SOLD</td>
      <td class="amount-col">{{ total_cogs | currency }}</td>
    </tr>

    <tr class="total-row">
      <td class="description-col">GROSS PROFIT</td>
      <td class="amount-col {% if gross_profit >= 0 %}positive-amount{% else %}negative-amount{% endif %}">
        {{ gross_profit | currency }}
      </td>
    </tr>
  {% endif %}

  <!-- OPERATING EXPENSES -->
  <tr class="section-header">
    <td colspan="2">OPERATING EXPENSES</td>
  </tr>

  {% if expenses.size > 0 %}
    {% assign expenses_by_category = expenses | group_by: "category" %}
    
    {% for category_group in expenses_by_category %}
      <tr class="category-header">
        <td colspan="2">{{ category_group.name | capitalize }}</td>
      </tr>
      
      {% assign category_total = 0 %}
      {% for item in category_group.items %}
        <tr>
          <td class="description-col line-item">{{ item.description }}</td>
          <td class="amount-col">{{ item.amount | currency }}</td>
        </tr>
        {% assign category_total = category_total | plus: item.amount %}
      {% endfor %}
      
      <tr class="subtotal-row">
        <td class="description-col" style="padding-left: 30px;">
          {{ category_group.name | capitalize }} Subtotal
        </td>
        <td class="amount-col">{{ category_total | currency }}</td>
      </tr>
    {% endfor %}
  {% else %}
    <tr>
      <td class="line-item" colspan="2"><em>No expenses recorded</em></td>
    </tr>
  {% endif %}

  <tr class="total-row">
    <td class="description-col">TOTAL OPERATING EXPENSES</td>
    <td class="amount-col">{{ total_expenses | currency }}</td>
  </tr>

  <!-- NET PROFIT BEFORE TAX -->
  <tr class="total-row">
    <td class="description-col">NET PROFIT BEFORE TAX</td>
    <td class="amount-col {% if net_profit_before_tax >= 0 %}positive-amount{% else %}negative-amount{% endif %}">
      {{ net_profit_before_tax | currency }}
    </td>
  </tr>

  <!-- TAX -->
  {% if tax_expense > 0 %}
    <tr>
      <td class="description-col line-item">Income Tax Expense</td>
      <td class="amount-col">{{ tax_expense | currency }}</td>
    </tr>
  {% endif %}

  <!-- NET PROFIT AFTER TAX -->
  <tr class="grand-total">
    <td class="description-col">NET PROFIT AFTER TAX</td>
    <td class="amount-col">{{ net_profit_after_tax | currency }}</td>
  </tr>
</table>

<!-- Financial Ratios -->
<div style="margin-top: 40px;">
  <h3>Financial Ratios & Analysis</h3>
  
  <table style="width: 100%; margin-top: 15px;">
    <tr style="background-color: #f5f5f5;">
      <td style="padding: 10px; font-weight: bold; border: 1px solid #ddd;">Ratio</td>
      <td style="padding: 10px; font-weight: bold; border: 1px solid #ddd; text-align: right;">Value</td>
      <td style="padding: 10px; font-weight: bold; border: 1px solid #ddd;">Interpretation</td>
    </tr>
    
    <tr>
      <td style="padding: 8px; border: 1px solid #ddd;">Gross Profit Margin</td>
      <td style="padding: 8px; border: 1px solid #ddd; text-align: right; font-family: monospace;">
        {{ gross_margin | percent: 1 }}
      </td>
      <td style="padding: 8px; border: 1px solid #ddd; font-size: 10pt;">
        {% if gross_margin >= 0.4 %}
          <span style="color: #0a0;">● Healthy</span>
        {% elsif gross_margin >= 0.2 %}
          <span style="color: #fa0;">● Moderate</span>
        {% else %}
          <span style="color: #c00;">● Needs Attention</span>
        {% endif %}
      </td>
    </tr>
    
    <tr>
      <td style="padding: 8px; border: 1px solid #ddd;">Net Profit Margin</td>
      <td style="padding: 8px; border: 1px solid #ddd; text-align: right; font-family: monospace;">
        {{ net_margin | percent: 1 }}
      </td>
      <td style="padding: 8px; border: 1px solid #ddd; font-size: 10pt;">
        {% if net_margin >= 0.15 %}
          <span style="color: #0a0;">● Excellent</span>
        {% elsif net_margin >= 0.05 %}
          <span style="color: #fa0;">● Average</span>
        {% else %}
          <span style="color: #c00;">● Below Average</span>
        {% endif %}
      </td>
    </tr>
    
    <tr>
      <td style="padding: 8px; border: 1px solid #ddd;">Operating Expense Ratio</td>
      <td style="padding: 8px; border: 1px solid #ddd; text-align: right; font-family: monospace;">
        {{ expense_ratio | percent: 1 }}
      </td>
      <td style="padding: 8px; border: 1px solid #ddd; font-size: 10pt;">
        {% if expense_ratio <= 0.5 %}
          <span style="color: #0a0;">● Well Controlled</span>
        {% elsif expense_ratio <= 0.7 %}
          <span style="color: #fa0;">● Acceptable</span>
        {% else %}
          <span style="color: #c00;">● High - Review Needed</span>
        {% endif %}
      </td>
    </tr>
  </table>
</div>

<!-- Notes and Assumptions -->
<div style="background-color: #f9f9f9; padding: 15px; margin-top: 30px; border-left: 3px solid #003366;">
  <h4 style="margin-bottom: 10px;">Notes and Accounting Policies</h4>
  <p style="margin-bottom: 5px; font-size: 10pt;">
    <strong>Accounting Basis:</strong> Accrual Accounting
  </p>
  <p style="margin-bottom: 5px; font-size: 10pt;">
    <strong>Currency:</strong> Australian Dollars (AUD)
  </p>
  <p style="margin-bottom: 5px; font-size: 10pt;">
    <strong>Period:</strong> {{ clientInfo.period }}
  </p>
  <p style="margin-top: 10px; font-size: 9pt; color: #666;">
    <em>This statement has been prepared in accordance with generally accepted accounting principles. 
    All figures should be reviewed and verified before use in official reporting.</em>
  </p>
</div>

<!-- Recommendations -->
{% if net_profit_after_tax < 0 %}
<div style="background-color: #fff3cd; padding: 15px; margin-top: 20px; border: 1px solid #ffc107;">
  <h4 style="margin-bottom: 10px;">⚠ Performance Alert</h4>
  <p>This period shows a net loss of <strong>{{ net_profit_after_tax | abs | currency }}</strong>. 
  Consider the following actions:</p>
  <ul style="margin-top: 10px;">
    <li>Review and reduce operating expenses where possible</li>
    <li>Analyze revenue streams and identify growth opportunities</li>
    <li>Evaluate pricing strategy and cost structure</li>
    <li>Consult with financial advisor for recovery plan</li>
  </ul>
</div>
{% endif %}

{% endblock %}
```

### 2. Enhanced Data Mapper for P&L

Update `src/services/dataMapper.js`:

```javascript
/**
 * Map CSV data to P&L template
 * @param {Object} hierarchicalData - Parsed CSV data
 * @returns {Object} P&L-specific data structure
 */
mapToProfitLoss(hierarchicalData) {
  return {
    clientInfo: this.extractClientInfo(hierarchicalData),
    income: this.extractIncome(hierarchicalData),
    cogs: this.extractCOGS(hierarchicalData),
    expenses: this.extractExpenses(hierarchicalData),
    tax: this.extractTax(hierarchicalData),
    period: this.extractPeriod(hierarchicalData)
  };
}

/**
 * Extract income items
 * @param {Object} data - Hierarchical CSV data
 * @returns {Array} Income items
 */
extractIncome(data) {
  const income = [];

  if (data.income) {
    for (const category in data.income) {
      for (const code in data.income[category]) {
        const item = data.income[category][code];
        income.push({
          category: category,
          code: code,
          description: item.description || 'Income',
          amount: parseFloat(item.amount || 0)
        });
      }
    }
  }

  return income;
}

/**
 * Extract cost of goods sold
 * @param {Object} data - Hierarchical CSV data
 * @returns {Array} COGS items
 */
extractCOGS(data) {
  const cogs = [];

  if (data.cogs) {
    for (const category in data.cogs) {
      for (const code in data.cogs[category]) {
        const item = data.cogs[category][code];
        cogs.push({
          category: category,
          code: code,
          description: item.description || 'Cost',
          amount: parseFloat(item.amount || 0)
        });
      }
    }
  }

  return cogs;
}

/**
 * Extract expense items
 * @param {Object} data - Hierarchical CSV data
 * @returns {Array} Expense items
 */
extractExpenses(data) {
  const expenses = [];

  if (data.expenses) {
    for (const category in data.expenses) {
      // Skip 'purchases' as those are handled in BAS
      if (category === 'purchases') continue;

      for (const code in data.expenses[category]) {
        const item = data.expenses[category][code];
        expenses.push({
          category: category,
          code: code,
          description: item.description || 'Expense',
          amount: parseFloat(item.amount || 0)
        });
      }
    }
  }

  return expenses;
}

/**
 * Extract tax information
 * @param {Object} data - Hierarchical CSV data
 * @returns {Object} Tax data
 */
extractTax(data) {
  if (data.tax && data.tax.income_tax) {
    return {
      amount: parseFloat(data.tax.income_tax.amount || 0),
      description: data.tax.income_tax.description || 'Income Tax'
    };
  }
  return { amount: 0 };
}
```

### 3. Sample Test Data

Create `samples/profitloss-test-data.json`:

```json
{
  "clientInfo": {
    "name": "Retail Business Pty Ltd",
    "abn": "45678912345",
    "period": "FY 2024 (1 July 2023 - 30 June 2024)"
  },
  "income": [
    {
      "category": "sales",
      "code": "retail_sales",
      "description": "Retail Product Sales",
      "amount": 450000.00
    },
    {
      "category": "sales",
      "code": "online_sales",
      "description": "Online Sales",
      "amount": 125000.00
    },
    {
      "category": "other",
      "code": "interest",
      "description": "Interest Income",
      "amount": 2500.00
    }
  ],
  "cogs": [
    {
      "category": "materials",
      "code": "inventory",
      "description": "Cost of Inventory Sold",
      "amount": 230000.00
    }
  ],
  "expenses": [
    {
      "category": "salaries",
      "code": "wages",
      "description": "Staff Wages & Salaries",
      "amount": 120000.00
    },
    {
      "category": "rent",
      "code": "lease",
      "description": "Retail Store Rent",
      "amount": 48000.00
    },
    {
      "category": "utilities",
      "code": "power",
      "description": "Electricity",
      "amount": 6000.00
    },
    {
      "category": "marketing",
      "code": "advertising",
      "description": "Digital Marketing & Ads",
      "amount": 15000.00
    },
    {
      "category": "professional",
      "code": "accounting",
      "description": "Accounting Fees",
      "amount": 8000.00
    },
    {
      "category": "depreciation",
      "code": "assets",
      "description": "Depreciation Expense",
      "amount": 5000.00
    }
  ],
  "tax": {
    "amount": 18500.00,
    "description": "Income Tax Expense"
  }
}
```

Expected Calculations:
- **Total Income:** $577,500
- **Total COGS:** $230,000
- **Gross Profit:** $347,500 (60.2% margin)
- **Total Expenses:** $202,000
- **Net Profit Before Tax:** $145,500
- **Tax:** $18,500
- **Net Profit After Tax:** $127,000 (22% net margin)

### 4. Unit Tests

Create `tests/profitlossTemplate.test.js`:

```javascript
const templateService = require('../src/services/templateService');
const fs = require('fs').promises;
const path = require('path');

describe('Profit & Loss Template', () => {
  let sampleData;

  beforeAll(async () => {
    const dataPath = path.join(__dirname, '../samples/profitloss-test-data.json');
    const dataContent = await fs.readFile(dataPath, 'utf-8');
    sampleData = JSON.parse(dataContent);
  });

  test('renders P&L template successfully', async () => {
    const html = await templateService.renderProfitLoss(sampleData);
    expect(html).toBeTruthy();
    expect(html).toContain('Profit & Loss Statement');
  });

  test('calculates total income correctly', async () => {
    const html = await templateService.renderProfitLoss(sampleData);
    // 450000 + 125000 + 2500 = 577,500
    expect(html).toContain('$577,500.00');
  });

  test('calculates gross profit correctly', async () => {
    const html = await templateService.renderProfitLoss(sampleData);
    // 577500 - 230000 = 347,500
    expect(html).toContain('$347,500.00');
  });

  test('calculates total expenses correctly', async () => {
    const html = await templateService.renderProfitLoss(sampleData);
    // Sum of all expenses = 202,000
    expect(html).toContain('$202,000.00');
  });

  test('calculates net profit before tax correctly', async () => {
    const html = await templateService.renderProfitLoss(sampleData);
    // 347500 - 202000 = 145,500
    expect(html).toContain('$145,500.00');
  });

  test('calculates net profit after tax correctly', async () => {
    const html = await templateService.renderProfitLoss(sampleData);
    // 145500 - 18500 = 127,000
    expect(html).toContain('$127,000.00');
  });

  test('shows gross profit margin', async () => {
    const html = await templateService.renderProfitLoss(sampleData);
    // 347500 / 577500 = 60.2%
    expect(html).toMatch(/60\.2%/);
  });

  test('shows net profit margin', async () => {
    const html = await templateService.renderProfitLoss(sampleData);
    // 127000 / 577500 = 22%
    expect(html).toMatch(/22\./);
  });

  test('groups income by category', async () => {
    const html = await templateService.renderProfitLoss(sampleData);
    expect(html).toContain('Sales');
    expect(html).toContain('Other');
  });

  test('groups expenses by category', async () => {
    const html = await templateService.renderProfitLoss(sampleData);
    expect(html).toContain('Salaries');
    expect(html).toContain('Marketing');
  });

  test('includes financial ratios', async () => {
    const html = await templateService.renderProfitLoss(sampleData);
    expect(html).toContain('Financial Ratios');
  });

  test('handles loss scenario', async () => {
    const lossData = {
      ...sampleData,
      income: [{ category: 'sales', code: 's1', description: 'Sales', amount: 50000 }],
      expenses: [{ category: 'expenses', code: 'e1', description: 'Expenses', amount: 100000 }]
    };
    const html = await templateService.renderProfitLoss(lossData);
    expect(html).toContain('Performance Alert');
  });

  test('includes client information', async () => {
    const html = await templateService.renderProfitLoss(sampleData);
    expect(html).toContain('Retail Business Pty Ltd');
  });
});
```

---

## Acceptance Criteria
- [ ] Template renders with complete P&L structure
- [ ] Income categorization working
- [ ] COGS section optional (shows only if data exists)
- [ ] Expense categorization with subtotals
- [ ] Gross profit calculation accurate
- [ ] Net profit calculation accurate
- [ ] Financial ratios calculated correctly
- [ ] Visual indicators for margins
- [ ] Professional styling
- [ ] Draft watermark included
- [ ] Loss scenario handled with recommendations
- [ ] All unit tests pass

---

## Testing Checklist
- [ ] Test with profit scenario
- [ ] Test with loss scenario
- [ ] Test without COGS (service business)
- [ ] Test with many expense categories
- [ ] Test with zero income
- [ ] Verify all calculations manually
- [ ] Test margin calculations
- [ ] Test PDF generation
- [ ] Test multi-page layout

---

## Deliverables
1. Complete P&L Liquid template
2. Enhanced data mapper functions
3. Sample test data (profit and loss scenarios)
4. Unit tests
5. Financial ratio calculations
6. Documentation
7. Sample PDF outputs

---

## Next Steps
After completion, proceed to:
- **TASK-07:** PDF Generation Service
- **TASK-08:** Web Interface Development

