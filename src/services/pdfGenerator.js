const puppeteer = require('puppeteer');
const config = require('../config/config');

class PDFGenerator {
  constructor() {
    this.browser = null;
  }

  /**
   * Initialize Puppeteer browser instance
   * @returns {Promise<Browser>}
   */
  async initBrowser() {
    if (!this.browser) {
      this.browser = await puppeteer.launch({
        headless: 'new',
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu'
        ]
      });
    }
    return this.browser;
  }

  /**
   * Generate PDF from HTML
   * @param {string} html - HTML content
   * @param {Object} options - PDF generation options
   * @returns {Promise<Buffer>} PDF buffer
   */
  async generatePDF(html, options = {}) {
    const startTime = Date.now();
    
    try {
      const browser = await this.initBrowser();
      const page = await browser.newPage();

      // Set viewport for consistent rendering
      await page.setViewport({
        width: 1200,
        height: 1600,
        deviceScaleFactor: 2
      });

      // Set content and wait for any async resources
      await page.setContent(html, {
        waitUntil: ['load', 'networkidle0'],
        timeout: 30000
      });

      // Configure PDF options
      const pdfOptions = {
        format: options.format || config.pdf.format || 'A4',
        margin: options.margin || config.pdf.margin,
        printBackground: true,
        preferCSSPageSize: false,
        displayHeaderFooter: options.displayHeaderFooter !== false,
        headerTemplate: options.headerTemplate || this.getDefaultHeader(options),
        footerTemplate: options.footerTemplate || this.getDefaultFooter(options)
      };

      // Generate PDF
      const pdfBuffer = await page.pdf(pdfOptions);

      await page.close();

      const duration = Date.now() - startTime;
      console.log(`PDF generated in ${duration}ms`);

      return pdfBuffer;

    } catch (error) {
      console.error('PDF generation error:', error);
      throw new Error(`Failed to generate PDF: ${error.message}`);
    }
  }

  /**
   * Get default header template
   * @param {Object} options - Options with document info
   * @returns {string} HTML header template
   */
  getDefaultHeader(options) {
    const title = options.documentTitle || 'Tax Document';
    const date = new Date().toLocaleDateString('en-AU');

    return `
      <div style="width: 100%; font-size: 9px; padding: 5px 30px; 
                  border-bottom: 1px solid #ccc; display: flex; 
                  justify-content: space-between; color: #666;">
        <span>${title}</span>
        <span>Generated: ${date}</span>
      </div>
    `;
  }

  /**
   * Get default footer template
   * @param {Object} options - Options with document info
   * @returns {string} HTML footer template
   */
  getDefaultFooter(options) {
    const companyName = config.branding.companyName || '';

    return `
      <div style="width: 100%; font-size: 9px; padding: 5px 30px; 
                  border-top: 1px solid #ccc; display: flex; 
                  justify-content: space-between; color: #666;">
        <span>${companyName}</span>
        <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
      </div>
    `;
  }

  /**
   * Generate PDF from template and data
   * @param {string} templateName - Template name (bas, depreciation, profitloss)
   * @param {Object} data - Template data
   * @param {Object} options - PDF options
   * @returns {Promise<Buffer>} PDF buffer
   */
  async generateFromTemplate(templateName, data, options = {}) {
    const templateService = require('./templateService');
    
    // Generate HTML from template
    const html = await templateService.generateDocument(
      templateName, 
      data, 
      options.includeDraftWatermark !== false
    );

    // Set document title based on template
    const titles = {
      bas: 'Business Activity Statement',
      depreciation: 'Depreciation Schedule',
      profitloss: 'Profit & Loss Statement',
      balancesheet: 'Balance Sheet',
      taxreconciliation: 'Tax Reconciliation Statement',
      cashflow: 'Cash Flow Statement',
      contractorpayments: 'Contractor Payments (TPAR)',
      workpaper_gst: 'GST Workpaper',
      workpaper_bank: 'Bank Reconciliation Workpaper',
      workpaper_ar: 'Accounts Receivable Workpaper',
      workpaper_ap: 'Accounts Payable Workpaper',
      workpaper_inventory: 'Inventory Valuation Workpaper',
      workpaper_loans: 'Loans Reconciliation Workpaper',
      workpaper_payroll: 'Payroll Summary Workpaper',
      workpaper_super: 'Superannuation Workpaper',
      workpaper_fixedassets: 'Fixed Assets Workpaper',
      workpaper_index: 'Workpaper Index'
    };

    options.documentTitle = titles[templateName] || 'Tax Document';

    // Generate PDF
    return await this.generatePDF(html, options);
  }

  /**
   * Generate multiple PDFs in batch
   * @param {Array} jobs - Array of {templateName, data, options}
   * @returns {Promise<Array>} Array of PDF buffers
   */
  async generateBatch(jobs) {
    const pdfs = [];

    for (const job of jobs) {
      try {
        const pdf = await this.generateFromTemplate(
          job.templateName,
          job.data,
          job.options
        );
        pdfs.push({
          success: true,
          pdf: pdf,
          filename: job.filename || `${job.templateName}.pdf`
        });
      } catch (error) {
        pdfs.push({
          success: false,
          error: error.message,
          filename: job.filename || `${job.templateName}.pdf`
        });
      }
    }

    return pdfs;
  }

  /**
   * Close browser instance
   */
  async close() {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  /**
   * Optimize PDF size (placeholder for future implementation)
   * @param {Buffer} pdfBuffer - PDF buffer
   * @returns {Promise<Buffer>} Optimized PDF buffer
   */
  async optimizePDF(pdfBuffer) {
    // Future: Implement PDF compression/optimization
    // For now, return original buffer
    return pdfBuffer;
  }
}

module.exports = new PDFGenerator();

