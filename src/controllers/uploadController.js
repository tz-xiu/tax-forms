/**
 * Upload Controller - Handles CSV file uploads
 * Uses Multer for file processing with memory storage
 */

const multer = require('multer');
const path = require('path');
const config = require('../config/config');
const { FileUploadError } = require('../utils/errors');

// Configure multer for memory storage (no disk persistence)
const storage = multer.memoryStorage();

/**
 * File filter to validate uploaded files
 */
const fileFilter = (req, file, cb) => {
  // Check MIME type
  if (config.upload.allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    // Check file extension as fallback
    const ext = path.extname(file.originalname).toLowerCase();
    if (config.upload.allowedExtensions.includes(ext)) {
      cb(null, true);
    } else {
      cb(
        new FileUploadError(
          'Invalid file type. Only CSV files are allowed.',
          file.originalname
        ),
        false
      );
    }
  }
};

/**
 * Multer configuration
 */
const upload = multer({
  storage: storage,
  limits: {
    fileSize: config.upload.maxFileSize,
    files: 1 // Only allow single file upload
  },
  fileFilter: fileFilter
});

/**
 * Error handler middleware for multer errors
 */
const handleMulterError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        error: 'FileUploadError',
        message: `File size exceeds maximum allowed size of ${config.upload.maxFileSize / (1024 * 1024)}MB`
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        error: 'FileUploadError',
        message: 'Only one file can be uploaded at a time'
      });
    }
    return res.status(400).json({
      error: 'FileUploadError',
      message: err.message
    });
  }
  
  if (err instanceof FileUploadError) {
    return res.status(err.statusCode).json(err.toJSON());
  }

  next(err);
};

module.exports = {
  upload,
  handleMulterError
};

