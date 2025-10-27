/**
 * Unit Tests for CSV Parser Service
 * Tests parsing, validation, and data transformation
 */

const csvParser = require('../src/services/csvParser');
const dataMapper = require('../src/services/dataMapper');
const { CSVParseError, DataValidationError } = require('../src/utils/errors');

describe('CSV Parser Service', () => {
  describe('parseCSV()', () => {
    test('should parse valid CSV successfully', () => {
      const sampleCSV = Buffer.from(
        'section,category,code,description,amount,period\n' +
        'client_info,identity,abn,12345678901,,2024-Q1\n' +
        'income,sales,g1,Total Sales,100000.00,2024-Q1'
      );

      const result = csvParser.parseCSV(sampleCSV);
      
      expect(result).toHaveProperty('client_info');
      expect(result.client_info.identity.abn).toHaveProperty('description', '12345678901');
      expect(result.income.sales.g1).toHaveProperty('amount', 100000);
    });

    test('should reject empty CSV', () => {
      const emptyCSV = Buffer.from('');
      
      expect(() => {
        csvParser.parseCSV(emptyCSV);
      }).toThrow(DataValidationError);
    });

    test('should reject CSV with missing required columns', () => {
      const invalidCSV = Buffer.from('invalid,csv\ndata,here');
      
      expect(() => {
        csvParser.parseCSV(invalidCSV);
      }).toThrow(DataValidationError);
    });

    test('should handle CSV with headers only', () => {
      const headersOnlyCSV = Buffer.from(
        'section,category,code,description,amount,period\n'
      );
      
      expect(() => {
        csvParser.parseCSV(headersOnlyCSV);
      }).toThrow(DataValidationError);
    });
  });

  describe('parseAmount()', () => {
    test('should parse plain number', () => {
      expect(csvParser.parseAmount('100.50')).toBe(100.50);
    });

    test('should parse amount with dollar sign', () => {
      expect(csvParser.parseAmount('$1,234.56')).toBe(1234.56);
    });

    test('should parse amount with commas', () => {
      expect(csvParser.parseAmount('1,234,567.89')).toBe(1234567.89);
    });

    test('should parse negative amount with parentheses', () => {
      expect(csvParser.parseAmount('(500.00)')).toBe(-500.00);
    });

    test('should parse negative amount with minus sign', () => {
      expect(csvParser.parseAmount('-500.00')).toBe(-500.00);
    });

    test('should return 0 for empty string', () => {
      expect(csvParser.parseAmount('')).toBe(0);
    });

    test('should return 0 for null', () => {
      expect(csvParser.parseAmount(null)).toBe(0);
    });

    test('should return 0 for undefined', () => {
      expect(csvParser.parseAmount(undefined)).toBe(0);
    });

    test('should handle amount with AUD currency code', () => {
      expect(csvParser.parseAmount('AUD 1,000.00')).toBe(1000.00);
    });

    test('should return number as-is if already a number', () => {
      expect(csvParser.parseAmount(123.45)).toBe(123.45);
    });
  });

  describe('parseJSONField()', () => {
    test('should parse valid JSON string', () => {
      const jsonString = '{"key": "value", "number": 42}';
      const result = csvParser.parseJSONField(jsonString);
      
      expect(result).toEqual({ key: 'value', number: 42 });
    });

    test('should return null for empty string', () => {
      expect(csvParser.parseJSONField('')).toBeNull();
    });

    test('should return null for null', () => {
      expect(csvParser.parseJSONField(null)).toBeNull();
    });

    test('should return null for malformed JSON', () => {
      const malformedJSON = '{invalid json}';
      expect(csvParser.parseJSONField(malformedJSON)).toBeNull();
    });

    test('should parse JSON with nested objects', () => {
      const jsonString = '{"data": {"nested": "value"}}';
      const result = csvParser.parseJSONField(jsonString);
      
      expect(result.data.nested).toBe('value');
    });
  });

  describe('transformToHierarchy()', () => {
    test('should transform flat records to hierarchical structure', () => {
      const records = [
        { section: 'client_info', category: 'identity', code: 'abn', description: '12345678901', amount: '', period: '' },
        { section: 'income', category: 'sales', code: 'g1', description: 'Sales', amount: '1000', period: '2024-Q1' }
      ];

      const result = csvParser.transformToHierarchy(records);

      expect(result).toHaveProperty('client_info');
      expect(result.client_info).toHaveProperty('identity');
      expect(result.client_info.identity.abn).toHaveProperty('description', '12345678901');
      expect(result.income.sales.g1.amount).toBe(1000);
    });

    test('should skip rows without section', () => {
      const records = [
        { section: '', category: 'test', code: 'test', description: 'Should be skipped', amount: '100', period: '' },
        { section: 'valid', category: 'cat', code: 'code', description: 'Valid', amount: '200', period: '' }
      ];

      const result = csvParser.transformToHierarchy(records);

      expect(result).not.toHaveProperty('');
      expect(result).toHaveProperty('valid');
    });

    test('should handle records without category', () => {
      const records = [
        { section: 'section1', category: '', code: 'code1', description: 'No category', amount: '100', period: '' }
      ];

      const result = csvParser.transformToHierarchy(records);

      expect(result.section1.code1).toHaveProperty('description', 'No category');
    });
  });

  describe('extractValue()', () => {
    const testData = {
      client_info: {
        identity: {
          abn: { description: '12345678901', amount: 0 }
        }
      }
    };

    test('should extract value with all parameters', () => {
      const result = csvParser.extractValue(testData, 'client_info', 'identity', 'abn');
      expect(result).toHaveProperty('description', '12345678901');
    });

    test('should return null for non-existent section', () => {
      const result = csvParser.extractValue(testData, 'nonexistent', 'identity', 'abn');
      expect(result).toBeNull();
    });

    test('should return null for non-existent category', () => {
      const result = csvParser.extractValue(testData, 'client_info', 'nonexistent', 'abn');
      expect(result).toBeNull();
    });

    test('should extract section when no category provided', () => {
      const result = csvParser.extractValue(testData, 'client_info');
      expect(result).toHaveProperty('identity');
    });
  });
});

describe('Data Mapper Service', () => {
  const sampleHierarchicalData = {
    client_info: {
      identity: {
        abn: { description: '12345678901', amount: 0 },
        name: { description: 'Test Company', amount: 0 }
      },
      contact: {
        email: { description: 'test@test.com', amount: 0 }
      }
    },
    income: {
      sales: {
        g1: { description: 'Total Sales', amount: 110000, period: '2024-Q1' }
      }
    },
    gst: {
      input: {
        g10: { description: 'Capital Purchases', amount: 16500, period: '2024-Q1' },
        g11: { description: 'Non-Capital Purchases', amount: 27500, period: '2024-Q1' }
      }
    },
    expenses: {
      operating: {
        exp001: { description: 'Rent', amount: 5000, period: '2024-Q1' }
      }
    },
    assets: {
      fixed_asset: {
        asset001: { 
          description: 'Computer', 
          amount: 2500, 
          period: '2024',
          other_data: { purchase_date: '2024-01-01', effective_life: 4 }
        }
      }
    }
  };

  describe('mapToBAS()', () => {
    test('should map hierarchical data to BAS format', () => {
      const result = dataMapper.mapToBAS(sampleHierarchicalData);

      expect(result).toHaveProperty('clientInfo');
      expect(result).toHaveProperty('gstData');
      expect(result).toHaveProperty('period');
      expect(result.documentType).toBe('BAS');
    });

    test('should extract client info correctly', () => {
      const result = dataMapper.mapToBAS(sampleHierarchicalData);

      expect(result.clientInfo.abn).toBe('12345678901');
      expect(result.clientInfo.name).toBe('Test Company');
      expect(result.clientInfo.email).toBe('test@test.com');
    });

    test('should extract GST data with simplified structure', () => {
      const result = dataMapper.mapToBAS(sampleHierarchicalData);

      // New simplified structure: gstData.g1 is a direct number, not an object
      expect(result.gstData.g1).toBe(110000);
      expect(result.gstData.g10).toBe(16500);
      expect(result.gstData.g11).toBe(27500);
      expect(result.gstData.g2).toBe(0);
      expect(result.gstData.g3).toBe(0);
    });

    test('should have numeric GST values for template calculations', () => {
      const result = dataMapper.mapToBAS(sampleHierarchicalData);

      // Verify all gstData values are numbers
      expect(typeof result.gstData.g1).toBe('number');
      expect(typeof result.gstData.g10).toBe('number');
      expect(typeof result.gstData.g11).toBe('number');
      
      // Calculations are done in the template, not in the mapper
      // So we just verify the data structure is correct
      const gstOnSales = result.gstData.g1 / 11;
      const gstOnPurchases = (result.gstData.g10 + result.gstData.g11) / 11;
      
      expect(Math.round(gstOnSales * 100) / 100).toBe(10000);
      expect(Math.round(gstOnPurchases * 100) / 100).toBe(4000);
    });
  });

  describe('mapToDepreciation()', () => {
    test('should map hierarchical data to Depreciation format', () => {
      const result = dataMapper.mapToDepreciation(sampleHierarchicalData);

      expect(result).toHaveProperty('clientInfo');
      expect(result).toHaveProperty('assets');
      expect(result).toHaveProperty('totals');
      expect(result.documentType).toBe('Depreciation Schedule');
    });

    test('should extract assets correctly', () => {
      const result = dataMapper.mapToDepreciation(sampleHierarchicalData);

      expect(result.assets).toHaveLength(1);
      expect(result.assets[0].code).toBe('asset001');
      expect(result.assets[0].description).toBe('Computer');
      expect(result.assets[0].costBase).toBe(2500);
      expect(result.assets[0].effectiveLife).toBe(4);
    });

    test('should calculate depreciation correctly', () => {
      const result = dataMapper.mapToDepreciation(sampleHierarchicalData);

      const asset = result.assets[0];
      const expectedAnnualDepreciation = 2500 / 4; // 625

      expect(asset.annualDepreciation).toBe(625);
    });

    test('should calculate totals correctly', () => {
      const result = dataMapper.mapToDepreciation(sampleHierarchicalData);

      expect(result.totals.totalAssets).toBe(1);
      expect(result.totals.totalCostBase).toBe(2500);
      expect(result.totals.totalAnnualDepreciation).toBe(625);
    });
  });

  describe('mapToProfitLoss()', () => {
    test('should map hierarchical data to P&L format', () => {
      const result = dataMapper.mapToProfitLoss(sampleHierarchicalData);

      expect(result).toHaveProperty('clientInfo');
      expect(result).toHaveProperty('income');
      expect(result).toHaveProperty('expenses');
      expect(result).toHaveProperty('calculations');
      expect(result.documentType).toBe('Profit & Loss Statement');
    });

    test('should extract and categorize income', () => {
      const result = dataMapper.mapToProfitLoss(sampleHierarchicalData);

      expect(result.income).toHaveProperty('sales');
      expect(result.income).toHaveProperty('services');
      expect(result.income).toHaveProperty('total');
      expect(result.income.total).toBe(110000);
    });

    test('should extract and categorize expenses', () => {
      const result = dataMapper.mapToProfitLoss(sampleHierarchicalData);

      expect(result.expenses).toHaveProperty('operating');
      expect(result.expenses.operating).toHaveLength(1);
      expect(result.expenses.total).toBe(5000);
    });

    test('should calculate profit/loss correctly', () => {
      const result = dataMapper.mapToProfitLoss(sampleHierarchicalData);

      expect(result.calculations.totalIncome).toBe(110000);
      expect(result.calculations.totalExpenses).toBe(5000);
      expect(result.calculations.netProfit).toBe(105000);
      expect(result.calculations.isProfitable).toBe(true);
    });

    test('should calculate profit margin correctly', () => {
      const result = dataMapper.mapToProfitLoss(sampleHierarchicalData);

      // Profit margin = (105000 / 110000) * 100 = 95.45%
      expect(result.calculations.profitMargin).toBeCloseTo(95.45, 1);
    });
  });

  describe('extractClientInfo()', () => {
    test('should extract complete client info', () => {
      const result = dataMapper.extractClientInfo(sampleHierarchicalData);

      expect(result.abn).toBe('12345678901');
      expect(result.name).toBe('Test Company');
      expect(result.email).toBe('test@test.com');
    });

    test('should return empty values for missing client info', () => {
      const result = dataMapper.extractClientInfo({});

      expect(result.abn).toBe('');
      expect(result.name).toBe('');
      expect(result.email).toBe('');
    });
  });

  describe('extractPeriod()', () => {
    test('should extract period from data', () => {
      const result = dataMapper.extractPeriod(sampleHierarchicalData);

      expect(result).toBe('2024-Q1');
    });

    test('should return current year if no period found', () => {
      const currentYear = new Date().getFullYear().toString();
      const result = dataMapper.extractPeriod({});

      expect(result).toBe(currentYear);
    });
  });
});

describe('Integration Tests', () => {
  test('should parse and map BAS CSV end-to-end', () => {
    const basCSV = Buffer.from(
      'section,category,code,description,amount,period\n' +
      'client_info,identity,abn,12345678901,,2024-Q1\n' +
      'client_info,identity,name,Test Company,,2024-Q1\n' +
      'income,sales,g1,Total Sales,110000.00,2024-Q1\n' +
      'gst,input,g10,Capital Purchases,16500.00,2024-Q1\n' +
      'gst,input,g11,Non-Capital Purchases,27500.00,2024-Q1'
    );

    const hierarchical = csvParser.parseCSV(basCSV);
    const mapped = dataMapper.mapToBAS(hierarchical);

    expect(mapped.clientInfo.abn).toBe('12345678901');
    expect(mapped.gstData.g1).toBe(110000);
    
    // Verify calculations can be done with the simplified structure
    const gstOnSales = mapped.gstData.g1 / 11;
    expect(Math.round(gstOnSales * 100) / 100).toBe(10000);
  });

  test('should parse and map Depreciation CSV end-to-end', () => {
    const depCSV = Buffer.from(
      'section,category,code,description,amount,period,other_data\n' +
      'client_info,identity,abn,12345678901,,2024,\n' +
      'client_info,identity,name,Test Company,,2024,\n' +
      'assets,fixed_asset,asset001,Computer,2500.00,2024,"{""purchase_date"":""2024-01-01"",""effective_life"":4}"'
    );

    const hierarchical = csvParser.parseCSV(depCSV);
    const mapped = dataMapper.mapToDepreciation(hierarchical);

    expect(mapped.clientInfo.abn).toBe('12345678901');
    expect(mapped.assets).toHaveLength(1);
    expect(mapped.assets[0].costBase).toBe(2500);
    expect(mapped.totals.totalCostBase).toBe(2500);
  });
});

