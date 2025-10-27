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

// Category Tab Switching
const tabButtons = document.querySelectorAll('.tab-btn');
const categoryContents = document.querySelectorAll('.category-content');

tabButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    const category = btn.dataset.category;
    
    // Update active tab button
    tabButtons.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    
    // Update active content
    categoryContents.forEach(content => {
      content.classList.remove('active');
      if (content.id === category) {
        content.classList.add('active');
        
        // Auto-select the first document in this category
        const firstRadio = content.querySelector('input[type="radio"]');
        if (firstRadio) {
          firstRadio.checked = true;
        }
      }
    });
  });
});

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
      const error = await response.json();
      throw new Error(error.message || 'Preview generation failed');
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
      const contentType = response.headers.get('content-type');
      let errorMessage = 'PDF generation failed';
      
      if (contentType && contentType.includes('application/json')) {
        const error = await response.json();
        errorMessage = error.message || error.details || errorMessage;
      }
      
      throw new Error(errorMessage);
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

// Close modal on background click
previewModal.addEventListener('click', (e) => {
  if (e.target === previewModal) {
    closePreviewModal();
  }
});

// Utility Functions
function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

