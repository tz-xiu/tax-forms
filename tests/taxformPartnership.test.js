const { describe, it, expect, beforeAll } = require('@jest/globals');
const dataMapper = require('../src/services/dataMapper');
const csvParser = require('../src/services/csvParser');
const fs = require('fs');
const path = require('path');

describe('Partnership Tax Return', () => {
  let hierarchicalData;
  let templateData;

  beforeAll(() => {
    const csvPath = path.join(__dirname, '../samples/sample-partnership-tax-return.csv');
    const csvContent = fs.readFileSync(csvPath);
    hierarchicalData = csvParser.parseCSV(csvContent);
    templateData = dataMapper.mapToPartnershipTaxReturn(hierarchicalData);
  });

  describe('Data Structure', () => {
    it('should have all required sections', () => {
      expect(templateData).toHaveProperty('clientInfo');
      expect(templateData).toHaveProperty('partnershipDetails');
      expect(templateData).toHaveProperty('income');
      expect(templateData).toHaveProperty('deductions');
      expect(templateData).toHaveProperty('partners');
      expect(templateData).toHaveProperty('calculations');
    });

    it('should have correct document type', () => {
      expect(templateData.documentType).toBe('Partnership Tax Return');
    });

    it('should have tax year', () => {
      expect(templateData.taxYear).toBe('2024');
    });
  });

  describe('Partnership Details', () => {
    it('should extract TFN', () => {
      expect(templateData.partnershipDetails.tfn).toBe('987654321');
    });

    it('should extract ABN', () => {
      expect(templateData.partnershipDetails.abn).toBe('12345678901');
    });

    it('should extract business activity', () => {
      expect(templateData.partnershipDetails.businessActivity).toBe('Retail Trade');
    });

    it('should have industry code', () => {
      expect(templateData.partnershipDetails.industryCode).toBe('4520');
    });
  });

  describe('Income Parsing', () => {
    it('should parse sales revenue', () => {
      expect(templateData.income.salesRevenue).toBe(650000);
    });

    it('should parse service revenue', () => {
      expect(templateData.income.serviceRevenue).toBe(125000);
    });

    it('should parse interest income', () => {
      expect(templateData.income.interestIncome).toBe(4500);
    });

    it('should calculate total income', () => {
      const expectedTotal = 650000 + 125000 + 4500 + 2500;
      expect(templateData.income.totalIncome).toBeCloseTo(expectedTotal, 2);
    });
  });

  describe('Deductions Parsing', () => {
    it('should parse COGS', () => {
      expect(templateData.deductions.costOfGoodsSold).toBe(380000);
    });

    it('should parse contractor payments', () => {
      expect(templateData.deductions.contractorPayments).toBe(45000);
    });

    it('should parse rent', () => {
      expect(templateData.deductions.rent).toBe(36000);
    });

    it('should calculate total deductions', () => {
      const total = templateData.deductions.costOfGoodsSold +
                    templateData.deductions.contractorPayments +
                    templateData.deductions.rent +
                    templateData.deductions.interestExpenses +
                    templateData.deductions.depreciation +
                    templateData.deductions.motorVehicleExpenses +
                    templateData.deductions.repairsAndMaintenance +
                    templateData.deductions.otherExpenses;
      expect(templateData.deductions.totalDeductions).toBeCloseTo(total, 2);
    });
  });

  describe('Partners', () => {
    it('should have 2 partners', () => {
      expect(templateData.partners).toHaveLength(2);
    });

    it('should parse first partner', () => {
      const partner1 = templateData.partners[0];
      expect(partner1.name).toBe('John Smith');
      expect(partner1.tfn).toBe('123456789');
      expect(partner1.sharePercentage).toBe(60);
      expect(partner1.shareOfIncome).toBe(177600);
    });

    it('should parse second partner', () => {
      const partner2 = templateData.partners[1];
      expect(partner2.name).toBe('Robert Jones');
      expect(partner2.tfn).toBe('987654321');
      expect(partner2.sharePercentage).toBe(40);
      expect(partner2.shareOfIncome).toBe(118400);
    });

    it('should sum partner percentages to 100%', () => {
      const totalPercentage = templateData.partners.reduce((sum, p) => sum + p.sharePercentage, 0);
      expect(totalPercentage).toBe(100);
    });

    it('should calculate net share for each partner', () => {
      templateData.partners.forEach(partner => {
        const expectedNet = partner.shareOfIncome - partner.shareOfDeductions;
        expect(partner.netShare).toBeCloseTo(expectedNet, 2);
      });
    });
  });

  describe('Calculations', () => {
    it('should calculate net partnership income', () => {
      const netIncome = templateData.income.totalIncome - templateData.deductions.totalDeductions;
      expect(templateData.calculations.netIncome).toBeCloseTo(netIncome, 2);
    });

    it('should calculate total allocated', () => {
      const totalAllocated = templateData.partners.reduce((sum, p) => sum + p.netShare, 0);
      expect(templateData.calculations.totalAllocated).toBeCloseTo(totalAllocated, 2);
    });

    it('should calculate unallocated amount', () => {
      const unallocated = templateData.calculations.netIncome - templateData.calculations.totalAllocated;
      expect(templateData.calculations.unallocatedAmount).toBeCloseTo(unallocated, 2);
    });

    it('should have minimal unallocated amount (good allocation)', () => {
      // Should be close to zero
      expect(Math.abs(templateData.calculations.unallocatedAmount)).toBeLessThan(100);
    });

    it('partner allocations should approximately equal net income', () => {
      // The sample data should show proper allocation
      expect(templateData.calculations.totalAllocated).toBeCloseTo(templateData.calculations.netIncome, -2);
    });
  });

  describe('Partner Details', () => {
    it('should have partner addresses', () => {
      templateData.partners.forEach(partner => {
        expect(partner).toHaveProperty('address');
      });
    });

    it('should have valid partner TFNs', () => {
      templateData.partners.forEach(partner => {
        if (partner.tfn) {
          expect(partner.tfn).toMatch(/^\d{9}$/);
        }
      });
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

    it('should have valid partnership ABN', () => {
      expect(templateData.partnershipDetails.abn).toMatch(/^\d{11}$/);
    });
  });
});

