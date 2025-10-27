# E2E Tests for Tax Forms Engine

This directory contains end-to-end tests using Playwright to verify the web interface functionality.

## Overview

The E2E tests cover the complete user journey from uploading CSV files to generating PDF documents.

## Test Files

- `document-generation.spec.js` - Main test suite covering document generation workflows

## Test Structure

### Test Suites

1. **BAS Document Generation**
   - File upload and validation
   - HTML preview generation
   - PDF generation and download
   - File removal functionality

2. **Depreciation Document Generation**
   - Complete workflow from upload to PDF download

3. **Profit & Loss Document Generation**
   - Complete workflow from upload to PDF download

4. **Basic UI Interactions**
   - Page element verification
   - Tab switching between Main Documents and Workpapers
   - Error handling for invalid file types
   - Draft watermark checkbox toggle

## Utilities

- `utils/server-manager.js` - Manages Express server lifecycle during tests
  - Automatically starts server before tests
  - Checks server health
  - Gracefully stops server after tests

## Running Tests

```bash
# Run all E2E tests (headless)
npm run test:e2e

# Run with visible browser
npm run test:e2e:headed

# Run with Playwright UI
npm run test:e2e:ui

# Debug tests step-by-step
npm run test:e2e:debug
```

## Test Configuration

Configuration is in `playwright.config.js` at the project root:

- Base URL: http://localhost:3000
- Browser: Chromium
- Timeout: 60 seconds per test
- Screenshots: Captured on failure
- Videos: Retained on failure
- Traces: Captured on first retry

## Sample Data

Tests use sample CSV files from the `samples/` directory:

- `sample-bas.csv` - BAS document
- `sample-depreciation.csv` - Depreciation schedule
- `sample-profitloss.csv` - Profit & Loss statement

## Debugging Failed Tests

When a test fails:

1. **View Screenshots**: Check `test-results/` directory
2. **Watch Videos**: Video recordings are in `test-results/`
3. **View HTML Report**: Run `npx playwright show-report playwright-report`
4. **Debug Mode**: Run `npm run test:e2e:debug` to step through tests

## Writing New Tests

When adding new tests:

1. Follow the existing test structure
2. Use descriptive test names
3. Use page object pattern for reusable selectors
4. Add proper assertions with meaningful error messages
5. Clean up any test artifacts

## CI/CD Integration

The tests are configured to:

- Retry twice on failure in CI environments
- Run with a single worker (no parallelization)
- Fail the build if `test.only` is left in code
- Generate HTML reports for artifacts

## Troubleshooting

### Port Already in Use

If tests fail with "Port already in use":
- Stop any running instances: `npm run stop`
- Or manually kill the process: `lsof -ti:3000 | xargs kill -9`

### Browser Installation

If browsers are not installed:
```bash
npx playwright install chromium
```

### Timeout Issues

If tests timeout:
- Increase timeout in `playwright.config.js`
- Check if server is starting properly
- Verify sample CSV files exist

## Best Practices

1. **Keep Tests Fast**: Each test should complete in < 30 seconds
2. **Independent Tests**: Tests should not depend on each other
3. **Clean State**: Use `beforeEach` to ensure clean state
4. **Meaningful Assertions**: Use descriptive expect messages
5. **Avoid Flakiness**: Use proper waits instead of fixed timeouts

