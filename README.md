# Tax Forms Engine

> Dynamic Australian Tax Reporting Engine - Automate tax document generation from CSV data

## 📋 Overview

The Tax Forms Engine is a Node.js-based application designed to streamline the generation of Australian tax documents. It transforms CSV data into professional, ATO-compliant PDF documents using dynamic templating and automated calculations.

### Supported Documents

- **Business Activity Statement (BAS)** - GST reporting with G1-G11 and 1A-1F calculations
- **Depreciation Schedule** - Asset depreciation tracking and calculations
- **Profit & Loss Statement** - Financial performance reporting with categorized income/expenses
- **Balance Sheet** - Financial position statement with assets, liabilities, and equity
- **Tax Reconciliation Statement** - Tax calculation and reconciliation reporting
- **Cash Flow Statement** - Operating, investing, and financing activities reporting
- **Contractor Payments (TPAR)** - Taxable Payments Annual Report for contractor payments
- **Workpapers (for small businesses):**
  - GST Workpaper (`workpaper_gst`)
  - Bank Reconciliation Workpaper (`workpaper_bank`)
  - Accounts Receivable Workpaper (`workpaper_ar`)
  - Accounts Payable Workpaper (`workpaper_ap`)
  - Inventory Valuation Workpaper (`workpaper_inventory`)
  - Loans Reconciliation Workpaper (`workpaper_loans`)
  - Payroll Summary Workpaper (`workpaper_payroll`)
  - Superannuation Workpaper (`workpaper_super`)
  - Fixed Assets Workpaper (`workpaper_fixedassets`)
  - Workpaper Index (`workpaper_index`)

## 🚀 Features

- **Modern Web Interface** - Beautiful gradient UI with drag-and-drop file upload
- **Document Preview** - Preview HTML output before generating PDF
- **Dynamic Template Engine** - LiquidJS-powered templates for flexible document customization
- **CSV Data Processing** - Robust parsing and validation of input data
- **PDF Generation** - High-quality, print-ready PDF output via Puppeteer
- **Professional Styling** - ATO-compliant formatting with customizable branding
- **Error Handling** - Comprehensive validation and error reporting
- **Progress Tracking** - Real-time progress indicators during generation

## 🛠 Technology Stack

- **Backend:** Node.js v18+ with Express.js
- **Templating:** LiquidJS
- **PDF Generation:** Puppeteer (Headless Chrome)
- **Data Processing:** csv-parse
- **File Upload:** Multer / express-fileupload
- **Testing:** Jest
- **Code Quality:** ESLint + Prettier

## 📦 Installation

### Prerequisites

- Node.js 18.0.0 or higher
- npm 9.0.0 or higher

### Setup Steps

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd tax-forms
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment**
   ```bash
   cp .env.example .env
   # Edit .env with your settings
   ```

4. **Verify installation**
   ```bash
   npm run dev
   ```
   Navigate to `http://localhost:3000` to access the web interface.

## 🎯 Usage

### Quick Start (Web Interface)

1. **Start the server**
   ```bash
   npm run dev
   ```

2. **Open your browser**
   Navigate to `http://localhost:3000`

3. **Upload CSV file**
   - Drag and drop your CSV file, or
   - Click the upload zone to browse

4. **Select document type**
   - Business Activity Statement (BAS)
   - Depreciation Schedule
   - Profit & Loss Statement
   - Balance Sheet
   - Tax Reconciliation Statement
   - Cash Flow Statement
   - Contractor Payments (TPAR)

5. **Generate document**
   - Click "Preview HTML" to review before generating
   - Click "Generate PDF" for direct PDF download

### Development Mode

Start the server with auto-reload on file changes:

```bash
npm run dev
```

### Production Mode

Run the optimized production server:

```bash
npm start
```

### Testing Web Interface

Run the automated web interface tests:

```bash
bash scripts/test-web-interface.sh
```

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:coverage
```

### E2E Testing with Playwright

The project includes end-to-end tests using Playwright to verify the complete user workflow from file upload to PDF generation.

#### Prerequisites

Before running E2E tests, install Playwright browsers:

```bash
npx playwright install chromium
```

#### Running E2E Tests

```bash
# Run E2E tests (headless mode)
npm run test:e2e

# Run E2E tests with browser UI visible
npm run test:e2e:headed

# Run E2E tests with Playwright UI mode
npm run test:e2e:ui

# Run E2E tests in debug mode with step-through
npm run test:e2e:debug
```

#### Test Coverage

The E2E test suite covers:

- **BAS Document Generation**: File upload, preview, and PDF generation
- **Depreciation Document Generation**: Complete workflow for depreciation schedules
- **Profit & Loss Document Generation**: P&L statement generation
- **UI Interactions**: Tab switching, file removal, error handling, and checkbox toggles

#### Test Reports

After running tests, view the HTML report:

```bash
npx playwright show-report playwright-report
```

Screenshots and videos are captured on test failures for debugging.

### Code Quality

```bash
# Check code style
npm run lint

# Auto-fix linting issues
npm run lint:fix

# Format code
npm run format
```

## 📁 Project Structure

```
tax-forms/
├── src/
│   ├── config/          # Configuration files
│   │   └── config.js    # Application configuration
│   ├── controllers/     # Route controllers
│   ├── services/        # Business logic services
│   ├── templates/       # Liquid template files
│   ├── utils/           # Utility functions
│   └── app.js           # Main application entry point
├── public/
│   ├── css/             # Stylesheets
│   ├── js/              # Client-side JavaScript
│   └── uploads/         # Temporary file uploads (gitignored)
├── tests/               # Test files
├── docs/                # Additional documentation
├── samples/             # Sample CSV files
├── prd/                 # Product requirements documents
└── package.json         # Project dependencies and scripts
```

## 🔧 Configuration

Configuration is managed through environment variables and the `src/config/config.js` file.

### Environment Variables

Create a `.env` file based on `.env.example`:

```env
NODE_ENV=development
PORT=3000
MAX_FILE_SIZE=10485760
COMPANY_NAME=Your Accounting Firm
WATERMARK=DRAFT
```

### Configuration Options

- **Server Settings:** Port, environment mode
- **Upload Limits:** Max file size (10MB default), allowed file types
- **PDF Settings:** Page format (A4), margins, headers/footers
- **Branding:** Company name, logo, watermark text

## 📊 API Endpoints

### Web Interface

#### GET /
Main web interface for document generation

**Features:**
- Drag-and-drop file upload
- Document type selection
- HTML preview
- PDF generation
- Progress indicators
- Error handling

### API Endpoints

#### GET /health
Health check endpoint returning server status

**Response:**
```json
{
  "status": "ok",
  "environment": "development",
  "timestamp": "2024-10-27T00:00:00.000Z"
}
```

#### GET /api/document-types
Get list of supported document types

**Response:**
```json
{
  "success": true,
  "documentTypes": [
    {
      "type": "bas",
      "name": "Business Activity Statement",
      "template": "bas.liquid"
    },
    {
      "type": "depreciation",
      "name": "Depreciation Schedule",
      "template": "depreciation.liquid"
    },
    {
      "type": "profitloss",
      "name": "Profit & Loss Statement",
      "template": "profitloss.liquid"
    },
    {
      "type": "balancesheet",
      "name": "Balance Sheet",
      "template": "balancesheet.liquid"
    },
    {
      "type": "taxreconciliation",
      "name": "Tax Reconciliation Statement",
      "template": "taxreconciliation.liquid"
    },
    {
      "type": "cashflow",
      "name": "Cash Flow Statement",
      "template": "cashflow.liquid"
    },
    {
      "type": "contractorpayments",
      "name": "Taxable Payments Annual Report (TPAR)",
      "template": "contractorpayments.liquid"
    }
  ]
}
```

### POST /api/parse-csv
Upload and parse CSV file into template-ready format

**Parameters:**
- `csvFile` (file): CSV file to upload
- `type` (query): Document type (bas, depreciation, profitloss)

**Response:**
```json
{
  "success": true,
  "message": "CSV parsed successfully",
  "documentType": "bas",
  "data": { ... }
}
```

### POST /api/generate/bas
Generate Business Activity Statement HTML from CSV data

**Parameters:**
- `csvFile` (file): CSV file containing BAS data

**Response:**
```json
{
  "success": true,
  "message": "BAS generated successfully",
  "html": "...",
  "validation": {
    "isValid": true,
    "warnings": [],
    "calculations": {
      "gstOnSales": 10000,
      "gstOnPurchases": 4000,
      "netGST": 6000
    }
  }
}
```

### POST /api/generate/depreciation
Generate Depreciation Schedule HTML from CSV data

**Parameters:**
- `csvFile` (file): CSV file containing asset depreciation data

**Response:**
```json
{
  "success": true,
  "message": "Depreciation Schedule generated successfully",
  "html": "...",
  "summary": {
    "totalAssets": 5,
    "totalCost": 43000.00,
    "totalAnnualDepreciation": 6075.00,
    "totalMonthlyDepreciation": 506.25
  }
}
```

### POST /api/generate/:type/pdf
Generate PDF document from CSV

**Parameters:**
- `csvFile` (file): CSV file to upload
- `type` (path): Document type (bas, depreciation, profitloss, balancesheet, taxreconciliation, cashflow, contractorpayments, workpaper_*)
- `draft` (query): Include draft watermark (default: true)
- `format` (query): PDF format (default: A4)

**Response:**
PDF file download with filename: `{type}_{client}_{timestamp}.pdf`

### POST /api/generate/:type/preview
Generate HTML preview without PDF conversion

**Parameters:**
- `csvFile` (file): CSV file to upload
- `type` (path): Document type (bas, depreciation, profitloss, balancesheet, taxreconciliation, cashflow, contractorpayments, workpaper_*)

**Response:**
HTML content of the document

## 🧪 Testing

The project uses Jest for unit and integration testing.

```bash
# Run all tests
npm test

# Run specific test file
npm test -- src/services/csv-parser.test.js

# Generate coverage report
npm run test:coverage
```

Test files should be placed in the `tests/` directory or co-located with source files using the `.test.js` suffix.

## 📝 Sample Data

Sample CSV files are provided in the `samples/` directory:

- `sample-bas.csv` - BAS document data
- `sample-depreciation.csv` - Depreciation schedule data
- `sample-profitloss.csv` - Profit & Loss data
- `sample-balancesheet.csv` - Balance Sheet data
- `sample-taxreconciliation.csv` - Tax Reconciliation data
- `sample-cashflow.csv` - Cash Flow Statement data
- `sample-contractorpayments.csv` - Contractor Payments (TPAR) data
- Workpaper CSVs: Use sections like `wp_gst`, `wp_bank`, `wp_ar`, `wp_ap`, `wp_inventory`, `wp_loans`, `wp_payroll`, `wp_super`, `wp_fixedassets`, `wp_index` alongside `income`/`expenses` where relevant.

These files demonstrate the expected CSV structure and data format. See [samples/README-CONTRACTOR-PAYMENTS.md](samples/README-CONTRACTOR-PAYMENTS.md) for detailed TPAR documentation.

## 🤝 Contributing

### Development Workflow

1. Create a feature branch from `master`
2. Make changes following the code style guidelines
3. Write tests for new functionality
4. Ensure all tests pass (`npm test`)
5. Run linting (`npm run lint`)
6. Submit a pull request

### Code Style Guidelines

- Use 2-space indentation
- Single quotes for strings
- Semicolons required
- Follow ESLint rules
- Document functions with JSDoc comments
- Keep functions small and focused

### Commit Message Format

Use the format: `[TASK-XX] Description`

Example: `[TASK-04] Implement BAS GST calculations`

## 📖 Documentation

Additional documentation is available in the `docs/` directory:

- [Architecture Documentation](docs/ARCHITECTURE.md) - System design and architecture
- [Web Interface Guide](docs/WEB-INTERFACE-GUIDE.md) - User guide for web interface
- [PDF Generation Guide](docs/PDF-GENERATION-GUIDE.md) - PDF generation documentation
- [Task Documents](prd/PROJECT_TASKS_INDEX.md) - Implementation tasks and timeline
- [Requirements](prd/requirements.md) - Business requirements and specifications

## 🔒 Security Considerations

- File uploads are limited to 10MB
- Only CSV files are accepted
- Uploads directory is not publicly accessible
- Input validation on all data processing
- Environment variables for sensitive configuration

## 📄 License

MIT License - See LICENSE file for details

## 👥 Team

- **Development Team:** Backend implementation
- **Forms Team:** Template design and maintenance
- **QA Team:** Testing and quality assurance
- **DevOps Team:** Deployment and infrastructure

## 🆘 Support

For issues, questions, or contributions:

- Check the [documentation](docs/)
- Review the [task documents](prd/)
- Submit an issue on the repository
- Contact the development team

## 🗺 Roadmap

### Phase 1: Foundation ✅
- ✅ Project setup and infrastructure
- ✅ CSV parser implementation
- ✅ Template engine integration

### Phase 2: Document Templates ✅
- ✅ BAS template implementation
- ✅ Depreciation schedule template
- ✅ Profit & Loss template

### Phase 3: PDF & Interface ✅
- ✅ PDF generation service
- ✅ Web interface development (drag-and-drop, preview, PDF download)

### Phase 4: Testing & Deployment ⏳
- 🔄 Integration testing
- ⏳ Production deployment
- ⏳ User acceptance testing

## 📊 Performance Targets

- PDF generation: < 10 seconds per document
- Calculation accuracy: ≥ 99.9%
- System uptime: ≥ 99.5%
- Concurrent request handling: 10+ simultaneous users

## 🏆 Acknowledgments

Built with modern Node.js best practices for Australian tax professionals and accounting firms.

---

**Version:** 1.0.0  
**Last Updated:** October 27, 2024  
**Node.js:** 18+  
**Status:** Ready for Integration Testing

### ✅ Completed Implementation

- [x] Project Setup (TASK-01)
- [x] CSV Parser (TASK-02)
- [x] Template Engine (TASK-03)
- [x] BAS Template (TASK-04)
- [x] Depreciation Template (TASK-05)
- [x] Profit & Loss Template (TASK-06)
- [x] PDF Generation (TASK-07)
- [x] Web Interface (TASK-08)

**Next:** Integration Testing (TASK-09)

