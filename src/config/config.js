/**
 * Configuration file for Tax Forms Engine
 * Contains all application settings and constants
 */

module.exports = {
  // Server configuration
  server: {
    port: process.env.PORT || 3000,
    env: process.env.NODE_ENV || 'development'
  },

  // File upload configuration
  upload: {
    maxFileSize: process.env.MAX_FILE_SIZE || 10 * 1024 * 1024, // 10MB default
    allowedMimeTypes: [
      'text/csv',
      'application/vnd.ms-excel',
      'application/csv',
      'text/x-csv',
      'application/x-csv',
      'text/comma-separated-values',
      'text/x-comma-separated-values'
    ],
    allowedExtensions: ['.csv']
  },

  // PDF generation configuration
  pdf: {
    format: 'A4',
    printBackground: true,
    margin: {
      top: '20mm',
      right: '15mm',
      bottom: '20mm',
      left: '15mm'
    },
    timeout: 30000, // 30 seconds
    displayHeaderFooter: true
  },

  // Branding and styling configuration
  branding: {
    companyName: process.env.COMPANY_NAME || 'Your Accounting Firm',
    logo: process.env.COMPANY_LOGO || '/images/logo.png',
    watermark: process.env.WATERMARK || 'DRAFT',
    showWatermark: process.env.SHOW_WATERMARK !== 'false',
    primaryColor: process.env.PRIMARY_COLOR || '#2c3e50',
    secondaryColor: process.env.SECONDARY_COLOR || '#3498db'
  },

  // CSV parsing configuration
  csv: {
    requiredColumns: ['section', 'category', 'code', 'description', 'amount'],
    optionalColumns: ['period', 'other_data'],
    delimiter: ',',
    skipEmptyLines: true,
    trim: true,
    columns: true, // Parse with column headers
    relaxColumnCount: true // Allow rows with different column counts
  },

  // Document types configuration
  documentTypes: {
    bas: {
      name: 'Business Activity Statement',
      template: 'bas.liquid',
      gstCodes: ['g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g10', 'g11', 'g13', 'g14', 'g15', 'g18'],
      calculatedFields: ['1a', '1b', '1c', '1d', '1e', '1f']
    },
    depreciation: {
      name: 'Depreciation Schedule',
      template: 'depreciation.liquid',
      depreciationMethods: ['straight-line', 'diminishing-value']
    },
    profitloss: {
      name: 'Profit & Loss Statement',
      template: 'profitloss.liquid',
      incomeCategories: ['sales', 'services', 'interest', 'other_income'],
      expenseCategories: ['cogs', 'operating', 'administrative', 'interest', 'depreciation', 'other_expenses']
    },
    balancesheet: {
      name: 'Balance Sheet',
      template: 'balancesheet.liquid',
      sections: ['current_assets', 'non_current_assets', 'current_liabilities', 'non_current_liabilities', 'equity'],
      supportsPriorPeriod: true
    },
    taxreconciliation: {
      name: 'Tax Reconciliation Statement',
      template: 'taxreconciliation.liquid',
      sections: ['accounting', 'additions', 'deductions', 'tax_losses', 'tax_calc', 'franking'],
      entityTypes: ['Company', 'Trust', 'Partnership', 'Individual']
    },
    cashflow: {
      name: 'Cash Flow Statement',
      template: 'cashflow.liquid',
      sections: ['operating', 'investing', 'financing', 'cash'],
      methods: ['direct', 'indirect']
    },
    contractorpayments: {
      name: 'Taxable Payments Annual Report (TPAR)',
      template: 'contractorpayments.liquid',
      sections: ['business_info', 'contractors'],
      paymentTypes: ['labour', 'materials', 'other'],
      industries: ['building_construction', 'cleaning', 'courier', 'road_freight', 'information_technology', 'security_investigation_surveillance']
    },
    // Tax Forms
    taxform_individual: {
      name: 'Individual Tax Return',
      template: 'taxform_individual.liquid',
      sections: ['personal', 'income', 'deductions', 'offsets', 'medicare'],
      incomeLabels: ['1', '2', '10', '11U', '11V', '11A', '15', '16', '17', '18', '20', '20A', '24'],
      deductionLabels: ['D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D9', 'D10', 'D11', 'D15'],
      offsetLabels: ['T1', 'T2', 'T3', 'T4', 'T7'],
      taxRates: [
        { threshold: 18200, rate: 0, base: 0 },
        { threshold: 45000, rate: 0.19, base: 0 },
        { threshold: 120000, rate: 0.325, base: 5092 },
        { threshold: 180000, rate: 0.37, base: 29467 },
        { threshold: Infinity, rate: 0.45, base: 51667 }
      ],
      medicareLevy: 0.02
    },
    taxform_company: {
      name: 'Company Tax Return',
      template: 'taxform_company.liquid',
      sections: ['company', 'income', 'deductions', 'franking'],
      taxRates: {
        baseRateEntity: 0.25,
        standard: 0.30
      },
      entityTypes: ['Private', 'Public', 'Base Rate Entity']
    },
    taxform_trust: {
      name: 'Trust Tax Return',
      template: 'taxform_trust.liquid',
      sections: ['trust', 'income', 'deductions', 'beneficiaries'],
      trustTypes: ['Discretionary Trust', 'Unit Trust', 'Fixed Trust', 'Hybrid Trust'],
      undistributedRate: 0.47,
      trusteeTypes: ['Individual', 'Company']
    },
    taxform_partnership: {
      name: 'Partnership Tax Return',
      template: 'taxform_partnership.liquid',
      sections: ['partnership', 'income', 'deductions', 'partners'],
      flowThrough: true,
      requiresPartnerAllocation: true
    },
    // Workpapers
    workpaper_gst: {
      name: 'GST Workpaper',
      template: 'workpaper_gst.liquid',
      sections: ['wp_gst', 'income', 'expenses']
    },
    workpaper_bank: {
      name: 'Bank Reconciliation Workpaper',
      template: 'workpaper_generic.liquid',
      section: 'wp_bank'
    },
    workpaper_ar: {
      name: 'Accounts Receivable Workpaper',
      template: 'workpaper_generic.liquid',
      section: 'wp_ar'
    },
    workpaper_ap: {
      name: 'Accounts Payable Workpaper',
      template: 'workpaper_generic.liquid',
      section: 'wp_ap'
    },
    workpaper_inventory: {
      name: 'Inventory Valuation Workpaper',
      template: 'workpaper_generic.liquid',
      section: 'wp_inventory'
    },
    workpaper_loans: {
      name: 'Loans Reconciliation Workpaper',
      template: 'workpaper_generic.liquid',
      section: 'wp_loans'
    },
    workpaper_payroll: {
      name: 'Payroll Summary Workpaper',
      template: 'workpaper_generic.liquid',
      section: 'wp_payroll'
    },
    workpaper_super: {
      name: 'Superannuation Workpaper',
      template: 'workpaper_generic.liquid',
      section: 'wp_super'
    },
    workpaper_fixedassets: {
      name: 'Fixed Assets Workpaper',
      template: 'workpaper_generic.liquid',
      section: 'wp_fixedassets'
    },
    workpaper_index: {
      name: 'Workpaper Index',
      template: 'workpaper_generic.liquid',
      section: 'wp_index'
    }
  },

  // Processing limits
  processing: {
    maxRowsPerCSV: 10000,
    maxAssetsInDepreciation: 1000,
    processingTimeout: 30000 // 30 seconds
  }
};

