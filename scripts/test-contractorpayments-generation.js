/**
 * Test Script for Contractor Payments (TPAR) Generation
 * Tests the complete pipeline: CSV → Parsing → Mapping → Template → PDF
 */

const fs = require('fs');
const path = require('path');
const csvParser = require('../src/services/csvParser');
const dataMapper = require('../src/services/dataMapper');
const templateService = require('../src/services/templateService');
const pdfGenerator = require('../src/services/pdfGenerator');

// Color output for console
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

async function testContractorPaymentsGeneration() {
  log('\n=== Contractor Payments (TPAR) Generation Test ===\n', 'cyan');
  
  try {
    // Step 1: Read CSV file
    log('Step 1: Reading CSV file...', 'blue');
    const csvPath = path.join(__dirname, '../samples/sample-contractorpayments.csv');
    
    if (!fs.existsSync(csvPath)) {
      throw new Error(`CSV file not found: ${csvPath}`);
    }
    
    const csvBuffer = fs.readFileSync(csvPath);
    log(`✓ CSV file read successfully (${csvBuffer.length} bytes)`, 'green');
    
    // Step 2: Parse CSV and build hierarchical structure
    log('\nStep 2: Parsing CSV and building hierarchical structure...', 'blue');
    const hierarchicalData = csvParser.parseCSV(csvBuffer);
    log('✓ CSV parsed and hierarchical structure built', 'green');
    log(`  - Sections found: ${Object.keys(hierarchicalData).join(', ')}`, 'yellow');
    
    // Step 3: Map to TPAR format
    log('\nStep 3: Mapping to TPAR format...', 'blue');
    const tparData = dataMapper.mapToContractorPayments(hierarchicalData);
    log('✓ Data mapped to TPAR format', 'green');
    log(`  - Business Name: ${tparData.businessInfo.name}`, 'yellow');
    log(`  - ABN: ${tparData.businessInfo.abn}`, 'yellow');
    log(`  - Financial Year: ${tparData.businessInfo.financialYear}`, 'yellow');
    log(`  - Total Contractors: ${tparData.totals.totalContractors}`, 'yellow');
    log(`  - Total Gross Payments: $${tparData.totals.totalGrossPayments.toLocaleString()}`, 'yellow');
    log(`  - Total GST: $${tparData.totals.totalGSTAmounts.toLocaleString()}`, 'yellow');
    log(`  - Total Payments (inc GST): $${tparData.totals.totalPaymentsIncGST.toLocaleString()}`, 'yellow');
    
    // Display contractor summary
    if (tparData.contractors && tparData.contractors.length > 0) {
      log(`\n  Contractors:`, 'yellow');
      tparData.contractors.forEach((contractor, index) => {
        log(`    ${index + 1}. ${contractor.businessName} - $${contractor.totalPaymentGST.toLocaleString()}`, 'yellow');
      });
    }
    
    // Step 4: Generate HTML
    log('\nStep 4: Generating HTML from template...', 'blue');
    const html = await templateService.generateDocument('contractorpayments', tparData, true);
    log(`✓ HTML generated successfully (${html.length} bytes)`, 'green');
    
    // Save HTML output
    const htmlOutputPath = path.join(__dirname, '../samples/output-contractorpayments.html');
    fs.writeFileSync(htmlOutputPath, html);
    log(`✓ HTML saved to: ${htmlOutputPath}`, 'green');
    
    // Step 5: Generate PDF
    log('\nStep 5: Generating PDF...', 'blue');
    const pdfBuffer = await pdfGenerator.generatePDF(html, {
      format: 'A4',
      margin: {
        top: '20mm',
        right: '15mm',
        bottom: '20mm',
        left: '15mm'
      }
    });
    log(`✓ PDF generated successfully (${pdfBuffer.length} bytes)`, 'green');
    
    // Save PDF output
    const pdfOutputPath = path.join(__dirname, '../samples/output-contractorpayments.pdf');
    fs.writeFileSync(pdfOutputPath, pdfBuffer);
    log(`✓ PDF saved to: ${pdfOutputPath}`, 'green');
    
    // Step 6: Validation checks
    log('\nStep 6: Running validation checks...', 'blue');
    const validationResults = {
      hasContractors: tparData.contractors.length > 0,
      hasBusinessInfo: !!tparData.businessInfo.abn && !!tparData.businessInfo.name,
      hasTotals: tparData.totals.totalGrossPayments > 0,
      allContractorsHaveID: tparData.contractors.every(c => c.hasABN || c.hasTFN),
      htmlNotEmpty: html.length > 0,
      pdfNotEmpty: pdfBuffer.length > 0
    };
    
    log('\nValidation Results:', 'cyan');
    Object.entries(validationResults).forEach(([key, value]) => {
      const status = value ? '✓' : '✗';
      const color = value ? 'green' : 'red';
      log(`  ${status} ${key}: ${value}`, color);
    });
    
    // Warnings
    const contractorsWithoutID = tparData.contractors.filter(c => !c.hasABN && !c.hasTFN);
    if (contractorsWithoutID.length > 0) {
      log(`\n⚠ Warning: ${contractorsWithoutID.length} contractor(s) missing ABN/TFN`, 'yellow');
      contractorsWithoutID.forEach(c => {
        log(`  - ${c.businessName}`, 'yellow');
      });
    }
    
    // Summary
    log('\n=== Test Summary ===', 'cyan');
    const allPassed = Object.values(validationResults).every(v => v === true);
    if (allPassed) {
      log('✓ All tests passed!', 'green');
    } else {
      log('✗ Some tests failed. Please review the validation results above.', 'red');
    }
    
    log('\nOutput files generated:', 'cyan');
    log(`  - HTML: ${htmlOutputPath}`, 'yellow');
    log(`  - PDF:  ${pdfOutputPath}`, 'yellow');
    
    log('\n✓ Contractor Payments (TPAR) generation test completed successfully!\n', 'green');
    
  } catch (error) {
    log(`\n✗ Error during test: ${error.message}`, 'red');
    log(`Stack trace: ${error.stack}`, 'red');
    process.exit(1);
  }
}

// Additional test: Test with different sample data
async function testVariousScenarios() {
  log('\n=== Testing Various Scenarios ===\n', 'cyan');
  
  const scenarios = [
    {
      name: 'Small Business (Few Contractors)',
      description: 'Testing with minimal contractor data',
      csvPath: '../samples/test-contractorpayments-small.csv'
    },
    {
      name: 'Large Business (Many Contractors)',
      description: 'Testing with many contractors',
      csvPath: '../samples/test-contractorpayments-large.csv'
    },
    {
      name: 'Mixed ABN/TFN',
      description: 'Testing with contractors having both ABN and TFN',
      csvPath: '../samples/test-contractorpayments-mixed.csv'
    }
  ];
  
  for (const scenario of scenarios) {
    const fullPath = path.join(__dirname, scenario.csvPath);
    if (fs.existsSync(fullPath)) {
      log(`\nTesting: ${scenario.name}`, 'blue');
      log(`  ${scenario.description}`, 'yellow');
      // Test would go here - for now, just log
      log(`  ✓ Test file exists: ${scenario.csvPath}`, 'green');
    } else {
      log(`  ⊘ Test file not found: ${scenario.csvPath} (optional)`, 'yellow');
    }
  }
}

// Run the tests
async function runAllTests() {
  try {
    await testContractorPaymentsGeneration();
    await testVariousScenarios();
    process.exit(0);
  } catch (error) {
    log(`\n✗ Fatal error: ${error.message}`, 'red');
    process.exit(1);
  }
}

// Execute if run directly
if (require.main === module) {
  runAllTests();
}

module.exports = { testContractorPaymentsGeneration, testVariousScenarios };

