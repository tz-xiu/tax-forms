/**
 * Data Mapper Service
 * Maps hierarchical CSV data to template-specific data structures
 * Supports: BAS, Depreciation Schedule, and Profit & Loss Statement
 */

const config = require('../config/config');

class DataMapper {
  /**
   * Map CSV data to BAS (Business Activity Statement) template variables
   * @param {Object} hierarchicalData - Parsed CSV data
   * @returns {Object} BAS-specific data structure
   */
  mapToBAS(hierarchicalData) {
    const clientInfo = this.extractClientInfo(hierarchicalData);
    
    // Extract GST data (G codes) - simplified structure with direct numeric values
    const gstData = {};
    const gstCodes = config.documentTypes.bas.gstCodes;
    
    for (const code of gstCodes) {
      // Search for the code in various sections and categories
      let value = this.findGSTCode(hierarchicalData, code);
      
      if (value) {
        // Store direct numeric amount (not nested object)
        gstData[code] = parseFloat(value.amount) || 0;
      } else {
        gstData[code] = 0;
      }
    }

    // Extract period information
    const period = this.extractPeriod(hierarchicalData);

    return {
      clientInfo,
      gstData,
      period,
      generatedDate: new Date().toISOString(),
      documentType: 'BAS'
    };
  }

  /**
   * Calculate BAS derived fields (1A-1F)
   * @param {Object} gstData - GST data with G codes
   * @returns {Object} Calculated values
   */
  calculateBASFields(gstData) {
    // G1: Total sales
    const g1 = gstData.g1?.amount || 0;
    // G2: Export sales (GST-free)
    const g2 = gstData.g2?.amount || 0;
    // G3: Other GST-free sales
    const g3 = gstData.g3?.amount || 0;
    // G10: Capital purchases
    const g10 = gstData.g10?.amount || 0;
    // G11: Non-capital purchases
    const g11 = gstData.g11?.amount || 0;
    // G13: Purchases for making input taxed sales
    const g13 = gstData.g13?.amount || 0;
    // G14: Purchases without GST in the price
    const g14 = gstData.g14?.amount || 0;

    // 1A: GST on sales (G1 / 11)
    // Note: G2 and G3 are GST-free, so not included in GST calculation
    const field1A = g1 / 11;

    // 1B: GST on purchases (G10 + G11) / 11
    // Note: G13 and G14 are excluded from GST credit calculations
    const field1B = (g10 + g11) / 11;

    // Simplified calculations - real BAS logic would be more complex
    const field1C = 0; // Wine equalisation tax
    const field1D = 0; // Luxury car tax
    const field1E = field1A - field1B; // Net GST
    const field1F = field1E < 0 ? Math.abs(field1E) : 0; // Refund

    // Log GST-free amounts for reference (these don't affect GST calculation)
    const gstFreeAmount = g2 + g3;
    const nonCreditablePurchases = g13 + g14;

    return {
      '1a': Math.round(field1A * 100) / 100,
      '1b': Math.round(field1B * 100) / 100,
      '1c': Math.round(field1C * 100) / 100,
      '1d': Math.round(field1D * 100) / 100,
      '1e': Math.round(field1E * 100) / 100,
      '1f': Math.round(field1F * 100) / 100,
      // Additional info for reference
      gstFreeAmount: Math.round(gstFreeAmount * 100) / 100,
      nonCreditablePurchases: Math.round(nonCreditablePurchases * 100) / 100
    };
  }

  /**
   * Map CSV data to Depreciation Schedule template
   * @param {Object} hierarchicalData - Parsed CSV data
   * @returns {Object} Depreciation-specific data structure
   */
  mapToDepreciation(hierarchicalData) {
    const clientInfo = this.extractClientInfo(hierarchicalData);
    const assets = this.extractAssets(hierarchicalData);
    const categories = this.groupAssetsByCategory(assets);
    const totals = this.calculateDepreciationTotals(assets);

    return {
      clientInfo,
      assets,
      categories: categories.length > 0 ? categories : null,
      totals,
      generatedDate: new Date().toISOString(),
      documentType: 'Depreciation Schedule',
      period: this.extractPeriod(hierarchicalData)
    };
  }

  /**
   * Extract and process asset information
   * @param {Object} hierarchicalData - Parsed CSV data
   * @returns {Array} Array of asset objects
   */
  extractAssets(hierarchicalData) {
    const assets = [];
    const assetsSection = hierarchicalData.assets;

    if (!assetsSection) {
      return assets;
    }

    // Iterate through asset categories
    for (const category in assetsSection) {
      const categoryData = assetsSection[category];

      // If category contains objects with codes
      if (typeof categoryData === 'object' && !categoryData.description) {
        for (const code in categoryData) {
          const asset = categoryData[code];
          if (asset && typeof asset === 'object') {
            assets.push(this.processAsset(code, asset, category));
          }
        }
      } else if (categoryData.description) {
        // Single asset without nested structure
        assets.push(this.processAsset(category, categoryData, 'general'));
      }
    }

    return assets;
  }

  /**
   * Process individual asset data
   * @param {string} code - Asset code
   * @param {Object} asset - Asset data
   * @param {string} category - Asset category
   * @returns {Object} Processed asset
   */
  processAsset(code, asset, category) {
    const otherData = asset.other_data || {};
    const cost = asset.amount || 0;
    const effective_life = otherData.effective_life || 5;
    const purchase_date = otherData.purchase_date || new Date().toISOString().split('T')[0];

    // Calculate depreciation (straight-line method)
    const annualDepreciation = cost / effective_life;
    const accumulatedDepreciation = otherData.accumulated_depreciation || 0;
    const writtenDownValue = cost - accumulatedDepreciation;

    return {
      code,
      description: asset.description || 'Unnamed Asset',
      category,
      purchase_date,
      cost: Math.round(cost * 100) / 100,
      effective_life,
      annualDepreciation: Math.round(annualDepreciation * 100) / 100,
      accumulatedDepreciation: Math.round(accumulatedDepreciation * 100) / 100,
      writtenDownValue: Math.round(writtenDownValue * 100) / 100,
      depreciationMethod: otherData.depreciation_method || 'Straight-Line'
    };
  }

  /**
   * Calculate depreciation totals
   * @param {Array} assets - Array of assets
   * @returns {Object} Totals
   */
  calculateDepreciationTotals(assets) {
    const totals = {
      totalAssets: assets.length,
      totalCost: 0,
      totalAnnualDepreciation: 0,
      totalMonthlyDepreciation: 0,
      totalAccumulatedDepreciation: 0,
      totalWrittenDownValue: 0
    };

    for (const asset of assets) {
      totals.totalCost += asset.cost;
      totals.totalAnnualDepreciation += asset.annualDepreciation;
      totals.totalAccumulatedDepreciation += asset.accumulatedDepreciation;
      totals.totalWrittenDownValue += asset.writtenDownValue;
    }

    // Calculate monthly depreciation
    totals.totalMonthlyDepreciation = totals.totalAnnualDepreciation / 12;

    // Round to 2 decimal places
    totals.totalCost = Math.round(totals.totalCost * 100) / 100;
    totals.totalAnnualDepreciation = Math.round(totals.totalAnnualDepreciation * 100) / 100;
    totals.totalMonthlyDepreciation = Math.round(totals.totalMonthlyDepreciation * 100) / 100;
    totals.totalAccumulatedDepreciation = Math.round(totals.totalAccumulatedDepreciation * 100) / 100;
    totals.totalWrittenDownValue = Math.round(totals.totalWrittenDownValue * 100) / 100;

    return totals;
  }

  /**
   * Group assets by category
   * @param {Array} assets - Array of assets
   * @returns {Array} Array of category objects with assets
   */
  groupAssetsByCategory(assets) {
    const categoryMap = {};

    assets.forEach(asset => {
      const category = asset.category || 'Uncategorized';
      if (!categoryMap[category]) {
        categoryMap[category] = {
          name: category,
          assets: []
        };
      }
      categoryMap[category].assets.push(asset);
    });

    return Object.values(categoryMap);
  }

  /**
   * Map CSV data to Profit & Loss Statement template
   * @param {Object} hierarchicalData - Parsed CSV data
   * @returns {Object} P&L-specific data structure
   */
  mapToProfitLoss(hierarchicalData) {
    const clientInfo = this.extractClientInfo(hierarchicalData);
    const income = this.extractIncome(hierarchicalData);
    const expenses = this.extractExpenses(hierarchicalData);
    const calculations = this.calculateProfitLoss(income, expenses);

    return {
      clientInfo,
      income,
      expenses,
      calculations,
      generatedDate: new Date().toISOString(),
      documentType: 'Profit & Loss Statement',
      period: this.extractPeriod(hierarchicalData)
    };
  }

  /**
   * Extract income data
   * @param {Object} hierarchicalData - Parsed CSV data
   * @returns {Object} Income categorized by type
   */
  extractIncome(hierarchicalData) {
    const income = {
      sales: [],
      services: [],
      interest: [],
      other: [],
      total: 0
    };

    const incomeSection = hierarchicalData.income;
    if (!incomeSection) {
      return income;
    }

    for (const category in incomeSection) {
      const categoryData = incomeSection[category];
      
      if (typeof categoryData === 'object') {
        // Check if it has nested codes
        if (categoryData.description !== undefined) {
          // Single item
          const item = {
            description: categoryData.description,
            amount: categoryData.amount || 0,
            category
          };
          this.categorizeIncome(income, item, category);
        } else {
          // Multiple items with codes
          for (const code in categoryData) {
            const item = categoryData[code];
            if (item && typeof item === 'object') {
              const incomeItem = {
                description: item.description,
                amount: item.amount || 0,
                code,
                category
              };
              this.categorizeIncome(income, incomeItem, category);
            }
          }
        }
      }
    }

    // Calculate total
    income.total = income.sales.reduce((sum, item) => sum + item.amount, 0) +
                   income.services.reduce((sum, item) => sum + item.amount, 0) +
                   income.interest.reduce((sum, item) => sum + item.amount, 0) +
                   income.other.reduce((sum, item) => sum + item.amount, 0);

    income.total = Math.round(income.total * 100) / 100;

    return income;
  }

  /**
   * Categorize income item
   * @param {Object} income - Income object
   * @param {Object} item - Income item
   * @param {string} category - Category name
   */
  categorizeIncome(income, item, category) {
    const catLower = category.toLowerCase();
    
    if (catLower.includes('sale')) {
      income.sales.push(item);
    } else if (catLower.includes('service')) {
      income.services.push(item);
    } else if (catLower.includes('interest')) {
      income.interest.push(item);
    } else {
      income.other.push(item);
    }
  }

  /**
   * Extract expenses data
   * @param {Object} hierarchicalData - Parsed CSV data
   * @returns {Object} Expenses categorized by type
   */
  extractExpenses(hierarchicalData) {
    const expenses = {
      cogs: [],
      operating: [],
      administrative: [],
      depreciation: [],
      interest: [],
      other: [],
      total: 0
    };

    const expensesSection = hierarchicalData.expenses;
    if (!expensesSection) {
      return expenses;
    }

    for (const category in expensesSection) {
      const categoryData = expensesSection[category];
      
      if (typeof categoryData === 'object') {
        if (categoryData.description !== undefined) {
          // Single item
          const item = {
            description: categoryData.description,
            amount: categoryData.amount || 0,
            category
          };
          this.categorizeExpense(expenses, item, category);
        } else {
          // Multiple items with codes
          for (const code in categoryData) {
            const item = categoryData[code];
            if (item && typeof item === 'object') {
              const expenseItem = {
                description: item.description,
                amount: item.amount || 0,
                code,
                category
              };
              this.categorizeExpense(expenses, expenseItem, category);
            }
          }
        }
      }
    }

    // Calculate total
    expenses.total = expenses.cogs.reduce((sum, item) => sum + item.amount, 0) +
                     expenses.operating.reduce((sum, item) => sum + item.amount, 0) +
                     expenses.administrative.reduce((sum, item) => sum + item.amount, 0) +
                     expenses.depreciation.reduce((sum, item) => sum + item.amount, 0) +
                     expenses.interest.reduce((sum, item) => sum + item.amount, 0) +
                     expenses.other.reduce((sum, item) => sum + item.amount, 0);

    expenses.total = Math.round(expenses.total * 100) / 100;

    return expenses;
  }

  /**
   * Categorize expense item
   * @param {Object} expenses - Expenses object
   * @param {Object} item - Expense item
   * @param {string} category - Category name
   */
  categorizeExpense(expenses, item, category) {
    const catLower = category.toLowerCase();
    
    if (catLower.includes('cogs') || catLower.includes('cost of goods')) {
      expenses.cogs.push(item);
    } else if (catLower.includes('operating')) {
      expenses.operating.push(item);
    } else if (catLower.includes('admin') || catLower.includes('administrative')) {
      expenses.administrative.push(item);
    } else if (catLower.includes('depreciation')) {
      expenses.depreciation.push(item);
    } else if (catLower.includes('interest')) {
      expenses.interest.push(item);
    } else {
      expenses.other.push(item);
    }
  }

  /**
   * Calculate P&L metrics
   * @param {Object} income - Income data
   * @param {Object} expenses - Expenses data
   * @returns {Object} Calculated metrics
   */
  calculateProfitLoss(income, expenses) {
    const totalIncome = income.total;
    const totalExpenses = expenses.total;
    const netProfit = totalIncome - totalExpenses;
    const profitMargin = totalIncome > 0 ? (netProfit / totalIncome) * 100 : 0;

    return {
      totalIncome: Math.round(totalIncome * 100) / 100,
      totalExpenses: Math.round(totalExpenses * 100) / 100,
      netProfit: Math.round(netProfit * 100) / 100,
      profitMargin: Math.round(profitMargin * 100) / 100,
      isProfitable: netProfit > 0
    };
  }

  /**
   * Extract client information from hierarchical data
   * @param {Object} data - Hierarchical data
   * @returns {Object} Client information
   */
  extractClientInfo(data) {
    const clientInfo = {
      abn: '',
      name: '',
      email: '',
      phone: '',
      address: ''
    };

    const clientSection = data.client_info || data.client || data.business_info || {};

    // Extract identity information
    if (clientSection.identity) {
      clientInfo.abn = clientSection.identity.abn?.description || 
                       clientSection.identity.abn || '';
      clientInfo.name = clientSection.identity.name?.description || 
                        clientSection.identity.name || '';
    }

    // Extract contact information
    if (clientSection.contact) {
      clientInfo.email = clientSection.contact.email?.description || 
                         clientSection.contact.email || '';
      clientInfo.phone = clientSection.contact.phone?.description || 
                         clientSection.contact.phone || '';
      clientInfo.address = clientSection.contact.address?.description || 
                           clientSection.contact.address || '';
    }

    return clientInfo;
  }

  /**
   * Find a GST code in hierarchical data
   * Searches through all sections and categories
   * @param {Object} data - Hierarchical data
   * @param {string} code - GST code to find
   * @returns {Object|null} Found value or null
   */
  findGSTCode(data, code) {
    // Common sections where GST codes might be found
    const sectionsToSearch = ['income', 'expenses', 'gst', 'sales', 'purchases'];
    
    for (const section of sectionsToSearch) {
      if (!data[section]) continue;
      
      // Check if code is directly under section
      if (data[section][code]) {
        return data[section][code];
      }
      
      // Check in all categories under this section
      for (const category in data[section]) {
        if (typeof data[section][category] === 'object') {
          // Check if code is under this category
          if (data[section][category][code]) {
            return data[section][category][code];
          }
        }
      }
    }
    
    return null;
  }

  /**
   * Find a value in hierarchical data
   * @param {Object} data - Hierarchical data
   * @param {string} section - Section name
   * @param {string} category - Category name (optional)
   * @param {string} code - Code name
   * @returns {Object|null} Found value or null
   */
  findValue(data, section, category, code) {
    if (!data || !data[section]) {
      return null;
    }

    if (!category) {
      // Look directly under section
      return data[section][code] || null;
    }

    if (!data[section][category]) {
      return null;
    }

    return data[section][category][code] || null;
  }

  /**
   * Extract period information
   * @param {Object} data - Hierarchical data
   * @returns {string} Period string
   */
  extractPeriod(data) {
    // Try to find period in various sections
    for (const section in data) {
      if (typeof data[section] === 'object') {
        for (const category in data[section]) {
          const item = data[section][category];
          if (item && item.period) {
            return item.period;
          }
          
          // Check nested items
          if (typeof item === 'object' && !item.period) {
            for (const code in item) {
              if (item[code] && item[code].period) {
                return item[code].period;
              }
            }
          }
        }
      }
    }

    // Default to current year
    return new Date().getFullYear().toString();
  }

  /**
   * Map CSV data to Balance Sheet template
   * @param {Object} hierarchicalData - Parsed CSV data
   * @returns {Object} Balance Sheet-specific data structure
   */
  mapToBalanceSheet(hierarchicalData) {
    const clientInfo = this.extractBalanceSheetClientInfo(hierarchicalData);
    const currentAssets = this.extractBalanceSheetItems(hierarchicalData, 'current_assets');
    const nonCurrentAssets = this.extractBalanceSheetItems(hierarchicalData, 'non_current_assets');
    const currentLiabilities = this.extractBalanceSheetItems(hierarchicalData, 'current_liabilities');
    const nonCurrentLiabilities = this.extractBalanceSheetItems(hierarchicalData, 'non_current_liabilities');
    const equity = this.extractBalanceSheetItems(hierarchicalData, 'equity');

    return {
      client: clientInfo,
      currentAssets,
      nonCurrentAssets,
      currentLiabilities,
      nonCurrentLiabilities,
      equity,
      generatedDate: new Date().toISOString(),
      documentType: 'Balance Sheet'
    };
  }

  /**
   * Extract client info for Balance Sheet
   * @param {Object} data - Hierarchical data
   * @returns {Object} Client information with dates
   */
  extractBalanceSheetClientInfo(data) {
    const info = this.extractClientInfo(data);
    const clientSection = data.client_info || data.client || {};
    
    if (clientSection.dates) {
      info.reportDate = clientSection.dates.reportDate?.description || clientSection.dates.reportDate || new Date().toISOString().split('T')[0];
      info.priorDate = clientSection.dates.priorDate?.description || clientSection.dates.priorDate || null;
    }

    return info;
  }

  /**
   * Extract Balance Sheet line items
   * @param {Object} data - Hierarchical data
   * @param {string} section - Section name
   * @returns {Array} Array of line items
   */
  extractBalanceSheetItems(data, section) {
    const items = [];
    const sectionData = data[section];

    if (!sectionData) {
      return items;
    }

    for (const category in sectionData) {
      const categoryData = sectionData[category];
      
      if (typeof categoryData === 'object') {
        for (const code in categoryData) {
          const item = categoryData[code];
          if (item && typeof item === 'object' && item.description) {
            items.push({
              code,
              description: item.description,
              amount: parseFloat(item.amount) || 0,
              priorAmount: parseFloat(item.priorAmount) || 0,
              category
            });
          }
        }
      }
    }

    return items;
  }

  /**
   * Map CSV data to Tax Reconciliation Statement template
   * @param {Object} hierarchicalData - Parsed CSV data
   * @returns {Object} Tax Reconciliation-specific data structure
   */
  mapToTaxReconciliation(hierarchicalData) {
    const clientInfo = this.extractTaxReconClientInfo(hierarchicalData);
    const accountingProfit = this.extractAccountingProfit(hierarchicalData);
    const additionsToIncome = this.extractTaxReconItems(hierarchicalData, 'additions');
    const deductionsFromIncome = this.extractTaxReconItems(hierarchicalData, 'deductions');
    const taxLosses = this.extractTaxLosses(hierarchicalData);
    const taxCalculation = this.extractTaxCalculation(hierarchicalData);
    const frankingCredits = this.extractFrankingCredits(hierarchicalData);
    const notes = this.extractNotes(hierarchicalData);

    return {
      client: clientInfo,
      accountingProfit,
      additionsToIncome,
      deductionsFromIncome,
      taxLosses,
      taxCalculation,
      frankingCredits,
      notes,
      generatedDate: new Date().toISOString(),
      documentType: 'Tax Reconciliation Statement'
    };
  }

  /**
   * Extract client info for Tax Reconciliation
   * @param {Object} data - Hierarchical data
   * @returns {Object} Client information
   */
  extractTaxReconClientInfo(data) {
    const info = this.extractClientInfo(data);
    const clientSection = data.client_info || data.client || {};
    
    if (clientSection.dates) {
      info.taxYear = clientSection.dates.taxYear?.description || clientSection.dates.taxYear || new Date().getFullYear().toString();
    }
    
    if (clientSection.type) {
      info.entityType = clientSection.type.entityType?.description || clientSection.type.entityType || 'Company';
    }

    return info;
  }

  /**
   * Extract accounting profit
   * @param {Object} data - Hierarchical data
   * @returns {number} Accounting profit
   */
  extractAccountingProfit(data) {
    const accountingSection = data.accounting;
    if (accountingSection && accountingSection.profit && accountingSection.profit.NET_PROFIT) {
      return parseFloat(accountingSection.profit.NET_PROFIT.amount) || 0;
    }
    return 0;
  }

  /**
   * Extract tax reconciliation items (additions or deductions)
   * @param {Object} data - Hierarchical data
   * @param {string} section - Section name
   * @returns {Array} Array of items
   */
  extractTaxReconItems(data, section) {
    const items = [];
    const sectionData = data[section];

    if (!sectionData) {
      return items;
    }

    for (const category in sectionData) {
      const categoryData = sectionData[category];
      
      if (typeof categoryData === 'object') {
        for (const code in categoryData) {
          const item = categoryData[code];
          if (item && typeof item === 'object' && item.description) {
            items.push({
              code,
              description: item.description,
              amount: parseFloat(item.amount) || 0,
              reference: item.reference || ''
            });
          }
        }
      }
    }

    return items;
  }

  /**
   * Extract tax losses information
   * @param {Object} data - Hierarchical data
   * @returns {Object|null} Tax losses
   */
  extractTaxLosses(data) {
    const taxLossesSection = data.tax_losses;
    if (!taxLossesSection) {
      return null;
    }

    return {
      priorYearLosses: this.extractFieldAmount(taxLossesSection, 'prior', 'LOSS_PRIOR'),
      currentYearLosses: this.extractFieldAmount(taxLossesSection, 'current', 'LOSS_CURRENT'),
      lossesApplied: this.extractFieldAmount(taxLossesSection, 'applied', 'LOSS_APPLIED'),
      carryForward: this.extractFieldAmount(taxLossesSection, 'carry', 'LOSS_CARRY')
    };
  }

  /**
   * Extract tax calculation details
   * @param {Object} data - Hierarchical data
   * @returns {Object|null} Tax calculation
   */
  extractTaxCalculation(data) {
    const taxCalcSection = data.tax_calc;
    if (!taxCalcSection) {
      return null;
    }

    const offsets = [];
    const offsetsSection = data.tax_offsets;
    if (offsetsSection && offsetsSection.offset) {
      for (const code in offsetsSection.offset) {
        const offset = offsetsSection.offset[code];
        if (offset && offset.description && code !== 'OFFSET_TOTAL') {
          offsets.push({
            description: offset.description,
            amount: parseFloat(offset.amount) || 0,
            reference: offset.reference || ''
          });
        }
      }
    }

    return {
      taxableIncome: this.extractFieldAmount(taxCalcSection, 'taxable_final', 'TAXABLE_FINAL'),
      taxRate: this.extractFieldAmount(taxCalcSection, 'rate', 'TAX_RATE'),
      taxPayable: this.extractFieldAmount(taxCalcSection, 'payable', 'TAX_BASE'),
      offsets,
      netTax: this.extractFieldAmount(data.tax_net, 'payable', 'NET_TAX')
    };
  }

  /**
   * Extract franking credits
   * @param {Object} data - Hierarchical data
   * @returns {Object|null} Franking credits
   */
  extractFrankingCredits(data) {
    const frankingSection = data.franking;
    if (!frankingSection) {
      return null;
    }

    return {
      amount: this.extractFieldAmount(frankingSection, 'received', 'FRANK_REC'),
      refundable: this.extractFieldAmount(frankingSection, 'refundable', 'FRANK_REF')
    };
  }

  /**
   * Extract notes from data
   * @param {Object} data - Hierarchical data
   * @returns {Array} Array of notes
   */
  extractNotes(data) {
    const notes = [];
    const notesSection = data.notes;
    
    if (!notesSection) {
      return notes;
    }

    for (const key in notesSection) {
      const noteData = notesSection[key];
      if (typeof noteData === 'object') {
        for (const code in noteData) {
          const note = noteData[code];
          if (note && note.description) {
            notes.push(note.description);
          }
        }
      }
    }

    return notes;
  }

  /**
   * Extract field amount from section
   * @param {Object} section - Section data
   * @param {string} category - Category name
   * @param {string} code - Code name
   * @returns {number} Amount
   */
  extractFieldAmount(section, category, code) {
    if (!section || !section[category] || !section[category][code]) {
      return 0;
    }
    return parseFloat(section[category][code].amount) || 0;
  }

  /**
   * Map CSV data to Cash Flow Statement template
   * @param {Object} hierarchicalData - Parsed CSV data
   * @returns {Object} Cash Flow-specific data structure
   */
  mapToCashFlow(hierarchicalData) {
    const clientInfo = this.extractCashFlowClientInfo(hierarchicalData);
    const netProfit = this.extractNetProfit(hierarchicalData);
    const operatingActivities = this.extractOperatingActivities(hierarchicalData);
    const investingActivities = this.extractCashFlowActivities(hierarchicalData, 'investing');
    const financingActivities = this.extractCashFlowActivities(hierarchicalData, 'financing');
    const cashBalances = this.extractCashBalances(hierarchicalData);
    const notes = this.extractNotes(hierarchicalData);

    return {
      client: clientInfo,
      netProfit,
      operatingActivities,
      investingActivities,
      financingActivities,
      cashBalances,
      notes,
      generatedDate: new Date().toISOString(),
      documentType: 'Cash Flow Statement'
    };
  }

  /**
   * Extract client info for Cash Flow Statement
   * @param {Object} data - Hierarchical data
   * @returns {Object} Client information
   */
  extractCashFlowClientInfo(data) {
    const info = this.extractClientInfo(data);
    const clientSection = data.client_info || data.client || {};
    
    if (clientSection.dates) {
      info.periodStart = clientSection.dates.periodStart?.description || clientSection.dates.periodStart || '';
      info.periodEnd = clientSection.dates.periodEnd?.description || clientSection.dates.periodEnd || '';
    }
    
    if (clientSection.method) {
      info.method = clientSection.method.method?.description || clientSection.method.method || 'Indirect';
    }

    return info;
  }

  /**
   * Extract net profit for cash flow
   * @param {Object} data - Hierarchical data
   * @returns {number} Net profit
   */
  extractNetProfit(data) {
    const operatingSection = data.operating;
    if (operatingSection && operatingSection.profit && operatingSection.profit.NET_PROFIT) {
      return parseFloat(operatingSection.profit.NET_PROFIT.amount) || 0;
    }
    return 0;
  }

  /**
   * Extract operating activities
   * @param {Object} data - Hierarchical data
   * @returns {Object} Operating activities
   */
  extractOperatingActivities(data) {
    const operatingSection = data.operating;
    if (!operatingSection) {
      return { adjustments: [], workingCapitalChanges: [] };
    }

    const adjustments = [];
    const workingCapitalChanges = [];

    // Extract adjustments
    if (operatingSection.adjustments) {
      for (const code in operatingSection.adjustments) {
        const item = operatingSection.adjustments[code];
        if (item && item.description) {
          adjustments.push({
            description: item.description,
            amount: parseFloat(item.amount) || 0
          });
        }
      }
    }

    // Extract working capital changes
    if (operatingSection.working_capital) {
      for (const code in operatingSection.working_capital) {
        const item = operatingSection.working_capital[code];
        if (item && item.description) {
          workingCapitalChanges.push({
            description: item.description,
            amount: parseFloat(item.amount) || 0
          });
        }
      }
    }

    return { adjustments, workingCapitalChanges };
  }

  /**
   * Extract cash flow activities (investing or financing)
   * @param {Object} data - Hierarchical data
   * @param {string} section - Section name
   * @returns {Array} Array of activities
   */
  extractCashFlowActivities(data, section) {
    const activities = [];
    const sectionData = data[section];

    if (!sectionData) {
      return activities;
    }

    for (const category in sectionData) {
      const categoryData = sectionData[category];
      
      if (typeof categoryData === 'object') {
        for (const code in categoryData) {
          const item = categoryData[code];
          if (item && typeof item === 'object' && item.description) {
            activities.push({
              description: item.description,
              amount: parseFloat(item.amount) || 0,
              type: item.type || 'outflow'
            });
          }
        }
      }
    }

    return activities;
  }

  /**
   * Extract cash balances
   * @param {Object} data - Hierarchical data
   * @returns {Object} Cash balances
   */
  extractCashBalances(data) {
    const cashSection = data.cash;
    if (!cashSection) {
      return { opening: 0, closing: 0 };
    }

    return {
      opening: this.extractFieldAmount(cashSection, 'opening', 'CASH_OPEN'),
      closing: this.extractFieldAmount(cashSection, 'closing', 'CASH_CLOSE')
    };
  }

  /**
   * Map CSV data to Contractor Payments (TPAR) template
   * @param {Object} hierarchicalData - Parsed CSV data
   * @returns {Object} TPAR-specific data structure
   */
  mapToContractorPayments(hierarchicalData) {
    const businessInfo = this.extractTPARBusinessInfo(hierarchicalData);
    const contractors = this.extractContractors(hierarchicalData);
    const totals = this.calculateTPARTotals(contractors);
    const summary = this.extractTPARSummary(hierarchicalData);

    return {
      businessInfo,
      contractors,
      totals,
      summary,
      generatedDate: new Date().toISOString(),
      documentType: 'Taxable Payments Annual Report (TPAR)'
    };
  }

  /**
   * Map CSV data to GST Workpaper
   * Expected sections: wp_gst (summary), income, expenses
   * @param {Object} hierarchicalData - Parsed CSV data
   * @returns {Object} GST workpaper data
   */
  mapToWorkpaperGST(hierarchicalData) {
    const clientInfo = this.extractClientInfo(hierarchicalData);
    const period = this.extractPeriod(hierarchicalData);

    // Extract GST summary fields from wp_gst section if present
    const wpGst = hierarchicalData.wp_gst || {};
    const summary = {
      method: this.safeGetDescription(wpGst.settings, 'METHOD') || 'Accrual',
      basis: this.safeGetDescription(wpGst.settings, 'BASIS') || 'Quarterly',
      notes: this.safeGetDescription(wpGst, 'NOTES') || ''
    };

    // Build detailed lines from income and expenses sections
    const gstLines = [];

    const pushLines = (sectionName, type) => {
      const section = hierarchicalData[sectionName];
      if (!section) return;
      for (const category in section) {
        const categoryData = section[category];
        if (categoryData && typeof categoryData === 'object') {
          if (categoryData.description !== undefined) {
            gstLines.push({
              type,
              category,
              description: categoryData.description,
              amountExGST: this.getOtherNumber(categoryData.other_data, 'amount_ex_gst'),
              gstAmount: this.getOtherNumber(categoryData.other_data, 'gst_amount'),
              amountIncGST: this.getOtherNumber(categoryData.other_data, 'amount_inc_gst') || (categoryData.amount || 0),
              code: null
            });
          } else {
            for (const code in categoryData) {
              const item = categoryData[code];
              if (item && typeof item === 'object') {
                const amountIncGST = item.amount || 0;
                const gstAmount = this.getOtherNumber(item.other_data, 'gst_amount');
                const amountExGST = this.getOtherNumber(item.other_data, 'amount_ex_gst') || (amountIncGST - gstAmount);
                gstLines.push({
                  type,
                  category,
                  code,
                  description: item.description,
                  amountExGST,
                  gstAmount,
                  amountIncGST
                });
              }
            }
          }
        }
      }
    };

    pushLines('income', 'income');
    pushLines('expenses', 'expense');

    // Totals
    const totals = gstLines.reduce((acc, line) => {
      acc.amountExGST += line.amountExGST || 0;
      acc.gstAmount += line.gstAmount || 0;
      acc.amountIncGST += line.amountIncGST || 0;
      return acc;
    }, { amountExGST: 0, gstAmount: 0, amountIncGST: 0 });

    totals.amountExGST = Math.round(totals.amountExGST * 100) / 100;
    totals.gstAmount = Math.round(totals.gstAmount * 100) / 100;
    totals.amountIncGST = Math.round(totals.amountIncGST * 100) / 100;

    return {
      clientInfo,
      period,
      summary,
      lines: gstLines,
      totals,
      documentType: 'GST Workpaper',
      generatedDate: new Date().toISOString()
    };
  }

  /**
   * Map CSV data to a Generic Workpaper
   * Accepts a section name that represents the workpaper root (e.g., wp_bank)
   * @param {Object} hierarchicalData - Parsed CSV data
   * @param {string} sectionName - Root section name for the workpaper
   * @param {string} displayName - Document display name
   * @returns {Object} Generic workpaper data
   */
  mapToWorkpaperGeneric(hierarchicalData, sectionName, displayName) {
    const clientInfo = this.extractClientInfo(hierarchicalData);
    const period = this.extractPeriod(hierarchicalData);
    const section = hierarchicalData[sectionName] || {};

    // Flatten section items to rows
    const rows = [];
    for (const category in section) {
      const categoryData = section[category];
      if (!categoryData || typeof categoryData !== 'object') continue;
      if (categoryData.description !== undefined) {
        rows.push({
          category,
          description: categoryData.description,
          amount: parseFloat(categoryData.amount) || 0,
          notes: (categoryData.other_data && categoryData.other_data.notes) || ''
        });
      } else {
        for (const code in categoryData) {
          const item = categoryData[code];
          if (item && typeof item === 'object') {
            rows.push({
              category,
              code,
              description: item.description,
              amount: parseFloat(item.amount) || 0,
              notes: (item.other_data && item.other_data.notes) || ''
            });
          }
        }
      }
    }

    const total = Math.round(rows.reduce((sum, r) => sum + (r.amount || 0), 0) * 100) / 100;

    return {
      clientInfo,
      period,
      sectionName,
      rows,
      total,
      documentType: displayName || 'Workpaper',
      generatedDate: new Date().toISOString()
    };
  }

  // Helpers
  safeGetDescription(section, code) {
    try {
      const item = section && section[code];
      if (!item) return '';
      if (typeof item === 'object' && item.description !== undefined) return item.description;
      return String(item);
    } catch (_) {
      return '';
    }
  }

  getOtherNumber(other, key) {
    if (!other) return 0;
    const val = other[key];
    const num = parseFloat(val);
    return isNaN(num) ? 0 : num;
  }

  /**
   * Extract business info for TPAR
   * @param {Object} data - Hierarchical data
   * @returns {Object} Business information
   */
  extractTPARBusinessInfo(data) {
    const info = this.extractClientInfo(data);
    const businessSection = data.business_info || data.client_info || data.client || {};
    
    // Extract additional TPAR-specific fields
    if (businessSection.tpar_details || businessSection.details) {
      const details = businessSection.tpar_details || businessSection.details;
      info.financialYear = this.extractFieldValue(details, 'financialYear');
      info.industryCode = this.extractFieldValue(details, 'industryCode');
      info.contactPerson = this.extractFieldValue(details, 'contactPerson');
      info.contactPhone = this.extractFieldValue(details, 'contactPhone') || info.phone;
      info.contactEmail = this.extractFieldValue(details, 'contactEmail') || info.email;
    }
    
    return info;
  }

  /**
   * Extract field value from data (handles both nested and direct values)
   * @param {Object} data - Data object
   * @param {string} key - Key name
   * @returns {string} Extracted value
   */
  extractFieldValue(data, key) {
    if (!data || !data[key]) return '';
    
    // Check if it's a nested object with description
    if (typeof data[key] === 'object' && data[key].description !== undefined) {
      return data[key].description;
    }
    
    // Return direct value
    return data[key] || '';
  }

  /**
   * Extract contractor payment details
   * @param {Object} data - Hierarchical data
   * @returns {Array} Array of contractor objects
   */
  extractContractors(data) {
    const contractors = [];
    const contractorsSection = data.contractors || data.payees;

    if (!contractorsSection) {
      return contractors;
    }

    // Iterate through contractor records
    for (const category in contractorsSection) {
      const categoryData = contractorsSection[category];

      if (typeof categoryData === 'object') {
        for (const code in categoryData) {
          const contractor = categoryData[code];
          if (contractor && typeof contractor === 'object') {
            contractors.push(this.processContractor(code, contractor, category));
          }
        }
      }
    }

    return contractors;
  }

  /**
   * Process individual contractor data
   * @param {string} code - Contractor code
   * @param {Object} contractor - Contractor data
   * @param {string} category - Contractor category
   * @returns {Object} Processed contractor
   */
  processContractor(code, contractor, category) {
    const otherData = contractor.other_data || {};
    
    // Extract payment amounts
    const grossPayment = parseFloat(contractor.amount) || 0;
    const gstAmount = parseFloat(otherData.gst_amount) || 0;
    
    // Parse ABN/TFN (remove spaces and validate format)
    const abn = (otherData.abn || '').toString().replace(/\s/g, '');
    const tfn = (otherData.tfn || '').toString().replace(/\s/g, '');
    
    return {
      code,
      category,
      abn: abn || 'N/A',
      tfn: tfn || 'N/A',
      hasABN: abn.length === 11,
      hasTFN: tfn.length === 9,
      businessName: contractor.description || otherData.business_name || 'Unnamed Contractor',
      firstName: otherData.first_name || '',
      lastName: otherData.last_name || '',
      address: otherData.address || '',
      suburb: otherData.suburb || '',
      state: otherData.state || '',
      postcode: otherData.postcode || '',
      grossPayment: Math.round(grossPayment * 100) / 100,
      gstAmount: Math.round(gstAmount * 100) / 100,
      totalPaymentGST: Math.round((grossPayment + gstAmount) * 100) / 100,
      paymentType: otherData.payment_type || 'labour',
      numberOfPayments: parseInt(otherData.number_of_payments) || 1
    };
  }

  /**
   * Calculate TPAR totals
   * @param {Array} contractors - Array of contractors
   * @returns {Object} Totals
   */
  calculateTPARTotals(contractors) {
    const totals = {
      totalContractors: contractors.length,
      totalGrossPayments: 0,
      totalGSTAmounts: 0,
      totalPaymentsIncGST: 0,
      contractorsWithABN: 0,
      contractorsWithTFN: 0,
      totalPaymentTransactions: 0
    };

    for (const contractor of contractors) {
      totals.totalGrossPayments += contractor.grossPayment;
      totals.totalGSTAmounts += contractor.gstAmount;
      totals.totalPaymentsIncGST += contractor.totalPaymentGST;
      totals.totalPaymentTransactions += contractor.numberOfPayments;
      
      if (contractor.hasABN) {
        totals.contractorsWithABN++;
      }
      if (contractor.hasTFN) {
        totals.contractorsWithTFN++;
      }
    }

    // Round to 2 decimal places
    totals.totalGrossPayments = Math.round(totals.totalGrossPayments * 100) / 100;
    totals.totalGSTAmounts = Math.round(totals.totalGSTAmounts * 100) / 100;
    totals.totalPaymentsIncGST = Math.round(totals.totalPaymentsIncGST * 100) / 100;

    return totals;
  }

  /**
   * Extract TPAR summary information
   * @param {Object} data - Hierarchical data
   * @returns {Object} Summary information
   */
  extractTPARSummary(data) {
    const summarySection = data.summary || {};
    
    // Extract period info
    const periodSection = summarySection.period || {};
    const declarationSection = summarySection.declaration || {};
    
    return {
      reportingPeriodStart: this.extractFieldValue(periodSection, 'periodStart'),
      reportingPeriodEnd: this.extractFieldValue(periodSection, 'periodEnd'),
      declarationName: this.extractFieldValue(declarationSection, 'declarationName'),
      declarationTitle: this.extractFieldValue(declarationSection, 'declarationTitle'),
      declarationDate: this.extractFieldValue(declarationSection, 'declarationDate') || new Date().toISOString().split('T')[0]
    };
  }
}

module.exports = new DataMapper();

