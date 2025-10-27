/**
 * Unit Tests for Template Engine
 * Tests custom filters, rendering, and data enhancement
 */

const templateEngine = require('../src/services/templateEngine');
const templateService = require('../src/services/templateService');

describe('Template Engine - Custom Filters', () => {
  describe('currency filter', () => {
    test('should format number as currency', async () => {
      const template = '{{ value | currency }}';
      const result = await templateEngine.parseAndRender(template, { value: 1234.56 });
      expect(result.trim()).toBe('$1,234.56');
    });

    test('should format large numbers with commas', async () => {
      const template = '{{ value | currency }}';
      const result = await templateEngine.parseAndRender(template, { value: 1234567.89 });
      expect(result.trim()).toBe('$1,234,567.89');
    });

    test('should handle zero', async () => {
      const template = '{{ value | currency }}';
      const result = await templateEngine.parseAndRender(template, { value: 0 });
      expect(result.trim()).toBe('$0.00');
    });

    test('should handle null as zero', async () => {
      const template = '{{ value | currency }}';
      const result = await templateEngine.parseAndRender(template, { value: null });
      expect(result.trim()).toBe('$0.00');
    });

    test('should handle negative numbers', async () => {
      const template = '{{ value | currency }}';
      const result = await templateEngine.parseAndRender(template, { value: -500.50 });
      expect(result.trim()).toBe('$-500.50');
    });
  });

  describe('abn filter', () => {
    test('should format ABN correctly', async () => {
      const template = '{{ abn | abn }}';
      const result = await templateEngine.parseAndRender(template, { abn: '12345678901' });
      expect(result.trim()).toBe('12 345 678 901');
    });

    test('should handle ABN with existing spaces', async () => {
      const template = '{{ abn | abn }}';
      const result = await templateEngine.parseAndRender(template, { abn: '12 345 678 901' });
      expect(result.trim()).toBe('12 345 678 901');
    });

    test('should return empty string for null', async () => {
      const template = '{{ abn | abn }}';
      const result = await templateEngine.parseAndRender(template, { abn: null });
      expect(result.trim()).toBe('');
    });

    test('should return original value for invalid ABN length', async () => {
      const template = '{{ abn | abn }}';
      const result = await templateEngine.parseAndRender(template, { abn: '123' });
      expect(result.trim()).toBe('123');
    });
  });

  describe('gst filter', () => {
    test('should calculate 10% GST', async () => {
      const template = '{{ amount | gst }}';
      const result = await templateEngine.parseAndRender(template, { amount: 100 });
      expect(parseFloat(result.trim())).toBe(10);
    });

    test('should handle zero', async () => {
      const template = '{{ amount | gst }}';
      const result = await templateEngine.parseAndRender(template, { amount: 0 });
      expect(parseFloat(result.trim())).toBe(0);
    });

    test('should handle null as zero', async () => {
      const template = '{{ amount | gst }}';
      const result = await templateEngine.parseAndRender(template, { amount: null });
      expect(parseFloat(result.trim())).toBe(0);
    });

    test('should calculate GST for large amounts', async () => {
      const template = '{{ amount | gst }}';
      const result = await templateEngine.parseAndRender(template, { amount: 110000 });
      expect(parseFloat(result.trim())).toBe(11000);
    });
  });

  describe('gst_exclusive filter', () => {
    test('should convert GST-inclusive to exclusive', async () => {
      const template = '{{ amount | gst_exclusive }}';
      const result = await templateEngine.parseAndRender(template, { amount: 110 });
      expect(parseFloat(result.trim())).toBeCloseTo(100, 2);
    });

    test('should handle zero', async () => {
      const template = '{{ amount | gst_exclusive }}';
      const result = await templateEngine.parseAndRender(template, { amount: 0 });
      expect(parseFloat(result.trim())).toBe(0);
    });

    test('should handle large amounts', async () => {
      const template = '{{ amount | gst_exclusive }}';
      const result = await templateEngine.parseAndRender(template, { amount: 121000 });
      expect(parseFloat(result.trim())).toBeCloseTo(110000, 2);
    });
  });

  describe('percent filter', () => {
    test('should format as percentage', async () => {
      const template = '{{ value | percent }}';
      const result = await templateEngine.parseAndRender(template, { value: 0.15 });
      expect(result.trim()).toBe('15.00%');
    });

    test('should handle zero', async () => {
      const template = '{{ value | percent }}';
      const result = await templateEngine.parseAndRender(template, { value: 0 });
      expect(result.trim()).toBe('0.00%');
    });

    test('should handle custom decimal places', async () => {
      const template = '{{ value | percent: 1 }}';
      const result = await templateEngine.parseAndRender(template, { value: 0.15 });
      expect(result.trim()).toBe('15.0%');
    });

    test('should handle values over 100%', async () => {
      const template = '{{ value | percent }}';
      const result = await templateEngine.parseAndRender(template, { value: 1.5 });
      expect(result.trim()).toBe('150.00%');
    });
  });

  describe('aus_date filter', () => {
    test('should format date in Australian format', async () => {
      const template = '{{ date | aus_date }}';
      const result = await templateEngine.parseAndRender(template, { date: '2024-03-15' });
      expect(result.trim()).toBe('15/03/2024');
    });

    test('should handle ISO date string', async () => {
      const template = '{{ date | aus_date }}';
      const result = await templateEngine.parseAndRender(template, { date: '2024-12-31T23:59:59Z' });
      expect(result.trim()).toMatch(/31\/12\/2024|01\/01\/2025/); // Account for timezone
    });

    test('should return empty string for null', async () => {
      const template = '{{ date | aus_date }}';
      const result = await templateEngine.parseAndRender(template, { date: null });
      expect(result.trim()).toBe('');
    });

    test('should return original value for invalid date', async () => {
      const template = '{{ date | aus_date }}';
      const result = await templateEngine.parseAndRender(template, { date: 'invalid' });
      expect(result.trim()).toBe('invalid');
    });
  });

  describe('number filter', () => {
    test('should format number with commas', async () => {
      const template = '{{ value | number }}';
      const result = await templateEngine.parseAndRender(template, { value: 1234567.89 });
      expect(result.trim()).toBe('1,234,567.89');
    });

    test('should handle zero', async () => {
      const template = '{{ value | number }}';
      const result = await templateEngine.parseAndRender(template, { value: 0 });
      expect(result.trim()).toBe('0.00');
    });

    test('should handle null', async () => {
      const template = '{{ value | number }}';
      const result = await templateEngine.parseAndRender(template, { value: null });
      expect(result.trim()).toBe('0');
    });
  });

  describe('abs filter', () => {
    test('should return absolute value', async () => {
      const template = '{{ value | abs }}';
      const result = await templateEngine.parseAndRender(template, { value: -100 });
      expect(parseFloat(result.trim())).toBe(100);
    });

    test('should handle positive numbers', async () => {
      const template = '{{ value | abs }}';
      const result = await templateEngine.parseAndRender(template, { value: 100 });
      expect(parseFloat(result.trim())).toBe(100);
    });

    test('should handle zero', async () => {
      const template = '{{ value | abs }}';
      const result = await templateEngine.parseAndRender(template, { value: 0 });
      expect(parseFloat(result.trim())).toBe(0);
    });
  });

  describe('round_cents filter', () => {
    test('should round to nearest cent', async () => {
      const template = '{{ value | round_cents }}';
      const result = await templateEngine.parseAndRender(template, { value: 1.234 });
      expect(parseFloat(result.trim())).toBe(1.23);
    });

    test('should round up correctly', async () => {
      const template = '{{ value | round_cents }}';
      const result = await templateEngine.parseAndRender(template, { value: 1.235 });
      expect(parseFloat(result.trim())).toBe(1.24);
    });

    test('should handle zero', async () => {
      const template = '{{ value | round_cents }}';
      const result = await templateEngine.parseAndRender(template, { value: 0 });
      expect(parseFloat(result.trim())).toBe(0);
    });
  });

  describe('depreciation filter', () => {
    test('should calculate annual depreciation', async () => {
      const template = '{{ cost | depreciation: life }}';
      const result = await templateEngine.parseAndRender(template, { cost: 12000, life: 4 });
      expect(parseFloat(result.trim())).toBe(3000);
    });

    test('should calculate partial year depreciation', async () => {
      const template = '{{ cost | depreciation: life, months }}';
      const result = await templateEngine.parseAndRender(template, { cost: 12000, life: 4, months: 6 });
      expect(parseFloat(result.trim())).toBe(1500);
    });

    test('should handle zero cost', async () => {
      const template = '{{ cost | depreciation: life }}';
      const result = await templateEngine.parseAndRender(template, { cost: 0, life: 4 });
      expect(parseFloat(result.trim())).toBe(0);
    });

    test('should handle zero life (edge case)', async () => {
      const template = '{{ cost | depreciation: life }}';
      const result = await templateEngine.parseAndRender(template, { cost: 12000, life: 0 });
      expect(parseFloat(result.trim())).toBe(0);
    });
  });

  describe('safe_divide filter', () => {
    test('should divide numbers correctly', async () => {
      const template = '{{ num | safe_divide: denom }}';
      const result = await templateEngine.parseAndRender(template, { num: 10, denom: 2 });
      expect(parseFloat(result.trim())).toBe(5);
    });

    test('should return 0 when dividing by zero', async () => {
      const template = '{{ num | safe_divide: denom }}';
      const result = await templateEngine.parseAndRender(template, { num: 10, denom: 0 });
      expect(parseFloat(result.trim())).toBe(0);
    });

    test('should handle zero numerator', async () => {
      const template = '{{ num | safe_divide: denom }}';
      const result = await templateEngine.parseAndRender(template, { num: 0, denom: 5 });
      expect(parseFloat(result.trim())).toBe(0);
    });
  });

  describe('sum filter', () => {
    test('should sum array of numbers', async () => {
      const template = '{{ amounts | sum }}';
      const result = await templateEngine.parseAndRender(template, { amounts: [100, 200, 300] });
      expect(parseFloat(result.trim())).toBe(600);
    });

    test('should sum array of objects by property', async () => {
      const template = '{{ items | sum: "amount" }}';
      const result = await templateEngine.parseAndRender(template, { 
        items: [
          { amount: 100 },
          { amount: 200 },
          { amount: 300 }
        ]
      });
      expect(parseFloat(result.trim())).toBe(600);
    });

    test('should handle empty array', async () => {
      const template = '{{ amounts | sum }}';
      const result = await templateEngine.parseAndRender(template, { amounts: [] });
      expect(parseFloat(result.trim())).toBe(0);
    });

    test('should handle non-array input', async () => {
      const template = '{{ amounts | sum }}';
      const result = await templateEngine.parseAndRender(template, { amounts: 'not-array' });
      expect(parseFloat(result.trim())).toBe(0);
    });
  });

  describe('default_value filter', () => {
    test('should return default for null', async () => {
      const template = '{{ val | default_value: 99 }}';
      const result = await templateEngine.parseAndRender(template, { val: null });
      expect(result.trim()).toBe('99');
    });

    test('should return default for undefined', async () => {
      const template = '{{ val | default_value: 99 }}';
      const result = await templateEngine.parseAndRender(template, {});
      expect(result.trim()).toBe('99');
    });

    test('should return value if not null', async () => {
      const template = '{{ val | default_value: 99 }}';
      const result = await templateEngine.parseAndRender(template, { val: 42 });
      expect(result.trim()).toBe('42');
    });

    test('should return zero if value is zero', async () => {
      const template = '{{ val | default_value: 99 }}';
      const result = await templateEngine.parseAndRender(template, { val: 0 });
      expect(result.trim()).toBe('0');
    });
  });
});

describe('Template Engine - Rendering', () => {
  describe('Template Rendering', () => {
    test('should render simple variable interpolation', async () => {
      const template = '<h1>{{ title }}</h1>';
      const result = await templateEngine.parseAndRender(template, { title: 'Test' });
      expect(result.trim()).toBe('<h1>Test</h1>');
    });

    test('should handle loops correctly', async () => {
      const template = '{% for item in items %}{{ item }}{% endfor %}';
      const result = await templateEngine.parseAndRender(template, { items: ['a', 'b', 'c'] });
      expect(result.trim()).toBe('abc');
    });

    test('should handle conditionals correctly', async () => {
      const template = '{% if show %}visible{% endif %}';
      const result = await templateEngine.parseAndRender(template, { show: true });
      expect(result.trim()).toBe('visible');
    });

    test('should handle else conditionals', async () => {
      const template = '{% if show %}yes{% else %}no{% endif %}';
      const result = await templateEngine.parseAndRender(template, { show: false });
      expect(result.trim()).toBe('no');
    });

    test('should handle nested structures', async () => {
      const template = '{% for user in users %}{{ user.name }},{% endfor %}';
      const result = await templateEngine.parseAndRender(template, { 
        users: [
          { name: 'Alice' },
          { name: 'Bob' }
        ]
      });
      expect(result.trim()).toBe('Alice,Bob,');
    });

    test('should handle filter chaining', async () => {
      const template = '{{ value | abs | currency }}';
      const result = await templateEngine.parseAndRender(template, { value: -100 });
      expect(result.trim()).toBe('$100.00');
    });
  });

  describe('Data Enhancement', () => {
    test('should add branding information', async () => {
      const template = '{{ branding.companyName }}';
      const result = await templateEngine.parseAndRender(template, {});
      expect(result.trim()).toBeTruthy();
      expect(result.trim().length).toBeGreaterThan(0);
    });

    test('should add generated date', async () => {
      const template = '{{ generated_date_formatted }}';
      const result = await templateEngine.parseAndRender(template, {});
      // Australian date format: DD/MM/YYYY
      expect(result.trim()).toMatch(/\d{1,2}\/\d{1,2}\/\d{4}/);
    });

    test('should add tax year', async () => {
      const template = '{{ tax_year }}';
      const result = await templateEngine.parseAndRender(template, {});
      // Format: YYYY-YY
      expect(result.trim()).toMatch(/\d{4}-\d{2}/);
    });

    test('should preserve original data', async () => {
      const template = '{{ custom_field }}';
      const result = await templateEngine.parseAndRender(template, { custom_field: 'test123' });
      expect(result.trim()).toBe('test123');
    });
  });

  describe('Tax Year Calculation', () => {
    test('should return correct format', () => {
      const taxYear = templateEngine.getCurrentTaxYear();
      expect(taxYear).toMatch(/^\d{4}-\d{2}$/);
    });

    test('should calculate tax year correctly for July-December', () => {
      // Mock date in November (month 11)
      const originalDate = Date;
      global.Date = class extends Date {
        constructor(...args) {
          if (args.length === 0) {
            super(2024, 10, 15); // November 15, 2024
          } else {
            super(...args);
          }
        }
      };

      const taxYear = templateEngine.getCurrentTaxYear();
      expect(taxYear).toBe('2024-25');

      global.Date = originalDate;
    });

    test('should calculate tax year correctly for January-June', () => {
      // Mock date in March (month 3)
      const originalDate = Date;
      global.Date = class extends Date {
        constructor(...args) {
          if (args.length === 0) {
            super(2024, 2, 15); // March 15, 2024
          } else {
            super(...args);
          }
        }
      };

      const taxYear = templateEngine.getCurrentTaxYear();
      expect(taxYear).toBe('2023-24');

      global.Date = originalDate;
    });
  });

  describe('Error Handling', () => {
    test('should throw error for non-existent template', async () => {
      await expect(templateEngine.render('non_existent_template', {}))
        .rejects.toThrow();
    });

    test('should handle malformed template syntax', async () => {
      const template = '{{ unclosed';
      await expect(templateEngine.parseAndRender(template, {}))
        .rejects.toThrow();
    });
  });
});

describe('Template Service', () => {
  describe('Watermark', () => {
    test('should add watermark to HTML', () => {
      const html = '<html><body><h1>Test</h1></body></html>';
      const result = templateService.addWatermark(html, 'DRAFT');
      
      expect(result).toContain('watermark');
      expect(result).toContain('DRAFT');
      expect(result).toContain('</body>');
    });

    test('should handle HTML without body tag', () => {
      const html = '<div>Test</div>';
      const result = templateService.addWatermark(html, 'DRAFT');
      
      expect(result).toContain('watermark');
      expect(result).toContain('DRAFT');
    });

    test('should escape HTML in watermark text', () => {
      const html = '<html><body><h1>Test</h1></body></html>';
      const result = templateService.addWatermark(html, '<script>alert("xss")</script>');
      
      expect(result).not.toContain('<script>');
      expect(result).toContain('&lt;script&gt;');
    });

    test('should use default watermark text', () => {
      const html = '<html><body><h1>Test</h1></body></html>';
      const result = templateService.addWatermark(html);
      
      expect(result).toContain('DRAFT');
    });
  });

  describe('Document Type Validation', () => {
    test('should validate correct document types', () => {
      expect(templateService.hasTemplate('bas')).toBe(true);
      expect(templateService.hasTemplate('depreciation')).toBe(true);
      expect(templateService.hasTemplate('profitloss')).toBe(true);
    });

    test('should reject invalid document types', () => {
      expect(templateService.hasTemplate('invalid')).toBe(false);
      expect(templateService.hasTemplate('')).toBe(false);
      expect(templateService.hasTemplate(null)).toBe(false);
    });
  });

  describe('Available Document Types', () => {
    test('should return list of document types', () => {
      const types = templateService.getAvailableDocumentTypes();
      
      expect(Array.isArray(types)).toBe(true);
      expect(types.length).toBeGreaterThan(0);
      expect(types[0]).toHaveProperty('type');
      expect(types[0]).toHaveProperty('name');
      expect(types[0]).toHaveProperty('template');
    });
  });

  describe('Generate Document', () => {
    test('should throw error for invalid document type', async () => {
      await expect(templateService.generateDocument('invalid', {}))
        .rejects.toThrow('Unknown document type');
    });
  });

  describe('HTML Escaping', () => {
    test('should escape HTML characters', () => {
      const escaped = templateService.escapeHtml('<div>"test" & \'value\'</div>');
      
      expect(escaped).toBe('&lt;div&gt;&quot;test&quot; &amp; &#039;value&#039;&lt;/div&gt;');
    });

    test('should handle empty string', () => {
      const escaped = templateService.escapeHtml('');
      expect(escaped).toBe('');
    });

    test('should handle string without special characters', () => {
      const escaped = templateService.escapeHtml('normal text');
      expect(escaped).toBe('normal text');
    });
  });
});

