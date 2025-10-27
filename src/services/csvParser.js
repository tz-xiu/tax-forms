/**
 * CSV Parser Service
 * Handles CSV parsing, validation, and transformation to hierarchical structure
 */

const { parse } = require('csv-parse/sync');
const config = require('../config/config');
const { CSVParseError, DataValidationError } = require('../utils/errors');

class CSVParser {
  constructor() {
    this.requiredColumns = config.csv.requiredColumns;
    this.optionalColumns = config.csv.optionalColumns;
  }

  /**
   * Parse CSV buffer and return structured data
   * @param {Buffer} buffer - CSV file buffer
   * @returns {Object} Hierarchical data object
   * @throws {CSVParseError} If parsing fails
   */
  parseCSV(buffer) {
    try {
      // Convert buffer to string
      const csvString = buffer.toString('utf-8');

      // Parse CSV
      const records = parse(csvString, {
        columns: config.csv.columns,
        skip_empty_lines: config.csv.skipEmptyLines,
        trim: config.csv.trim,
        delimiter: config.csv.delimiter,
        relax_column_count: config.csv.relaxColumnCount
      });

      // Validate structure
      this.validateStructure(records);

      // Check row limit
      if (records.length > config.processing.maxRowsPerCSV) {
        throw new CSVParseError(
          `CSV exceeds maximum allowed rows (${config.processing.maxRowsPerCSV})`
        );
      }

      // Transform to hierarchical structure
      const hierarchicalData = this.transformToHierarchy(records);

      return hierarchicalData;

    } catch (error) {
      if (error instanceof CSVParseError || error instanceof DataValidationError) {
        throw error;
      }
      throw new CSVParseError(`Failed to parse CSV: ${error.message}`);
    }
  }

  /**
   * Validate CSV structure
   * @param {Array} records - Parsed CSV records
   * @throws {DataValidationError} If validation fails
   */
  validateStructure(records) {
    if (!records || records.length === 0) {
      throw new DataValidationError('CSV file is empty or contains no data rows');
    }

    // Check first record for required columns
    const firstRecord = records[0];
    const columns = Object.keys(firstRecord);

    // Validate required columns exist
    for (const requiredCol of this.requiredColumns) {
      if (!columns.includes(requiredCol)) {
        throw new DataValidationError(
          `Missing required column: ${requiredCol}`,
          requiredCol
        );
      }
    }

    // Validate critical fields are not empty in at least one row
    let hasValidData = false;
    for (const record of records) {
      if (record.section && record.description) {
        hasValidData = true;
        break;
      }
    }

    if (!hasValidData) {
      throw new DataValidationError(
        'CSV contains no valid data rows with section and description'
      );
    }
  }

  /**
   * Transform flat CSV records into hierarchical structure
   * @param {Array} records - Parsed CSV records
   * @returns {Object} Hierarchical data object
   */
  transformToHierarchy(records) {
    const hierarchy = {};

    for (let i = 0; i < records.length; i++) {
      const record = records[i];
      const { section, category, code, description, amount, period, other_data } = record;

      // Skip rows without section
      if (!section || !section.trim()) {
        continue;
      }

      // Initialize section if not exists
      if (!hierarchy[section]) {
        hierarchy[section] = {};
      }

      // Handle records with category
      if (category && category.trim()) {
        // Initialize category if not exists
        if (!hierarchy[section][category]) {
          hierarchy[section][category] = {};
        }

        // If code exists, nest under code
        if (code && code.trim()) {
          hierarchy[section][category][code] = {
            description: description || '',
            amount: this.parseAmount(amount),
            period: period || null,
            other_data: this.parseJSONField(other_data)
          };
        } else {
          // No code, store directly under category
          hierarchy[section][category] = {
            description: description || '',
            amount: this.parseAmount(amount),
            period: period || null,
            other_data: this.parseJSONField(other_data)
          };
        }
      } else {
        // No category - store directly under section
        if (code && code.trim()) {
          hierarchy[section][code] = {
            description: description || '',
            amount: this.parseAmount(amount),
            period: period || null,
            other_data: this.parseJSONField(other_data)
          };
        } else {
          // No category and no code - store value directly
          hierarchy[section] = description || amount || '';
        }
      }
    }

    return hierarchy;
  }

  /**
   * Parse amount fields to numbers
   * Handles currency symbols, commas, and negative values
   * @param {string|number} amount - Amount string or number
   * @returns {number} Parsed amount (0 if invalid)
   */
  parseAmount(amount) {
    if (amount === null || amount === undefined || amount === '') {
      return 0;
    }

    // If already a number, return it
    if (typeof amount === 'number') {
      return amount;
    }

    // Convert to string and clean
    let cleaned = String(amount).trim();

    // Remove currency symbols ($, AUD, etc.)
    cleaned = cleaned.replace(/[$AUD\s]/gi, '');

    // Handle parentheses as negative (accounting format)
    const isNegative = cleaned.startsWith('(') && cleaned.endsWith(')');
    if (isNegative) {
      cleaned = cleaned.slice(1, -1);
    }

    // Remove commas
    cleaned = cleaned.replace(/,/g, '');

    // Parse as float
    const parsed = parseFloat(cleaned);

    // Return 0 if NaN
    if (isNaN(parsed)) {
      return 0;
    }

    // Apply negative if needed
    return isNegative ? -parsed : parsed;
  }

  /**
   * Parse JSON data from CSV cells
   * @param {string} jsonString - JSON in string format
   * @returns {Object|null} Parsed object or null
   */
  parseJSONField(jsonString) {
    if (!jsonString || jsonString.trim() === '') {
      return null;
    }

    try {
      // Remove any potential extra quotes
      let cleaned = jsonString.trim();
      
      // Try to parse
      const parsed = JSON.parse(cleaned);
      return parsed;
    } catch (error) {
      // If parse fails, return null instead of throwing
      console.warn('Failed to parse JSON field:', jsonString, error.message);
      return null;
    }
  }

  /**
   * Extract a specific value from hierarchical data
   * @param {Object} data - Hierarchical data
   * @param {string} section - Section name
   * @param {string} category - Category name (optional)
   * @param {string} code - Code name (optional)
   * @returns {any} Extracted value or null
   */
  extractValue(data, section, category = null, code = null) {
    if (!data || !data[section]) {
      return null;
    }

    if (!category) {
      return data[section];
    }

    if (!data[section][category]) {
      return null;
    }

    if (!code) {
      return data[section][category];
    }

    return data[section][category][code] || null;
  }
}

module.exports = new CSVParser();

