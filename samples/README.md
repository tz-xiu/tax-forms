# Sample CSV Files

This directory contains sample CSV files for testing the Tax Forms Engine.

## Files

### sample-bas.csv
Business Activity Statement sample data including:
- Client information (ABN, name, contact details)
- GST codes G1-G14
- Sales and purchases data for quarterly BAS reporting

**Usage:**
```bash
curl -X POST http://localhost:3000/api/parse-csv?type=bas \
  -F "csvFile=@samples/sample-bas.csv"
```

### sample-depreciation.csv
Depreciation Schedule sample data including:
- Client information
- Multiple assets with purchase dates and effective life
- JSON data in `other_data` column for additional asset details

**Usage:**
```bash
curl -X POST http://localhost:3000/api/parse-csv?type=depreciation \
  -F "csvFile=@samples/sample-depreciation.csv"
```

### sample-profitloss.csv
Profit & Loss Statement sample data including:
- Client information
- Income categories (sales, services, interest, other)
- Expense categories (COGS, operating, administrative, depreciation, interest, other)

**Usage:**
```bash
curl -X POST http://localhost:3000/api/parse-csv?type=profitloss \
  -F "csvFile=@samples/sample-profitloss.csv"
```

## CSV Structure

All CSV files follow this structure:
- **section**: Main category (e.g., client_info, income, expenses, assets)
- **category**: Sub-category within section (e.g., identity, contact, sales)
- **code**: Specific code identifier (e.g., abn, g1, asset001)
- **description**: Human-readable description
- **amount**: Numeric value (can include currency symbols and commas)
- **period**: Reporting period (e.g., 2024-Q1, 2024-FY)
- **other_data**: Optional JSON string for additional data

## Notes

- Amount fields automatically handle currency symbols ($), commas, and negative values
- The `other_data` column accepts JSON strings for complex data structures
- Empty fields are allowed for non-applicable data
- All files use UTF-8 encoding

