/**
 * Unit tests for Profit & Loss Statement Template
 */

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

  describe('Template Rendering', () => {
    test('renders P&L template successfully', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      expect(html).toBeTruthy();
      expect(html.length).toBeGreaterThan(0);
    });

    test('contains document title', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      expect(html).toContain('Profit & Loss Statement');
    });

    test('contains document subtitle', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      expect(html).toContain('Statement of Financial Performance');
    });
  });

  describe('Income Display', () => {
    test('calculates total income correctly', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      // 450000 + 125000 + 2500 = 577,500
      expect(html).toContain('$577,500.00');
    });

    test('displays sales revenue items', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      expect(html).toContain('Retail Product Sales');
      expect(html).toContain('Online Sales');
      expect(html).toContain('$450,000.00');
      expect(html).toContain('$125,000.00');
    });

    test('displays interest income', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      expect(html).toContain('Interest Income');
      expect(html).toContain('$2,500.00');
    });

    test('groups income by category', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      expect(html).toContain('Sales Revenue');
      expect(html).toContain('Interest Income');
    });

    test('shows total income row', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      expect(html).toContain('TOTAL INCOME');
    });
  });

  describe('COGS & Gross Profit', () => {
    test('shows COGS section when data exists', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      expect(html).toContain('COST OF GOODS SOLD');
      expect(html).toContain('Cost of Inventory Sold');
    });

    test('calculates total COGS correctly', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      expect(html).toContain('$230,000.00');
    });

    test('calculates gross profit correctly', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      // 577500 - 230000 = 347,500
      expect(html).toContain('$347,500.00');
      expect(html).toContain('GROSS PROFIT');
    });

    test('hides COGS section when not applicable', async () => {
      const dataWithoutCOGS = {
        ...sampleData,
        expenses: {
          ...sampleData.expenses,
          cogs: []
        }
      };
      const html = await templateService.renderProfitLoss(dataWithoutCOGS);
      expect(html).not.toContain('COST OF GOODS SOLD');
      expect(html).not.toContain('GROSS PROFIT');
    });
  });

  describe('Expense Display', () => {
    test('groups expenses by category', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      expect(html).toContain('Operating Expenses');
      expect(html).toContain('Administrative Expenses');
      expect(html).toContain('Depreciation');
      expect(html).toContain('Other Expenses');
    });

    test('shows operating expenses with subtotal', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      expect(html).toContain('Retail Store Rent');
      expect(html).toContain('Electricity');
      expect(html).toContain('$48,000.00');
      expect(html).toContain('$6,000.00');
      expect(html).toContain('Operating Expenses Subtotal');
      // Operating subtotal: 48000 + 6000 = 54,000
      expect(html).toContain('$54,000.00');
    });

    test('shows administrative expenses with subtotal', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      expect(html).toContain('Staff Wages & Salaries');
      expect(html).toContain('Accounting Fees');
      expect(html).toContain('$120,000.00');
      expect(html).toContain('$8,000.00');
      expect(html).toContain('Administrative Expenses Subtotal');
      // Administrative subtotal: 120000 + 8000 = 128,000
      expect(html).toContain('$128,000.00');
    });

    test('shows depreciation expense', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      expect(html).toContain('Depreciation Expense');
      expect(html).toContain('$5,000.00');
    });

    test('shows other expenses', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      expect(html).toContain('Digital Marketing & Ads');
      expect(html).toContain('$15,000.00');
    });

    test('calculates total operating expenses correctly', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      // 54000 (operating) + 128000 (admin) + 5000 (depreciation) + 15000 (other) = 202,000
      expect(html).toContain('TOTAL OPERATING EXPENSES');
      expect(html).toContain('$202,000.00');
    });
  });

  describe('Net Profit Calculations', () => {
    test('calculates net profit before tax correctly', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      // Gross profit: 347500 - Operating expenses: 202000 = 145,500
      expect(html).toContain('NET PROFIT BEFORE TAX');
      expect(html).toContain('$145,500.00');
    });

    test('calculates net profit after tax correctly', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      // Since tax expense is 0 in template, net profit after tax = net profit before tax
      expect(html).toContain('NET PROFIT AFTER TAX');
      expect(html).toContain('$145,500.00');
    });

    test('shows positive amount styling for profit', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      expect(html).toContain('positive-amount');
    });
  });

  describe('Financial Ratios', () => {
    test('contains financial ratios section', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      expect(html).toContain('Financial Ratios & Analysis');
    });

    test('shows gross profit margin', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      expect(html).toContain('Gross Profit Margin');
      // 347500 / 577500 = 60.2%
      expect(html).toMatch(/60\.\d%/);
    });

    test('shows net profit margin', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      expect(html).toContain('Net Profit Margin');
      // 145500 / 577500 = 25.2%
      expect(html).toMatch(/25\.\d%/);
    });

    test('shows operating expense ratio', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      expect(html).toContain('Operating Expense Ratio');
      // 202000 / 577500 = 35.0%
      expect(html).toMatch(/35\.\d%/);
    });

    test('includes health indicators', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      expect(html).toContain('Healthy');
      expect(html).toContain('Excellent');
      expect(html).toContain('Well Controlled');
    });
  });

  describe('Conditional Content', () => {
    test('shows profit scenario correctly', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      expect(html).toContain('positive-amount');
      expect(html).not.toContain('Performance Alert');
    });

    test('shows loss scenario with performance alert', async () => {
      const lossData = {
        ...sampleData,
        income: {
          sales: [{ description: 'Sales', amount: 50000, category: 'sales', code: 's1' }],
          services: [],
          interest: [],
          other: [],
          total: 50000
        },
        expenses: {
          ...sampleData.expenses,
          total: 100000
        }
      };
      const html = await templateService.renderProfitLoss(lossData);
      expect(html).toContain('Performance Alert');
      expect(html).toContain('net loss');
      expect(html).toContain('negative-amount');
    });

    test('handles zero income gracefully', async () => {
      const zeroIncomeData = {
        ...sampleData,
        income: {
          sales: [],
          services: [],
          interest: [],
          other: [],
          total: 0
        }
      };
      const html = await templateService.renderProfitLoss(zeroIncomeData);
      expect(html).toBeTruthy();
      expect(html).toContain('No income recorded');
    });

    test('handles zero expenses gracefully', async () => {
      const zeroExpensesData = {
        ...sampleData,
        expenses: {
          cogs: [],
          operating: [],
          administrative: [],
          depreciation: [],
          interest: [],
          other: [],
          total: 0
        }
      };
      const html = await templateService.renderProfitLoss(zeroExpensesData);
      expect(html).toBeTruthy();
      expect(html).toContain('No expenses recorded');
    });
  });

  describe('Client Information', () => {
    test('displays client name', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      expect(html).toContain('Retail Business Pty Ltd');
    });

    test('displays ABN', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      // ABN is formatted by the filter: 45678912345 -> 45 678 912 345
      expect(html).toContain('45 678 912 345');
    });

    test('includes period information', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      expect(html).toContain('FY 2024');
    });
  });

  describe('Document Styling and Features', () => {
    test('includes draft watermark when enabled', async () => {
      const html = await templateService.generateDocument('profitloss', sampleData, true);
      expect(html).toContain('DRAFT');
    });

    test('includes accounting notes', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      expect(html).toContain('Notes and Accounting Policies');
      expect(html).toContain('Accrual Accounting');
      expect(html).toContain('Australian Dollars');
    });

    test('includes metric boxes', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      expect(html).toContain('metric-box');
      expect(html).toContain('Total Revenue');
      expect(html).toContain('Gross Profit');
      expect(html).toContain('Net Profit');
    });

    test('includes percentage bars', async () => {
      const html = await templateService.renderProfitLoss(sampleData);
      expect(html).toContain('percentage-bar');
      expect(html).toContain('percentage-fill');
    });
  });

  describe('Edge Cases', () => {
    test('handles missing clientInfo gracefully', async () => {
      const dataWithoutClient = {
        ...sampleData,
        clientInfo: {}
      };
      const html = await templateService.renderProfitLoss(dataWithoutClient);
      expect(html).toBeTruthy();
    });

    test('handles large numbers correctly', async () => {
      const largeNumberData = {
        ...sampleData,
        income: {
          sales: [{ description: 'Large Sales', amount: 9999999.99, category: 'sales', code: 's1' }],
          services: [],
          interest: [],
          other: [],
          total: 9999999.99
        }
      };
      const html = await templateService.renderProfitLoss(largeNumberData);
      expect(html).toContain('$9,999,999.99');
    });

    test('handles decimal precision correctly', async () => {
      const decimalData = {
        ...sampleData,
        income: {
          sales: [{ description: 'Sales', amount: 1234.56, category: 'sales', code: 's1' }],
          services: [],
          interest: [],
          other: [],
          total: 1234.56
        }
      };
      const html = await templateService.renderProfitLoss(decimalData);
      expect(html).toContain('$1,234.56');
    });
  });
});

