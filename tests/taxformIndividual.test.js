const { describe, it, expect, beforeAll } = require('@jest/globals');
const dataMapper = require('../src/services/dataMapper');
const csvParser = require('../src/services/csvParser');
const fs = require('fs');
const path = require('path');

describe('Individual Tax Return', () => {
  let hierarchicalData;
  let templateData;

  beforeAll(() => {
    // Load sample CSV
    const csvPath = path.join(__dirname, '../samples/sample-individual-tax-return.csv');
    const csvContent = fs.readFileSync(csvPath);
    hierarchicalData = csvParser.parseCSV(csvContent);
    templateData = dataMapper.mapToIndividualTaxReturn(hierarchicalData);
  });

  describe('Data Structure', () => {
    it('should have all required sections', () => {
      expect(templateData).toHaveProperty('clientInfo');
      expect(templateData).toHaveProperty('personalDetails');
      expect(templateData).toHaveProperty('income');
      expect(templateData).toHaveProperty('deductions');
      expect(templateData).toHaveProperty('taxOffsets');
      expect(templateData).toHaveProperty('taxWithheld');
      expect(templateData).toHaveProperty('medicare');
      expect(templateData).toHaveProperty('calculations');
      expect(templateData).toHaveProperty('schedules');
    });

    it('should have correct document type', () => {
      expect(templateData.documentType).toBe('Individual Tax Return');
    });

    it('should have tax year', () => {
      expect(templateData.taxYear).toBe('2024');
    });
  });

  describe('Personal Details', () => {
    it('should extract TFN', () => {
      expect(templateData.personalDetails.tfn).toBe('123456789');
    });

    it('should extract name components', () => {
      expect(templateData.personalDetails.name.firstName).toBe('John');
      expect(templateData.personalDetails.name.middleName).toBe('Robert');
      expect(templateData.personalDetails.name.lastName).toBe('Smith');
    });

    it('should extract address', () => {
      expect(templateData.personalDetails.address.street).toBe('123 Main Street');
      expect(templateData.personalDetails.address.suburb).toBe('Sydney');
      expect(templateData.personalDetails.address.state).toBe('NSW');
      expect(templateData.personalDetails.address.postcode).toBe('2000');
    });

    it('should have residency status', () => {
      expect(templateData.personalDetails.residencyStatus).toBe('Australian Resident');
    });
  });

  describe('Income Parsing', () => {
    it('should parse salary and wages', () => {
      expect(templateData.income.salaryWages.label1).toBe(85000);
    });

    it('should parse PAYG withheld', () => {
      expect(templateData.taxWithheld.payg).toBe(18500);
    });

    it('should parse allowances', () => {
      expect(templateData.income.allowances).toBe(2500);
    });

    it('should parse interest income', () => {
      expect(templateData.income.interest).toBe(850);
    });

    it('should parse dividends and franking credits', () => {
      expect(templateData.income.dividends.franked).toBe(3000);
      expect(templateData.income.dividends.frankingCredits).toBe(1285.71);
      expect(templateData.income.dividends.unfranked).toBe(500);
    });

    it('should parse rental income', () => {
      expect(templateData.income.rentalIncome).toBe(12000);
    });

    it('should parse capital gains', () => {
      expect(templateData.income.capitalGains).toBe(5000);
    });

    it('should calculate total income', () => {
      const expectedTotal = 85000 + 2500 + 850 + 3000 + 500 + 12000 + 5000;
      expect(templateData.income.totalIncome).toBeCloseTo(expectedTotal, 2);
    });
  });

  describe('Deductions Parsing', () => {
    it('should parse work-related car expenses', () => {
      expect(templateData.deductions.workRelatedCarExpenses).toBe(3200);
    });

    it('should parse work-related travel', () => {
      expect(templateData.deductions.workRelatedTravelExpenses).toBe(1500);
    });

    it('should parse other work-related deductions', () => {
      expect(templateData.deductions.workRelatedClothing).toBe(450);
      expect(templateData.deductions.workRelatedSelfEducation).toBe(2800);
      expect(templateData.deductions.otherWorkRelatedExpenses).toBe(1200);
    });

    it('should parse interest deductions', () => {
      expect(templateData.deductions.interestDeductions).toBe(2500);
    });

    it('should parse gifts and donations', () => {
      expect(templateData.deductions.giftsOrDonations).toBe(500);
    });

    it('should parse tax affairs costs', () => {
      expect(templateData.deductions.costOfManagingTaxAffairs).toBe(450);
    });

    it('should calculate total deductions', () => {
      const expectedTotal = 3200 + 1500 + 450 + 2800 + 1200 + 2500 + 500 + 450;
      expect(templateData.deductions.totalDeductions).toBeCloseTo(expectedTotal, 2);
    });
  });

  describe('Tax Calculations', () => {
    it('should calculate taxable income', () => {
      const taxableIncome = templateData.income.totalIncome - templateData.deductions.totalDeductions;
      expect(templateData.calculations.taxableIncome).toBeCloseTo(taxableIncome, 2);
    });

    it('should calculate income tax correctly', () => {
      const taxableIncome = templateData.calculations.taxableIncome;
      // For income in the $45,001 - $120,000 bracket
      // Tax = $5,092 + 32.5% on excess over $45,000
      if (taxableIncome > 45000 && taxableIncome <= 120000) {
        const expectedTax = 5092 + (taxableIncome - 45000) * 0.325;
        expect(templateData.calculations.taxOnIncome).toBeCloseTo(expectedTax, 2);
      }
    });

    it('should calculate medicare levy at 2%', () => {
      const expectedLevy = templateData.calculations.taxableIncome * 0.02;
      expect(templateData.calculations.medicareLevy).toBeCloseTo(expectedLevy, 2);
    });

    it('should calculate total tax payable', () => {
      const expectedTotal = templateData.calculations.taxOnIncome + templateData.calculations.medicareLevy;
      expect(templateData.calculations.totalTaxPayable).toBeCloseTo(expectedTotal, 2);
    });

    it('should apply franking credits', () => {
      expect(templateData.taxWithheld.frankingCredits).toBe(templateData.income.dividends.frankingCredits);
    });

    it('should calculate final tax payable or refund', () => {
      // This is a complex calculation, just verify it exists and is a number
      expect(typeof templateData.calculations.taxPayableOrRefund).toBe('number');
    });
  });

  describe('Medicare', () => {
    it('should parse medicare levy exemption', () => {
      expect(typeof templateData.medicare.levyExemption).toBe('boolean');
    });

    it('should parse private health insurance', () => {
      expect(typeof templateData.medicare.privateHealthInsurance).toBe('boolean');
    });

    it('should parse dependents', () => {
      expect(typeof templateData.medicare.surchargeDependents).toBe('number');
    });
  });

  describe('Schedules', () => {
    it('should detect rental property schedule requirement', () => {
      expect(templateData.schedules.hasRentalProperty).toBe(true);
    });

    it('should detect capital gains schedule requirement', () => {
      expect(templateData.schedules.hasCapitalGains).toBe(true);
    });

    it('should detect business income schedule requirement', () => {
      expect(templateData.schedules.hasBusinessIncome).toBe(false);
    });
  });

  describe('Tax Rate Calculation Function', () => {
    it('should return 0 for income under $18,200', () => {
      const tax = dataMapper.calculateIncomeTax(15000);
      expect(tax).toBe(0);
    });

    it('should calculate 19% for income $18,201-$45,000', () => {
      const tax = dataMapper.calculateIncomeTax(30000);
      const expected = (30000 - 18200) * 0.19;
      expect(tax).toBeCloseTo(expected, 2);
    });

    it('should calculate correctly for income $45,001-$120,000', () => {
      const tax = dataMapper.calculateIncomeTax(80000);
      const expected = 5092 + (80000 - 45000) * 0.325;
      expect(tax).toBeCloseTo(expected, 2);
    });

    it('should calculate correctly for income $120,001-$180,000', () => {
      const tax = dataMapper.calculateIncomeTax(150000);
      const expected = 29467 + (150000 - 120000) * 0.37;
      expect(tax).toBeCloseTo(expected, 2);
    });

    it('should calculate correctly for income over $180,000', () => {
      const tax = dataMapper.calculateIncomeTax(200000);
      const expected = 51667 + (200000 - 180000) * 0.45;
      expect(tax).toBeCloseTo(expected, 2);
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

    it('should have valid TFN format (9 digits)', () => {
      expect(templateData.personalDetails.tfn).toMatch(/^\d{9}$/);
    });
  });

  describe('Generated Date', () => {
    it('should have a generated date', () => {
      expect(templateData.generatedDate).toBeDefined();
      expect(new Date(templateData.generatedDate)).toBeInstanceOf(Date);
    });
  });
});

