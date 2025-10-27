# Test CSV Files for Tax Forms Engine

This directory contains comprehensive test CSV files for testing all three document types supported by the Tax Forms Engine.

## Business Activity Statement (BAS) Test Files

### 1. sample-bas.csv
- **Business:** Sample Company Pty Ltd
- **Period:** 2024-Q1
- **Profile:** Standard quarterly BAS with moderate sales and GST

### 2. test-bas-q2-2024.csv
- **Business:** ABC Trading Pty Ltd
- **Period:** 2024-Q2
- **Profile:** Medium-sized trading business with export sales

### 3. test-bas-q3-2024.csv
- **Business:** XYZ Consulting Services Pty Ltd
- **Period:** 2024-Q3
- **Profile:** Service-based business with significant export income

### 4. test-bas-small-business.csv
- **Business:** Small Cafe Pty Ltd
- **Period:** 2024-Q1
- **Profile:** Small business with lower turnover (good for testing small values)

### 5. test-bas-large-business.csv
- **Business:** Major Retailer Corporation Pty Ltd
- **Period:** 2024-Q4
- **Profile:** Large business with high turnover (good for testing large values and formatting)

## Depreciation Schedule Test Files

### 1. sample-depreciation.csv
- **Business:** Tech Solutions Pty Ltd
- **Profile:** Mixed assets - computers, furniture, and vehicles

### 2. test-depreciation-small-office.csv
- **Business:** Small Business Office Pty Ltd
- **Profile:** Typical small office setup - computers, printer, and furniture

### 3. test-depreciation-vehicles.csv
- **Business:** Fleet Management Services Pty Ltd
- **Profile:** Vehicle-focused - various company vehicles and trucks

### 4. test-depreciation-tech-equipment.csv
- **Business:** Digital Media Studio Pty Ltd
- **Profile:** Specialized tech equipment - cameras, audio, lighting, high-end computers

### 5. test-depreciation-mixed-assets.csv
- **Business:** Growing Startup Pty Ltd
- **Profile:** Diverse asset mix including IT infrastructure, vehicles, and office equipment

## Profit & Loss Statement Test Files

### 1. sample-profitloss.csv
- **Business:** Sample Company Pty Ltd
- **Period:** 2024-FY
- **Result:** Profitable (Net Profit: ~$69,050)
- **Profile:** Balanced income and expenses

### 2. test-profitloss-profitable.csv
- **Business:** Successful Tech Startup Pty Ltd
- **Period:** 2024-FY
- **Result:** Highly Profitable (Net Profit: ~$205,000)
- **Profile:** Software/tech business with strong margins

### 3. test-profitloss-loss.csv
- **Business:** Struggling Retail Store Pty Ltd
- **Period:** 2024-FY
- **Result:** Loss (Net Loss: ~$174,000)
- **Profile:** Retail business with high overheads, good for testing negative results

### 4. test-profitloss-service-business.csv
- **Business:** Professional Services Group Pty Ltd
- **Period:** 2024-FY
- **Result:** Profitable (Net Profit: ~$15,400)
- **Profile:** Professional services (legal/accounting) with high salaries

### 5. test-profitloss-manufacturing.csv
- **Business:** Manufacturing Solutions Pty Ltd
- **Period:** 2024-FY
- **Result:** Profitable (Net Profit: ~$4,800)
- **Profile:** Manufacturing business with COGS, factory overhead, and equipment depreciation

## Testing Recommendations

### Coverage Testing
- Use **small business** files to test formatting of low values
- Use **large business** files to test formatting of high values (thousands separator, alignment)
- Use **loss scenarios** to test negative numbers and proper display

### Edge Cases
- Different quarters (Q1-Q4) for BAS testing
- Various asset types and effective lives for depreciation
- Different business models (retail, services, manufacturing) for P&L

### Web Interface Testing
1. Upload each file type through the web interface
2. Verify PDF generation for all scenarios
3. Check calculations and totals
4. Verify proper formatting and layout
5. Test error handling with invalid files

## Quick Test Commands

```bash
# Test BAS generation
npm run test:pdf

# Start web interface for manual testing
npm start
# Then open http://localhost:3000

# Run automated tests
npm test

# Run with coverage
npm run test:coverage
```

## Expected Results

All test files should:
- Parse successfully without errors
- Generate valid HTML output
- Generate properly formatted PDF documents
- Show correct calculations and totals
- Display proper currency formatting ($XX,XXX.XX)
- Maintain proper alignment and layout

