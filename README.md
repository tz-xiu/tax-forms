# Tax Forms Engine

> Dynamic Australian Tax Reporting Engine - Automate BAS, Depreciation, and Profit & Loss document generation from CSV data

## 📋 Overview

The Tax Forms Engine is a Node.js-based application designed to streamline the generation of Australian tax documents. It transforms CSV data into professional, ATO-compliant PDF documents using dynamic templating and automated calculations.

### Supported Documents

- **Business Activity Statement (BAS)** - GST reporting with G1-G11 and 1A-1F calculations
- **Depreciation Schedule** - Asset depreciation tracking and calculations
- **Profit & Loss Statement** - Financial performance reporting with categorized income/expenses

## 🚀 Features

- **Dynamic Template Engine** - LiquidJS-powered templates for flexible document customization
- **CSV Data Processing** - Robust parsing and validation of input data
- **PDF Generation** - High-quality, print-ready PDF output via Puppeteer
- **Professional Styling** - ATO-compliant formatting with customizable branding
- **Error Handling** - Comprehensive validation and error reporting
- **Web Interface** - User-friendly upload and preview interface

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
   Navigate to `http://localhost:3000` to see the landing page.

## 🎯 Usage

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

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:coverage
```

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

### GET /
Landing page with system information

### GET /health
Health check endpoint returning server status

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

### POST /api/generate/:type/pdf (Coming Soon)
Generate PDF for specified document type (bas, depreciation, profitloss)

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

These files demonstrate the expected CSV structure and data format.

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
- Project setup and infrastructure
- CSV parser implementation
- Template engine integration

### Phase 2: Document Templates ⏳
- ✅ BAS template implementation
- ✅ Depreciation schedule template
- 🔄 Profit & Loss template

### Phase 3: PDF & Interface
- PDF generation service
- Web interface development

### Phase 4: Testing & Deployment
- Integration testing
- Production deployment
- User acceptance testing

## 📊 Performance Targets

- PDF generation: < 10 seconds per document
- Calculation accuracy: ≥ 99.9%
- System uptime: ≥ 99.5%
- Concurrent request handling: 10+ simultaneous users

## 🏆 Acknowledgments

Built with modern Node.js best practices for Australian tax professionals and accounting firms.

---

**Version:** 1.0.0  
**Last Updated:** October 2024  
**Node.js:** 18+  
**Status:** In Development

