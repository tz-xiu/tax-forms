/**
 * Test script for depreciation schedule generation
 * Usage: node scripts/test-depreciation-generation.js
 */

const fs = require('fs').promises;
const path = require('path');
const csvParser = require('../src/services/csvParser');
const dataMapper = require('../src/services/dataMapper');
const templateService = require('../src/services/templateService');

async function testDepreciationGeneration() {
  console.log('🧪 Testing Depreciation Schedule Generation\n');
  console.log('='.repeat(60));

  try {
    // Step 1: Load sample CSV
    console.log('\n📄 Step 1: Loading sample CSV file...');
    const csvPath = path.join(__dirname, '../samples/sample-depreciation.csv');
    const csvBuffer = await fs.readFile(csvPath);
    console.log(`✓ Loaded: ${csvPath}`);
    console.log(`  Size: ${csvBuffer.length} bytes`);

    // Step 2: Parse CSV
    console.log('\n🔍 Step 2: Parsing CSV data...');
    const hierarchicalData = csvParser.parseCSV(csvBuffer);
    console.log('✓ CSV parsed successfully');
    console.log(`  Sections found: ${Object.keys(hierarchicalData).join(', ')}`);

    // Display assets found
    if (hierarchicalData.assets) {
      const assetCount = Object.keys(hierarchicalData.assets).reduce((count, category) => {
        const categoryData = hierarchicalData.assets[category];
        return count + (typeof categoryData === 'object' ? Object.keys(categoryData).length : 1);
      }, 0);
      console.log(`  Assets found: ${assetCount}`);
    }

    // Step 3: Map to depreciation format
    console.log('\n🗺️  Step 3: Mapping data to depreciation format...');
    const depreciationData = dataMapper.mapToDepreciation(hierarchicalData);
    console.log('✓ Data mapped successfully');
    console.log(`  Client: ${depreciationData.clientInfo.name}`);
    console.log(`  ABN: ${depreciationData.clientInfo.abn}`);
    console.log(`  Period: ${depreciationData.period}`);
    console.log(`  Assets: ${depreciationData.assets.length}`);

    // Display asset summary
    console.log('\n📊 Asset Summary:');
    depreciationData.assets.forEach((asset, index) => {
      const annualDep = asset.cost / asset.effective_life;
      console.log(`  ${index + 1}. ${asset.code}: ${asset.description}`);
      console.log(`     Cost: $${asset.cost.toFixed(2)}, Life: ${asset.effective_life} years`);
      console.log(`     Annual Depreciation: $${annualDep.toFixed(2)}`);
    });

    // Display totals
    console.log('\n💰 Totals:');
    console.log(`  Total Cost: $${depreciationData.totals.totalCost.toFixed(2)}`);
    console.log(`  Total Annual Depreciation: $${depreciationData.totals.totalAnnualDepreciation.toFixed(2)}`);
    console.log(`  Total Monthly Depreciation: $${depreciationData.totals.totalMonthlyDepreciation.toFixed(2)}`);

    // Display categories
    if (depreciationData.categories) {
      console.log('\n📁 Categories:');
      depreciationData.categories.forEach(category => {
        console.log(`  ${category.name}: ${category.assets.length} asset(s)`);
      });
    }

    // Step 4: Generate HTML
    console.log('\n🎨 Step 4: Generating HTML from template...');
    const html = await templateService.generateDocument('depreciation', depreciationData, true);
    console.log('✓ HTML generated successfully');
    console.log(`  HTML size: ${html.length} characters`);

    // Step 5: Save output
    console.log('\n💾 Step 5: Saving output...');
    const outputPath = path.join(__dirname, '../samples/output-depreciation.html');
    await fs.writeFile(outputPath, html, 'utf-8');
    console.log(`✓ Saved to: ${outputPath}`);

    // Step 6: Verify HTML content
    console.log('\n✅ Step 6: Verifying HTML content...');
    const checks = [
      { name: 'Contains title', test: html.includes('Depreciation Schedule') },
      { name: 'Contains client name', test: html.includes(depreciationData.clientInfo.name) },
      { name: 'Contains DRAFT watermark', test: html.includes('DRAFT') },
      { name: 'Contains first asset', test: html.includes(depreciationData.assets[0].code) },
      { name: 'Contains methodology', test: html.includes('Straight-Line Depreciation') },
      { name: 'Contains summary statistics', test: html.includes('Summary Statistics') },
      { name: 'Contains review checklist', test: html.includes('Review Checklist') }
    ];

    let allPassed = true;
    checks.forEach(check => {
      const status = check.test ? '✓' : '✗';
      console.log(`  ${status} ${check.name}`);
      if (!check.test) allPassed = false;
    });

    // Summary
    console.log('\n' + '='.repeat(60));
    if (allPassed) {
      console.log('✅ All tests passed! Depreciation schedule generated successfully.');
      console.log(`\n📄 View the output at: ${outputPath}`);
      console.log('💡 Open the file in a browser to see the formatted schedule.');
    } else {
      console.log('⚠️  Some checks failed. Review the output.');
    }
    console.log('='.repeat(60));

  } catch (error) {
    console.error('\n❌ Error during test:');
    console.error(`  ${error.name}: ${error.message}`);
    if (error.stack) {
      console.error('\n📋 Stack trace:');
      console.error(error.stack);
    }
    process.exit(1);
  }
}

// Run test
if (require.main === module) {
  testDepreciationGeneration()
    .then(() => {
      console.log('\n✨ Test completed successfully!\n');
      process.exit(0);
    })
    .catch(error => {
      console.error('\n💥 Test failed:', error);
      process.exit(1);
    });
}

module.exports = testDepreciationGeneration;

