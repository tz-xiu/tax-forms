/**
 * Test script for Profit & Loss Statement generation
 * Usage: node scripts/test-profitloss-generation.js
 */

const fs = require('fs').promises;
const path = require('path');
const csvParser = require('../src/services/csvParser');
const dataMapper = require('../src/services/dataMapper');
const templateService = require('../src/services/templateService');

async function testProfitLossGeneration() {
  console.log('🧪 Testing Profit & Loss Statement Generation\n');
  console.log('='.repeat(60));

  try {
    // Step 1: Load sample CSV
    console.log('\n📄 Step 1: Loading sample CSV file...');
    const csvPath = path.join(__dirname, '../samples/sample-profitloss.csv');
    const csvBuffer = await fs.readFile(csvPath);
    console.log(`✓ Loaded: ${csvPath}`);
    console.log(`  Size: ${csvBuffer.length} bytes`);

    // Step 2: Parse CSV
    console.log('\n🔍 Step 2: Parsing CSV data...');
    const hierarchicalData = csvParser.parseCSV(csvBuffer);
    console.log('✓ CSV parsed successfully');
    console.log(`  Sections found: ${Object.keys(hierarchicalData).join(', ')}`);

    // Step 3: Map to P&L format
    console.log('\n🗺️  Step 3: Mapping data to P&L format...');
    const plData = dataMapper.mapToProfitLoss(hierarchicalData);
    console.log('✓ Data mapped successfully');
    console.log(`  Client: ${plData.clientInfo.name}`);
    console.log(`  ABN: ${plData.clientInfo.abn}`);
    console.log(`  Period: ${plData.period}`);

    // Display income summary
    console.log('\n💰 Income Summary:');
    console.log(`  Sales: ${plData.income.sales.length} item(s)`);
    plData.income.sales.forEach(item => {
      console.log(`    - ${item.description}: $${item.amount.toFixed(2)}`);
    });
    console.log(`  Services: ${plData.income.services.length} item(s)`);
    plData.income.services.forEach(item => {
      console.log(`    - ${item.description}: $${item.amount.toFixed(2)}`);
    });
    console.log(`  Interest: ${plData.income.interest.length} item(s)`);
    plData.income.interest.forEach(item => {
      console.log(`    - ${item.description}: $${item.amount.toFixed(2)}`);
    });
    console.log(`  Other: ${plData.income.other.length} item(s)`);
    plData.income.other.forEach(item => {
      console.log(`    - ${item.description}: $${item.amount.toFixed(2)}`);
    });
    console.log(`  TOTAL INCOME: $${plData.income.total.toFixed(2)}`);

    // Display expense summary
    console.log('\n💸 Expense Summary:');
    console.log(`  COGS: ${plData.expenses.cogs.length} item(s)`);
    const cogsTotal = plData.expenses.cogs.reduce((sum, item) => sum + item.amount, 0);
    if (cogsTotal > 0) {
      console.log(`    Total COGS: $${cogsTotal.toFixed(2)}`);
    }
    console.log(`  Operating: ${plData.expenses.operating.length} item(s)`);
    console.log(`  Administrative: ${plData.expenses.administrative.length} item(s)`);
    console.log(`  Depreciation: ${plData.expenses.depreciation.length} item(s)`);
    console.log(`  Interest: ${plData.expenses.interest.length} item(s)`);
    console.log(`  Other: ${plData.expenses.other.length} item(s)`);
    console.log(`  TOTAL EXPENSES: $${plData.expenses.total.toFixed(2)}`);

    // Display calculations
    console.log('\n📊 Financial Calculations:');
    console.log(`  Total Income: $${plData.calculations.totalIncome.toFixed(2)}`);
    console.log(`  Total Expenses: $${plData.calculations.totalExpenses.toFixed(2)}`);
    console.log(`  Net Profit: $${plData.calculations.netProfit.toFixed(2)}`);
    console.log(`  Profit Margin: ${plData.calculations.profitMargin.toFixed(2)}%`);
    console.log(`  Status: ${plData.calculations.isProfitable ? '✓ Profitable' : '✗ Loss'}`);

    // Calculate additional metrics
    if (plData.expenses.cogs.length > 0) {
      const grossProfit = plData.income.total - cogsTotal;
      const grossMargin = (grossProfit / plData.income.total) * 100;
      console.log(`  Gross Profit: $${grossProfit.toFixed(2)}`);
      console.log(`  Gross Margin: ${grossMargin.toFixed(2)}%`);
    }

    // Step 4: Generate HTML
    console.log('\n🎨 Step 4: Generating HTML from template...');
    const html = await templateService.generateDocument('profitloss', plData, true);
    console.log('✓ HTML generated successfully');
    console.log(`  HTML size: ${html.length} characters`);

    // Step 5: Save output
    console.log('\n💾 Step 5: Saving output...');
    const outputPath = path.join(__dirname, '../samples/output-profitloss.html');
    await fs.writeFile(outputPath, html, 'utf-8');
    console.log(`✓ Saved to: ${outputPath}`);

    // Step 6: Verify HTML content
    console.log('\n✅ Step 6: Verifying HTML content...');
    const checks = [
      { name: 'Contains title', test: html.includes('Profit & Loss Statement') },
      { name: 'Contains client name', test: html.includes(plData.clientInfo.name) },
      { name: 'Contains DRAFT watermark', test: html.includes('DRAFT') },
      { name: 'Contains total income', test: html.includes('TOTAL INCOME') },
      { name: 'Contains total expenses', test: html.includes('TOTAL OPERATING EXPENSES') },
      { name: 'Contains net profit', test: html.includes('NET PROFIT') },
      { name: 'Contains financial ratios', test: html.includes('Financial Ratios') },
      { name: 'Contains gross profit margin', test: html.includes('Gross Profit Margin') },
      { name: 'Contains accounting notes', test: html.includes('Notes and Accounting Policies') }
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
      console.log('✅ All tests passed! P&L statement generated successfully.');
      console.log(`\n📄 View the output at: ${outputPath}`);
      console.log('💡 Open the file in a browser to see the formatted statement.');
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
  testProfitLossGeneration()
    .then(() => {
      console.log('\n✨ Test completed successfully!\n');
      process.exit(0);
    })
    .catch(error => {
      console.error('\n💥 Test failed:', error);
      process.exit(1);
    });
}

module.exports = testProfitLossGeneration;

