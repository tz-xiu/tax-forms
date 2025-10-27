/**
 * Custom error classes for Tax Forms Engine
 * Provides specific error types for better error handling and user feedback
 */

/**
 * Error thrown during CSV parsing operations
 */
class CSVParseError extends Error {
  constructor(message, row = null, column = null) {
    super(message);
    this.name = 'CSVParseError';
    this.row = row;
    this.column = column;
    this.statusCode = 400;
    Error.captureStackTrace(this, this.constructor);
  }

  toJSON() {
    return {
      error: this.name,
      message: this.message,
      row: this.row,
      column: this.column
    };
  }
}

/**
 * Error thrown during data validation
 */
class DataValidationError extends Error {
  constructor(message, field = null, value = null) {
    super(message);
    this.name = 'DataValidationError';
    this.field = field;
    this.value = value;
    this.statusCode = 422;
    Error.captureStackTrace(this, this.constructor);
  }

  toJSON() {
    return {
      error: this.name,
      message: this.message,
      field: this.field,
      value: this.value
    };
  }
}

/**
 * Error thrown during file upload operations
 */
class FileUploadError extends Error {
  constructor(message, filename = null) {
    super(message);
    this.name = 'FileUploadError';
    this.filename = filename;
    this.statusCode = 400;
    Error.captureStackTrace(this, this.constructor);
  }

  toJSON() {
    return {
      error: this.name,
      message: this.message,
      filename: this.filename
    };
  }
}

/**
 * Error thrown when processing exceeds time limits
 */
class ProcessingTimeoutError extends Error {
  constructor(message, operation = null) {
    super(message);
    this.name = 'ProcessingTimeoutError';
    this.operation = operation;
    this.statusCode = 408;
    Error.captureStackTrace(this, this.constructor);
  }

  toJSON() {
    return {
      error: this.name,
      message: this.message,
      operation: this.operation
    };
  }
}

module.exports = {
  CSVParseError,
  DataValidationError,
  FileUploadError,
  ProcessingTimeoutError
};

