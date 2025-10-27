/**
 * BAS Validator Utility
 * Validates Business Activity Statement calculations and data integrity
 */

/**
 * Validate BAS calculations
 * @param {Object} gstData - GST data with G values
 * @returns {Object} Validation result with calculations and warnings
 */
function validateBASCalculations(gstData) {
  // Parse GST values
  const g1 = parseFloat(gstData.g1 || 0);
  const g2 = parseFloat(gstData.g2 || 0);
  const g3 = parseFloat(gstData.g3 || 0);
  const g10 = parseFloat(gstData.g10 || 0);
  const g11 = parseFloat(gstData.g11 || 0);

  // Perform calculations
  const totalSales = g1 + g2 + g3;
  const gstOnSales = Math.round((g1 / 11) * 100) / 100;
  const totalPurchases = g10 + g11;
  const gstOnPurchases = Math.round((totalPurchases / 11) * 100) / 100;
  const netGST = Math.round((gstOnSales - gstOnPurchases) * 100) / 100;

  // Validation checks
  const warnings = [];
  const errors = [];
  
  // Check for negative values where inappropriate
  if (g1 < 0) {
    warnings.push('G1 (Total Sales) should not be negative');
  }
  if (g2 < 0) {
    warnings.push('G2 (Export Sales) should not be negative');
  }
  if (g3 < 0) {
    warnings.push('G3 (Other GST-free Sales) should not be negative');
  }
  if (g10 < 0) {
    warnings.push('G10 (Capital Purchases) should not be negative');
  }
  if (g11 < 0) {
    warnings.push('G11 (Non-Capital Purchases) should not be negative');
  }

  // Check for zero activity
  if (totalSales === 0 && totalPurchases === 0) {
    warnings.push('No sales or purchases reported - BAS may be incomplete');
  }

  // Check for unusual patterns
  if (g1 === 0 && (g2 > 0 || g3 > 0)) {
    warnings.push('GST-free sales reported but no GST-inclusive sales (G1)');
  }

  // Check for very large refunds (might indicate data entry error)
  if (netGST < 0 && Math.abs(netGST) > gstOnSales * 2) {
    warnings.push('GST refund is unusually large - please verify purchase amounts');
  }

  // Verify GST calculation accuracy
  const expectedGstOnSales = g1 / 11;
  const gstOnSalesDiff = Math.abs(gstOnSales - expectedGstOnSales);
  if (gstOnSalesDiff > 0.02) {
    errors.push(`GST on Sales calculation discrepancy: ${gstOnSalesDiff.toFixed(2)}`);
  }

  return {
    isValid: errors.length === 0,
    hasWarnings: warnings.length > 0,
    calculations: {
      totalSales: Math.round(totalSales * 100) / 100,
      gstOnSales: gstOnSales,
      totalPurchases: Math.round(totalPurchases * 100) / 100,
      gstOnPurchases: gstOnPurchases,
      netGST: netGST,
      isPayable: netGST > 0,
      isRefund: netGST < 0,
      absoluteGST: Math.abs(netGST)
    },
    warnings,
    errors
  };
}

/**
 * Validate client information completeness
 * @param {Object} clientInfo - Client information object
 * @returns {Object} Validation result
 */
function validateClientInfo(clientInfo) {
  const warnings = [];
  const errors = [];

  // Required fields
  if (!clientInfo.abn || clientInfo.abn.length === 0) {
    errors.push('ABN is required for BAS lodgment');
  } else if (clientInfo.abn.replace(/\s/g, '').length !== 11) {
    errors.push('ABN must be 11 digits');
  }

  if (!clientInfo.name || clientInfo.name.trim().length === 0) {
    errors.push('Business name is required');
  }

  // Optional but recommended fields
  if (!clientInfo.email) {
    warnings.push('Email address is recommended for correspondence');
  }

  if (!clientInfo.phone) {
    warnings.push('Phone number is recommended for contact purposes');
  }

  return {
    isValid: errors.length === 0,
    hasWarnings: warnings.length > 0,
    warnings,
    errors
  };
}

/**
 * Validate BAS period format
 * @param {string} period - Period string
 * @returns {Object} Validation result
 */
function validatePeriod(period) {
  const warnings = [];
  
  if (!period || period.trim().length === 0) {
    warnings.push('Period information is missing - please specify reporting period');
  }

  return {
    isValid: true,
    hasWarnings: warnings.length > 0,
    warnings
  };
}

/**
 * Comprehensive BAS validation
 * @param {Object} basData - Complete BAS data object
 * @returns {Object} Comprehensive validation result
 */
function validateBASData(basData) {
  const gstValidation = validateBASCalculations(basData.gstData || {});
  const clientValidation = validateClientInfo(basData.clientInfo || {});
  const periodValidation = validatePeriod(basData.period);

  const allWarnings = [
    ...gstValidation.warnings,
    ...clientValidation.warnings,
    ...periodValidation.warnings
  ];

  const allErrors = [
    ...gstValidation.errors,
    ...clientValidation.errors
  ];

  return {
    isValid: allErrors.length === 0,
    hasWarnings: allWarnings.length > 0,
    calculations: gstValidation.calculations,
    warnings: allWarnings,
    errors: allErrors,
    gstValidation,
    clientValidation,
    periodValidation
  };
}

module.exports = {
  validateBASCalculations,
  validateClientInfo,
  validatePeriod,
  validateBASData
};

