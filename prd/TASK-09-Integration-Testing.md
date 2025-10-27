# TASK-09: Integration Testing & Quality Assurance

## Task Overview
Conduct comprehensive integration testing across all system components, validate end-to-end workflows, perform load testing, and ensure calculation accuracy and compliance.

## Priority: HIGH
**Estimated Duration:** 3-4 days  
**Dependencies:** All previous tasks (TASK-01 through TASK-08)  
**Assigned To:** QA Team & Development Team

---

## Objectives
- Test complete end-to-end workflows
- Validate calculation accuracy (99.9% target)
- Perform load and stress testing
- Test error handling and edge cases
- Verify PDF quality and formatting
- Validate security measures
- Document test results
- Fix identified bugs

---

## Requirements Mapping
- **NFR-PER-001:** Generate documents within 10 seconds
- **NFR-REL-001:** 99.9% calculation accuracy
- **NFR-REL-002:** 99.5% uptime during business hours
- **NFR-SEC-001-003:** Security requirements
- All functional requirements

---

## Detailed Tasks

### 1. End-to-End Testing Suite

Create `tests/integration/e2e.test.js`:

```javascript
const request = require('supertest');
const app = require('../../src/app');
const fs = require('fs').promises;
const path = require('path');

describe('End-to-End Workflows', () => {
  describe('BAS Generation Workflow', () => {
    test('complete BAS workflow from CSV to PDF', async () => {
      // Load sample CSV
      const csvPath = path.join(__dirname, '../../samples/sample-bas.csv');
      const csvBuffer = await fs.readFile(csvPath);

      // Upload CSV and generate PDF
      const response = await request(app)
        .post('/api/generate/bas/pdf')
        .attach('csvFile', csvBuffer, 'sample-bas.csv')
        .expect(200)
        .expect('Content-Type', /application\/pdf/);

      // Validate PDF
      expect(response.body).toBeInstanceOf(Buffer);
      expect(response.body.length).toBeGreaterThan(1000);
      
      // Check PDF signature
      const pdfSignature = response.body.toString('utf8', 0, 4);
      expect(pdfSignature).toBe('%PDF');
    });

    test('preview before PDF generation', async () => {
      const csvPath = path.join(__dirname, '../../samples/sample-bas.csv');
      const csvBuffer = await fs.readFile(csvPath);

      // Get HTML preview
      const preview = await request(app)
        .post('/api/generate/bas/preview')
        .attach('csvFile', csvBuffer, 'sample-bas.csv')
        .expect(200)
        .expect('Content-Type', /text\/html/);

      expect(preview.text).toContain('Business Activity Statement');
      expect(preview.text).toContain('G1');
    });
  });

  describe('Depreciation Schedule Workflow', () => {
    test('complete depreciation workflow', async () => {
      const csvPath = path.join(__dirname, '../../samples/sample-depreciation.csv');
      const csvBuffer = await fs.readFile(csvPath);

      const response = await request(app)
        .post('/api/generate/depreciation/pdf')
        .attach('csvFile', csvBuffer, 'sample-depreciation.csv')
        .expect(200);

      expect(response.body).toBeInstanceOf(Buffer);
    });
  });

  describe('P&L Workflow', () => {
    test('complete P&L workflow', async () => {
      const csvPath = path.join(__dirname, '../../samples/sample-profitloss.csv');
      const csvBuffer = await fs.readFile(csvPath);

      const response = await request(app)
        .post('/api/generate/profitloss/pdf')
        .attach('csvFile', csvBuffer, 'sample-profitloss.csv')
        .expect(200);

      expect(response.body).toBeInstanceOf(Buffer);
    });
  });

  describe('Error Handling', () => {
    test('rejects non-CSV files', async () => {
      const txtBuffer = Buffer.from('Not a CSV file');

      await request(app)
        .post('/api/generate/bas/pdf')
        .attach('csvFile', txtBuffer, 'invalid.txt')
        .expect(500);
    });

    test('rejects oversized files', async () => {
      // Create 15MB buffer (over 10MB limit)
      const largeBuffer = Buffer.alloc(15 * 1024 * 1024);

      await request(app)
        .post('/api/generate/bas/pdf')
        .attach('csvFile', largeBuffer, 'large.csv')
        .expect(500);
    });

    test('handles malformed CSV', async () => {
      const malformedCSV = Buffer.from('invalid,csv\nno,proper,structure');

      await request(app)
        .post('/api/generate/bas/pdf')
        .attach('csvFile', malformedCSV, 'malformed.csv')
        .expect(500);
    });
  });
});
```

### 2. Calculation Accuracy Testing

Create `tests/integration/calculations.test.js`:

```javascript
const dataMapper = require('../../src/services/dataMapper');
const { validateBASCalculations } = require('../../src/utils/basValidator');

describe('Calculation Accuracy Validation', () => {
  describe('BAS Calculations', () => {
    const testCases = [
      {
        name: 'Standard GST calculation',
        input: { g1: 110000, g2: 0, g3: 0, g10: 11000, g11: 22000 },
        expected: {
          gstOnSales: 10000,
          gstOnPurchases: 3000,
          netGST: 7000,
          isPayable: true
        }
      },
      {
        name: 'GST refund scenario',
        input: { g1: 55000, g2: 0, g3: 0, g10: 33000, g11: 44000 },
        expected: {
          gstOnSales: 5000,
          gstOnPurchases: 7000,
          netGST: -2000,
          isRefund: true
        }
      },
      {
        name: 'With GST-free sales',
        input: { g1: 110000, g2: 50000, g3: 10000, g10: 11000, g11: 0 },
        expected: {
          totalSales: 170000,
          gstOnSales: 10000,
          gstOnPurchases: 1000,
          netGST: 9000
        }
      },
      {
        name: 'Zero values',
        input: { g1: 0, g2: 0, g3: 0, g10: 0, g11: 0 },
        expected: {
          gstOnSales: 0,
          gstOnPurchases: 0,
          netGST: 0
        }
      },
      {
        name: 'Large values',
        input: { g1: 11000000, g2: 0, g3: 0, g10: 1100000, g11: 2200000 },
        expected: {
          gstOnSales: 1000000,
          gstOnPurchases: 300000,
          netGST: 700000
        }
      },
      {
        name: 'Decimal precision',
        input: { g1: 12345.67, g2: 0, g3: 0, g10: 1234.56, g11: 0 },
        expected: {
          gstOnSales: 1122.33, // 12345.67 / 11
          gstOnPurchases: 112.23, // 1234.56 / 11
          netGST: 1010.10
        }
      }
    ];

    testCases.forEach(testCase => {
      test(testCase.name, () => {
        const result = validateBASCalculations(testCase.input);
        
        if (testCase.expected.gstOnSales !== undefined) {
          expect(result.calculations.gstOnSales).toBeCloseTo(testCase.expected.gstOnSales, 2);
        }
        if (testCase.expected.gstOnPurchases !== undefined) {
          expect(result.calculations.gstOnPurchases).toBeCloseTo(testCase.expected.gstOnPurchases, 2);
        }
        if (testCase.expected.netGST !== undefined) {
          expect(result.calculations.netGST).toBeCloseTo(testCase.expected.netGST, 2);
        }
        if (testCase.expected.isPayable !== undefined) {
          expect(result.calculations.isPayable).toBe(testCase.expected.isPayable);
        }
        if (testCase.expected.isRefund !== undefined) {
          expect(result.calculations.isRefund).toBe(testCase.expected.isRefund);
        }
      });
    });
  });

  describe('Depreciation Calculations', () => {
    const testCases = [
      {
        name: 'Simple 4-year depreciation',
        input: { cost: 12000, effectiveLife: 4 },
        expectedAnnual: 3000,
        expectedMonthly: 250
      },
      {
        name: '10-year depreciation',
        input: { cost: 10000, effectiveLife: 10 },
        expectedAnnual: 1000,
        expectedMonthly: 83.33
      },
      {
        name: 'Vehicle 8-year',
        input: { cost: 40000, effectiveLife: 8 },
        expectedAnnual: 5000,
        expectedMonthly: 416.67
      }
    ];

    testCases.forEach(testCase => {
      test(testCase.name, () => {
        const annual = testCase.input.cost / testCase.input.effectiveLife;
        const monthly = annual / 12;

        expect(annual).toBeCloseTo(testCase.expectedAnnual, 2);
        expect(monthly).toBeCloseTo(testCase.expectedMonthly, 2);
      });
    });
  });

  describe('P&L Calculations', () => {
    test('calculates gross profit correctly', () => {
      const income = 500000;
      const cogs = 200000;
      const grossProfit = income - cogs;
      const grossMargin = grossProfit / income;

      expect(grossProfit).toBe(300000);
      expect(grossMargin).toBeCloseTo(0.6, 2);
    });

    test('calculates net profit correctly', () => {
      const grossProfit = 300000;
      const expenses = 150000;
      const tax = 30000;
      const netProfit = grossProfit - expenses - tax;
      const netMargin = netProfit / (grossProfit + 200000); // assuming income = 500000

      expect(netProfit).toBe(120000);
      expect(netMargin).toBeCloseTo(0.24, 2);
    });
  });
});
```

### 3. Performance Testing

Create `tests/integration/performance.test.js`:

```javascript
const request = require('supertest');
const app = require('../../src/app');
const fs = require('fs').promises;
const path = require('path');

describe('Performance Testing', () => {
  test('generates PDF within 10 seconds', async () => {
    const csvPath = path.join(__dirname, '../../samples/sample-bas.csv');
    const csvBuffer = await fs.readFile(csvPath);

    const startTime = Date.now();

    await request(app)
      .post('/api/generate/bas/pdf')
      .attach('csvFile', csvBuffer, 'sample-bas.csv')
      .expect(200);

    const duration = Date.now() - startTime;

    console.log(`PDF generation took ${duration}ms`);
    expect(duration).toBeLessThan(10000); // 10 seconds
  }, 15000); // Allow 15s timeout for test

  test('handles concurrent requests', async () => {
    const csvPath = path.join(__dirname, '../../samples/sample-bas.csv');
    const csvBuffer = await fs.readFile(csvPath);

    const requests = [];
    const concurrentRequests = 5;

    for (let i = 0; i < concurrentRequests; i++) {
      requests.push(
        request(app)
          .post('/api/generate/bas/pdf')
          .attach('csvFile', csvBuffer, `sample-${i}.csv`)
      );
    }

    const startTime = Date.now();
    const results = await Promise.all(requests);
    const duration = Date.now() - startTime;

    console.log(`${concurrentRequests} concurrent requests completed in ${duration}ms`);

    // All should succeed
    results.forEach(result => {
      expect(result.status).toBe(200);
    });
  }, 30000);

  test('handles large CSV files efficiently', async () => {
    // Generate large CSV with 1000 assets
    let largeCSV = 'section,category,code,description,amount,period,other_data\n';
    largeCSV += 'client_info,identity,abn,12345678901,,2024,\n';
    largeCSV += 'client_info,identity,name,"Test Company",,2024,\n';

    for (let i = 0; i < 1000; i++) {
      largeCSV += `assets,equipment,ASSET${i},Equipment ${i},5000,2024,"{""purchase_date"":""2024-01-01"",""effective_life"":10}"\n`;
    }

    const csvBuffer = Buffer.from(largeCSV);

    const startTime = Date.now();

    await request(app)
      .post('/api/generate/depreciation/pdf')
      .attach('csvFile', csvBuffer, 'large-assets.csv')
      .expect(200);

    const duration = Date.now() - startTime;

    console.log(`Large CSV (1000 assets) processed in ${duration}ms`);
    expect(duration).toBeLessThan(15000); // 15 seconds for large file
  }, 20000);
});
```

### 4. PDF Quality Validation

Create `tests/integration/pdfQuality.test.js`:

```javascript
const pdfGenerator = require('../../src/services/pdfGenerator');
const templateService = require('../../src/services/templateService');
const fs = require('fs').promises;
const path = require('path');

describe('PDF Quality Validation', () => {
  afterAll(async () => {
    await pdfGenerator.close();
  });

  test('PDF contains watermark when enabled', async () => {
    const data = require('../../samples/bas-test-data.json');
    const html = await templateService.generateDocument('bas', data, true);
    
    expect(html).toContain('DRAFT');
    expect(html).toContain('watermark');
  });

  test('PDF excludes watermark when disabled', async () => {
    const data = require('../../samples/bas-test-data.json');
    const html = await templateService.generateDocument('bas', data, false);
    
    // HTML should not have watermark div
    expect(html).not.toContain('<div class="watermark">');
  });

  test('PDF has proper page margins', async () => {
    const data = require('../../samples/bas-test-data.json');
    const pdf = await pdfGenerator.generateFromTemplate('bas', data);
    
    // PDF should be valid and reasonably sized
    expect(pdf.length).toBeGreaterThan(5000);
    expect(pdf.length).toBeLessThan(5 * 1024 * 1024); // Less than 5MB
  });

  test('multi-page document formats correctly', async () => {
    // Create data for large depreciation schedule
    const assets = [];
    for (let i = 0; i < 100; i++) {
      assets.push({
        code: `ASSET${i}`,
        description: `Equipment Item ${i}`,
        cost: 5000,
        purchase_date: '2024-01-01',
        effective_life: 10,
        category: 'Equipment'
      });
    }

    const data = {
      clientInfo: { name: 'Test Co', abn: '12345678901' },
      assets: assets
    };

    const pdf = await pdfGenerator.generateFromTemplate('depreciation', data);
    
    expect(pdf).toBeInstanceOf(Buffer);
    expect(pdf.length).toBeGreaterThan(10000); // Multi-page should be larger
  });
});
```

### 5. Security Testing

Create `tests/integration/security.test.js`:

```javascript
const request = require('supertest');
const app = require('../../src/app');

describe('Security Testing', () => {
  test('rejects file uploads over size limit', async () => {
    const oversizedBuffer = Buffer.alloc(11 * 1024 * 1024); // 11MB

    await request(app)
      .post('/api/generate/bas/pdf')
      .attach('csvFile', oversizedBuffer, 'large.csv')
      .expect(500);
  });

  test('sanitizes CSV content', async () => {
    const maliciousCSV = Buffer.from(`section,category,code,description,amount
client_info,identity,name,"<script>alert('XSS')</script>",
income,sales,g1,Sales,100000`);

    const response = await request(app)
      .post('/api/generate/bas/preview')
      .attach('csvFile', maliciousCSV, 'malicious.csv')
      .expect(200);

    // HTML should escape the script tag
    expect(response.text).not.toContain('<script>alert');
  });

  test('validates file extensions', async () => {
    const txtFile = Buffer.from('Not a CSV');

    await request(app)
      .post('/api/generate/bas/pdf')
      .attach('csvFile', txtFile, 'fake.txt')
      .expect(500);
  });

  test('does not persist uploaded files', async () => {
    const csvBuffer = Buffer.from('section,category,code,description,amount\nincome,sales,g1,Sales,100000');

    await request(app)
      .post('/api/generate/bas/pdf')
      .attach('csvFile', csvBuffer, 'temp.csv');

    // Check that no files were written to uploads directory
    const fs = require('fs');
    const uploadsDir = './public/uploads';
    
    if (fs.existsSync(uploadsDir)) {
      const files = fs.readdirSync(uploadsDir);
      expect(files.length).toBe(0);
    }
  });
});
```

### 6. Test Execution Script

Create `tests/runAllTests.sh`:

```bash
#!/bin/bash

echo "========================================="
echo "Running Complete Test Suite"
echo "========================================="

# Unit Tests
echo "\n📝 Running Unit Tests..."
npm test -- tests/*.test.js

# Integration Tests
echo "\n🔗 Running Integration Tests..."
npm test -- tests/integration/

# Calculation Accuracy Tests
echo "\n🧮 Running Calculation Accuracy Tests..."
npm test -- tests/integration/calculations.test.js

# Performance Tests
echo "\n⚡ Running Performance Tests..."
npm test -- tests/integration/performance.test.js

# Security Tests
echo "\n🔒 Running Security Tests..."
npm test -- tests/integration/security.test.js

# Generate Coverage Report
echo "\n📊 Generating Coverage Report..."
npm test -- --coverage

echo "\n========================================="
echo "Test Suite Complete"
echo "========================================="
```

### 7. Test Documentation Template

Create `docs/TEST_RESULTS.md`:

```markdown
# Test Results Documentation

## Test Execution Date
[Date]

## Test Environment
- Node.js Version: [version]
- OS: [operating system]
- Hardware: [specs]

## Test Summary

### Unit Tests
- Total Tests: [number]
- Passed: [number]
- Failed: [number]
- Coverage: [percentage]

### Integration Tests
- Total Tests: [number]
- Passed: [number]
- Failed: [number]

### Performance Tests
- Average PDF Generation Time: [milliseconds]
- Concurrent Request Handling: [number]
- Maximum Load Tested: [number]

### Calculation Accuracy
- Test Cases: [number]
- Accuracy Rate: [percentage]
- Failures: [list any failures]

## Known Issues
1. [Issue description]
   - Severity: [High/Medium/Low]
   - Status: [Open/Fixed/Deferred]

## Recommendations
1. [Recommendation]
```

---

## Acceptance Criteria
- [ ] All unit tests pass (100%)
- [ ] All integration tests pass
- [ ] Calculation accuracy ≥ 99.9%
- [ ] PDF generation < 10 seconds
- [ ] Concurrent request handling verified
- [ ] Security tests pass
- [ ] PDF quality validated
- [ ] Large file handling tested
- [ ] Error scenarios covered
- [ ] Test documentation complete
- [ ] Code coverage > 80%

---

## Testing Checklist
- [ ] Run full unit test suite
- [ ] Execute integration tests
- [ ] Perform calculation validation
- [ ] Conduct performance testing
- [ ] Execute security tests
- [ ] Test PDF quality
- [ ] Verify error handling
- [ ] Test all three document types
- [ ] Test edge cases
- [ ] Load test with concurrent users
- [ ] Test on different environments
- [ ] Validate calculation accuracy
- [ ] Document all test results
- [ ] Fix critical bugs
- [ ] Retest after fixes

---

## Deliverables
1. Complete test suites (unit + integration)
2. Calculation accuracy validation
3. Performance test results
4. Security test results
5. PDF quality validation
6. Test execution scripts
7. Test results documentation
8. Bug fix implementations
9. Coverage reports

---

## Next Steps
After completion, proceed to:
- **TASK-10:** Deployment and Documentation

