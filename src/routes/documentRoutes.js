/**
 * Document Routes
 * API endpoints for CSV upload, parsing, and document generation
 */

const express = require('express');
const router = express.Router();
const { upload, handleMulterError } = require('../controllers/uploadController');
const csvParser = require('../services/csvParser');
const dataMapper = require('../services/dataMapper');

/**
 * POST /api/parse-csv
 * Upload and parse CSV file
 * Query parameter: type (bas|depreciation|profitloss)
 */
router.post('/parse-csv', upload.single('csvFile'), async (req, res) => {
  try {
    // Validate file exists
    if (!req.file) {
      return res.status(400).json({ 
        error: 'FileUploadError',
        message: 'No file uploaded. Please select a CSV file.' 
      });
    }

    // Get document type from query param
    const docType = req.query.type || req.body.type || 'bas';
    const validTypes = ['bas', 'depreciation', 'profitloss'];

    if (!validTypes.includes(docType)) {
      return res.status(400).json({ 
        error: 'ValidationError',
        message: `Invalid document type. Must be one of: ${validTypes.join(', ')}`,
        providedType: docType
      });
    }

    // Parse CSV from buffer
    console.log(`Parsing CSV file: ${req.file.originalname} (${req.file.size} bytes)`);
    const hierarchicalData = csvParser.parseCSV(req.file.buffer);

    // Map to appropriate template structure
    let templateData;
    let documentName;

    switch (docType) {
    case 'bas':
      templateData = dataMapper.mapToBAS(hierarchicalData);
      documentName = 'Business Activity Statement';
      break;
    case 'depreciation':
      templateData = dataMapper.mapToDepreciation(hierarchicalData);
      documentName = 'Depreciation Schedule';
      break;
    case 'profitloss':
      templateData = dataMapper.mapToProfitLoss(hierarchicalData);
      documentName = 'Profit & Loss Statement';
      break;
    default:
      return res.status(400).json({ 
        error: 'ValidationError',
        message: 'Invalid document type' 
      });
    }

    // Add metadata
    templateData.sourceFile = req.file.originalname;
    templateData.uploadedAt = new Date().toISOString();

    console.log(`CSV parsed successfully for ${documentName}`);

    res.json({
      success: true,
      message: 'CSV parsed successfully',
      documentType: docType,
      documentName: documentName,
      data: templateData,
      metadata: {
        filename: req.file.originalname,
        size: req.file.size,
        uploadedAt: templateData.uploadedAt
      }
    });

  } catch (error) {
    console.error('CSV parsing error:', error);
    
    // Handle custom errors
    if (error.name === 'CSVParseError' || 
        error.name === 'DataValidationError' || 
        error.name === 'FileUploadError') {
      return res.status(error.statusCode || 400).json(error.toJSON());
    }

    // Handle generic errors
    res.status(500).json({ 
      error: 'InternalServerError',
      message: 'Failed to parse CSV', 
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * GET /api/document-types
 * Get supported document types and their details
 */
router.get('/document-types', (req, res) => {
  const config = require('../config/config');
  
  res.json({
    success: true,
    documentTypes: Object.keys(config.documentTypes).map(key => ({
      type: key,
      name: config.documentTypes[key].name,
      template: config.documentTypes[key].template
    }))
  });
});

/**
 * POST /api/validate-csv
 * Validate CSV structure without full parsing
 * Useful for quick checks before full processing
 */
router.post('/validate-csv', upload.single('csvFile'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        error: 'FileUploadError',
        message: 'No file uploaded' 
      });
    }

    // Just validate, don't fully parse
    const { parse } = require('csv-parse/sync');
    const config = require('../config/config');
    
    const csvString = req.file.buffer.toString('utf-8');
    const records = parse(csvString, {
      columns: config.csv.columns,
      skip_empty_lines: config.csv.skipEmptyLines,
      trim: config.csv.trim
    });

    // Basic validation
    if (records.length === 0) {
      return res.status(400).json({
        valid: false,
        error: 'Empty CSV file'
      });
    }

    const columns = Object.keys(records[0]);
    const requiredColumns = config.csv.requiredColumns;
    const missingColumns = requiredColumns.filter(col => !columns.includes(col));

    if (missingColumns.length > 0) {
      return res.status(400).json({
        valid: false,
        error: 'Missing required columns',
        missingColumns
      });
    }

    res.json({
      valid: true,
      message: 'CSV structure is valid',
      rowCount: records.length,
      columns: columns
    });

  } catch (error) {
    res.status(400).json({
      valid: false,
      error: error.message
    });
  }
});

/**
 * POST /api/generate/bas
 * Generate BAS HTML from CSV data
 */
router.post('/generate/bas', upload.single('csvFile'), async (req, res) => {
  try {
    // Validate file exists
    if (!req.file) {
      return res.status(400).json({ 
        error: 'FileUploadError',
        message: 'No file uploaded. Please select a CSV file.' 
      });
    }

    console.log(`Generating BAS from CSV: ${req.file.originalname} (${req.file.size} bytes)`);

    // Parse CSV from buffer
    const hierarchicalData = csvParser.parseCSV(req.file.buffer);
    
    // Map to BAS format
    const basData = dataMapper.mapToBAS(hierarchicalData);
    
    // Validate BAS data
    const basValidator = require('../utils/basValidator');
    const validation = basValidator.validateBASData(basData);
    
    if (!validation.isValid) {
      return res.status(400).json({
        error: 'ValidationError',
        message: 'BAS data validation failed',
        errors: validation.errors,
        warnings: validation.warnings
      });
    }

    // Generate HTML from template
    const templateService = require('../services/templateService');
    const html = await templateService.generateDocument('bas', basData, true);
    
    console.log('BAS generated successfully');

    // Return HTML and validation results
    res.json({
      success: true,
      message: 'BAS generated successfully',
      html: html,
      validation: {
        isValid: validation.isValid,
        hasWarnings: validation.hasWarnings,
        warnings: validation.warnings,
        calculations: validation.calculations
      },
      metadata: {
        filename: req.file.originalname,
        size: req.file.size,
        clientName: basData.clientInfo.name,
        period: basData.period,
        generatedAt: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('BAS generation error:', error);
    
    // Handle custom errors
    if (error.name === 'CSVParseError' || 
        error.name === 'DataValidationError' || 
        error.name === 'FileUploadError') {
      return res.status(error.statusCode || 400).json(error.toJSON());
    }

    // Handle generic errors
    res.status(500).json({ 
      error: 'InternalServerError',
      message: 'Failed to generate BAS', 
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Apply multer error handler
router.use(handleMulterError);

module.exports = router;

