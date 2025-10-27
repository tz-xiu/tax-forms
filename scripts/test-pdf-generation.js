/**
 * Test Script for PDF Generation
 * Generates sample PDFs for all document types
 */

const fs = require('fs').promises;
const path = require('path');
const pdfGenerator = require('../src/services/pdfGenerator');

async function testPDFGeneration() {
  console.log('╔═══════════════════════════════════════════════════════════╗');
  console.log('║         PDF Generation Test - All Document Types         ║');
  console.log('╚═══════════════════════════════════════════════════════════╝\n');

  const outputDir = path.join(__dirname, '../samples');
  const results = [];

  try {
    // Test 1: BAS PDF
    console.log('📄 Testing BAS PDF Generation...');
    const basDataPath = path.join(__dirname, '../samples/bas-test-data.json');
    const basData = JSON.parse(await fs.readFile(basDataPath, 'utf-8'));
    
    const startBAS = Date.now();
    const basPDF = await pdfGenerator.generateFromTemplate('bas', basData);
    const basDuration = Date.now() - startBAS;
    
    const basOutputPath = path.join(outputDir, 'output-bas.pdf');
    await fs.writeFile(basOutputPath, basPDF);
    
    results.push({
      document: 'BAS',
      success: true,
      duration: basDuration,
      size: basPDF.length,
      path: basOutputPath
    });
    console.log(`   ✓ BAS PDF generated successfully (${basDuration}ms, ${(basPDF.length / 1024).toFixed(2)} KB)`);
    console.log(`   → Saved to: ${basOutputPath}\n`);

    // Test 2: Depreciation PDF
    console.log('📊 Testing Depreciation Schedule PDF Generation...');
    const depDataPath = path.join(__dirname, '../samples/depreciation-test-data.json');
    const depData = JSON.parse(await fs.readFile(depDataPath, 'utf-8'));
    
    const startDep = Date.now();
    const depPDF = await pdfGenerator.generateFromTemplate('depreciation', depData);
    const depDuration = Date.now() - startDep;
    
    const depOutputPath = path.join(outputDir, 'output-depreciation.pdf');
    await fs.writeFile(depOutputPath, depPDF);
    
    results.push({
      document: 'Depreciation',
      success: true,
      duration: depDuration,
      size: depPDF.length,
      path: depOutputPath
    });
    console.log(`   ✓ Depreciation PDF generated successfully (${depDuration}ms, ${(depPDF.length / 1024).toFixed(2)} KB)`);
    console.log(`   → Saved to: ${depOutputPath}\n`);

    // Test 3: Profit & Loss PDF
    console.log('💰 Testing P&L PDF Generation...');
    const plDataPath = path.join(__dirname, '../samples/profitloss-test-data.json');
    const plData = JSON.parse(await fs.readFile(plDataPath, 'utf-8'));
    
    const startPL = Date.now();
    const plPDF = await pdfGenerator.generateFromTemplate('profitloss', plData);
    const plDuration = Date.now() - startPL;
    
    const plOutputPath = path.join(outputDir, 'output-profitloss.pdf');
    await fs.writeFile(plOutputPath, plPDF);
    
    results.push({
      document: 'P&L',
      success: true,
      duration: plDuration,
      size: plPDF.length,
      path: plOutputPath
    });
    console.log(`   ✓ P&L PDF generated successfully (${plDuration}ms, ${(plPDF.length / 1024).toFixed(2)} KB)`);
    console.log(`   → Saved to: ${plOutputPath}\n`);

    // Test 4: PDF without watermark
    console.log('📝 Testing PDF without DRAFT watermark...');
    const startNoDraft = Date.now();
    const noDraftPDF = await pdfGenerator.generateFromTemplate('bas', basData, {
      includeDraftWatermark: false
    });
    const noDraftDuration = Date.now() - startNoDraft;
    
    const noDraftPath = path.join(outputDir, 'output-bas-no-watermark.pdf');
    await fs.writeFile(noDraftPath, noDraftPDF);
    
    results.push({
      document: 'BAS (No Watermark)',
      success: true,
      duration: noDraftDuration,
      size: noDraftPDF.length,
      path: noDraftPath
    });
    console.log(`   ✓ PDF without watermark generated successfully (${noDraftDuration}ms, ${(noDraftPDF.length / 1024).toFixed(2)} KB)`);
    console.log(`   → Saved to: ${noDraftPath}\n`);

    // Summary
    console.log('═══════════════════════════════════════════════════════════');
    console.log('                       TEST SUMMARY                        ');
    console.log('═══════════════════════════════════════════════════════════\n');
    
    console.log('Document Type          | Duration | Size     | Status');
    console.log('─────────────────────────────────────────────────────────');
    results.forEach(result => {
      const duration = `${result.duration}ms`.padEnd(8);
      const size = `${(result.size / 1024).toFixed(2)} KB`.padEnd(8);
      const status = result.success ? '✓ PASS' : '✗ FAIL';
      console.log(`${result.document.padEnd(22)} | ${duration} | ${size} | ${status}`);
    });
    console.log('─────────────────────────────────────────────────────────\n');
    
    const totalDuration = results.reduce((sum, r) => sum + r.duration, 0);
    const totalSize = results.reduce((sum, r) => sum + r.size, 0);
    const passCount = results.filter(r => r.success).length;
    
    console.log(`Total Tests: ${results.length}`);
    console.log(`Passed: ${passCount}`);
    console.log(`Failed: ${results.length - passCount}`);
    console.log(`Total Duration: ${totalDuration}ms`);
    console.log(`Total Size: ${(totalSize / 1024).toFixed(2)} KB\n`);
    
    // Performance check
    const avgDuration = totalDuration / results.length;
    if (avgDuration < 5000) {
      console.log('⚡ Performance: EXCELLENT (avg < 5s per PDF)');
    } else if (avgDuration < 10000) {
      console.log('✓ Performance: GOOD (avg < 10s per PDF)');
    } else {
      console.log('⚠ Performance: NEEDS IMPROVEMENT (avg > 10s per PDF)');
    }
    
    console.log('\n✅ All PDF generation tests completed successfully!\n');
    console.log('Next Steps:');
    console.log('1. Open the generated PDFs in the samples/ directory');
    console.log('2. Verify formatting, layout, and content accuracy');
    console.log('3. Check that calculations are correct');
    console.log('4. Verify watermark appears on draft versions\n');

  } catch (error) {
    console.error('\n❌ Error during PDF generation test:', error);
    console.error(error.stack);
    process.exit(1);
  } finally {
    // Clean up
    await pdfGenerator.close();
    console.log('Browser closed.');
  }
}

// Run the test
if (require.main === module) {
  testPDFGeneration()
    .then(() => {
      console.log('Test script completed.');
      process.exit(0);
    })
    .catch(error => {
      console.error('Test script failed:', error);
      process.exit(1);
    });
}

module.exports = { testPDFGeneration };

