# AGENTS.md

## Cursor Cloud specific instructions

### Overview

This is the **Tax Forms Engine** — a Node.js/Express application that generates ATO-compliant Australian tax PDFs from CSV data. It is fully stateless (no database) and uses Puppeteer (headless Chrome) for PDF generation.

### Key commands

All standard dev commands are in `package.json`:

| Task | Command |
|---|---|
| Dev server (nodemon) | `npm run dev` |
| Unit tests (Jest) | `npm test` |
| Lint (ESLint) | `npm run lint` |
| E2E tests (Playwright) | `npm run test:e2e` |

See the `README.md` for full API documentation and usage instructions.

### Important notes

- **Branch:** The source code lives on the `master` branch (not `main`). The `main` branch is missing `src/`, `tests/`, and config files.
- **Environment file:** Copy `.env.example` to `.env` before starting the server. No secrets are required; the `.env` file only contains local configuration (port, branding, etc.).
- **Puppeteer / Chrome:** PDF generation requires a Chrome/Chromium binary. Google Chrome is pre-installed at `/usr/local/bin/google-chrome` in the cloud VM. Puppeteer auto-detects it.
- **E2E tests manage their own server:** The Playwright E2E tests (`npm run test:e2e`) start and stop their own Express server on port 3000. You must **stop any running dev server** before running E2E tests, or they will fail with "Port 3000 is already in use."
- **Playwright browsers:** Chromium must be installed via `npx playwright install chromium` before running E2E tests. This is handled by the update script.
- **Pre-existing test failures:** Some unit test suites (`taxformPartnership`, `taxformCompany`, `taxformTrust`) and some E2E tests have pre-existing failures that are not related to environment setup.
- **Lint has pre-existing errors:** `npm run lint` reports indentation and quoting style errors in `src/routes/documentRoutes.js` and a warning in `src/services/pdfGenerator.js`. These are pre-existing in the codebase.
