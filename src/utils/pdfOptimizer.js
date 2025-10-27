/**
 * PDF Optimizer Utility
 * Functions to optimize HTML for better PDF generation
 */

/**
 * Optimize HTML for PDF generation
 * @param {string} html - HTML content
 * @returns {string} Optimized HTML
 */
function optimizeHTML(html) {
  // Remove unnecessary whitespace
  html = html.replace(/\s+/g, ' ');
  
  // Remove comments
  html = html.replace(/<!--[\s\S]*?-->/g, '');
  
  // Trim whitespace
  html = html.trim();
  
  return html;
}

/**
 * Add page break hints for better pagination
 * @param {string} html - HTML content
 * @returns {string} HTML with page break hints
 */
function addPageBreakHints(html) {
  // Add CSS for better page breaks
  const pageBreakCSS = `
    <style>
      @media print {
        .page-break {
          page-break-after: always;
          break-after: page;
        }
        .avoid-break {
          page-break-inside: avoid;
          break-inside: avoid;
        }
        table {
          page-break-inside: avoid;
        }
        tr {
          page-break-inside: avoid;
        }
        h1, h2, h3, h4, h5, h6 {
          page-break-after: avoid;
        }
        .total-row {
          page-break-before: avoid;
        }
      }
    </style>
  `;
  
  // Insert before closing head tag
  if (html.includes('</head>')) {
    return html.replace('</head>', `${pageBreakCSS}</head>`);
  }
  
  // If no head tag, add at beginning
  return pageBreakCSS + html;
}

/**
 * Add print-specific styles
 * @param {string} html - HTML content
 * @returns {string} HTML with print styles
 */
function addPrintStyles(html) {
  const printStyles = `
    <style>
      @media print {
        @page {
          size: A4;
          margin: 20mm 15mm;
        }
        
        body {
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
        
        /* Prevent orphans and widows */
        p, li {
          orphans: 3;
          widows: 3;
        }
        
        /* Keep headers with content */
        h1, h2, h3, h4, h5, h6 {
          page-break-after: avoid;
          break-after: avoid;
        }
        
        /* Prevent page breaks in tables */
        table, figure {
          page-break-inside: avoid;
        }
      }
    </style>
  `;
  
  if (html.includes('</head>')) {
    return html.replace('</head>', `${printStyles}</head>`);
  }
  
  return printStyles + html;
}

/**
 * Inline external CSS for better PDF rendering
 * Note: This is a simplified version. In production, you might want to use
 * a library like 'inline-css' for more robust inlining
 * @param {string} html - HTML content
 * @returns {string} HTML with inlined CSS
 */
function inlineCSS(html) {
  // For now, this is a placeholder
  // External CSS should already be in <style> tags in templates
  return html;
}

/**
 * Optimize images for PDF
 * @param {string} html - HTML content
 * @returns {string} HTML with optimized images
 */
function optimizeImages(html) {
  // Add print-specific image styles
  const imageStyles = `
    <style>
      @media print {
        img {
          max-width: 100%;
          page-break-inside: avoid;
        }
      }
    </style>
  `;
  
  if (html.includes('</head>')) {
    return html.replace('</head>', `${imageStyles}</head>`);
  }
  
  return imageStyles + html;
}

/**
 * Apply all optimizations
 * @param {string} html - HTML content
 * @param {Object} options - Optimization options
 * @returns {string} Fully optimized HTML
 */
function optimizeForPDF(html, options = {}) {
  const {
    removeComments = true,
    addPageBreaks = true,
    addPrintStyles = true,
    optimizeImages = true,
    compressWhitespace = false
  } = options;

  let optimizedHtml = html;

  if (compressWhitespace) {
    optimizedHtml = optimizeHTML(optimizedHtml);
  }

  if (removeComments && !compressWhitespace) {
    // Remove comments without full whitespace compression
    optimizedHtml = optimizedHtml.replace(/<!--[\s\S]*?-->/g, '');
  }

  if (addPageBreaks) {
    optimizedHtml = addPageBreakHints(optimizedHtml);
  }

  if (addPrintStyles) {
    optimizedHtml = addPrintStyles(optimizedHtml);
  }

  if (optimizeImages) {
    optimizedHtml = optimizeImages(optimizedHtml);
  }

  return optimizedHtml;
}

/**
 * Estimate PDF page count from HTML
 * This is a rough estimation based on content length
 * @param {string} html - HTML content
 * @returns {number} Estimated page count
 */
function estimatePageCount(html) {
  // Remove HTML tags to get approximate text content
  const textContent = html.replace(/<[^>]*>/g, '');
  
  // Rough estimation: ~3000 characters per A4 page
  const estimatedPages = Math.ceil(textContent.length / 3000);
  
  return Math.max(1, estimatedPages);
}

module.exports = {
  optimizeHTML,
  addPageBreakHints,
  addPrintStyles,
  inlineCSS,
  optimizeImages,
  optimizeForPDF,
  estimatePageCount
};

