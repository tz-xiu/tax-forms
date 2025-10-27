/**
 * E2E Tests for Tax Forms Engine - Document Generation
 * Tests the complete workflow from CSV upload to PDF generation
 */

const { test, expect } = require('@playwright/test');
const path = require('path');
const ServerManager = require('./utils/server-manager');

const serverManager = new ServerManager(3000);

// Setup and teardown
test.beforeAll(async () => {
  await serverManager.startServer();
});

test.afterAll(async () => {
  await serverManager.stopServer();
});

test.describe('Tax Forms Engine - Document Generation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test.describe('BAS Document Generation', () => {
    test('should upload CSV file and display file info', async ({ page }) => {
      // Check that upload zone is visible
      const uploadZone = page.locator('#uploadZone');
      await expect(uploadZone).toBeVisible();

      // Get the file input and upload a file
      const fileInput = page.locator('#fileInput');
      const filePath = path.join(__dirname, '../../samples/sample-bas.csv');
      await fileInput.setInputFiles(filePath);

      // Verify file info is displayed
      const fileInfo = page.locator('#fileInfo');
      await expect(fileInfo).toBeVisible();

      // Verify file name is displayed
      const fileName = page.locator('#fileName');
      await expect(fileName).toContainText('sample-bas.csv');

      // Verify document selection is visible
      const documentSelection = page.locator('#documentSelection');
      await expect(documentSelection).toBeVisible();
    });

    test('should generate preview HTML for BAS document', async ({ page }) => {
      // Upload file
      const fileInput = page.locator('#fileInput');
      const filePath = path.join(__dirname, '../../samples/sample-bas.csv');
      await fileInput.setInputFiles(filePath);

      // Wait for document selection to appear
      await page.waitForSelector('#documentSelection', { state: 'visible' });

      // BAS should be selected by default
      const basRadio = page.locator('input[name="docType"][value="bas"]');
      await expect(basRadio).toBeChecked();

      // Click preview button
      const previewBtn = page.locator('#previewBtn');
      await previewBtn.click();

      // Wait for preview modal to appear
      const previewModal = page.locator('#previewModal');
      await expect(previewModal).toHaveClass(/active/);

      // Verify iframe has content
      const previewFrame = page.locator('#previewFrame');
      await expect(previewFrame).toBeVisible();

      // Close preview modal
      const closePreviewBtn = page.locator('#closePreviewBtn');
      await closePreviewBtn.click();

      // Verify modal is closed
      await expect(previewModal).not.toHaveClass(/active/);
    });

    test('should generate PDF for BAS document', async ({ page }) => {
      // Upload file
      const fileInput = page.locator('#fileInput');
      const filePath = path.join(__dirname, '../../samples/sample-bas.csv');
      await fileInput.setInputFiles(filePath);

      // Wait for document selection to appear
      await page.waitForSelector('#documentSelection', { state: 'visible' });

      // Setup download promise before clicking
      const downloadPromise = page.waitForEvent('download');

      // Click generate PDF button
      const generateBtn = page.locator('#generateBtn');
      await generateBtn.click();

      // Wait for progress to appear
      const progressSection = page.locator('#progressSection');
      await expect(progressSection).toBeVisible();

      // Wait for download
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toMatch(/bas_.*\.pdf/);

      // Wait for success message
      const successSection = page.locator('#successSection');
      await expect(successSection).toBeVisible({ timeout: 15000 });

      const successMessage = page.locator('#successMessage');
      await expect(successMessage).toContainText('PDF generated successfully');
    });

    test('should allow removing uploaded file', async ({ page }) => {
      // Upload file
      const fileInput = page.locator('#fileInput');
      const filePath = path.join(__dirname, '../../samples/sample-bas.csv');
      await fileInput.setInputFiles(filePath);

      // Wait for file info to appear
      const fileInfo = page.locator('#fileInfo');
      await expect(fileInfo).toBeVisible();

      // Click remove button
      const removeBtn = page.locator('#removeFile');
      await removeBtn.click();

      // Verify upload zone is visible again
      const uploadZone = page.locator('#uploadZone');
      await expect(uploadZone).toBeVisible();

      // Verify file info is hidden
      await expect(fileInfo).not.toBeVisible();

      // Verify document selection is hidden
      const documentSelection = page.locator('#documentSelection');
      await expect(documentSelection).not.toBeVisible();
    });
  });

  test.describe('Depreciation Document Generation', () => {
    test('should generate PDF for depreciation document', async ({ page }) => {
      // Upload depreciation CSV
      const fileInput = page.locator('#fileInput');
      const filePath = path.join(__dirname, '../../samples/sample-depreciation.csv');
      await fileInput.setInputFiles(filePath);

      // Wait for document selection to appear
      await page.waitForSelector('#documentSelection', { state: 'visible' });

      // Ensure Main Documents tab is active and visible
      const mainDocsContent = page.locator('#main-documents');
      await expect(mainDocsContent).toBeVisible();

      // Select depreciation document type by clicking on the label card
      const depreciationCard = page.locator('label.document-type-card:has(input[value="depreciation"])');
      await depreciationCard.click();
      
      // Verify radio button is checked
      const depreciationRadio = page.locator('input[name="docType"][value="depreciation"]');
      await expect(depreciationRadio).toBeChecked();

      // Setup download promise
      const downloadPromise = page.waitForEvent('download');

      // Click generate PDF button
      const generateBtn = page.locator('#generateBtn');
      await generateBtn.click();

      // Wait for download
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toMatch(/depreciation_.*\.pdf/);

      // Wait for success message
      const successSection = page.locator('#successSection');
      await expect(successSection).toBeVisible({ timeout: 15000 });
    });
  });

  test.describe('Profit & Loss Document Generation', () => {
    test('should generate PDF for profit & loss document', async ({ page }) => {
      // Upload profit & loss CSV
      const fileInput = page.locator('#fileInput');
      const filePath = path.join(__dirname, '../../samples/sample-profitloss.csv');
      await fileInput.setInputFiles(filePath);

      // Wait for document selection to appear
      await page.waitForSelector('#documentSelection', { state: 'visible' });

      // Ensure Main Documents tab is active and visible
      const mainDocsContent = page.locator('#main-documents');
      await expect(mainDocsContent).toBeVisible();

      // Select profit & loss document type by clicking on the label card
      const profitlossCard = page.locator('label.document-type-card:has(input[value="profitloss"])');
      await profitlossCard.click();
      
      // Verify radio button is checked
      const profitlossRadio = page.locator('input[name="docType"][value="profitloss"]');
      await expect(profitlossRadio).toBeChecked();

      // Setup download promise
      const downloadPromise = page.waitForEvent('download');

      // Click generate PDF button
      const generateBtn = page.locator('#generateBtn');
      await generateBtn.click();

      // Wait for download
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toMatch(/profitloss_.*\.pdf/);

      // Wait for success message
      const successSection = page.locator('#successSection');
      await expect(successSection).toBeVisible({ timeout: 15000 });
    });
  });

  test.describe('Basic UI Interactions', () => {
    test('should display main page elements', async ({ page }) => {
      // Check header
      await expect(page.locator('.header h1')).toContainText('Tax Reporting Engine');

      // Check upload zone is visible
      const uploadZone = page.locator('#uploadZone');
      await expect(uploadZone).toBeVisible();
      await expect(uploadZone).toContainText('Drop CSV file here');

      // Check footer
      await expect(page.locator('.footer')).toBeVisible();
    });

    test('should switch between Main Documents and Workpapers tabs', async ({ page }) => {
      // Upload a file first to reveal document selection
      const fileInput = page.locator('#fileInput');
      const filePath = path.join(__dirname, '../../samples/sample-bas.csv');
      await fileInput.setInputFiles(filePath);

      // Wait for document selection
      await page.waitForSelector('#documentSelection', { state: 'visible' });

      // Verify Main Documents tab is active
      const mainDocsTab = page.locator('.tab-btn[data-category="main-documents"]');
      await expect(mainDocsTab).toHaveClass(/active/);

      // Verify main documents content is visible
      const mainDocsContent = page.locator('#main-documents');
      await expect(mainDocsContent).toHaveClass(/active/);

      // Click Workpapers tab
      const workpapersTab = page.locator('.tab-btn[data-category="workpapers"]');
      await workpapersTab.click();

      // Verify Workpapers tab is now active
      await expect(workpapersTab).toHaveClass(/active/);
      await expect(mainDocsTab).not.toHaveClass(/active/);

      // Verify workpapers content is visible
      const workpapersContent = page.locator('#workpapers');
      await expect(workpapersContent).toHaveClass(/active/);
      await expect(mainDocsContent).not.toHaveClass(/active/);
    });

    test('should show error for invalid file type', async ({ page }) => {
      // Create a temporary text file
      const fileInput = page.locator('#fileInput');
      
      // Try to upload a non-CSV file (create a buffer with text content)
      await fileInput.setInputFiles({
        name: 'test.txt',
        mimeType: 'text/plain',
        buffer: Buffer.from('This is a test file'),
      });

      // Verify error message appears
      const errorSection = page.locator('#errorSection');
      await expect(errorSection).toBeVisible();

      const errorMessage = page.locator('#errorMessage');
      await expect(errorMessage).toContainText('Please upload a CSV file');
    });

    test('should toggle draft watermark checkbox', async ({ page }) => {
      // Upload file
      const fileInput = page.locator('#fileInput');
      const filePath = path.join(__dirname, '../../samples/sample-bas.csv');
      await fileInput.setInputFiles(filePath);

      // Wait for document selection
      await page.waitForSelector('#documentSelection', { state: 'visible' });

      // Check the draft checkbox is checked by default
      const draftCheckbox = page.locator('#includeDraft');
      await expect(draftCheckbox).toBeChecked();

      // Uncheck the draft checkbox
      await draftCheckbox.click();
      await expect(draftCheckbox).not.toBeChecked();

      // Check it again
      await draftCheckbox.click();
      await expect(draftCheckbox).toBeChecked();
    });
  });
});

