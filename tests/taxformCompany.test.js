const { describe, it, expect, beforeAll } = require('@jest/globals');
const dataMapper = require('../src/services/dataMapper');
const csvParser = require('../src/services/csvParser');
const fs = require('fs');
const path = require('path');

describe('Company Tax Return', () => {
  let hierarchicalData;
  let templateData;

  beforeAll(() => {
    const csvPath = path.join(__dirname, '../samples/sample-company-tax-return.csv');
    const csvContent = fs.readFileSync(csvPath);
    hierarchicalData = csvParser.parseCSV(csvContent);
    templateData = dataMapper.mapToCompanyTaxReturn(hierarchicalData);
  });

  describe('Data Structure', () => {
    it('should have all required sections', () => {
      expect(templateData).toHaveProperty('clientInfo');
      expect(templateData).toHaveProperty('companyDetails');
      expect(templateData).toHaveProperty('income');
      expect(templateData).toHaveProperty('deductions');
      expect(templateData).toHaveProperty('frankingAccount');
      expect(templateData).toHaveProperty('calculations');
    });

    it('should have correct document type', () => {
      expect(templateData.documentType).toBe('Company Tax Return');
    });

    it('should have tax year', () => {
      expect(templateData.taxYear).toBe('2024');
    });
  });

  describe('Company Details', () => {
    it('should extract ACN', () => {
      expect(templateData.companyDetails.acn).toBe('123456789');
    });

    it('should extract ABN', () => {
      expect(templateData.companyDetails.abn).toBe('12345678901');
    });

    it('should extract TFN', () => {
      expect(templateData.companyDetails.tfn).toBe('987654321');
    });

    it('should have company type', () => {
      expect(templateData.companyDetails.companyType).toBe('Private');
    });

    it('should have industry code', () => {
      expect(templateData.companyDetails.industryCode).toBe('4520');
    });
  });

  describe('Income Parsing', () => {
    it('should parse sales revenue', () => {
      expect(templateData.income.salesRevenue).toBe(850000);
    });

    it('should parse interest income', () => {
      expect(templateData.income.interestIncome).toBe(5000);
    });

    it('should parse dividend income', () => {
      expect(templateData.income.dividendIncome).toBe(8000);
    });

    it('should parse rental income', () => {
      expect(templateData.income.rentalIncome).toBe(15000);
    });

    it('should calculate total income', () => {
      const expectedTotal = 850000 + 5000 + 8000 + 15000 + 3500;
      expect(templateData.income.totalIncome).toBeCloseTo(expectedTotal, 2);
    });
  });

  describe('Deductions Parsing', () => {
    it('should parse COGS', () => {
      expect(templateData.deductions.costOfGoodsSold).toBe(480000);
    });

    it('should parse salaries and wages', () => {
      expect(templateData.deductions.salariesWages).toBe(180000);
    });

    it('should parse superannuation', () => {
      expect(templateData.deductions.superannuation).toBe(18500);
    });

    it('should calculate total deductions', () => {
      const total = templateData.deductions.costOfGoodsSold + 
                    templateData.deductions.salariesWages + 
                    templateData.deductions.superannuation +
                    templateData.deductions.rent +
                    templateData.deductions.interestExpenses +
                    templateData.deductions.depreciation +
                    templateData.deductions.badDebts +
                    templateData.deductions.otherExpenses;
      expect(templateData.deductions.totalDeductions).toBeCloseTo(total, 2);
    });
  });

  describe('Franking Account', () => {
    it('should have opening balance', () => {
      expect(templateData.frankingAccount.openingBalance).toBe(12000);
    });

    it('should track franking credits received', () => {
      expect(templateData.frankingAccount.frankingCreditsFromDividends).toBe(3428.57);
    });

    it('should track tax paid', () => {
      expect(templateData.frankingAccount.taxPaid).toBe(21428.57);
    });

    it('should calculate closing balance', () => {
      const expected = templateData.frankingAccount.openingBalance +
                      templateData.frankingAccount.frankingCreditsFromDividends +
                      templateData.frankingAccount.taxPaid -
                      templateData.frankingAccount.frankingDebitsToDividends;
      expect(templateData.frankingAccount.closingBalance).toBeCloseTo(expected, 2);
    });
  });

  describe('Tax Calculations', () => {
    it('should calculate taxable income', () => {
      const taxableIncome = templateData.income.totalIncome - templateData.deductions.totalDeductions;
      expect(templateData.calculations.taxableIncome).toBeCloseTo(taxableIncome, 2);
    });

    it('should apply correct company tax rate', () => {
      expect(templateData.calculations.taxRate).toBe(0.25); // Base rate entity
    });

    it('should calculate tax on income', () => {
      const expectedTax = templateData.calculations.taxableIncome * templateData.calculations.taxRate;
      expect(templateData.calculations.taxOnIncome).toBeCloseTo(expectedTax, 2);
    });

    it('should have franking credits available', () => {
      expect(templateData.calculations.frankingCreditsAvailable).toBe(templateData.frankingAccount.closingBalance);
    });
  });

  describe('Data Validation', () => {
    it('should have non-negative income values', () => {
      Object.values(templateData.income).forEach(value => {
        if (typeof value === 'number') {
          expect(value).toBeGreaterThanOrEqual(0);
        }
      });
    });

    it('should have non-negative deduction values', () => {
      Object.values(templateData.deductions).forEach(value => {
        if (typeof value === 'number') {
          expect(value).toBeGreaterThanOrEqual(0);
        }
      });
    });

    it('should have valid ACN format (9 digits)', () => {
      expect(templateData.companyDetails.acn).toMatch(/^\d{9}$/);
    });

    it('should have valid ABN format (11 digits)', () => {
      expect(templateData.companyDetails.abn).toMatch(/^\d{11}$/);
    });
  });
});

