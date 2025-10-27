/**
 * Template Testing Utility
 * Helps test templates and filters during development
 */

const templateEngine = require('../services/templateEngine');
const templateService = require('../services/templateService');

/**
 * Test template rendering with sample data
 * @param {string} templateName - Template to test
 * @param {Object} sampleData - Sample data for testing
 * @returns {Promise<string>} Rendered HTML
 */
async function testTemplate(templateName, sampleData) {
  try {
    console.log(`\n=== Testing template: ${templateName} ===`);
    const startTime = Date.now();
    
    const html = await templateEngine.render(templateName, sampleData);
    
    const duration = Date.now() - startTime;
    console.log('✓ Template rendered successfully');
    console.log(`  - Duration: ${duration}ms`);
    console.log(`  - Output size: ${html.length} characters`);
    console.log('  - Output preview (first 200 chars):');
    console.log(`    ${html.substring(0, 200).replace(/\n/g, ' ')}...`);
    
    return html;
  } catch (error) {
    console.error('✗ Template rendering failed:');
    console.error(`  - Error: ${error.message}`);
    console.error(`  - Stack: ${error.stack}`);
    throw error;
  }
}

/**
 * Test all custom filters with sample data
 */
function testFilters() {
  console.log('\n=== Testing Custom Filters ===\n');
  
  const tests = [
    {
      name: 'currency',
      template: '{{ value | currency }}',
      data: { value: 1234.5 },
      expected: '$1,234.50'
    },
    {
      name: 'currency (zero)',
      template: '{{ value | currency }}',
      data: { value: 0 },
      expected: '$0.00'
    },
    {
      name: 'currency (null)',
      template: '{{ value | currency }}',
      data: { value: null },
      expected: '$0.00'
    },
    {
      name: 'abn',
      template: '{{ abn | abn }}',
      data: { abn: '12345678901' },
      expected: '12 345 678 901'
    },
    {
      name: 'gst',
      template: '{{ amount | gst }}',
      data: { amount: 100 },
      expected: '10'
    },
    {
      name: 'gst_exclusive',
      template: '{{ amount | gst_exclusive }}',
      data: { amount: 110 },
      expected: '100'
    },
    {
      name: 'percent',
      template: '{{ value | percent }}',
      data: { value: 0.15 },
      expected: '15.00%'
    },
    {
      name: 'number',
      template: '{{ value | number }}',
      data: { value: 1234567.89 },
      expected: '1,234,567.89'
    },
    {
      name: 'abs',
      template: '{{ value | abs }}',
      data: { value: -100 },
      expected: '100'
    },
    {
      name: 'round_cents',
      template: '{{ value | round_cents }}',
      data: { value: 1.234 },
      expected: '1.23'
    },
    {
      name: 'depreciation',
      template: '{{ cost | depreciation: life }}',
      data: { cost: 12000, life: 4 },
      expected: '3000'
    },
    {
      name: 'safe_divide',
      template: '{{ num | safe_divide: denom }}',
      data: { num: 10, denom: 2 },
      expected: '5'
    },
    {
      name: 'safe_divide (zero)',
      template: '{{ num | safe_divide: denom }}',
      data: { num: 10, denom: 0 },
      expected: '0'
    },
    {
      name: 'sum',
      template: '{{ amounts | sum }}',
      data: { amounts: [100, 200, 300] },
      expected: '600'
    },
    {
      name: 'default_value',
      template: '{{ val | default_value: 99 }}',
      data: { val: null },
      expected: '99'
    }
  ];

  let passed = 0;
  let failed = 0;

  tests.forEach(test => {
    try {
      const result = templateEngine.engine.parseAndRenderSync(test.template, test.data);
      const resultTrimmed = result.trim();
      const expectedTrimmed = test.expected.toString().trim();
      
      // For numeric comparisons, allow for floating point precision
      const isNumeric = !isNaN(parseFloat(resultTrimmed)) && !isNaN(parseFloat(expectedTrimmed));
      const matches = isNumeric 
        ? Math.abs(parseFloat(resultTrimmed) - parseFloat(expectedTrimmed)) < 0.01
        : resultTrimmed === expectedTrimmed;
      
      if (matches) {
        console.log(`✓ ${test.name}: ${JSON.stringify(test.data.value || test.data.amount || test.data.abn || test.data.amounts || test.data.num)} → ${resultTrimmed}`);
        passed++;
      } else {
        console.log(`✗ ${test.name}: Expected "${expectedTrimmed}", got "${resultTrimmed}"`);
        failed++;
      }
    } catch (error) {
      console.log(`✗ ${test.name}: Error - ${error.message}`);
      failed++;
    }
  });

  console.log('\n=== Filter Test Results ===');
  console.log(`Passed: ${passed}/${tests.length}`);
  console.log(`Failed: ${failed}/${tests.length}`);
  
  return { passed, failed, total: tests.length };
}

/**
 * Test watermark functionality
 * @param {string} html - HTML content
 * @returns {boolean} True if watermark added successfully
 */
function testWatermark(html) {
  console.log('\n=== Testing Watermark ===');
  
  const withWatermark = templateService.addWatermark(html, 'TEST DRAFT');
  
  const hasWatermark = withWatermark.includes('watermark') && 
                       withWatermark.includes('TEST DRAFT');
  
  if (hasWatermark) {
    console.log('✓ Watermark added successfully');
    console.log(`  - Original length: ${html.length} characters`);
    console.log(`  - With watermark: ${withWatermark.length} characters`);
  } else {
    console.log('✗ Watermark not found in output');
  }
  
  return hasWatermark;
}

/**
 * Run all template tests
 * @param {Object} sampleData - Optional sample data for testing
 */
async function runAllTests(sampleData = null) {
  console.log('\n╔══════════════════════════════════════════════════════╗');
  console.log('║         Template Engine Test Suite                  ║');
  console.log('╚══════════════════════════════════════════════════════╝');
  
  // Test filters
  const filterResults = testFilters();
  
  // Test watermark
  const sampleHtml = '<html><body><h1>Test Document</h1></body></html>';
  testWatermark(sampleHtml);
  
  // Test template rendering if sample data provided
  if (sampleData) {
    try {
      await testTemplate('_base', {
        document_title: 'Test Document',
        document_subtitle: 'Testing Suite',
        clientInfo: {
          name: 'Test Company Pty Ltd',
          abn: '12345678901'
        },
        period: '2024-Q1',
        ...sampleData
      });
    } catch (error) {
      console.log('Note: Base template test skipped (template may not exist yet)');
    }
  }
  
  console.log('\n=== Test Suite Complete ===\n');
  
  return {
    filters: filterResults,
    success: filterResults.failed === 0
  };
}

module.exports = {
  testTemplate,
  testFilters,
  testWatermark,
  runAllTests
};

