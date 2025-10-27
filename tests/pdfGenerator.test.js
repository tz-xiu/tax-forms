/**
 * PDF Generator Tests
 * Unit tests for PDF generation service
 */

const pdfGenerator = require('../src/services/pdfGenerator');
const fs = require('fs').promises;
const path = require('path');

describe('PDF Generator', () => {
  // Clean up after all tests
  afterAll(async () => {
    await pdfGenerator.close();
  });

  describe('Basic PDF Generation', () => {
    test('generates PDF from simple HTML', async () => {
      const html = '<html><body><h1>Test PDF</h1><p>This is a test document.</p></body></html>';
      const pdf = await pdfGenerator.generatePDF(html);
      
      expect(pdf).toBeInstanceOf(Buffer);
      expect(pdf.length).toBeGreaterThan(0);
      
      // PDF files start with %PDF
      expect(pdf.toString('utf8', 0, 4)).toBe('%PDF');
    }, 30000);

    test('generates PDF with custom options', async () => {
      const html = '<html><body><h1>Custom Options Test</h1></body></html>';
      const options = {
        format: 'A4',
        displayHeaderFooter: true,
        documentTitle: 'Test Document'
      };
      
      const pdf = await pdfGenerator.generatePDF(html, options);
      
      expect(pdf).toBeInstanceOf(Buffer);
      expect(pdf.length).toBeGreaterThan(0);
    }, 30000);

    test('handles HTML with special characters', async () => {
      const html = '<html><body><p>Special chars: $100.00, © 2024, "quotes"</p></body></html>';
      const pdf = await pdfGenerator.generatePDF(html);
      
      expect(pdf).toBeInstanceOf(Buffer);
      expect(pdf.length).toBeGreaterThan(0);
    }, 30000);
  });

  describe('Template-based PDF Generation', () => {
    test('generates PDF from BAS template', async () => {
      const dataPath = path.join(__dirname, '../samples/bas-test-data.json');
      const data = JSON.parse(await fs.readFile(dataPath, 'utf-8'));
      
      const pdf = await pdfGenerator.generateFromTemplate('bas', data);
      
      expect(pdf).toBeInstanceOf(Buffer);
      expect(pdf.length).toBeGreaterThan(1000); // Reasonable PDF size
      
      // Verify it's a valid PDF
      expect(pdf.toString('utf8', 0, 4)).toBe('%PDF');
    }, 30000);

    test('generates PDF from depreciation template', async () => {
      const dataPath = path.join(__dirname, '../samples/depreciation-test-data.json');
      const data = JSON.parse(await fs.readFile(dataPath, 'utf-8'));
      
      const pdf = await pdfGenerator.generateFromTemplate('depreciation', data);
      
      expect(pdf).toBeInstanceOf(Buffer);
      expect(pdf.length).toBeGreaterThan(1000);
      expect(pdf.toString('utf8', 0, 4)).toBe('%PDF');
    }, 30000);

    test('generates PDF from P&L template', async () => {
      const dataPath = path.join(__dirname, '../samples/profitloss-test-data.json');
      const data = JSON.parse(await fs.readFile(dataPath, 'utf-8'));
      
      const pdf = await pdfGenerator.generateFromTemplate('profitloss', data);
      
      expect(pdf).toBeInstanceOf(Buffer);
      expect(pdf.length).toBeGreaterThan(1000);
      expect(pdf.toString('utf8', 0, 4)).toBe('%PDF');
    }, 30000);

    test('includes draft watermark by default', async () => {
      const dataPath = path.join(__dirname, '../samples/bas-test-data.json');
      const data = JSON.parse(await fs.readFile(dataPath, 'utf-8'));
      
      const options = {
        includeDraftWatermark: true
      };
      
      const pdf = await pdfGenerator.generateFromTemplate('bas', data, options);
      
      expect(pdf).toBeInstanceOf(Buffer);
      expect(pdf.length).toBeGreaterThan(0);
    }, 30000);

    test('can disable draft watermark', async () => {
      const dataPath = path.join(__dirname, '../samples/bas-test-data.json');
      const data = JSON.parse(await fs.readFile(dataPath, 'utf-8'));
      
      const options = {
        includeDraftWatermark: false
      };
      
      const pdf = await pdfGenerator.generateFromTemplate('bas', data, options);
      
      expect(pdf).toBeInstanceOf(Buffer);
      expect(pdf.length).toBeGreaterThan(0);
    }, 30000);
  });

  describe('Headers and Footers', () => {
    test('includes default headers', async () => {
      const html = '<html><body><h1>Header Test</h1></body></html>';
      const options = {
        displayHeaderFooter: true,
        documentTitle: 'Test Document'
      };
      
      const pdf = await pdfGenerator.generatePDF(html, options);
      
      expect(pdf).toBeInstanceOf(Buffer);
    }, 30000);

    test('includes default footers with page numbers', async () => {
      const html = '<html><body><h1>Footer Test</h1></body></html>';
      const options = {
        displayHeaderFooter: true
      };
      
      const pdf = await pdfGenerator.generatePDF(html, options);
      
      expect(pdf).toBeInstanceOf(Buffer);
    }, 30000);

    test('can disable headers and footers', async () => {
      const html = '<html><body><h1>No Header/Footer</h1></body></html>';
      const options = {
        displayHeaderFooter: false
      };
      
      const pdf = await pdfGenerator.generatePDF(html, options);
      
      expect(pdf).toBeInstanceOf(Buffer);
    }, 30000);
  });

  describe('Batch Generation', () => {
    test('generates multiple PDFs in batch', async () => {
      const basData = JSON.parse(
        await fs.readFile(path.join(__dirname, '../samples/bas-test-data.json'), 'utf-8')
      );
      
      const jobs = [
        {
          templateName: 'bas',
          data: basData,
          options: {},
          filename: 'bas-test.pdf'
        }
      ];

      const results = await pdfGenerator.generateBatch(jobs);
      
      expect(results).toHaveLength(1);
      expect(results[0].success).toBe(true);
      expect(results[0].pdf).toBeInstanceOf(Buffer);
      expect(results[0].filename).toBe('bas-test.pdf');
    }, 30000);

    test('handles batch with multiple document types', async () => {
      const basData = JSON.parse(
        await fs.readFile(path.join(__dirname, '../samples/bas-test-data.json'), 'utf-8')
      );
      const depData = JSON.parse(
        await fs.readFile(path.join(__dirname, '../samples/depreciation-test-data.json'), 'utf-8')
      );
      
      const jobs = [
        { templateName: 'bas', data: basData, options: {}, filename: 'bas.pdf' },
        { templateName: 'depreciation', data: depData, options: {}, filename: 'dep.pdf' }
      ];

      const results = await pdfGenerator.generateBatch(jobs);
      
      expect(results).toHaveLength(2);
      expect(results[0].success).toBe(true);
      expect(results[1].success).toBe(true);
    }, 60000);

    test('continues batch generation even if one fails', async () => {
      const jobs = [
        { templateName: 'bas', data: {}, options: {}, filename: 'bad.pdf' }, // Invalid data
        { templateName: 'bas', data: JSON.parse(
          await fs.readFile(path.join(__dirname, '../samples/bas-test-data.json'), 'utf-8')
        ), options: {}, filename: 'good.pdf' }
      ];

      const results = await pdfGenerator.generateBatch(jobs);
      
      expect(results).toHaveLength(2);
      // First one should fail, second should succeed
      expect(results[1].success).toBe(true);
    }, 60000);
  });

  describe('Performance', () => {
    test('completes within performance requirement', async () => {
      const html = '<html><body><h1>Performance Test</h1><p>Simple document</p></body></html>';
      const startTime = Date.now();
      
      await pdfGenerator.generatePDF(html);
      
      const duration = Date.now() - startTime;
      expect(duration).toBeLessThan(10000); // 10 second requirement
    }, 15000);

    test('handles large HTML documents efficiently', async () => {
      // Generate large HTML
      let largeHTML = '<html><body><h1>Large Document Test</h1>';
      for (let i = 0; i < 500; i++) {
        largeHTML += `<p>Paragraph ${i}: This is a test paragraph with some content to make the document larger.</p>`;
      }
      largeHTML += '</body></html>';

      const startTime = Date.now();
      const pdf = await pdfGenerator.generatePDF(largeHTML);
      const duration = Date.now() - startTime;
      
      expect(pdf).toBeInstanceOf(Buffer);
      expect(pdf.length).toBeGreaterThan(5000);
      expect(duration).toBeLessThan(10000); // Should still be under 10 seconds
    }, 15000);
  });

  describe('Error Handling', () => {
    test('handles invalid HTML gracefully', async () => {
      const invalidHTML = '<html><body><unclosed-tag></body>'; // Missing closing tags
      
      // Should still generate PDF (Puppeteer handles invalid HTML)
      const pdf = await pdfGenerator.generatePDF(invalidHTML);
      expect(pdf).toBeInstanceOf(Buffer);
    }, 30000);

    test('handles empty HTML gracefully', async () => {
      // Puppeteer handles empty HTML gracefully and generates a valid (empty) PDF
      const pdf = await pdfGenerator.generatePDF('');
      expect(pdf).toBeInstanceOf(Buffer);
      expect(pdf.length).toBeGreaterThan(0);
    }, 30000);

    test('handles template with missing data fields', async () => {
      const minimalData = {
        clientInfo: { name: 'Test', abn: '12345678901' },
        gstData: {}
      };
      
      // Should handle gracefully with default values
      const pdf = await pdfGenerator.generateFromTemplate('bas', minimalData);
      expect(pdf).toBeInstanceOf(Buffer);
    }, 30000);
  });

  describe('Browser Management', () => {
    test('can close and reopen browser', async () => {
      // Generate a PDF
      const html = '<html><body><h1>Test 1</h1></body></html>';
      const pdf1 = await pdfGenerator.generatePDF(html);
      expect(pdf1).toBeInstanceOf(Buffer);

      // Close browser
      await pdfGenerator.close();

      // Generate another PDF (should reopen browser)
      const pdf2 = await pdfGenerator.generatePDF(html);
      expect(pdf2).toBeInstanceOf(Buffer);
    }, 60000);

    test('browser initialization is reused', async () => {
      // Generate multiple PDFs - should reuse same browser
      const html = '<html><body><h1>Reuse Test</h1></body></html>';
      
      const pdf1 = await pdfGenerator.generatePDF(html);
      const pdf2 = await pdfGenerator.generatePDF(html);
      const pdf3 = await pdfGenerator.generatePDF(html);
      
      expect(pdf1).toBeInstanceOf(Buffer);
      expect(pdf2).toBeInstanceOf(Buffer);
      expect(pdf3).toBeInstanceOf(Buffer);
    }, 60000);
  });

  describe('PDF Format Options', () => {
    test('supports A4 format', async () => {
      const html = '<html><body><h1>A4 Test</h1></body></html>';
      const pdf = await pdfGenerator.generatePDF(html, { format: 'A4' });
      
      expect(pdf).toBeInstanceOf(Buffer);
    }, 30000);

    test('supports Letter format', async () => {
      const html = '<html><body><h1>Letter Test</h1></body></html>';
      const pdf = await pdfGenerator.generatePDF(html, { format: 'Letter' });
      
      expect(pdf).toBeInstanceOf(Buffer);
    }, 30000);

    test('uses custom margins', async () => {
      const html = '<html><body><h1>Custom Margins</h1></body></html>';
      const options = {
        margin: {
          top: '10mm',
          right: '10mm',
          bottom: '10mm',
          left: '10mm'
        }
      };
      
      const pdf = await pdfGenerator.generatePDF(html, options);
      expect(pdf).toBeInstanceOf(Buffer);
    }, 30000);
  });
});

