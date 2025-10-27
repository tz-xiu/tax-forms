const { describe, it, expect, beforeAll } = require('@jest/globals');
const dataMapper = require('../src/services/dataMapper');
const csvParser = require('../src/services/csvParser');
const fs = require('fs');
const path = require('path');

describe('Trust Tax Return', () => {
  let hierarchicalData;
  let templateData;

  beforeAll(() => {
    const csvPath = path.join(__dirname, '../samples/sample-trust-tax-return.csv');
    const csvContent = fs.readFileSync(csvPath);
    hierarchicalData = csvParser.parseCSV(csvContent);
    templateData = dataMapper.mapToTrustTaxReturn(hierarchicalData);
  });

  describe('Data Structure', () => {
    it('should have all required sections', () => {
      expect(templateData).toHaveProperty('clientInfo');
      expect(templateData).toHaveProperty('trustDetails');
      expect(templateData).toHaveProperty('income');
      expect(templateData).toHaveProperty('deductions');
      expect(templateData).toHaveProperty('beneficiaries');
      expect(templateData).toHaveProperty('calculations');
    });

    it('should have correct document type', () => {
      expect(templateData.documentType).toBe('Trust Tax Return');
    });

    it('should have tax year', () => {
      expect(templateData.taxYear).toBe('2024');
    });
  });

  describe('Trust Details', () => {
    it('should extract TFN', () => {
      expect(templateData.trustDetails.tfn).toBe('987654321');
    });

    it('should extract trust type', () => {
      expect(templateData.trustDetails.trustType).toBe('Discretionary Trust');
    });

    it('should extract trustee information', () => {
      expect(templateData.trustDetails.trusteeType).toBe('Company');
      expect(templateData.trustDetails.trusteeName).toBe('Smith Trustee Pty Ltd');
    });

    it('should have establishment date', () => {
      expect(templateData.trustDetails.establishmentDate).toBe('01/07/2010');
    });
  });

  describe('Income Parsing', () => {
    it('should parse business income', () => {
      expect(templateData.income.businessIncome).toBe(125000);
    });

    it('should parse dividend income', () => {
      expect(templateData.income.dividends.franked).toBe(15000);
      expect(templateData.income.dividends.unfranked).toBe(2000);
      expect(templateData.income.dividends.frankingCredits).toBe(6428.57);
    });

    it('should parse interest income', () => {
      expect(templateData.income.interest).toBe(3500);
    });

    it('should parse rental income', () => {
      expect(templateData.income.rentalIncome).toBe(28000);
    });

    it('should parse capital gains', () => {
      expect(templateData.income.capitalGains).toBe(12000);
    });

    it('should calculate total income', () => {
      const expectedTotal = 125000 + 15000 + 2000 + 3500 + 28000 + 12000 + 1500;
      expect(templateData.income.totalIncome).toBeCloseTo(expectedTotal, 2);
    });
  });

  describe('Deductions Parsing', () => {
    it('should parse accounting fees', () => {
      expect(templateData.deductions.accountingFees).toBe(4500);
    });

    it('should parse depreciation', () => {
      expect(templateData.deductions.depreciation).toBe(8500);
    });

    it('should parse interest expenses', () => {
      expect(templateData.deductions.interestExpenses).toBe(12000);
    });

    it('should calculate total deductions', () => {
      const total = templateData.deductions.accountingFees +
                    templateData.deductions.bankCharges +
                    templateData.deductions.depreciation +
                    templateData.deductions.insurance +
                    templateData.deductions.interestExpenses +
                    templateData.deductions.legalFees +
                    templateData.deductions.otherExpenses;
      expect(templateData.deductions.totalDeductions).toBeCloseTo(total, 2);
    });
  });

  describe('Beneficiaries', () => {
    it('should have 2 beneficiaries', () => {
      expect(templateData.beneficiaries).toHaveLength(2);
    });

    it('should parse first beneficiary', () => {
      const ben1 = templateData.beneficiaries[0];
      expect(ben1.name).toBe('John Smith');
      expect(ben1.tfn).toBe('123456789');
      expect(ben1.relationship).toBe('Settlor');
      expect(ben1.sharePercentage).toBe(50);
      expect(ben1.amountDistributed).toBe(71825);
    });

    it('should parse second beneficiary', () => {
      const ben2 = templateData.beneficiaries[1];
      expect(ben2.name).toBe('Mary Smith');
      expect(ben2.tfn).toBe('987654321');
      expect(ben2.relationship).toBe('Spouse');
      expect(ben2.sharePercentage).toBe(50);
      expect(ben2.amountDistributed).toBe(71825);
    });

    it('should sum beneficiary percentages to 100%', () => {
      const totalPercentage = templateData.beneficiaries.reduce((sum, b) => sum + b.sharePercentage, 0);
      expect(totalPercentage).toBe(100);
    });
  });

  describe('Calculations', () => {
    it('should calculate net trust income', () => {
      const netIncome = templateData.income.totalIncome - templateData.deductions.totalDeductions;
      expect(templateData.calculations.netIncome).toBeCloseTo(netIncome, 2);
    });

    it('should calculate total distributions', () => {
      const totalDist = templateData.beneficiaries.reduce((sum, b) => sum + b.amountDistributed, 0);
      expect(templateData.calculations.totalDistributions).toBeCloseTo(totalDist, 2);
    });

    it('should calculate undistributed income', () => {
      const undistributed = templateData.calculations.netIncome - templateData.calculations.totalDistributions;
      expect(templateData.calculations.undistributedIncome).toBeCloseTo(undistributed, 2);
    });

    it('should calculate trust tax at 47%', () => {
      const expectedTax = templateData.calculations.undistributedIncome * 0.47;
      expect(templateData.calculations.trustTaxPayable).toBeCloseTo(expectedTax, 2);
    });

    it('should have minimal undistributed income (good trust management)', () => {
      // Sample data should show distributions close to net income
      expect(Math.abs(templateData.calculations.undistributedIncome)).toBeLessThan(5000);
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

    it('should have valid beneficiary TFNs', () => {
      templateData.beneficiaries.forEach(ben => {
        if (ben.tfn) {
          expect(ben.tfn).toMatch(/^\d{9}$/);
        }
      });
    });
  });
});

