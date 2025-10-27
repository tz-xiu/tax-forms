/**
 * BAS Template Tests
 * Comprehensive test suite for Business Activity Statement template
 */

const templateService = require('../src/services/templateService');
const templateEngine = require('../src/services/templateEngine');
const basValidator = require('../src/utils/basValidator');
const fs = require('fs').promises;
const path = require('path');

describe('BAS Template', () => {
  let sampleData;

  beforeAll(async () => {
    const dataPath = path.join(__dirname, '../samples/bas-test-data.json');
    const dataContent = await fs.readFile(dataPath, 'utf-8');
    sampleData = JSON.parse(dataContent);
  });

  describe('Template Rendering', () => {
    test('renders BAS template successfully', async () => {
      const html = await templateService.renderBAS(sampleData);
      expect(html).toBeTruthy();
      expect(html.length).toBeGreaterThan(0);
      expect(html).toContain('Business Activity Statement');
    });

    test('includes document title and subtitle', async () => {
      const html = await templateService.renderBAS(sampleData);
      expect(html).toContain('Business Activity Statement');
      expect(html).toContain('GST Calculation and Reporting');
    });

    test('extends base template layout', async () => {
      const html = await templateService.renderBAS(sampleData);
      expect(html).toContain('<!DOCTYPE html>');
      expect(html).toContain('<html');
      expect(html).toContain('</html>');
      expect(html).toContain('document-header');
      expect(html).toContain('document-footer');
    });
  });

  describe('GST Labels Display', () => {
    test('includes all required G labels', async () => {
      const html = await templateService.renderBAS(sampleData);
      expect(html).toContain('G1');
      expect(html).toContain('G2');
      expect(html).toContain('G3');
      expect(html).toContain('G10');
      expect(html).toContain('G11');
    });

    test('displays G1 amount correctly', async () => {
      const html = await templateService.renderBAS(sampleData);
      expect(html).toContain('$220,000.00');
    });

    test('displays G2 amount correctly', async () => {
      const html = await templateService.renderBAS(sampleData);
      expect(html).toContain('$50,000.00');
    });

    test('displays G3 amount correctly', async () => {
      const html = await templateService.renderBAS(sampleData);
      expect(html).toContain('$5,000.00');
    });

    test('displays G10 amount correctly', async () => {
      const html = await templateService.renderBAS(sampleData);
      expect(html).toContain('$33,000.00');
    });

    test('displays G11 amount correctly', async () => {
      const html = await templateService.renderBAS(sampleData);
      expect(html).toContain('$44,000.00');
    });
  });

  describe('GST Calculations', () => {
    test('calculates GST on sales correctly (1A)', async () => {
      const html = await templateService.renderBAS(sampleData);
      // G1 = 220,000, GST = 220,000 / 11 = 20,000
      expect(html).toContain('$20,000.00');
      expect(html).toContain('1A');
    });

    test('calculates GST on purchases correctly (1B)', async () => {
      const html = await templateService.renderBAS(sampleData);
      // G10 + G11 = 77,000, GST = 77,000 / 11 = 7,000
      expect(html).toContain('$7,000.00');
      expect(html).toContain('1B');
    });

    test('calculates total sales correctly', async () => {
      const html = await templateService.renderBAS(sampleData);
      // G1 + G2 + G3 = 220,000 + 50,000 + 5,000 = 275,000
      expect(html).toContain('$275,000.00');
      expect(html).toContain('Total Sales');
    });

    test('calculates net GST correctly', async () => {
      const html = await templateService.renderBAS(sampleData);
      // Net = 20,000 - 7,000 = 13,000 (payable)
      expect(html).toContain('$13,000.00');
    });
  });

  describe('GST Payable Scenario', () => {
    test('shows GST payable when sales GST exceeds purchases GST', async () => {
      const html = await templateService.renderBAS(sampleData);
      expect(html).toContain('PAYABLE');
      expect(html).toContain('1D');
    });

    test('does not show refund label when payable', async () => {
      const html = await templateService.renderBAS(sampleData);
      expect(html).not.toContain('REFUNDABLE FROM ATO');
    });
  });

  describe('GST Refund Scenario', () => {
    test('shows GST refund when purchases exceed sales', async () => {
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
      expect(html).toContain('1C');
    });

    test('calculates refund amount correctly', async () => {
      const refundData = {
        ...sampleData,
        gstData: {
          g1: 110000,    // GST: 10,000
          g2: 0,
          g3: 0,
          g10: 110000,   // Combined: 220,000
          g11: 110000    // GST: 20,000
        }
      };
      const html = await templateService.renderBAS(refundData);
      // Refund = 20,000 - 10,000 = 10,000
      expect(html).toContain('$10,000.00');
    });
  });

  describe('Client Information', () => {
    test('includes client name', async () => {
      const html = await templateService.renderBAS(sampleData);
      expect(html).toContain('Sample Business Pty Ltd');
    });

    test('includes and formats ABN correctly', async () => {
      const html = await templateService.renderBAS(sampleData);
      expect(html).toContain('12 345 678 901'); // Formatted ABN
    });

    test('includes period information', async () => {
      const html = await templateService.renderBAS(sampleData);
      expect(html).toContain('July - September 2024');
    });

    test('includes client email if provided', async () => {
      const html = await templateService.renderBAS(sampleData);
      expect(html).toContain('info@samplebusiness.com.au');
    });

    test('includes client phone if provided', async () => {
      const html = await templateService.renderBAS(sampleData);
      expect(html).toContain('02 1234 5678');
    });
  });

  describe('Document Features', () => {
    test('includes pre-lodgment checklist', async () => {
      const html = await templateService.renderBAS(sampleData);
      expect(html).toContain('Pre-Lodgment Checklist');
      expect(html).toContain('All sales figures have been verified');
      expect(html).toContain('GST-free sales (G2, G3)');
    });

    test('includes warning about draft status', async () => {
      const html = await templateService.renderBAS(sampleData);
      expect(html).toContain('Important');
      expect(html).toContain('DRAFT');
      expect(html).toContain('qualified tax professional');
    });

    test('includes instructions section', async () => {
      const html = await templateService.renderBAS(sampleData);
      expect(html).toContain('Instructions');
      expect(html).toContain('Australian Dollars');
    });

    test('includes summary box', async () => {
      const html = await templateService.renderBAS(sampleData);
      expect(html).toContain('Summary');
      expect(html).toContain('Total Sales');
      expect(html).toContain('Total Purchases');
    });

    test('includes draft watermark when requested', async () => {
      const html = await templateService.generateDocument('bas', sampleData, true);
      expect(html).toContain('watermark');
      expect(html).toContain('DRAFT');
    });
  });

  describe('Edge Cases', () => {
    test('handles zero values correctly', async () => {
      const zeroData = {
        clientInfo: {
          name: 'Test Business',
          abn: '12345678901'
        },
        gstData: {
          g1: 0,
          g2: 0,
          g3: 0,
          g10: 0,
          g11: 0
        },
        period: '2024-Q1'
      };
      const html = await templateService.renderBAS(zeroData);
      expect(html).toBeTruthy();
      expect(html).toContain('$0.00');
    });

    test('handles missing optional fields', async () => {
      const minimalData = {
        clientInfo: {
          name: 'Test Business',
          abn: '12345678901'
        },
        gstData: {
          g1: 110000
        },
        period: '2024-Q1'
      };
      const html = await templateService.renderBAS(minimalData);
      expect(html).toBeTruthy();
      expect(html).toContain('Test Business');
    });

    test('handles missing period gracefully', async () => {
      const noPeriodData = {
        ...sampleData,
        period: null
      };
      const html = await templateService.renderBAS(noPeriodData);
      expect(html).toBeTruthy();
    });

    test('handles large numbers correctly', async () => {
      const largeData = {
        ...sampleData,
        gstData: {
          g1: 10000000,  // 10 million
          g2: 5000000,
          g3: 1000000,
          g10: 2000000,
          g11: 3000000
        }
      };
      const html = await templateService.renderBAS(largeData);
      expect(html).toContain('$10,000,000.00');
      expect(html).toContain('$16,000,000.00'); // Total sales
    });

    test('handles decimal precision correctly', async () => {
      const decimalData = {
        ...sampleData,
        gstData: {
          g1: 123.45,
          g2: 67.89,
          g3: 10.11,
          g10: 22.22,
          g11: 33.33
        }
      };
      const html = await templateService.renderBAS(decimalData);
      expect(html).toContain('$123.45');
      expect(html).toContain('$11.22'); // GST on sales: 123.45 / 11 = 11.22
    });
  });

  describe('Currency Formatting', () => {
    test('formats currency with dollar sign', async () => {
      const html = await templateService.renderBAS(sampleData);
      expect(html).toMatch(/\$[\d,]+\.\d{2}/);
    });

    test('formats large amounts with commas', async () => {
      const html = await templateService.renderBAS(sampleData);
      expect(html).toContain('$220,000.00');
      expect(html).toContain('$275,000.00');
    });

    test('displays amounts with 2 decimal places', async () => {
      const html = await templateService.renderBAS(sampleData);
      const amounts = html.match(/\$[\d,]+\.\d{2}/g);
      expect(amounts).toBeTruthy();
      amounts.forEach(amount => {
        expect(amount).toMatch(/\.\d{2}$/);
      });
    });
  });

  describe('Section Headers', () => {
    test('includes sales and income section header', async () => {
      const html = await templateService.renderBAS(sampleData);
      expect(html).toContain('SALES AND INCOME');
    });

    test('includes purchases section header', async () => {
      const html = await templateService.renderBAS(sampleData);
      expect(html).toContain('PURCHASES');
    });

    test('includes GST calculation section header', async () => {
      const html = await templateService.renderBAS(sampleData);
      expect(html).toContain('GST CALCULATION');
    });
  });
});

describe('BAS Validator', () => {
  describe('validateBASCalculations', () => {
    test('validates correct calculations', () => {
      const gstData = {
        g1: 220000,
        g2: 50000,
        g3: 5000,
        g10: 33000,
        g11: 44000
      };
      const result = basValidator.validateBASCalculations(gstData);
      expect(result.isValid).toBe(true);
      expect(result.calculations.gstOnSales).toBe(20000);
      expect(result.calculations.gstOnPurchases).toBe(7000);
      expect(result.calculations.netGST).toBe(13000);
    });

    test('detects negative values', () => {
      const gstData = {
        g1: -100,
        g2: 0,
        g3: 0,
        g10: 0,
        g11: 0
      };
      const result = basValidator.validateBASCalculations(gstData);
      expect(result.warnings.length).toBeGreaterThan(0);
      expect(result.warnings[0]).toContain('negative');
    });

    test('detects zero activity', () => {
      const gstData = {
        g1: 0,
        g2: 0,
        g3: 0,
        g10: 0,
        g11: 0
      };
      const result = basValidator.validateBASCalculations(gstData);
      expect(result.hasWarnings).toBe(true);
      expect(result.warnings.some(w => w.includes('No sales or purchases'))).toBe(true);
    });

    test('identifies payable vs refund', () => {
      const payableData = { g1: 110000, g2: 0, g3: 0, g10: 0, g11: 0 };
      const payableResult = basValidator.validateBASCalculations(payableData);
      expect(payableResult.calculations.isPayable).toBe(true);
      expect(payableResult.calculations.isRefund).toBe(false);

      const refundData = { g1: 0, g2: 0, g3: 0, g10: 110000, g11: 0 };
      const refundResult = basValidator.validateBASCalculations(refundData);
      expect(refundResult.calculations.isPayable).toBe(false);
      expect(refundResult.calculations.isRefund).toBe(true);
    });
  });

  describe('validateClientInfo', () => {
    test('validates complete client info', () => {
      const clientInfo = {
        name: 'Test Business',
        abn: '12345678901',
        email: 'test@test.com',
        phone: '02 1234 5678'
      };
      const result = basValidator.validateClientInfo(clientInfo);
      expect(result.isValid).toBe(true);
      expect(result.hasWarnings).toBe(false);
    });

    test('requires ABN', () => {
      const clientInfo = {
        name: 'Test Business'
      };
      const result = basValidator.validateClientInfo(clientInfo);
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('ABN'))).toBe(true);
    });

    test('validates ABN length', () => {
      const clientInfo = {
        name: 'Test Business',
        abn: '123'
      };
      const result = basValidator.validateClientInfo(clientInfo);
      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.includes('11 digits'))).toBe(true);
    });

    test('warns about missing optional fields', () => {
      const clientInfo = {
        name: 'Test Business',
        abn: '12345678901'
      };
      const result = basValidator.validateClientInfo(clientInfo);
      expect(result.isValid).toBe(true);
      expect(result.hasWarnings).toBe(true);
    });
  });

  describe('validateBASData', () => {
    test('validates complete BAS data', () => {
      const basData = {
        clientInfo: {
          name: 'Test Business',
          abn: '12345678901',
          email: 'test@test.com'
        },
        gstData: {
          g1: 110000,
          g2: 0,
          g3: 0,
          g10: 0,
          g11: 0
        },
        period: '2024-Q1'
      };
      const result = basValidator.validateBASData(basData);
      expect(result.isValid).toBe(true);
      expect(result.calculations).toBeDefined();
    });

    test('combines all validation results', () => {
      const basData = {
        clientInfo: {
          name: 'Test Business'
        },
        gstData: {
          g1: -100,
          g2: 0,
          g3: 0,
          g10: 0,
          g11: 0
        },
        period: ''
      };
      const result = basValidator.validateBASData(basData);
      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.warnings.length).toBeGreaterThan(0);
    });
  });
});

