/**
 * Document Routes
 * API endpoints for CSV upload, parsing, and document generation
 */

const express = require('express');
const router = express.Router();
const { upload, handleMulterError } = require('../controllers/uploadController');
const csvParser = require('../services/csvParser');
const dataMapper = require('../services/dataMapper');
const pdfGenerator = require('../services/pdfGenerator');
const templateService = require('../services/templateService');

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
  const validTypes = ['taxform_individual', 'taxform_company', 'taxform_trust', 'taxform_partnership',
    'bas', 'depreciation', 'profitloss', 'balancesheet', 'taxreconciliation', 'cashflow', 'contractorpayments',
    'workpaper_gst', 'workpaper_bank', 'workpaper_ar', 'workpaper_ap', 'workpaper_inventory', 'workpaper_loans', 'workpaper_payroll', 'workpaper_super', 'workpaper_fixedassets', 'workpaper_index'];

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
    case 'balancesheet':
      templateData = dataMapper.mapToBalanceSheet(hierarchicalData);
      documentName = 'Balance Sheet';
      break;
    case 'taxreconciliation':
      templateData = dataMapper.mapToTaxReconciliation(hierarchicalData);
      documentName = 'Tax Reconciliation Statement';
      break;
    case 'cashflow':
      templateData = dataMapper.mapToCashFlow(hierarchicalData);
      documentName = 'Cash Flow Statement';
      break;
    case 'contractorpayments':
      templateData = dataMapper.mapToContractorPayments(hierarchicalData);
      documentName = 'Taxable Payments Annual Report (TPAR)';
      break;
    case 'workpaper_gst':
      templateData = dataMapper.mapToWorkpaperGST(hierarchicalData);
      documentName = 'GST Workpaper';
      break;
    case 'workpaper_bank':
      templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_bank', 'Bank Reconciliation Workpaper');
      documentName = 'Bank Reconciliation Workpaper';
      break;
    case 'workpaper_ar':
      templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_ar', 'Accounts Receivable Workpaper');
      documentName = 'Accounts Receivable Workpaper';
      break;
    case 'workpaper_ap':
      templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_ap', 'Accounts Payable Workpaper');
      documentName = 'Accounts Payable Workpaper';
      break;
    case 'workpaper_inventory':
      templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_inventory', 'Inventory Valuation Workpaper');
      documentName = 'Inventory Valuation Workpaper';
      break;
    case 'workpaper_loans':
      templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_loans', 'Loans Reconciliation Workpaper');
      documentName = 'Loans Reconciliation Workpaper';
      break;
    case 'workpaper_payroll':
      templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_payroll', 'Payroll Summary Workpaper');
      documentName = 'Payroll Summary Workpaper';
      break;
    case 'workpaper_super':
      templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_super', 'Superannuation Workpaper');
      documentName = 'Superannuation Workpaper';
      break;
    case 'workpaper_fixedassets':
      templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_fixedassets', 'Fixed Assets Workpaper');
      documentName = 'Fixed Assets Workpaper';
      break;
    case 'workpaper_index':
      templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_index', 'Workpaper Index');
      documentName = 'Workpaper Index';
      break;
    case 'taxform_individual':
      templateData = dataMapper.mapToIndividualTaxReturn(hierarchicalData);
      documentName = 'Individual Tax Return';
      break;
    case 'taxform_company':
      templateData = dataMapper.mapToCompanyTaxReturn(hierarchicalData);
      documentName = 'Company Tax Return';
      break;
    case 'taxform_trust':
      templateData = dataMapper.mapToTrustTaxReturn(hierarchicalData);
      documentName = 'Trust Tax Return';
      break;
    case 'taxform_partnership':
      templateData = dataMapper.mapToPartnershipTaxReturn(hierarchicalData);
      documentName = 'Partnership Tax Return';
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

/**
 * POST /api/generate/depreciation
 * Generate Depreciation Schedule HTML from CSV data
 */
router.post('/generate/depreciation', upload.single('csvFile'), async (req, res) => {
  try {
    // Validate file exists
    if (!req.file) {
      return res.status(400).json({ 
        error: 'FileUploadError',
        message: 'No file uploaded. Please select a CSV file.' 
      });
    }

    console.log(`Generating Depreciation Schedule from CSV: ${req.file.originalname} (${req.file.size} bytes)`);

    // Parse CSV from buffer
    const hierarchicalData = csvParser.parseCSV(req.file.buffer);
    
    // Map to Depreciation format
    const depreciationData = dataMapper.mapToDepreciation(hierarchicalData);
    
    // Validate depreciation data
    if (!depreciationData.assets || depreciationData.assets.length === 0) {
      return res.status(400).json({
        error: 'ValidationError',
        message: 'No assets found in CSV data',
        hint: 'Ensure CSV contains assets section with proper structure'
      });
    }

    // Generate HTML from template
    const templateService = require('../services/templateService');
    const html = await templateService.generateDocument('depreciation', depreciationData, true);
    
    console.log(`Depreciation Schedule generated successfully (${depreciationData.assets.length} assets)`);

    // Return HTML and asset summary
    res.json({
      success: true,
      message: 'Depreciation Schedule generated successfully',
      html: html,
      summary: {
        totalAssets: depreciationData.totals.totalAssets,
        totalCost: depreciationData.totals.totalCost,
        totalAnnualDepreciation: depreciationData.totals.totalAnnualDepreciation,
        totalMonthlyDepreciation: depreciationData.totals.totalMonthlyDepreciation
      },
      metadata: {
        filename: req.file.originalname,
        size: req.file.size,
        clientName: depreciationData.clientInfo.name,
        period: depreciationData.period,
        generatedAt: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('Depreciation generation error:', error);
    
    // Handle custom errors
    if (error.name === 'CSVParseError' || 
        error.name === 'DataValidationError' || 
        error.name === 'FileUploadError') {
      return res.status(error.statusCode || 400).json(error.toJSON());
    }

    // Handle generic errors
    res.status(500).json({ 
      error: 'InternalServerError',
      message: 'Failed to generate Depreciation Schedule', 
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * POST /api/generate/profitloss
 * Generate Profit & Loss Statement HTML from CSV data
 */
router.post('/generate/profitloss', upload.single('csvFile'), async (req, res) => {
  try {
    // Validate file exists
    if (!req.file) {
      return res.status(400).json({ 
        error: 'FileUploadError',
        message: 'No file uploaded. Please select a CSV file.' 
      });
    }

    console.log(`Generating P&L from CSV: ${req.file.originalname} (${req.file.size} bytes)`);

    // Parse CSV from buffer
    const hierarchicalData = csvParser.parseCSV(req.file.buffer);
    
    // Map to P&L format
    const plData = dataMapper.mapToProfitLoss(hierarchicalData);
    
    // Validate data
    if (plData.income.total === 0 && plData.expenses.total === 0) {
      return res.status(400).json({
        error: 'ValidationError',
        message: 'No income or expense data found in CSV',
        hint: 'Ensure CSV contains income or expenses section with proper structure'
      });
    }

    // Generate HTML from template
    const templateService = require('../services/templateService');
    const html = await templateService.generateDocument('profitloss', plData, true);
    
    console.log(`P&L generated successfully`);

    // Return HTML and financial summary
    res.json({
      success: true,
      message: 'Profit & Loss Statement generated successfully',
      html: html,
      summary: {
        totalIncome: plData.calculations.totalIncome,
        totalExpenses: plData.calculations.totalExpenses,
        netProfit: plData.calculations.netProfit,
        profitMargin: plData.calculations.profitMargin,
        isProfitable: plData.calculations.isProfitable
      },
      metadata: {
        filename: req.file.originalname,
        size: req.file.size,
        clientName: plData.clientInfo.name,
        period: plData.period,
        generatedAt: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('P&L generation error:', error);
    
    // Handle custom errors
    if (error.name === 'CSVParseError' || 
        error.name === 'DataValidationError' || 
        error.name === 'FileUploadError') {
      return res.status(error.statusCode || 400).json(error.toJSON());
    }

    // Handle generic errors
    res.status(500).json({ 
      error: 'InternalServerError',
      message: 'Failed to generate Profit & Loss Statement', 
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * POST /api/generate/:type/pdf
 * Generate PDF document from CSV
 * @param {string} type - Document type (bas, depreciation, profitloss)
 * Query parameters:
 *   - draft: boolean (default: true) - Include draft watermark
 *   - format: string (default: 'A4') - PDF page format
 */
router.post('/generate/:type/pdf', upload.single('csvFile'), async (req, res) => {
  const docType = req.params.type;
  const validTypes = ['taxform_individual', 'taxform_company', 'taxform_trust', 'taxform_partnership',
    'bas', 'depreciation', 'profitloss', 'balancesheet', 'taxreconciliation', 'cashflow', 'contractorpayments',
    'workpaper_gst', 'workpaper_bank', 'workpaper_ar', 'workpaper_ap', 'workpaper_inventory', 'workpaper_loans', 'workpaper_payroll', 'workpaper_super', 'workpaper_fixedassets', 'workpaper_index'];

  try {
    // Validate document type
    if (!validTypes.includes(docType)) {
      return res.status(400).json({ 
        error: 'ValidationError',
        message: 'Invalid document type',
        validTypes: validTypes,
        providedType: docType
      });
    }

    // Validate file upload
    if (!req.file) {
      return res.status(400).json({ 
        error: 'FileUploadError',
        message: 'No CSV file uploaded' 
      });
    }

    console.log(`Generating ${docType} PDF from CSV: ${req.file.originalname}`);

    // Parse CSV
    const hierarchicalData = csvParser.parseCSV(req.file.buffer);

    // Map data to appropriate format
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
    case 'balancesheet':
      templateData = dataMapper.mapToBalanceSheet(hierarchicalData);
      documentName = 'Balance Sheet';
      break;
    case 'taxreconciliation':
      templateData = dataMapper.mapToTaxReconciliation(hierarchicalData);
      documentName = 'Tax Reconciliation Statement';
      break;
    case 'cashflow':
      templateData = dataMapper.mapToCashFlow(hierarchicalData);
      documentName = 'Cash Flow Statement';
      break;
    case 'contractorpayments':
      templateData = dataMapper.mapToContractorPayments(hierarchicalData);
      documentName = 'Taxable Payments Annual Report (TPAR)';
      break;
    case 'workpaper_gst':
      templateData = dataMapper.mapToWorkpaperGST(hierarchicalData);
      documentName = 'GST Workpaper';
      break;
    case 'workpaper_bank':
      templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_bank', 'Bank Reconciliation Workpaper');
      documentName = 'Bank Reconciliation Workpaper';
      break;
    case 'workpaper_ar':
      templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_ar', 'Accounts Receivable Workpaper');
      documentName = 'Accounts Receivable Workpaper';
      break;
    case 'workpaper_ap':
      templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_ap', 'Accounts Payable Workpaper');
      documentName = 'Accounts Payable Workpaper';
      break;
    case 'workpaper_inventory':
      templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_inventory', 'Inventory Valuation Workpaper');
      documentName = 'Inventory Valuation Workpaper';
      break;
    case 'workpaper_loans':
      templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_loans', 'Loans Reconciliation Workpaper');
      documentName = 'Loans Reconciliation Workpaper';
      break;
    case 'workpaper_payroll':
      templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_payroll', 'Payroll Summary Workpaper');
      documentName = 'Payroll Summary Workpaper';
      break;
    case 'workpaper_super':
      templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_super', 'Superannuation Workpaper');
      documentName = 'Superannuation Workpaper';
      break;
    case 'workpaper_fixedassets':
      templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_fixedassets', 'Fixed Assets Workpaper');
      documentName = 'Fixed Assets Workpaper';
      break;
    case 'workpaper_index':
      templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_index', 'Workpaper Index');
      documentName = 'Workpaper Index';
      break;
    case 'taxform_individual':
      templateData = dataMapper.mapToIndividualTaxReturn(hierarchicalData);
      documentName = 'Individual Tax Return';
      break;
    case 'taxform_company':
      templateData = dataMapper.mapToCompanyTaxReturn(hierarchicalData);
      documentName = 'Company Tax Return';
      break;
    case 'taxform_trust':
      templateData = dataMapper.mapToTrustTaxReturn(hierarchicalData);
      documentName = 'Trust Tax Return';
      break;
    case 'taxform_partnership':
      templateData = dataMapper.mapToPartnershipTaxReturn(hierarchicalData);
      documentName = 'Partnership Tax Return';
      break;
    }

    // Generate PDF
    const pdfOptions = {
      includeDraftWatermark: req.query.draft !== 'false',
      format: req.query.format || 'A4'
    };

    const pdfBuffer = await pdfGenerator.generateFromTemplate(
      docType,
      templateData,
      pdfOptions
    );

    // Set response headers for PDF download
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    const clientName = (templateData.clientInfo?.name || 'document').replace(/[^a-zA-Z0-9]/g, '_');
    const filename = `${docType}_${clientName}_${timestamp}.pdf`;
    
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', pdfBuffer.length);

    console.log(`PDF generated successfully: ${filename} (${pdfBuffer.length} bytes)`);

    // Send PDF
    res.send(pdfBuffer);

  } catch (error) {
    console.error(`PDF generation error for ${docType}:`, error);
    
    // Handle custom errors
    if (error.name === 'CSVParseError' || 
        error.name === 'DataValidationError' || 
        error.name === 'FileUploadError') {
      return res.status(error.statusCode || 400).json(error.toJSON());
    }

    res.status(500).json({ 
      error: 'InternalServerError',
      message: 'Failed to generate PDF',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * POST /api/generate/:type/preview
 * Generate HTML preview without PDF conversion
 * @param {string} type - Document type (bas, depreciation, profitloss)
 */
router.post('/generate/:type/preview', upload.single('csvFile'), async (req, res) => {
  const docType = req.params.type;
  const validTypes = ['taxform_individual', 'taxform_company', 'taxform_trust', 'taxform_partnership',
    'bas', 'depreciation', 'profitloss', 'balancesheet', 'taxreconciliation', 'cashflow', 'contractorpayments',
    'workpaper_gst', 'workpaper_bank', 'workpaper_ar', 'workpaper_ap', 'workpaper_inventory', 'workpaper_loans', 'workpaper_payroll', 'workpaper_super', 'workpaper_fixedassets', 'workpaper_index'];

  try {
    // Validate document type
    if (!validTypes.includes(docType)) {
      return res.status(400).json({ 
        error: 'ValidationError',
        message: 'Invalid document type',
        validTypes: validTypes
      });
    }

    if (!req.file) {
      return res.status(400).json({ 
        error: 'FileUploadError',
        message: 'No CSV file uploaded' 
      });
    }

    console.log(`Generating ${docType} preview from CSV: ${req.file.originalname}`);

    const hierarchicalData = csvParser.parseCSV(req.file.buffer);

    let templateData;
    switch (docType) {
    case 'bas':
      templateData = dataMapper.mapToBAS(hierarchicalData);
      break;
    case 'depreciation':
      templateData = dataMapper.mapToDepreciation(hierarchicalData);
      break;
    case 'profitloss':
      templateData = dataMapper.mapToProfitLoss(hierarchicalData);
      break;
    case 'balancesheet':
      templateData = dataMapper.mapToBalanceSheet(hierarchicalData);
      break;
    case 'taxreconciliation':
      templateData = dataMapper.mapToTaxReconciliation(hierarchicalData);
      break;
    case 'cashflow':
      templateData = dataMapper.mapToCashFlow(hierarchicalData);
      break;
    case 'contractorpayments':
      templateData = dataMapper.mapToContractorPayments(hierarchicalData);
      break;
    case 'workpaper_gst':
      templateData = dataMapper.mapToWorkpaperGST(hierarchicalData);
      break;
    case 'workpaper_bank':
      templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_bank', 'Bank Reconciliation Workpaper');
      break;
    case 'workpaper_ar':
      templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_ar', 'Accounts Receivable Workpaper');
      break;
    case 'workpaper_ap':
      templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_ap', 'Accounts Payable Workpaper');
      break;
    case 'workpaper_inventory':
      templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_inventory', 'Inventory Valuation Workpaper');
      break;
    case 'workpaper_loans':
      templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_loans', 'Loans Reconciliation Workpaper');
      break;
    case 'workpaper_payroll':
      templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_payroll', 'Payroll Summary Workpaper');
      break;
    case 'workpaper_super':
      templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_super', 'Superannuation Workpaper');
      break;
    case 'workpaper_fixedassets':
      templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_fixedassets', 'Fixed Assets Workpaper');
      break;
    case 'workpaper_index':
      templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_index', 'Workpaper Index');
      break;
    case 'taxform_individual':
      templateData = dataMapper.mapToIndividualTaxReturn(hierarchicalData);
      break;
    case 'taxform_company':
      templateData = dataMapper.mapToCompanyTaxReturn(hierarchicalData);
      break;
    case 'taxform_trust':
      templateData = dataMapper.mapToTrustTaxReturn(hierarchicalData);
      break;
    case 'taxform_partnership':
      templateData = dataMapper.mapToPartnershipTaxReturn(hierarchicalData);
      break;
    }

    const html = await templateService.generateDocument(docType, templateData, true);

    res.setHeader('Content-Type', 'text/html');
    res.send(html);

  } catch (error) {
    console.error('Preview generation error:', error);
    
    if (error.name === 'CSVParseError' || 
        error.name === 'DataValidationError' || 
        error.name === 'FileUploadError') {
      return res.status(error.statusCode || 400).json(error.toJSON());
    }

    res.status(500).json({ 
      error: 'InternalServerError',
      message: 'Failed to generate preview',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

/**
 * POST /api/generate/batch
 * Generate multiple PDFs at once from single CSV
 * Request body: { types: ['bas', 'depreciation', 'profitloss'] }
 */
router.post('/generate/batch', upload.single('csvFile'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ 
        error: 'FileUploadError',
        message: 'No CSV file uploaded' 
      });
    }

    console.log(`Generating batch PDFs from CSV: ${req.file.originalname}`);

    const hierarchicalData = csvParser.parseCSV(req.file.buffer);

    // Determine which documents to generate (from request body or all)
  const requestedTypes = req.body.types || ['taxform_individual', 'taxform_company', 'taxform_trust', 'taxform_partnership',
    'bas', 'depreciation', 'profitloss', 'balancesheet', 'taxreconciliation', 'cashflow', 'contractorpayments',
    'workpaper_gst', 'workpaper_bank', 'workpaper_ar', 'workpaper_ap', 'workpaper_inventory', 'workpaper_loans', 'workpaper_payroll', 'workpaper_super', 'workpaper_fixedassets', 'workpaper_index'];
  const validTypes = ['taxform_individual', 'taxform_company', 'taxform_trust', 'taxform_partnership',
    'bas', 'depreciation', 'profitloss', 'balancesheet', 'taxreconciliation', 'cashflow', 'contractorpayments',
    'workpaper_gst', 'workpaper_bank', 'workpaper_ar', 'workpaper_ap', 'workpaper_inventory', 'workpaper_loans', 'workpaper_payroll', 'workpaper_super', 'workpaper_fixedassets', 'workpaper_index'];
    const types = requestedTypes.filter(t => validTypes.includes(t));

    if (types.length === 0) {
      return res.status(400).json({
        error: 'ValidationError',
        message: 'No valid document types specified',
        validTypes: validTypes
      });
    }

    const jobs = [];
    for (const type of types) {
      let templateData;
      switch (type) {
      case 'bas':
        templateData = dataMapper.mapToBAS(hierarchicalData);
        break;
      case 'depreciation':
        templateData = dataMapper.mapToDepreciation(hierarchicalData);
        break;
      case 'profitloss':
        templateData = dataMapper.mapToProfitLoss(hierarchicalData);
        break;
      case 'balancesheet':
        templateData = dataMapper.mapToBalanceSheet(hierarchicalData);
        break;
      case 'taxreconciliation':
        templateData = dataMapper.mapToTaxReconciliation(hierarchicalData);
        break;
      case 'cashflow':
        templateData = dataMapper.mapToCashFlow(hierarchicalData);
        break;
      case 'contractorpayments':
        templateData = dataMapper.mapToContractorPayments(hierarchicalData);
        break;
      case 'workpaper_gst':
        templateData = dataMapper.mapToWorkpaperGST(hierarchicalData);
        break;
      case 'workpaper_bank':
        templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_bank', 'Bank Reconciliation Workpaper');
        break;
      case 'workpaper_ar':
        templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_ar', 'Accounts Receivable Workpaper');
        break;
      case 'workpaper_ap':
        templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_ap', 'Accounts Payable Workpaper');
        break;
      case 'workpaper_inventory':
        templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_inventory', 'Inventory Valuation Workpaper');
        break;
      case 'workpaper_loans':
        templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_loans', 'Loans Reconciliation Workpaper');
        break;
      case 'workpaper_payroll':
        templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_payroll', 'Payroll Summary Workpaper');
        break;
      case 'workpaper_super':
        templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_super', 'Superannuation Workpaper');
        break;
      case 'workpaper_fixedassets':
        templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_fixedassets', 'Fixed Assets Workpaper');
        break;
      case 'workpaper_index':
        templateData = dataMapper.mapToWorkpaperGeneric(hierarchicalData, 'wp_index', 'Workpaper Index');
        break;
      case 'taxform_individual':
        templateData = dataMapper.mapToIndividualTaxReturn(hierarchicalData);
        break;
      case 'taxform_company':
        templateData = dataMapper.mapToCompanyTaxReturn(hierarchicalData);
        break;
      case 'taxform_trust':
        templateData = dataMapper.mapToTrustTaxReturn(hierarchicalData);
        break;
      case 'taxform_partnership':
        templateData = dataMapper.mapToPartnershipTaxReturn(hierarchicalData);
        break;
      default:
        continue;
      }

      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      jobs.push({
        templateName: type,
        data: templateData,
        options: {},
        filename: `${type}_${timestamp}.pdf`
      });
    }

    const results = await pdfGenerator.generateBatch(jobs);

    console.log(`Batch generation complete: ${results.filter(r => r.success).length}/${results.length} successful`);

    // Return success/failure info
    // Note: In production, might want to zip multiple PDFs
    res.json({
      success: true,
      message: 'Batch generation completed',
      generated: results.filter(r => r.success).length,
      total: results.length,
      results: results.map(r => ({
        filename: r.filename,
        success: r.success,
        error: r.error,
        size: r.success ? r.pdf.length : undefined
      }))
    });

  } catch (error) {
    console.error('Batch generation error:', error);
    
    if (error.name === 'CSVParseError' || 
        error.name === 'DataValidationError' || 
        error.name === 'FileUploadError') {
      return res.status(error.statusCode || 400).json(error.toJSON());
    }

    res.status(500).json({ 
      error: 'InternalServerError',
      message: 'Batch generation failed',
      details: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Apply multer error handler
router.use(handleMulterError);

module.exports = router;

