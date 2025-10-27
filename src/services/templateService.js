/**
 * Template Service Layer
 * High-level service for document generation from CSV data
 */

const templateEngine = require('./templateEngine');
const config = require('../config/config');

class TemplateService {
  /**
   * Render BAS template
   * @param {Object} data - BAS data from dataMapper
   * @returns {Promise<string>} Rendered HTML
   */
  async renderBAS(data) {
    return await templateEngine.render('bas', data);
  }

  /**
   * Render Depreciation Schedule template
   * @param {Object} data - Depreciation data from dataMapper
   * @returns {Promise<string>} Rendered HTML
   */
  async renderDepreciation(data) {
    return await templateEngine.render('depreciation', data);
  }

  /**
   * Render Profit & Loss template
   * @param {Object} data - P&L data from dataMapper
   * @returns {Promise<string>} Rendered HTML
   */
  async renderProfitLoss(data) {
    return await templateEngine.render('profitloss', data);
  }

  /**
   * Render Balance Sheet template
   * @param {Object} data - Balance Sheet data from dataMapper
   * @returns {Promise<string>} Rendered HTML
   */
  async renderBalanceSheet(data) {
    return await templateEngine.render('balancesheet', data);
  }

  /**
   * Render Tax Reconciliation Statement template
   * @param {Object} data - Tax Reconciliation data from dataMapper
   * @returns {Promise<string>} Rendered HTML
   */
  async renderTaxReconciliation(data) {
    return await templateEngine.render('taxreconciliation', data);
  }

  /**
   * Render Cash Flow Statement template
   * @param {Object} data - Cash Flow data from dataMapper
   * @returns {Promise<string>} Rendered HTML
   */
  async renderCashFlow(data) {
    return await templateEngine.render('cashflow', data);
  }

  /**
   * Render Contractor Payments (TPAR) template
   * @param {Object} data - TPAR data from dataMapper
   * @returns {Promise<string>} Rendered HTML
   */
  async renderContractorPayments(data) {
    return await templateEngine.render('contractorpayments', data);
  }

  /**
   * Render GST Workpaper
   * @param {Object} data - GST workpaper data
   * @returns {Promise<string>} Rendered HTML
   */
  async renderWorkpaperGST(data) {
    return await templateEngine.render('workpaper_gst', data);
  }

  /**
   * Render Generic Workpaper
   * @param {Object} data - Generic workpaper data
   * @returns {Promise<string>} Rendered HTML
   */
  async renderWorkpaperGeneric(data) {
    return await templateEngine.render('workpaper_generic', data);
  }

  /**
   * Render Individual Tax Return
   * @param {Object} data - Individual tax return data from dataMapper
   * @returns {Promise<string>} Rendered HTML
   */
  async renderIndividualTaxReturn(data) {
    return await templateEngine.render('taxform_individual', data);
  }

  /**
   * Render Company Tax Return
   * @param {Object} data - Company tax return data from dataMapper
   * @returns {Promise<string>} Rendered HTML
   */
  async renderCompanyTaxReturn(data) {
    return await templateEngine.render('taxform_company', data);
  }

  /**
   * Render Trust Tax Return
   * @param {Object} data - Trust tax return data from dataMapper
   * @returns {Promise<string>} Rendered HTML
   */
  async renderTrustTaxReturn(data) {
    return await templateEngine.render('taxform_trust', data);
  }

  /**
   * Render Partnership Tax Return
   * @param {Object} data - Partnership tax return data from dataMapper
   * @returns {Promise<string>} Rendered HTML
   */
  async renderPartnershipTaxReturn(data) {
    return await templateEngine.render('taxform_partnership', data);
  }

  /**
   * Add watermark to HTML content
   * @param {string} html - Original HTML
   * @param {string} watermarkText - Watermark text (default: DRAFT)
   * @returns {string} HTML with watermark styles
   */
  addWatermark(html, watermarkText = 'DRAFT') {
    const watermarkStyle = `
      <style>
        @media print, screen {
          .watermark {
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%) rotate(-45deg);
            font-size: 120px;
            font-weight: bold;
            color: rgba(200, 200, 200, 0.3);
            z-index: 1000;
            pointer-events: none;
            user-select: none;
            white-space: nowrap;
          }
        }
      </style>
      <div class="watermark">${this.escapeHtml(watermarkText)}</div>
    `;
    
    // Insert watermark before closing body tag
    if (html.includes('</body>')) {
      return html.replace('</body>', `${watermarkStyle}</body>`);
    }
    
    // If no body tag, append to end
    return html + watermarkStyle;
  }

  /**
   * Escape HTML to prevent XSS
   * @param {string} text - Text to escape
   * @returns {string} Escaped text
   */
  escapeHtml(text) {
    const map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      '\'': '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
  }

  /**
   * Generate document from CSV data
   * @param {string} documentType - Type of document (bas, depreciation, profitloss, balancesheet, taxreconciliation, cashflow)
   * @param {Object} data - Mapped data from dataMapper
   * @param {boolean} includeDraftWatermark - Whether to add DRAFT watermark
   * @returns {Promise<string>} Rendered HTML with watermark
   */
  async generateDocument(documentType, data, includeDraftWatermark = true) {
    let html;

    switch (documentType) {
    case 'bas':
      html = await this.renderBAS(data);
      break;
    case 'depreciation':
      html = await this.renderDepreciation(data);
      break;
    case 'profitloss':
      html = await this.renderProfitLoss(data);
      break;
    case 'balancesheet':
      html = await this.renderBalanceSheet(data);
      break;
    case 'taxreconciliation':
      html = await this.renderTaxReconciliation(data);
      break;
    case 'cashflow':
      html = await this.renderCashFlow(data);
      break;
    case 'contractorpayments':
      html = await this.renderContractorPayments(data);
      break;
    case 'workpaper_gst':
      html = await this.renderWorkpaperGST(data);
      break;
    case 'workpaper_bank':
    case 'workpaper_ar':
    case 'workpaper_ap':
    case 'workpaper_inventory':
    case 'workpaper_loans':
    case 'workpaper_payroll':
    case 'workpaper_super':
    case 'workpaper_fixedassets':
    case 'workpaper_index':
      html = await this.renderWorkpaperGeneric(data);
      break;
    case 'taxform_individual':
      html = await this.renderIndividualTaxReturn(data);
      break;
    case 'taxform_company':
      html = await this.renderCompanyTaxReturn(data);
      break;
    case 'taxform_trust':
      html = await this.renderTrustTaxReturn(data);
      break;
    case 'taxform_partnership':
      html = await this.renderPartnershipTaxReturn(data);
      break;
    default:
      throw new Error(`Unknown document type: ${documentType}`);
    }

    // Add watermark if requested and enabled in config
    if (includeDraftWatermark && config.branding.showWatermark) {
      html = this.addWatermark(html, config.branding.watermark);
    }

    return html;
  }

  /**
   * Validate that template exists for document type
   * @param {string} documentType - Type of document
   * @returns {boolean} True if template exists
   */
  hasTemplate(documentType) {
    const validTypes = ['bas', 'depreciation', 'profitloss', 'balancesheet', 'taxreconciliation', 'cashflow', 'contractorpayments',
      'workpaper_gst', 'workpaper_bank', 'workpaper_ar', 'workpaper_ap', 'workpaper_inventory', 'workpaper_loans', 'workpaper_payroll', 'workpaper_super', 'workpaper_fixedassets', 'workpaper_index',
      'taxform_individual', 'taxform_company', 'taxform_trust', 'taxform_partnership'];
    return validTypes.includes(documentType);
  }

  /**
   * Get available document types
   * @returns {Array} Array of document type objects
   */
  getAvailableDocumentTypes() {
    return Object.keys(config.documentTypes).map(key => ({
      type: key,
      name: config.documentTypes[key].name,
      template: config.documentTypes[key].template
    }));
  }
}

module.exports = new TemplateService();

