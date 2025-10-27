/**
 * Depreciation Schedule Template Tests
 * Tests for depreciation template rendering and calculations
 */

const templateService = require('../src/services/templateService');
const dataMapper = require('../src/services/dataMapper');
const depreciationCalculator = require('../src/utils/depreciationCalculator');
const fs = require('fs').promises;
const path = require('path');

describe('Depreciation Schedule Template', () => {
  let sampleData;

  beforeAll(async () => {
    const dataPath = path.join(__dirname, '../samples/depreciation-test-data.json');
    const dataContent = await fs.readFile(dataPath, 'utf-8');
    sampleData = JSON.parse(dataContent);
  });

  describe('Template Rendering', () => {
    test('renders depreciation template successfully', async () => {
      const html = await templateService.renderDepreciation(sampleData);
      expect(html).toBeTruthy();
      expect(html).toContain('Depreciation Schedule');
    });

    test('includes document title and subtitle', async () => {
      const html = await templateService.renderDepreciation(sampleData);
      expect(html).toContain('Depreciation Schedule');
      expect(html).toContain('Fixed Asset Depreciation Summary');
    });

    test('displays all assets', async () => {
      const html = await templateService.renderDepreciation(sampleData);
      expect(html).toContain('COMP-001');
      expect(html).toContain('COMP-002');
      expect(html).toContain('FURN-001');
      expect(html).toContain('FURN-002');
      expect(html).toContain('VEH-001');
    });

    test('includes asset descriptions', async () => {
      const html = await templateService.renderDepreciation(sampleData);
      expect(html).toContain('Dell Desktop Computer');
      expect(html).toContain('MacBook Pro Laptop');
      expect(html).toContain('Toyota Camry Company Vehicle');
    });
  });

  describe('Depreciation Calculations', () => {
    test('calculates annual depreciation correctly for computers', async () => {
      const html = await templateService.renderDepreciation(sampleData);
      // COMP-001: 2500 / 4 = 625
      expect(html).toContain('$625.00');
      // COMP-002: 3500 / 4 = 875
      expect(html).toContain('$875.00');
    });

    test('calculates annual depreciation correctly for furniture', async () => {
      const html = await templateService.renderDepreciation(sampleData);
      // FURN-001: 1200 / 10 = 120
      expect(html).toContain('$120.00');
      // FURN-002: 800 / 10 = 80
      expect(html).toContain('$80.00');
    });

    test('calculates annual depreciation correctly for vehicle', async () => {
      const html = await templateService.renderDepreciation(sampleData);
      // VEH-001: 35000 / 8 = 4375
      expect(html).toContain('$4,375.00');
    });

    test('calculates monthly depreciation correctly', async () => {
      const html = await templateService.renderDepreciation(sampleData);
      // COMP-001 monthly: 625 / 12 = 52.08
      expect(html).toContain('$52.08');
    });

    test('shows total asset count', async () => {
      const html = await templateService.renderDepreciation(sampleData);
      expect(html).toMatch(/Total Assets.*5/s);
    });

    test('shows total asset value', async () => {
      const html = await templateService.renderDepreciation(sampleData);
      // Total: 2500 + 3500 + 1200 + 800 + 35000 = 43000
      expect(html).toContain('$43,000.00');
    });

    test('calculates total annual depreciation correctly', async () => {
      const html = await templateService.renderDepreciation(sampleData);
      // Total: 625 + 875 + 120 + 80 + 4375 = 6075
      expect(html).toContain('$6,075.00');
    });
  });

  describe('Date Formatting', () => {
    test('formats purchase dates correctly', async () => {
      const html = await templateService.renderDepreciation(sampleData);
      // Australian date format: DD/MM/YYYY
      expect(html).toContain('15/01/2024');
      expect(html).toContain('20/02/2024');
      expect(html).toContain('01/07/2023');
    });
  });

  describe('Empty and Edge Cases', () => {
    test('handles empty asset list gracefully', async () => {
      const emptyData = {
        ...sampleData,
        assets: []
      };
      const html = await templateService.renderDepreciation(emptyData);
      expect(html).toContain('No Assets Found');
    });

    test('handles single asset', async () => {
      const singleAssetData = {
        ...sampleData,
        assets: [sampleData.assets[0]]
      };
      const html = await templateService.renderDepreciation(singleAssetData);
      expect(html).toBeTruthy();
      expect(html).toContain('COMP-001');
    });

    test('handles assets with zero cost', async () => {
      const zeroData = {
        ...sampleData,
        assets: [{
          code: 'TEST-001',
          description: 'Zero Cost Asset',
          cost: 0,
          purchase_date: '2024-01-01',
          effective_life: 5,
          category: 'Test'
        }]
      };
      const html = await templateService.renderDepreciation(zeroData);
      expect(html).toBeTruthy();
      expect(html).toContain('$0.00');
    });
  });

  describe('Category Grouping', () => {
    test('groups assets by category', async () => {
      // Need to add categories to the data structure for this test
      const dataWithCategories = {
        ...sampleData,
        categories: dataMapper.groupAssetsByCategory(sampleData.assets)
      };
      const html = await templateService.renderDepreciation(dataWithCategories);
      expect(html).toContain('Computer Equipment');
      expect(html).toContain('Office Furniture');
      expect(html).toContain('Motor Vehicles');
    });

    test('shows assets by category section', async () => {
      // Need to add categories to the data structure for this test
      const dataWithCategories = {
        ...sampleData,
        categories: dataMapper.groupAssetsByCategory(sampleData.assets)
      };
      const html = await templateService.renderDepreciation(dataWithCategories);
      expect(html).toContain('Assets by Category');
    });
  });

  describe('Informational Content', () => {
    test('includes methodology notes', async () => {
      const html = await templateService.renderDepreciation(sampleData);
      expect(html).toContain('Straight-Line Depreciation');
      expect(html).toContain('Annual Depreciation = Asset Cost ÷ Effective Life');
    });

    test('includes tax deduction summary', async () => {
      const html = await templateService.renderDepreciation(sampleData);
      expect(html).toContain('Tax Deduction Summary');
    });

    test('includes review checklist', async () => {
      const html = await templateService.renderDepreciation(sampleData);
      expect(html).toContain('Review Checklist');
      expect(html).toContain('All assets have been included');
    });

    test('includes client information', async () => {
      const html = await templateService.renderDepreciation(sampleData);
      expect(html).toContain('Tech Solutions Pty Ltd');
      expect(html).toContain('98 765 432 109'); // Formatted ABN
    });
  });

  describe('Summary Statistics', () => {
    test('displays summary statistics box', async () => {
      const html = await templateService.renderDepreciation(sampleData);
      expect(html).toContain('Summary Statistics');
    });

    test('shows average effective life', async () => {
      const html = await templateService.renderDepreciation(sampleData);
      // Average: (4 + 4 + 10 + 10 + 8) / 5 = 7.2
      expect(html).toMatch(/Average Effective Life.*7\.2 years/s);
    });
  });

  describe('Watermark', () => {
    test('includes draft watermark when requested', async () => {
      const html = await templateService.generateDocument('depreciation', sampleData, true);
      expect(html).toContain('DRAFT');
    });

    test('excludes watermark when not requested', async () => {
      const html = await templateService.generateDocument('depreciation', sampleData, false);
      expect(html).not.toContain('watermark');
    });
  });
});

describe('Depreciation Calculator Utility', () => {
  describe('Straight-Line Depreciation', () => {
    test('calculates annual depreciation correctly', () => {
      const result = depreciationCalculator.calculateStraightLine(12000, 4, 12);
      expect(result).toBe(3000);
    });

    test('calculates monthly depreciation correctly', () => {
      const result = depreciationCalculator.calculateStraightLine(12000, 4, 1);
      expect(result).toBe(250);
    });

    test('calculates 6-month depreciation correctly', () => {
      const result = depreciationCalculator.calculateStraightLine(12000, 4, 6);
      expect(result).toBe(1500);
    });

    test('handles zero cost', () => {
      const result = depreciationCalculator.calculateStraightLine(0, 5);
      expect(result).toBe(0);
    });

    test('throws error for invalid effective life', () => {
      expect(() => {
        depreciationCalculator.calculateStraightLine(1000, 0);
      }).toThrow('Effective life must be greater than 0');
    });
  });

  describe('Pro-Rata Depreciation', () => {
    test('calculates pro-rata for partial year correctly', () => {
      const purchaseDate = new Date('2024-01-01');
      const endDate = new Date('2024-06-30'); // 181 days
      const result = depreciationCalculator.calculateProRata(10000, 5, purchaseDate, endDate);
      // Annual: 10000 / 5 = 2000
      // Daily: 2000 / 365 = 5.479...
      // 181 days: 5.479 * 181 = 991.78...
      expect(result).toBeCloseTo(991.78, 1);
    });

    test('returns 0 for future purchase date', () => {
      const purchaseDate = new Date('2025-01-01');
      const endDate = new Date('2024-12-31');
      const result = depreciationCalculator.calculateProRata(10000, 5, purchaseDate, endDate);
      expect(result).toBe(0);
    });
  });

  describe('ATO Effective Life', () => {
    test('returns correct life for computer', () => {
      expect(depreciationCalculator.getATOEffectiveLife('computer')).toBe(4);
    });

    test('returns correct life for furniture', () => {
      expect(depreciationCalculator.getATOEffectiveLife('furniture')).toBe(10);
    });

    test('returns correct life for vehicle', () => {
      expect(depreciationCalculator.getATOEffectiveLife('vehicle')).toBe(8);
    });

    test('returns correct life for motor vehicle', () => {
      expect(depreciationCalculator.getATOEffectiveLife('motor vehicle')).toBe(8);
    });

    test('returns default for unknown type', () => {
      expect(depreciationCalculator.getATOEffectiveLife('unknown')).toBe(10);
    });

    test('handles partial match', () => {
      expect(depreciationCalculator.getATOEffectiveLife('office computer')).toBe(4);
    });
  });

  describe('Total Depreciation', () => {
    test('calculates total for multiple assets', () => {
      const assets = [
        { cost: 2500, effective_life: 4 },
        { cost: 3500, effective_life: 4 },
        { cost: 1200, effective_life: 10 }
      ];
      const result = depreciationCalculator.calculateTotalDepreciation(assets);
      // 2500/4 + 3500/4 + 1200/10 = 625 + 875 + 120 = 1620
      expect(result.totalAnnualDepreciation).toBe(1620);
      expect(result.totalCost).toBe(7200);
      expect(result.assetCount).toBe(3);
    });

    test('handles empty asset array', () => {
      const result = depreciationCalculator.calculateTotalDepreciation([]);
      expect(result.totalCost).toBe(0);
      expect(result.totalAnnualDepreciation).toBe(0);
      expect(result.assetCount).toBe(0);
    });
  });

  describe('Written Down Value', () => {
    test('calculates written down value correctly', () => {
      const wdv = depreciationCalculator.calculateWrittenDownValue(10000, 3000);
      expect(wdv).toBe(7000);
    });

    test('returns 0 when accumulated exceeds cost', () => {
      const wdv = depreciationCalculator.calculateWrittenDownValue(10000, 12000);
      expect(wdv).toBe(0);
    });

    test('handles zero accumulated depreciation', () => {
      const wdv = depreciationCalculator.calculateWrittenDownValue(10000, 0);
      expect(wdv).toBe(10000);
    });
  });

  describe('Input Validation', () => {
    test('validates correct inputs', () => {
      const result = depreciationCalculator.validateInputs(10000, 5);
      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    test('flags zero cost as error', () => {
      const result = depreciationCalculator.validateInputs(0, 5);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Cost must be greater than 0');
    });

    test('flags zero effective life as error', () => {
      const result = depreciationCalculator.validateInputs(10000, 0);
      expect(result.isValid).toBe(false);
      expect(result.errors).toContain('Effective life must be greater than 0');
    });

    test('warns about high cost', () => {
      const result = depreciationCalculator.validateInputs(2000000, 5);
      expect(result.warnings).toContain('Asset cost exceeds $1M - confirm this is correct');
    });

    test('warns about long effective life', () => {
      const result = depreciationCalculator.validateInputs(10000, 50);
      expect(result.warnings).toContain('Effective life exceeds 40 years - confirm this is correct');
    });
  });
});

describe('Data Mapper - Depreciation', () => {
  test('extracts assets correctly', () => {
    const hierarchicalData = {
      assets: {
        fixed_asset: {
          'COMP-001': {
            description: 'Computer',
            amount: 2500,
            other_data: {
              purchase_date: '2024-01-15',
              effective_life: 4
            }
          }
        }
      },
      client_info: {
        identity: {
          abn: '12345678901',
          name: 'Test Company'
        }
      }
    };

    const result = dataMapper.mapToDepreciation(hierarchicalData);
    
    expect(result.assets).toHaveLength(1);
    expect(result.assets[0].code).toBe('COMP-001');
    expect(result.assets[0].cost).toBe(2500);
    expect(result.assets[0].effective_life).toBe(4);
  });

  test('groups assets by category', () => {
    const assets = [
      { code: 'C1', category: 'Computer', cost: 1000, effective_life: 4 },
      { code: 'C2', category: 'Computer', cost: 1500, effective_life: 4 },
      { code: 'F1', category: 'Furniture', cost: 800, effective_life: 10 }
    ];

    const categories = dataMapper.groupAssetsByCategory(assets);
    
    expect(categories).toHaveLength(2);
    expect(categories[0].name).toBe('Computer');
    expect(categories[0].assets).toHaveLength(2);
    expect(categories[1].name).toBe('Furniture');
    expect(categories[1].assets).toHaveLength(1);
  });

  test('calculates depreciation totals', () => {
    const assets = [
      { cost: 2500, effective_life: 4, annualDepreciation: 625 },
      { cost: 3500, effective_life: 4, annualDepreciation: 875 }
    ];

    const totals = dataMapper.calculateDepreciationTotals(assets);
    
    expect(totals.totalCost).toBe(6000);
    expect(totals.totalAnnualDepreciation).toBe(1500);
    expect(totals.totalAssets).toBe(2);
  });
});

