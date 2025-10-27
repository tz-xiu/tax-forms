# TASK-08: Web Interface Development

## Task Overview
Create a professional, user-friendly web interface for uploading CSV files, selecting document types, previewing generated documents, and downloading PDFs.

## Priority: MEDIUM
**Estimated Duration:** 3-4 days  
**Dependencies:** TASK-07 (PDF Generation)  
**Assigned To:** Frontend Development Team

---

## Objectives
- Design clean, modern user interface
- Implement CSV file upload functionality
- Create document type selection
- Add preview before PDF generation
- Enable PDF download
- Provide progress indicators
- Show error messages clearly
- Make responsive for desktop and tablet

---

## Requirements Mapping
- **FR-DM-001:** Accept CSV file uploads
- **NFR-PER-001:** Generate documents within 10 seconds
- **NFR-SEC-003:** File uploads sanitized and size-limited

---

## Detailed Tasks

### 1. HTML Landing Page

Create `public/index.html`:

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Australian Tax Reporting Engine</title>
  <link rel="stylesheet" href="/css/styles.css">
</head>
<body>
  <div class="container">
    <!-- Header -->
    <header class="header">
      <div class="logo">
        <h1>🧾 Tax Reporting Engine</h1>
        <p class="tagline">Dynamic Australian Tax Document Generation</p>
      </div>
    </header>

    <!-- Main Content -->
    <main class="main-content">
      <!-- Upload Section -->
      <section class="card upload-section">
        <h2>Upload CSV Data</h2>
        <p class="instruction">
          Upload your CSV file containing tax data to generate professional documents.
        </p>

        <div class="upload-zone" id="uploadZone">
          <div class="upload-icon">📁</div>
          <p class="upload-text">
            <strong>Drop CSV file here</strong> or click to browse
          </p>
          <p class="upload-hint">Maximum file size: 10MB</p>
          <input type="file" id="fileInput" accept=".csv" hidden>
        </div>

        <div class="file-info" id="fileInfo" style="display: none;">
          <div class="file-details">
            <span class="file-name" id="fileName"></span>
            <span class="file-size" id="fileSize"></span>
          </div>
          <button class="btn-remove" id="removeFile">✕</button>
        </div>
      </section>

      <!-- Document Type Selection -->
      <section class="card document-selection" id="documentSelection" style="display: none;">
        <h2>Select Document Type</h2>
        <p class="instruction">Choose the type of document you want to generate.</p>

        <div class="document-types">
          <label class="document-type-card">
            <input type="radio" name="docType" value="bas" checked>
            <div class="card-content">
              <div class="card-icon">📊</div>
              <h3>Business Activity Statement</h3>
              <p>GST calculations and reporting</p>
            </div>
          </label>

          <label class="document-type-card">
            <input type="radio" name="docType" value="depreciation">
            <div class="card-content">
              <div class="card-icon">📉</div>
              <h3>Depreciation Schedule</h3>
              <p>Asset depreciation summary</p>
            </div>
          </label>

          <label class="document-type-card">
            <input type="radio" name="docType" value="profitloss">
            <div class="card-content">
              <div class="card-icon">💰</div>
              <h3>Profit & Loss Statement</h3>
              <p>Financial performance report</p>
            </div>
          </label>
        </div>

        <!-- Options -->
        <div class="options">
          <label class="checkbox-label">
            <input type="checkbox" id="includeDraft" checked>
            Include "DRAFT" watermark
          </label>
        </div>

        <!-- Action Buttons -->
        <div class="actions">
          <button class="btn btn-secondary" id="previewBtn">
            👁️ Preview HTML
          </button>
          <button class="btn btn-primary" id="generateBtn">
            📄 Generate PDF
          </button>
        </div>
      </section>

      <!-- Progress Section -->
      <section class="card progress-section" id="progressSection" style="display: none;">
        <div class="progress-content">
          <div class="spinner"></div>
          <p class="progress-text" id="progressText">Processing your request...</p>
          <div class="progress-bar">
            <div class="progress-fill" id="progressFill"></div>
          </div>
        </div>
      </section>

      <!-- Error Section -->
      <section class="alert alert-error" id="errorSection" style="display: none;">
        <div class="alert-icon">⚠️</div>
        <div class="alert-content">
          <h3>Error</h3>
          <p id="errorMessage"></p>
        </div>
        <button class="alert-close" id="closeError">✕</button>
      </section>

      <!-- Success Section -->
      <section class="alert alert-success" id="successSection" style="display: none;">
        <div class="alert-icon">✅</div>
        <div class="alert-content">
          <h3>Success!</h3>
          <p id="successMessage"></p>
        </div>
        <button class="alert-close" id="closeSuccess">✕</button>
      </section>
    </main>

    <!-- Footer -->
    <footer class="footer">
      <p>&copy; 2024 Tax Reporting Engine | Version 1.0</p>
      <p class="footer-note">
        For professional use only. All generated documents must be reviewed by a qualified accountant.
      </p>
    </footer>
  </div>

  <!-- Preview Modal -->
  <div class="modal" id="previewModal">
    <div class="modal-content">
      <div class="modal-header">
        <h2>Document Preview</h2>
        <button class="modal-close" id="closePreview">✕</button>
      </div>
      <div class="modal-body">
        <iframe id="previewFrame" frameborder="0"></iframe>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" id="closePreviewBtn">Close</button>
        <button class="btn btn-primary" id="generateFromPreview">Generate PDF</button>
      </div>
    </div>
  </div>

  <script src="/js/app.js"></script>
</body>
</html>
```

### 2. CSS Styling

Create `public/css/styles.css`:

```css
/* Reset and Base Styles */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  min-height: 100vh;
  padding: 20px;
  color: #333;
}

.container {
  max-width: 900px;
  margin: 0 auto;
}

/* Header */
.header {
  text-align: center;
  color: white;
  margin-bottom: 40px;
}

.header h1 {
  font-size: 2.5em;
  margin-bottom: 10px;
  text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
}

.tagline {
  font-size: 1.1em;
  opacity: 0.9;
}

/* Card */
.card {
  background: white;
  border-radius: 12px;
  padding: 30px;
  margin-bottom: 20px;
  box-shadow: 0 10px 30px rgba(0,0,0,0.2);
}

.card h2 {
  color: #003366;
  margin-bottom: 10px;
  font-size: 1.8em;
}

.instruction {
  color: #666;
  margin-bottom: 20px;
}

/* Upload Zone */
.upload-zone {
  border: 3px dashed #ccc;
  border-radius: 8px;
  padding: 40px;
  text-align: center;
  cursor: pointer;
  transition: all 0.3s ease;
}

.upload-zone:hover {
  border-color: #667eea;
  background-color: #f9f9ff;
}

.upload-zone.dragover {
  border-color: #667eea;
  background-color: #e9ecff;
}

.upload-icon {
  font-size: 4em;
  margin-bottom: 10px;
}

.upload-text {
  font-size: 1.1em;
  margin-bottom: 5px;
}

.upload-hint {
  font-size: 0.9em;
  color: #999;
}

/* File Info */
.file-info {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #f5f5f5;
  padding: 15px 20px;
  border-radius: 8px;
  margin-top: 20px;
}

.file-details {
  display: flex;
  flex-direction: column;
}

.file-name {
  font-weight: bold;
  color: #003366;
}

.file-size {
  font-size: 0.9em;
  color: #666;
  margin-top: 5px;
}

.btn-remove {
  background: #ff4444;
  color: white;
  border: none;
  border-radius: 50%;
  width: 30px;
  height: 30px;
  cursor: pointer;
  font-size: 1.2em;
  transition: background 0.3s;
}

.btn-remove:hover {
  background: #cc0000;
}

/* Document Types */
.document-types {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 15px;
  margin-bottom: 20px;
}

.document-type-card {
  cursor: pointer;
}

.document-type-card input[type="radio"] {
  display: none;
}

.document-type-card .card-content {
  border: 2px solid #ddd;
  border-radius: 8px;
  padding: 20px;
  text-align: center;
  transition: all 0.3s ease;
}

.document-type-card:hover .card-content {
  border-color: #667eea;
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.2);
}

.document-type-card input[type="radio"]:checked + .card-content {
  border-color: #667eea;
  background: #f9f9ff;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

.card-icon {
  font-size: 3em;
  margin-bottom: 10px;
}

.document-type-card h3 {
  font-size: 1.1em;
  color: #003366;
  margin-bottom: 8px;
}

.document-type-card p {
  font-size: 0.9em;
  color: #666;
}

/* Options */
.options {
  margin: 20px 0;
}

.checkbox-label {
  display: flex;
  align-items: center;
  cursor: pointer;
  font-size: 1em;
}

.checkbox-label input[type="checkbox"] {
  margin-right: 10px;
  width: 18px;
  height: 18px;
  cursor: pointer;
}

/* Buttons */
.actions {
  display: flex;
  gap: 10px;
  margin-top: 30px;
}

.btn {
  padding: 12px 24px;
  border: none;
  border-radius: 6px;
  font-size: 1em;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  flex: 1;
}

.btn-primary {
  background: #667eea;
  color: white;
}

.btn-primary:hover {
  background: #5568d3;
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.btn-secondary {
  background: #f5f5f5;
  color: #333;
}

.btn-secondary:hover {
  background: #e0e0e0;
}

/* Progress */
.progress-section {
  text-align: center;
}

.spinner {
  width: 50px;
  height: 50px;
  border: 5px solid #f3f3f3;
  border-top: 5px solid #667eea;
  border-radius: 50%;
  animation: spin 1s linear infinite;
  margin: 0 auto 20px;
}

@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.progress-text {
  font-size: 1.1em;
  color: #666;
  margin-bottom: 15px;
}

.progress-bar {
  width: 100%;
  height: 8px;
  background: #f0f0f0;
  border-radius: 4px;
  overflow: hidden;
}

.progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #667eea, #764ba2);
  width: 0%;
  transition: width 0.3s ease;
}

/* Alerts */
.alert {
  display: flex;
  align-items: center;
  padding: 20px;
  border-radius: 8px;
  margin-bottom: 20px;
  gap: 15px;
}

.alert-error {
  background: #ffebee;
  border-left: 4px solid #f44336;
}

.alert-success {
  background: #e8f5e9;
  border-left: 4px solid #4caf50;
}

.alert-icon {
  font-size: 2em;
}

.alert-content {
  flex: 1;
}

.alert-content h3 {
  margin-bottom: 5px;
  color: #003366;
}

.alert-close {
  background: transparent;
  border: none;
  font-size: 1.5em;
  cursor: pointer;
  color: #999;
}

/* Modal */
.modal {
  display: none;
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0,0,0,0.7);
  z-index: 1000;
  align-items: center;
  justify-content: center;
}

.modal.active {
  display: flex;
}

.modal-content {
  background: white;
  border-radius: 12px;
  width: 90%;
  max-width: 1000px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 20px 30px;
  border-bottom: 1px solid #ddd;
}

.modal-close {
  background: transparent;
  border: none;
  font-size: 1.5em;
  cursor: pointer;
}

.modal-body {
  flex: 1;
  overflow: auto;
  padding: 20px;
}

.modal-body iframe {
  width: 100%;
  height: 600px;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.modal-footer {
  padding: 20px 30px;
  border-top: 1px solid #ddd;
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}

/* Footer */
.footer {
  text-align: center;
  color: white;
  margin-top: 40px;
  padding: 20px;
}

.footer-note {
  font-size: 0.9em;
  opacity: 0.8;
  margin-top: 10px;
}

/* Responsive */
@media (max-width: 768px) {
  .header h1 {
    font-size: 1.8em;
  }

  .document-types {
    grid-template-columns: 1fr;
  }

  .actions {
    flex-direction: column;
  }

  .modal-content {
    width: 95%;
  }
}
```

### 3. JavaScript Application Logic

Create `public/js/app.js`:

```javascript
// DOM Elements
const uploadZone = document.getElementById('uploadZone');
const fileInput = document.getElementById('fileInput');
const fileInfo = document.getElementById('fileInfo');
const fileName = document.getElementById('fileName');
const fileSize = document.getElementById('fileSize');
const removeFile = document.getElementById('removeFile');
const documentSelection = document.getElementById('documentSelection');
const previewBtn = document.getElementById('previewBtn');
const generateBtn = document.getElementById('generateBtn');
const progressSection = document.getElementById('progressSection');
const progressText = document.getElementById('progressText');
const progressFill = document.getElementById('progressFill');
const errorSection = document.getElementById('errorSection');
const errorMessage = document.getElementById('errorMessage');
const closeError = document.getElementById('closeError');
const successSection = document.getElementById('successSection');
const successMessage = document.getElementById('successMessage');
const closeSuccess = document.getElementById('closeSuccess');
const previewModal = document.getElementById('previewModal');
const previewFrame = document.getElementById('previewFrame');
const closePreview = document.getElementById('closePreview');
const closePreviewBtn = document.getElementById('closePreviewBtn');
const generateFromPreview = document.getElementById('generateFromPreview');

let selectedFile = null;

// Upload Zone - Click
uploadZone.addEventListener('click', () => {
  fileInput.click();
});

// File Input Change
fileInput.addEventListener('change', (e) => {
  handleFileSelect(e.target.files[0]);
});

// Upload Zone - Drag & Drop
uploadZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  uploadZone.classList.add('dragover');
});

uploadZone.addEventListener('dragleave', () => {
  uploadZone.classList.remove('dragover');
});

uploadZone.addEventListener('drop', (e) => {
  e.preventDefault();
  uploadZone.classList.remove('dragover');
  handleFileSelect(e.dataTransfer.files[0]);
});

// Handle File Selection
function handleFileSelect(file) {
  if (!file) return;

  // Validate file type
  if (!file.name.endsWith('.csv')) {
    showError('Please upload a CSV file.');
    return;
  }

  // Validate file size (10MB)
  const maxSize = 10 * 1024 * 1024;
  if (file.size > maxSize) {
    showError('File size exceeds 10MB limit.');
    return;
  }

  selectedFile = file;

  // Display file info
  fileName.textContent = file.name;
  fileSize.textContent = formatFileSize(file.size);
  uploadZone.style.display = 'none';
  fileInfo.style.display = 'flex';
  documentSelection.style.display = 'block';

  hideError();
}

// Remove File
removeFile.addEventListener('click', () => {
  selectedFile = null;
  fileInput.value = '';
  uploadZone.style.display = 'block';
  fileInfo.style.display = 'none';
  documentSelection.style.display = 'none';
  hideError();
  hideSuccess();
});

// Preview Button
previewBtn.addEventListener('click', async () => {
  if (!selectedFile) return;

  const docType = getSelectedDocType();
  await generatePreview(selectedFile, docType);
});

// Generate PDF Button
generateBtn.addEventListener('click', async () => {
  if (!selectedFile) return;

  const docType = getSelectedDocType();
  const includeDraft = document.getElementById('includeDraft').checked;

  await generatePDF(selectedFile, docType, includeDraft);
});

// Generate from Preview
generateFromPreview.addEventListener('click', async () => {
  closePreviewModal();
  const docType = getSelectedDocType();
  const includeDraft = document.getElementById('includeDraft').checked;
  await generatePDF(selectedFile, docType, includeDraft);
});

// Get Selected Document Type
function getSelectedDocType() {
  const selected = document.querySelector('input[name="docType"]:checked');
  return selected ? selected.value : 'bas';
}

// Generate Preview
async function generatePreview(file, docType) {
  showProgress('Generating preview...');

  try {
    const formData = new FormData();
    formData.append('csvFile', file);

    const response = await fetch(`/api/generate/${docType}/preview`, {
      method: 'POST',
      body: formData
    });

    if (!response.ok) {
      throw new Error('Preview generation failed');
    }

    const html = await response.text();
    
    hideProgress();
    showPreviewModal(html);

  } catch (error) {
    hideProgress();
    showError(`Failed to generate preview: ${error.message}`);
  }
}

// Generate PDF
async function generatePDF(file, docType, includeDraft) {
  showProgress('Generating PDF...');
  updateProgress(20);

  try {
    const formData = new FormData();
    formData.append('csvFile', file);

    const url = `/api/generate/${docType}/pdf?draft=${includeDraft}`;
    
    updateProgress(40);

    const response = await fetch(url, {
      method: 'POST',
      body: formData
    });

    updateProgress(70);

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.details || 'PDF generation failed');
    }

    const blob = await response.blob();
    updateProgress(90);

    // Download PDF
    const downloadUrl = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = `${docType}_${Date.now()}.pdf`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(downloadUrl);

    updateProgress(100);
    
    setTimeout(() => {
      hideProgress();
      showSuccess(`PDF generated successfully! Check your downloads folder.`);
    }, 500);

  } catch (error) {
    hideProgress();
    showError(`Failed to generate PDF: ${error.message}`);
  }
}

// Show/Hide Progress
function showProgress(text) {
  progressText.textContent = text;
  progressSection.style.display = 'block';
  progressFill.style.width = '0%';
  documentSelection.style.display = 'none';
}

function hideProgress() {
  progressSection.style.display = 'none';
  documentSelection.style.display = 'block';
}

function updateProgress(percent) {
  progressFill.style.width = percent + '%';
}

// Show/Hide Error
function showError(message) {
  errorMessage.textContent = message;
  errorSection.style.display = 'flex';
}

function hideError() {
  errorSection.style.display = 'none';
}

closeError.addEventListener('click', hideError);

// Show/Hide Success
function showSuccess(message) {
  successMessage.textContent = message;
  successSection.style.display = 'flex';
}

function hideSuccess() {
  successSection.style.display = 'none';
}

closeSuccess.addEventListener('click', hideSuccess);

// Preview Modal
function showPreviewModal(html) {
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  previewFrame.src = url;
  previewModal.classList.add('active');
}

function closePreviewModal() {
  previewModal.classList.remove('active');
  previewFrame.src = '';
}

closePreview.addEventListener('click', closePreviewModal);
closePreviewBtn.addEventListener('click', closePreviewModal);

// Utility Functions
function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}
```

### 4. Update Express to Serve Static Files

Update `src/app.js`:

```javascript
const path = require('path');
const documentRoutes = require('./routes/documentRoutes');

// Serve static files
app.use(express.static(path.join(__dirname, '../public')));

// API routes
app.use('/api', documentRoutes);

// Serve index.html for root
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});
```

---

## Acceptance Criteria
- [ ] Landing page loads correctly
- [ ] File upload via click works
- [ ] Drag & drop upload works
- [ ] File type validation (CSV only)
- [ ] File size validation (10MB max)
- [ ] Document type selection works
- [ ] Preview button shows HTML preview
- [ ] Generate PDF button downloads PDF
- [ ] Progress indicators display during generation
- [ ] Error messages show clearly
- [ ] Success messages show after completion
- [ ] Responsive design works on tablet and desktop
- [ ] Professional, modern UI design
- [ ] All interactions smooth and intuitive

---

## Testing Checklist
- [ ] Test file upload (click)
- [ ] Test drag & drop
- [ ] Test invalid file type
- [ ] Test oversized file
- [ ] Test each document type
- [ ] Test preview functionality
- [ ] Test PDF generation
- [ ] Test PDF download
- [ ] Test draft watermark toggle
- [ ] Test error handling
- [ ] Test on Chrome
- [ ] Test on Firefox
- [ ] Test on Safari
- [ ] Test on tablet (iPad)
- [ ] Test with slow internet connection

---

## Deliverables
1. Complete web interface HTML
2. Professional CSS styling
3. JavaScript application logic
4. Responsive design
5. Error handling
6. Progress indicators
7. Preview modal
8. User documentation

---

## Next Steps
After completion, proceed to:
- **TASK-09:** Integration Testing
- **TASK-10:** Deployment and Documentation

