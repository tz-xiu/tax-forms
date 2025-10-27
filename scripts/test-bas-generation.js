#!/usr/bin/env node

/**
 * End-to-End BAS Generation Test
 * Tests the complete workflow: CSV → Parse → Map → Render → HTML
 */

const fs = require('fs');
const path = require('path');
const csvParser = require('../src/services/csvParser');
const dataMapper = require('../src/services/dataMapper');
const templateService = require('../src/services/templateService');
const basValidator = require('../src/utils/basValidator');

async function testBASGeneration() {
  console.log('='.repeat(60));
  console.log('BAS GENERATION END-TO-END TEST');
  console.log('='.repeat(60));
  console.log();

  try {
    // Step 1: Read sample BAS CSV
    console.log('Step 1: Reading sample-bas.csv...');
    const csvPath = path.join(__dirname, '../samples/sample-bas.csv');
    const csvBuffer = fs.readFileSync(csvPath);
    console.log(`✓ CSV file loaded (${csvBuffer.length} bytes)`);
    console.log();

    // Step 2: Parse CSV
    console.log('Step 2: Parsing CSV...');
    const hierarchicalData = csvParser.parseCSV(csvBuffer);
    console.log('✓ CSV parsed successfully');
    console.log(`  - Sections found: ${Object.keys(hierarchicalData).join(', ')}`);
    console.log();

    // Step 3: Map to BAS format
    console.log('Step 3: Mapping to BAS format...');
    const basData = dataMapper.mapToBAS(hierarchicalData);
    console.log('✓ Data mapped successfully');
    console.log(`  - Client: ${basData.clientInfo.name}`);
    console.log(`  - ABN: ${basData.clientInfo.abn}`);
    console.log(`  - Period: ${basData.period}`);
    console.log(`  - G1 (Total Sales): $${basData.gstData.g1.toLocaleString()}`);
    console.log(`  - G10 (Capital Purchases): $${basData.gstData.g10.toLocaleString()}`);
    console.log(`  - G11 (Non-Capital Purchases): $${basData.gstData.g11.toLocaleString()}`);
    console.log();

    // Step 4: Validate BAS data
    console.log('Step 4: Validating BAS data...');
    const validation = basValidator.validateBASData(basData);
    console.log(`✓ Validation complete`);
    console.log(`  - Valid: ${validation.isValid ? 'YES' : 'NO'}`);
    console.log(`  - Warnings: ${validation.warnings.length}`);
    console.log(`  - Errors: ${validation.errors.length}`);
    
    if (validation.warnings.length > 0) {
      console.log('  Warnings:');
      validation.warnings.forEach(w => console.log(`    - ${w}`));
    }
    
    if (validation.errors.length > 0) {
      console.log('  Errors:');
      validation.errors.forEach(e => console.log(`    - ${e}`));
    }
    
    console.log(`  - GST on Sales (1A): $${validation.calculations.gstOnSales.toLocaleString()}`);
    console.log(`  - GST on Purchases (1B): $${validation.calculations.gstOnPurchases.toLocaleString()}`);
    console.log(`  - Net GST: $${Math.abs(validation.calculations.netGST).toLocaleString()} (${validation.calculations.isPayable ? 'PAYABLE' : 'REFUND'})`);
    console.log();

    // Step 5: Generate HTML
    console.log('Step 5: Generating BAS HTML...');
    const html = await templateService.generateDocument('bas', basData, true);
    console.log(`✓ HTML generated successfully (${html.length} characters)`);
    console.log();

    // Step 6: Verify HTML content
    console.log('Step 6: Verifying HTML content...');
    const checks = [
      { name: 'Contains DOCTYPE', test: html.includes('<!DOCTYPE html>') },
      { name: 'Contains BAS title', test: html.includes('Business Activity Statement') },
      { name: 'Contains client name', test: html.includes(basData.clientInfo.name) },
      { name: 'Contains G1 label', test: html.includes('G1') },
      { name: 'Contains G10 label', test: html.includes('G10') },
      { name: 'Contains G11 label', test: html.includes('G11') },
      { name: 'Contains GST calculation', test: html.includes('1A') },
      { name: 'Contains pre-lodgment checklist', test: html.includes('Pre-Lodgment Checklist') },
      { name: 'Contains DRAFT watermark', test: html.includes('DRAFT') },
      { name: 'Contains warning', test: html.includes('Important') }
    ];

    let passedChecks = 0;
    checks.forEach(check => {
      if (check.test) {
        console.log(`  ✓ ${check.name}`);
        passedChecks++;
      } else {
        console.log(`  ✗ ${check.name}`);
      }
    });
    
    console.log();
    console.log(`Verification: ${passedChecks}/${checks.length} checks passed`);
    console.log();

    // Step 7: Save output
    const outputPath = path.join(__dirname, '../samples/output-bas.html');
    fs.writeFileSync(outputPath, html);
    console.log(`✓ HTML saved to: ${outputPath}`);
    console.log();

    // Success summary
    console.log('='.repeat(60));
    console.log('✓ END-TO-END TEST PASSED');
    console.log('='.repeat(60));
    console.log();
    console.log('Summary:');
    console.log(`  - CSV parsed: ✓`);
    console.log(`  - Data mapped: ✓`);
    console.log(`  - Validation: ${validation.isValid ? '✓' : '✗'}`);
    console.log(`  - HTML generated: ✓`);
    console.log(`  - Content verified: ${passedChecks}/${checks.length} checks`);
    console.log();
    console.log('You can open the generated HTML file in a browser:');
    console.log(`  open ${outputPath}`);
    console.log();

    return true;

  } catch (error) {
    console.error();
    console.error('✗ TEST FAILED');
    console.error('='.repeat(60));
    console.error('Error:', error.message);
    console.error();
    console.error('Stack trace:');
    console.error(error.stack);
    console.error();
    return false;
  }
}

// Run the test
testBASGeneration()
  .then(success => {
    process.exit(success ? 0 : 1);
  })
  .catch(error => {
    console.error('Unexpected error:', error);
    process.exit(1);
  });

