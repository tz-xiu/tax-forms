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

    const clientSection = data.client_info || data.client || {};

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
}

module.exports = new DataMapper();

