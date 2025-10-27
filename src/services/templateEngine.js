/**
 * Template Engine Service
 * Configures LiquidJS with custom filters for Australian tax calculations
 */

const { Liquid } = require('liquidjs');
const path = require('path');

class TemplateEngine {
  constructor() {
    this.engine = new Liquid({
      root: path.join(__dirname, '../templates'),
      extname: '.liquid',
      cache: process.env.NODE_ENV === 'production',
      strictFilters: true,
      strictVariables: false,
      trimTagRight: true,
      trimTagLeft: true
    });

    this.registerCustomFilters();
    this.registerCustomTags();
  }

  /**
   * Register custom filters for tax calculations and formatting
   */
  registerCustomFilters() {
    // Currency formatting - Format as AUD currency
    this.engine.registerFilter('currency', (value) => {
      if (!value && value !== 0) return '$0.00';
      const num = parseFloat(value);
      if (isNaN(num)) return '$0.00';
      return '$' + num.toFixed(2).replace(/\d(?=(\d{3})+\.)/g, '$&,');
    });

    // ABN formatting (XX XXX XXX XXX)
    this.engine.registerFilter('abn', (value) => {
      if (!value) return '';
      const cleaned = value.toString().replace(/\s/g, '');
      if (cleaned.length !== 11) return value;
      return cleaned.replace(/(\d{2})(\d{3})(\d{3})(\d{3})/, '$1 $2 $3 $4');
    });

    // GST calculation (10%)
    this.engine.registerFilter('gst', (value) => {
      const num = parseFloat(value || 0);
      return num * 0.1;
    });

    // GST inclusive to exclusive (divide by 1.1)
    this.engine.registerFilter('gst_exclusive', (value) => {
      const num = parseFloat(value || 0);
      return num / 1.1;
    });

    // Percentage formatting
    this.engine.registerFilter('percent', (value, decimals = 2) => {
      const num = parseFloat(value || 0);
      return (num * 100).toFixed(decimals) + '%';
    });

    // Date formatting (Australian format: DD/MM/YYYY)
    this.engine.registerFilter('aus_date', (value) => {
      if (!value) return '';
      const date = new Date(value);
      if (isNaN(date.getTime())) return value;
      return `${date.getDate().toString().padStart(2, '0')}/${
        (date.getMonth() + 1).toString().padStart(2, '0')}/${
        date.getFullYear()}`;
    });

    // Number formatting with commas
    this.engine.registerFilter('number', (value) => {
      if (!value && value !== 0) return '0';
      const num = parseFloat(value);
      if (isNaN(num)) return '0';
      return num.toFixed(2).replace(/\d(?=(\d{3})+\.)/g, '$&,');
    });

    // Number formatting with commas (alias for 'number')
    this.engine.registerFilter('format_number', (value) => {
      if (!value && value !== 0) return '0';
      const num = parseFloat(value);
      if (isNaN(num)) return '0';
      return num.toFixed(2).replace(/\d(?=(\d{3})+\.)/g, '$&,');
    });

    // Absolute value
    this.engine.registerFilter('abs', (value) => {
      const num = parseFloat(value || 0);
      return Math.abs(num);
    });

    // Round to nearest cent
    this.engine.registerFilter('round_cents', (value) => {
      const num = parseFloat(value || 0);
      return Math.round(num * 100) / 100;
    });

    // Calculate depreciation (straight-line)
    this.engine.registerFilter('depreciation', (cost, effectiveLife, months = 12) => {
      const costNum = parseFloat(cost || 0);
      const lifeNum = parseInt(effectiveLife, 10);
      const monthsNum = parseInt(months || 12, 10);
      
      // Handle zero or invalid effective life
      if (!lifeNum || lifeNum === 0 || isNaN(lifeNum)) return 0;
      
      const annualDepreciation = costNum / lifeNum;
      return (annualDepreciation / 12) * monthsNum;
    });

    // Safe division (avoid divide by zero)
    this.engine.registerFilter('safe_divide', (numerator, denominator) => {
      const num = parseFloat(numerator || 0);
      const denom = parseFloat(denominator || 0);
      
      if (denom === 0) return 0;
      return num / denom;
    });

    // Sum array of values
    this.engine.registerFilter('sum', (array, property = null) => {
      if (!Array.isArray(array)) return 0;
      
      if (property) {
        return array.reduce((sum, item) => {
          const val = item && typeof item === 'object' ? item[property] : 0;
          return sum + (parseFloat(val) || 0);
        }, 0);
      }
      
      return array.reduce((sum, val) => sum + (parseFloat(val) || 0), 0);
    });

    // Default value if null/undefined
    this.engine.registerFilter('default_value', (value, defaultVal) => {
      return value !== null && value !== undefined ? value : defaultVal;
    });
  }

  /**
   * Register custom tags if needed (future expansion)
   */
  registerCustomTags() {
    // Reserved for future custom tags
    // Example: {% calculate %} tag for complex calculations
  }

  /**
   * Render a template with data
   * @param {string} templateName - Name of template file (without .liquid)
   * @param {Object} data - Data to pass to template
   * @returns {Promise<string>} Rendered HTML
   */
  async render(templateName, data) {
    try {
      const enhancedData = this.enhanceData(data);
      const html = await this.engine.renderFile(templateName, enhancedData);
      return html;
    } catch (error) {
      console.error(`Template rendering error for ${templateName}:`, error);
      throw new Error(`Failed to render template '${templateName}': ${error.message}`);
    }
  }

  /**
   * Enhance data with common variables
   * @param {Object} data - Original data
   * @returns {Object} Enhanced data with additional variables
   */
  enhanceData(data) {
    const config = require('../config/config');
    
    return {
      ...data,
      branding: config.branding,
      generated_date: new Date().toISOString(),
      generated_date_formatted: new Date().toLocaleDateString('en-AU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      }),
      tax_year: this.getCurrentTaxYear()
    };
  }

  /**
   * Get current Australian tax year
   * Australian tax year runs from July 1 to June 30
   * @returns {string} Tax year (e.g., "2023-24")
   */
  getCurrentTaxYear() {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1; // getMonth() is 0-indexed
    
    // Australian tax year starts July 1
    if (month >= 7) {
      return `${year}-${(year + 1).toString().slice(2)}`;
    } else {
      return `${year - 1}-${year.toString().slice(2)}`;
    }
  }

  /**
   * Parse template string (for inline templates)
   * @param {string} templateString - Template content as string
   * @param {Object} data - Data to pass to template
   * @returns {Promise<string>} Rendered HTML
   */
  async parseAndRender(templateString, data) {
    try {
      const enhancedData = this.enhanceData(data);
      const html = await this.engine.parseAndRender(templateString, enhancedData);
      return html;
    } catch (error) {
      console.error('Template parsing error:', error);
      throw new Error(`Failed to parse template: ${error.message}`);
    }
  }
}

module.exports = new TemplateEngine();

