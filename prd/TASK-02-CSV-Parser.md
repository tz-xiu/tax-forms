# TASK-02: CSV Data Parser and Mapper Implementation

## Task Overview
Implement the CSV parsing engine that reads uploaded CSV files, validates the structure, and transforms the data into a hierarchical format suitable for Liquid template processing.

## Priority: HIGH
**Estimated Duration:** 2-3 days  
**Dependencies:** TASK-01 (Project Setup)  
**Assigned To:** Backend Development Team

---

## Objectives
- Create robust CSV parsing functionality
- Transform flat CSV data into structured hierarchical objects
- Map CSV fields to template variables
- Handle various data types and formats
- Implement error handling and validation

---

## Requirements Mapping
- **FR-DM-001:** Accept CSV file uploads as primary data input
- **FR-DM-002:** Parse CSV data into structured hierarchical format
- **FR-DM-003:** Map CSV data to Liquid template variables
- **NFR-SEC-002:** CSV files processed in memory without persistent storage
- **NFR-SEC-003:** File uploads sanitized and size-limited

---

## Detailed Tasks

### 1. CSV File Upload Handler

Create `src/controllers/uploadController.js`:

```javascript
const multer = require('multer');
const config = require('../config/config');

// Configure multer for memory storage (no disk persistence)
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  // Only accept CSV files
  if (config.upload.allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only CSV files are allowed.'), false);
  }
};

const upload = multer({
  storage: storage,
  limits: {
    fileSize: config.upload.maxFileSize
  },
  fileFilter: fileFilter
});

module.exports = upload;
```

### 2. CSV Parser Service

Create `src/services/csvParser.js`:

**Key Responsibilities:**
- Parse CSV buffer into records
- Validate CSV structure
- Transform data into hierarchical format
- Handle special data types (JSON in cells, dates, amounts)

**Expected CSV Structure:**
```csv
section,category,code,description,amount,period,other_data
client_info,identity,abn,12345678901,,
client_info,identity,name,"Sample Company Pty Ltd",,
income,sales,g1,Gross Sales,100000.00,
expenses,purchases,g10,Capital Purchases,15000.00,
assets,fixed_asset,,Office Equipment,5000.00,,"{""purchase_date"": ""2023-01-01"", ""effective_life"": 5}"
```

**Implementation Requirements:**

```javascript
const { parse } = require('csv-parse/sync');

class CSVParser {
  constructor() {
    this.requiredColumns = ['section', 'category', 'code', 'description', 'amount'];
  }

  /**
   * Parse CSV buffer and return structured data
   * @param {Buffer} buffer - CSV file buffer
   * @returns {Object} Structured data object
   */
  async parseCSV(buffer) {
    // Parse CSV with options
    // Validate columns
    // Transform to hierarchical structure
    // Handle data types
    // Return structured object
  }

  /**
   * Validate CSV structure
   * @param {Array} records - Parsed CSV records
   * @throws {Error} If validation fails
   */
  validateStructure(records) {
    // Check for required columns
    // Validate data types
    // Check for empty critical fields
  }

  /**
   * Transform flat CSV records into hierarchical structure
   * @param {Array} records - Parsed CSV records
   * @returns {Object} Hierarchical data object
   */
  transformToHierarchy(records) {
    // Group by section
    // Nest by category
    // Parse special fields (amounts, JSON data)
  }

  /**
   * Parse amount fields to numbers
   * @param {string} amount - Amount string
   * @returns {number} Parsed amount
   */
  parseAmount(amount) {
    // Remove currency symbols, commas
    // Convert to float
    // Handle negative values
  }

  /**
   * Parse JSON data from CSV cells
   * @param {string} jsonString - JSON in string format
   * @returns {Object} Parsed object
   */
  parseJSONField(jsonString) {
    // Safely parse JSON
    // Handle malformed JSON
    // Return default if parse fails
  }
}

module.exports = new CSVParser();
```

### 3. Data Structure Transformer

Create `src/services/dataMapper.js`:

**Purpose:** Transform hierarchical CSV data into specific template-ready formats

```javascript
class DataMapper {
  /**
   * Map CSV data to BAS template variables
   * @param {Object} hierarchicalData - Parsed CSV data
   * @returns {Object} BAS-specific data structure
   */
  mapToBAS(hierarchicalData) {
    return {
      clientInfo: this.extractClientInfo(hierarchicalData),
      gstData: {
        g1: this.findValue(hierarchicalData, 'income', 'sales', 'g1'),
        g2: this.findValue(hierarchicalData, 'income', 'export', 'g2'),
        g3: this.findValue(hierarchicalData, 'income', 'gst_free', 'g3'),
        g10: this.findValue(hierarchicalData, 'expenses', 'purchases', 'g10'),
        g11: this.findValue(hierarchicalData, 'expenses', 'import', 'g11')
      },
      calculatedValues: {
        // Calculate 1A, 1B, 1C, etc.
      },
      period: this.extractPeriod(hierarchicalData)
    };
  }

  /**
   * Map CSV data to Depreciation Schedule template
   * @param {Object} hierarchicalData - Parsed CSV data
   * @returns {Object} Depreciation-specific data structure
   */
  mapToDepreciation(hierarchicalData) {
    return {
      clientInfo: this.extractClientInfo(hierarchicalData),
      assets: this.extractAssets(hierarchicalData),
      totals: this.calculateDepreciationTotals(hierarchicalData)
    };
  }

  /**
   * Map CSV data to P&L template
   * @param {Object} hierarchicalData - Parsed CSV data
   * @returns {Object} P&L-specific data structure
   */
  mapToProfitLoss(hierarchicalData) {
    return {
      clientInfo: this.extractClientInfo(hierarchicalData),
      income: this.extractIncome(hierarchicalData),
      expenses: this.extractExpenses(hierarchicalData),
      netProfit: this.calculateNetProfit(hierarchicalData)
    };
  }

  // Helper methods
  extractClientInfo(data) { /* ... */ }
  findValue(data, section, category, code) { /* ... */ }
  extractAssets(data) { /* ... */ }
  extractIncome(data) { /* ... */ }
  extractExpenses(data) { /* ... */ }
}

module.exports = new DataMapper();
```

### 4. API Route Implementation

Create `src/routes/documentRoutes.js`:

```javascript
const express = require('express');
const router = express.Router();
const upload = require('../controllers/uploadController');
const csvParser = require('../services/csvParser');
const dataMapper = require('../services/dataMapper');

/**
 * POST /api/parse-csv
 * Upload and parse CSV file
 */
router.post('/parse-csv', upload.single('csvFile'), async (req, res) => {
  try {
    // Validate file exists
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    // Parse CSV from buffer
    const hierarchicalData = await csvParser.parseCSV(req.file.buffer);

    // Determine document type from query param or file content
    const docType = req.query.type || 'bas';

    // Map to appropriate template structure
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
      default:
        return res.status(400).json({ error: 'Invalid document type' });
    }

    // Store in session or return for immediate use
    req.session.templateData = templateData;

    res.json({
      success: true,
      message: 'CSV parsed successfully',
      data: templateData
    });

  } catch (error) {
    console.error('CSV parsing error:', error);
    res.status(500).json({ 
      error: 'Failed to parse CSV', 
      details: error.message 
    });
  }
});

module.exports = router;
```

### 5. Error Handling

Create `src/utils/errors.js`:

```javascript
class CSVParseError extends Error {
  constructor(message, row = null) {
    super(message);
    this.name = 'CSVParseError';
    this.row = row;
  }
}

class DataValidationError extends Error {
  constructor(message, field = null) {
    super(message);
    this.name = 'DataValidationError';
    this.field = field;
  }
}

module.exports = {
  CSVParseError,
  DataValidationError
};
```

### 6. Unit Tests

Create `tests/csvParser.test.js`:

**Test Cases:**
- [ ] Parse valid CSV successfully
- [ ] Reject invalid file types
- [ ] Handle missing required columns
- [ ] Parse amounts correctly (with/without commas, negatives)
- [ ] Parse JSON fields in cells
- [ ] Handle empty/null values appropriately
- [ ] Validate hierarchical transformation
- [ ] Test file size limits
- [ ] Test malformed CSV handling

```javascript
const csvParser = require('../src/services/csvParser');

describe('CSV Parser', () => {
  test('should parse valid CSV', async () => {
    const sampleCSV = Buffer.from(`section,category,code,description,amount
client_info,identity,abn,12345678901,
income,sales,g1,Sales,100000.00`);
    
    const result = await csvParser.parseCSV(sampleCSV);
    expect(result).toHaveProperty('client_info');
    expect(result.client_info.identity.abn).toBe('12345678901');
  });

  test('should reject invalid CSV structure', async () => {
    const invalidCSV = Buffer.from('invalid,csv\ndata,here');
    await expect(csvParser.parseCSV(invalidCSV)).rejects.toThrow();
  });

  // Additional tests...
});
```

---

## Data Structure Examples

### Input CSV Format
```csv
section,category,code,description,amount,period,other_data
client_info,identity,abn,12345678901,,2024-Q1,
client_info,identity,name,"ABC Pty Ltd",,2024-Q1,
client_info,contact,email,info@abc.com.au,,2024-Q1,
income,sales,g1,Gross Sales,100000.00,2024-Q1,
income,export,g2,GST Free Exports,50000.00,2024-Q1,
expenses,purchases,g10,Capital Purchases,15000.00,2024-Q1,
expenses,purchases,g11,Non-Capital Purchases,8000.00,2024-Q1,
assets,fixed_asset,comp001,Computer,2500.00,2024-Q1,"{""purchase_date"":""2024-01-15"",""effective_life"":4}"
```

### Output Hierarchical Structure
```json
{
  "client_info": {
    "identity": {
      "abn": "12345678901",
      "name": "ABC Pty Ltd"
    },
    "contact": {
      "email": "info@abc.com.au"
    }
  },
  "income": {
    "sales": {
      "g1": {
        "description": "Gross Sales",
        "amount": 100000.00,
        "period": "2024-Q1"
      }
    },
    "export": {
      "g2": {
        "description": "GST Free Exports",
        "amount": 50000.00,
        "period": "2024-Q1"
      }
    }
  },
  "expenses": {
    "purchases": {
      "g10": {
        "description": "Capital Purchases",
        "amount": 15000.00,
        "period": "2024-Q1"
      },
      "g11": {
        "description": "Non-Capital Purchases",
        "amount": 8000.00,
        "period": "2024-Q1"
      }
    }
  },
  "assets": [
    {
      "code": "comp001",
      "description": "Computer",
      "amount": 2500.00,
      "period": "2024-Q1",
      "purchase_date": "2024-01-15",
      "effective_life": 4
    }
  ]
}
```

---

## Acceptance Criteria
- [ ] CSV files can be uploaded via API endpoint
- [ ] Parser validates CSV structure and rejects invalid files
- [ ] Flat CSV data transformed into hierarchical structure
- [ ] Amounts parsed correctly as numbers (handling $, commas)
- [ ] JSON fields in CSV cells parsed properly
- [ ] Client info extracted correctly
- [ ] Data mapped to all three template types (BAS, Depreciation, P&L)
- [ ] Error messages are clear and informative
- [ ] Files over 10MB are rejected
- [ ] Non-CSV files are rejected
- [ ] All unit tests pass
- [ ] No data persisted to disk (memory only)

---

## Testing Checklist
- [ ] Upload valid CSV and verify parsing
- [ ] Upload invalid file type and verify rejection
- [ ] Upload oversized file and verify rejection
- [ ] Test CSV with missing columns
- [ ] Test CSV with malformed amounts
- [ ] Test CSV with JSON data in cells
- [ ] Test CSV with special characters in descriptions
- [ ] Verify hierarchical structure output
- [ ] Test all three data mapping functions
- [ ] Load test with large CSV (1000+ rows)

---

## Security Considerations
- [ ] Validate file size before processing
- [ ] Sanitize CSV content to prevent injection
- [ ] Use memory storage only (no disk writes)
- [ ] Clear buffer after processing
- [ ] Implement timeout for large file processing
- [ ] Validate all data types before transformation

---

## Performance Considerations
- [ ] Use streaming parser for large CSV files
- [ ] Optimize hierarchical transformation
- [ ] Set memory limits for CSV processing
- [ ] Implement processing timeout (30 seconds max)
- [ ] Profile parser with large datasets

---

## Sample CSV Files

Create `samples/sample-bas.csv`:
```csv
section,category,code,description,amount,period
client_info,identity,abn,12345678901,,2024-Q1
client_info,identity,name,"Sample Company Pty Ltd",,2024-Q1
income,sales,g1,Total Sales,100000.00,2024-Q1
income,export,g2,GST Free Exports,0.00,2024-Q1
income,other,g3,Other GST Free,5000.00,2024-Q1
expenses,purchases,g10,Capital Purchases,15000.00,2024-Q1
expenses,purchases,g11,Non-Capital Purchases,25000.00,2024-Q1
```

Create `samples/sample-depreciation.csv`:
```csv
section,category,code,description,amount,period,other_data
client_info,identity,abn,12345678901,,2024,
client_info,identity,name,"Sample Company Pty Ltd",,2024,
assets,fixed_asset,asset001,Office Furniture,5000.00,2024,"{""purchase_date"":""2023-07-01"",""effective_life"":10}"
assets,fixed_asset,asset002,Computer Equipment,3000.00,2024,"{""purchase_date"":""2024-01-15"",""effective_life"":4}"
assets,fixed_asset,asset003,Vehicle,35000.00,2024,"{""purchase_date"":""2022-03-20"",""effective_life"":8}"
```

---

## Documentation Requirements
- [ ] API endpoint documentation
- [ ] CSV format specification
- [ ] Data structure diagrams
- [ ] Error code reference
- [ ] Example CSV files with comments

---

## Deliverables
1. Working CSV upload endpoint
2. CSV parser service with full functionality
3. Data mapper for all three document types
4. Comprehensive unit tests
5. Sample CSV files for each document type
6. API documentation
7. Error handling implementation

---

## Next Steps
After completion, proceed to:
- **TASK-03:** Liquid Template Engine Integration
- **TASK-04:** BAS Template Implementation

