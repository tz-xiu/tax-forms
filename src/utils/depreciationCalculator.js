/**
 * Depreciation Calculator Utility
 * Provides depreciation calculation functions for various methods
 */

/**
 * Calculate straight-line depreciation
 * @param {number} cost - Asset cost
 * @param {number} effectiveLife - Effective life in years
 * @param {number} months - Months to calculate (default: 12 for annual)
 * @returns {number} Depreciation amount
 */
function calculateStraightLine(cost, effectiveLife, months = 12) {
  if (!cost || cost <= 0) {
    return 0;
  }
  if (!effectiveLife || effectiveLife <= 0) {
    throw new Error('Effective life must be greater than 0');
  }
  
  const annualDepreciation = cost / effectiveLife;
  return (annualDepreciation / 12) * months;
}

/**
 * Calculate pro-rata depreciation for partial year
 * @param {number} cost - Asset cost
 * @param {number} effectiveLife - Effective life in years
 * @param {Date} purchaseDate - Date asset was purchased
 * @param {Date} endDate - End of financial year
 * @returns {number} Pro-rata depreciation
 */
function calculateProRata(cost, effectiveLife, purchaseDate, endDate) {
  if (!cost || cost <= 0) {
    return 0;
  }
  if (!effectiveLife || effectiveLife <= 0) {
    throw new Error('Effective life must be greater than 0');
  }

  const annualDepreciation = cost / effectiveLife;
  const daysInYear = 365;
  
  // Calculate days owned
  const purchase = new Date(purchaseDate);
  const end = new Date(endDate);
  const daysOwned = Math.floor((end - purchase) / (1000 * 60 * 60 * 24));
  
  if (daysOwned <= 0) {
    return 0;
  }

  return (annualDepreciation / daysInYear) * daysOwned;
}

/**
 * Calculate declining balance depreciation
 * @param {number} writtenDownValue - Current written down value
 * @param {number} rate - Depreciation rate (e.g., 0.20 for 20%)
 * @returns {number} Depreciation amount for the period
 */
function calculateDecliningBalance(writtenDownValue, rate) {
  if (!writtenDownValue || writtenDownValue <= 0) {
    return 0;
  }
  if (!rate || rate <= 0 || rate > 1) {
    throw new Error('Rate must be between 0 and 1');
  }

  return writtenDownValue * rate;
}

/**
 * Calculate prime cost (straight-line) depreciation percentage
 * @param {number} effectiveLife - Effective life in years
 * @returns {number} Depreciation rate as percentage
 */
function calculatePrimeCostRate(effectiveLife) {
  if (!effectiveLife || effectiveLife <= 0) {
    throw new Error('Effective life must be greater than 0');
  }

  return (1 / effectiveLife) * 100;
}

/**
 * Calculate diminishing value depreciation rate
 * @param {number} effectiveLife - Effective life in years
 * @returns {number} Depreciation rate as decimal
 */
function calculateDiminishingValueRate(effectiveLife) {
  if (!effectiveLife || effectiveLife <= 0) {
    throw new Error('Effective life must be greater than 0');
  }

  // ATO uses 200% declining balance method
  return (2 / effectiveLife);
}

/**
 * Get ATO standard effective life for asset type
 * @param {string} assetType - Type of asset
 * @returns {number} Effective life in years
 */
function getATOEffectiveLife(assetType) {
  const standardLives = {
    'computer': 4,
    'software': 4,
    'furniture': 10,
    'office furniture': 10,
    'desk': 10,
    'chair': 10,
    'vehicle': 8,
    'motor vehicle': 8,
    'car': 8,
    'building': 40,
    'plant': 15,
    'equipment': 10,
    'machinery': 15,
    'tools': 5,
    'air conditioner': 10,
    'printer': 5,
    'phone': 4,
    'mobile': 4
  };

  if (!assetType) {
    return 10; // Default to 10 years if no type provided
  }

  const type = assetType.toLowerCase();
  
  // Try exact match first
  if (standardLives[type]) {
    return standardLives[type];
  }

  // Try partial match
  for (const [key, value] of Object.entries(standardLives)) {
    if (type.includes(key)) {
      return value;
    }
  }

  return 10; // Default to 10 years if unknown
}

/**
 * Calculate total depreciation for multiple assets
 * @param {Array} assets - Array of asset objects with cost and effective_life
 * @param {number} months - Months to calculate (default: 12)
 * @returns {Object} Total depreciation summary
 */
function calculateTotalDepreciation(assets, months = 12) {
  if (!Array.isArray(assets) || assets.length === 0) {
    return {
      totalCost: 0,
      totalAnnualDepreciation: 0,
      totalMonthlyDepreciation: 0,
      assetCount: 0
    };
  }

  let totalCost = 0;
  let totalAnnualDepreciation = 0;

  for (const asset of assets) {
    const cost = parseFloat(asset.cost) || 0;
    const effectiveLife = parseInt(asset.effective_life) || 10;
    
    totalCost += cost;
    totalAnnualDepreciation += calculateStraightLine(cost, effectiveLife, 12);
  }

  const totalMonthlyDepreciation = totalAnnualDepreciation / 12;
  const periodDepreciation = (totalAnnualDepreciation / 12) * months;

  return {
    totalCost: Math.round(totalCost * 100) / 100,
    totalAnnualDepreciation: Math.round(totalAnnualDepreciation * 100) / 100,
    totalMonthlyDepreciation: Math.round(totalMonthlyDepreciation * 100) / 100,
    periodDepreciation: Math.round(periodDepreciation * 100) / 100,
    assetCount: assets.length
  };
}

/**
 * Calculate written down value after depreciation
 * @param {number} cost - Original cost
 * @param {number} accumulatedDepreciation - Total depreciation to date
 * @returns {number} Written down value
 */
function calculateWrittenDownValue(cost, accumulatedDepreciation) {
  const wdv = (cost || 0) - (accumulatedDepreciation || 0);
  return Math.max(0, wdv); // Cannot be negative
}

/**
 * Validate depreciation calculation inputs
 * @param {number} cost - Asset cost
 * @param {number} effectiveLife - Effective life in years
 * @returns {Object} Validation result
 */
function validateInputs(cost, effectiveLife) {
  const errors = [];
  const warnings = [];

  if (!cost || cost <= 0) {
    errors.push('Cost must be greater than 0');
  }

  if (!effectiveLife || effectiveLife <= 0) {
    errors.push('Effective life must be greater than 0');
  }

  if (cost && cost > 1000000) {
    warnings.push('Asset cost exceeds $1M - confirm this is correct');
  }

  if (effectiveLife && effectiveLife > 40) {
    warnings.push('Effective life exceeds 40 years - confirm this is correct');
  }

  if (effectiveLife && effectiveLife < 1) {
    warnings.push('Effective life less than 1 year - this may not be depreciable');
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings
  };
}

module.exports = {
  calculateStraightLine,
  calculateProRata,
  calculateDecliningBalance,
  calculatePrimeCostRate,
  calculateDiminishingValueRate,
  getATOEffectiveLife,
  calculateTotalDepreciation,
  calculateWrittenDownValue,
  validateInputs
};

