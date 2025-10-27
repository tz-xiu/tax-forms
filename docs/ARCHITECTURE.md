# Tax Forms Engine - System Architecture

## Table of Contents

1. [Overview](#overview)
2. [High-Level Architecture](#high-level-architecture)
3. [Component Architecture](#component-architecture)
4. [Data Flow](#data-flow)
5. [Technology Stack](#technology-stack)
6. [Design Decisions](#design-decisions)
7. [Security Architecture](#security-architecture)
8. [Performance Considerations](#performance-considerations)
9. [Extensibility](#extensibility)

---

## Overview

The Tax Forms Engine is a server-side Node.js application that transforms CSV data into professional, ATO-compliant PDF documents. The architecture follows a layered approach with clear separation of concerns.

### System Goals

- **Accuracy:** 99.9%+ calculation accuracy for tax documents
- **Performance:** Generate PDFs in under 10 seconds
- **Maintainability:** Template modifications by non-developers
- **Scalability:** Handle concurrent document generation
- **Reliability:** 99.5% uptime target

---

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Client Layer                         │
│  (Web Browser / HTTP Client)                                │
└─────────────────────────────────────────────────────────────┘
                            │
                            │ HTTP/HTTPS
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                      Express.js Server                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Routes/    │  │ Middleware   │  │    Static    │      │
│  │ Controllers  │  │   Layer      │  │    Assets    │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                      Service Layer                          │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │     CSV      │  │   Template   │  │     PDF      │      │
│  │    Parser    │  │   Renderer   │  │  Generator   │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │     Data     │  │ Calculation  │  │     File     │      │
│  │    Mapper    │  │   Engine     │  │   Handler    │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
                            │
                            ▼
┌─────────────────────────────────────────────────────────────┐
│                     External Services                       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │   Puppeteer  │  │   LiquidJS   │  │     File     │      │
│  │  (Chromium)  │  │    Engine    │  │    System    │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
└─────────────────────────────────────────────────────────────┘
```

---

## Component Architecture

### 1. Controllers Layer

**Responsibilities:**
- Handle HTTP requests/responses
- Route dispatching
- Request validation
- Error handling

**Components:**
- `uploadController.js` - CSV file upload handling
- `generateController.js` - Document generation requests
- `previewController.js` - Data preview before PDF generation

### 2. Services Layer

**Responsibilities:**
- Core business logic
- Data transformation
- Template rendering
- PDF generation

**Components:**

#### CSV Parser Service
```javascript
// Responsibilities:
// - Parse CSV files
// - Validate data structure
// - Handle encoding issues
// - Error reporting
```

#### Data Mapper Service
```javascript
// Responsibilities:
// - Transform flat CSV to hierarchical objects
// - Map fields to template variables
// - Type conversion and formatting
// - Calculate derived values
```

#### Template Service
```javascript
// Responsibilities:
// - Configure LiquidJS engine
// - Custom filter registration
// - Template loading and caching
// - Render HTML from templates
```

#### PDF Service
```javascript
// Responsibilities:
// - Configure Puppeteer
// - HTML to PDF conversion
// - Page layout configuration
// - Optimization and compression
```

### 3. Utils Layer

**Responsibilities:**
- Shared utility functions
- Validation helpers
- Date/number formatters
- Calculation utilities

### 4. Configuration Layer

**Responsibilities:**
- Centralized configuration management
- Environment variable handling
- Default settings
- Feature flags

---

## Data Flow

### Document Generation Flow

```
1. Client Upload
   ↓
2. CSV File Validation
   ├─ File size check
   ├─ MIME type validation
   └─ Extension verification
   ↓
3. CSV Parsing
   ├─ Read file stream
   ├─ Parse rows/columns
   └─ Validate data structure
   ↓
4. Data Mapping
   ├─ Identify document type
   ├─ Map CSV fields to template variables
   ├─ Calculate derived values
   └─ Build data object
   ↓
5. Template Rendering
   ├─ Select appropriate template
   ├─ Apply custom filters
   ├─ Render HTML with data
   └─ Apply branding/watermarks
   ↓
6. PDF Generation
   ├─ Launch Puppeteer browser
   ├─ Load HTML content
   ├─ Apply PDF settings
   └─ Generate PDF buffer
   ↓
7. Response
   ├─ Set response headers
   ├─ Stream PDF to client
   └─ Cleanup temporary files
```

### Error Handling Flow

```
Error Occurred
   ↓
Error Type Detection
   ├─ Validation Error → 400 Bad Request
   ├─ Parsing Error → 422 Unprocessable Entity
   ├─ Template Error → 500 Internal Server Error
   └─ System Error → 500 Internal Server Error
   ↓
Error Logging
   ├─ Log to console (development)
   └─ Log to file (production)
   ↓
User Response
   ├─ Development: Detailed error message
   └─ Production: Generic error message
```

---

## Technology Stack

### Backend Framework
- **Express.js** - Web application framework
  - Mature, well-documented
  - Excellent middleware ecosystem
  - High performance
  - Easy to extend

### Template Engine
- **LiquidJS** - Safe templating engine
  - Shopify Liquid syntax (familiar to many)
  - Sandboxed execution (security)
  - Custom filter support
  - Async rendering support

### PDF Generation
- **Puppeteer** - Headless Chrome automation
  - High-quality PDF output
  - Full CSS support (flexbox, grid)
  - Print media queries
  - Consistent cross-platform rendering

### Data Processing
- **csv-parse** - CSV parsing library
  - Stream-based processing
  - Memory efficient
  - Handles large files
  - Error recovery

### File Upload
- **Multer** - Multipart form data handling
  - File size limits
  - MIME type filtering
  - Disk/memory storage
  - Easy integration

---

## Design Decisions

### 1. Template Engine Choice: LiquidJS

**Why LiquidJS over alternatives?**

- **Safety:** Sandboxed execution prevents arbitrary code execution
- **Simplicity:** Easy for non-developers (Form Team) to modify
- **Power:** Sufficient features for complex documents
- **Performance:** Fast rendering with caching support

**Alternatives considered:**
- EJS: Less safe, allows arbitrary JavaScript
- Handlebars: More limited feature set
- Pug: Steeper learning curve

### 2. PDF Generation: Puppeteer

**Why Puppeteer over alternatives?**

- **Quality:** Best-in-class HTML to PDF conversion
- **CSS Support:** Full modern CSS (flexbox, grid, etc.)
- **Consistency:** Same rendering engine everywhere
- **Maintenance:** Active development, Google-backed

**Alternatives considered:**
- PDFKit: Lower-level, more complex
- wkhtmltopdf: Outdated rendering engine
- JsPDF: Client-side focus, limited features

### 3. Architecture Pattern: Layered Architecture

**Why layered architecture?**

- **Separation of Concerns:** Clear boundaries between layers
- **Testability:** Easy to mock dependencies
- **Maintainability:** Changes isolated to specific layers
- **Team Collaboration:** Multiple developers work independently

### 4. Synchronous Processing

**Why not async job queues initially?**

- **Simplicity:** Easier to implement and debug
- **Requirements:** Current load doesn't justify complexity
- **Future Ready:** Can add queues later if needed

---

## Security Architecture

### Input Validation

```javascript
// Multi-layer validation
1. File upload validation
   - Size limits (10MB)
   - MIME type check
   - Extension validation

2. CSV structure validation
   - Required columns present
   - Data type validation
   - Range checks

3. Data sanitization
   - HTML encoding
   - SQL injection prevention (if database added)
   - Path traversal prevention
```

### Template Security

- LiquidJS sandboxed execution
- No file system access from templates
- No arbitrary code execution
- Whitelisted filters only

### File Handling Security

- Temporary file cleanup
- No public access to uploads directory
- Unique filenames to prevent collisions
- Automatic file deletion after processing

### Environment Security

- Sensitive config in environment variables
- `.env` files gitignored
- No credentials in code
- Separate dev/prod configurations

---

## Performance Considerations

### PDF Generation Optimization

```javascript
// Strategies:
1. Browser instance pooling (future)
2. Template caching
3. Concurrent generation limits
4. Response streaming
5. Puppeteer options tuning
```

### Memory Management

- Stream-based CSV parsing (not loading entire file)
- Immediate cleanup of temporary files
- Browser instance cleanup
- Garbage collection optimization

### Caching Strategy

```javascript
// Cache candidates:
1. Compiled templates (in-memory)
2. Configuration objects
3. Static assets (Express static)
```

### Scalability Considerations

**Current Architecture:** Single-instance, synchronous processing

**Future Scalability Options:**
1. Horizontal scaling with load balancer
2. Redis-based job queue
3. Separate PDF generation workers
4. Template CDN
5. Database for audit logging

---

## Extensibility

### Adding New Document Types

```javascript
// Steps:
1. Create new Liquid template in src/templates/
2. Add data mapper function in services/dataMapper.js
3. Define CSV structure in docs/
4. Add route in controllers/
5. Add tests
6. Update documentation
```

### Adding Custom Filters

```javascript
// Example:
// In src/services/templateService.js
liquidEngine.registerFilter('myFilter', (value) => {
  // Custom logic
  return transformedValue;
});
```

### Adding New Endpoints

```javascript
// Pattern:
1. Define route in src/app.js or router file
2. Create controller function
3. Implement business logic in service
4. Add validation middleware
5. Write tests
6. Update API documentation
```

### Plugin Architecture (Future)

```javascript
// Potential plugin system:
- Document type plugins
- Custom filter plugins
- Data source plugins (beyond CSV)
- Output format plugins (Excel, Word)
```

---

## Database Considerations (Future)

Currently, the application is stateless. Future enhancements may include:

### Potential Use Cases

1. **Audit Logging:** Track all generated documents
2. **User Management:** Multi-tenant support
3. **Template Versioning:** Track template changes
4. **Job Queue:** Async processing with status tracking

### Recommended Database

- **PostgreSQL** - For structured data, ACID compliance
- **MongoDB** - For flexible schema, document storage
- **Redis** - For caching, session storage, job queues

---

## Monitoring & Logging (Future)

### Metrics to Track

- PDF generation time
- Request volume
- Error rates
- Memory usage
- CPU usage

### Logging Strategy

```javascript
// Logging levels:
- ERROR: Critical failures
- WARN: Degraded performance
- INFO: Request/response logging
- DEBUG: Development troubleshooting
```

### Recommended Tools

- **Winston/Bunyan** - Structured logging
- **PM2** - Process management and monitoring
- **Prometheus** - Metrics collection
- **Grafana** - Metrics visualization

---

## Testing Strategy

### Unit Tests

- Individual function testing
- Service layer testing
- Utility function testing
- Mock external dependencies

### Integration Tests

- End-to-end document generation
- CSV parsing to PDF output
- Error handling scenarios
- Edge cases

### Performance Tests

- Load testing (concurrent users)
- Stress testing (high volume)
- Memory leak detection
- PDF generation benchmarks

---

## Deployment Architecture (Future)

### Development Environment

```
Local machine
- npm run dev
- File system storage
- In-memory caching
```

### Production Environment

```
Cloud Infrastructure (AWS/Azure/GCP)
- Load balancer
- Multiple Node.js instances
- Shared file storage (S3/Blob)
- Redis cache
- Monitoring/logging
```

---

## Maintenance Considerations

### Regular Maintenance Tasks

1. **Dependencies:** Update npm packages quarterly
2. **Security:** Monitor CVE reports, apply patches
3. **Templates:** Review ATO compliance annually
4. **Performance:** Profile and optimize as needed
5. **Logs:** Rotate and archive logs monthly

### Backup Strategy

- Code: Git repository backups
- Templates: Version control with Git
- Generated PDFs: Retention policy (if stored)
- Configuration: Documented and backed up

---

## Future Enhancements

### Short Term (3-6 months)

1. Web interface for file upload
2. Preview before PDF generation
3. Batch document generation
4. Email delivery of PDFs

### Medium Term (6-12 months)

1. User authentication
2. Multi-tenant support
3. Template editor UI
4. API for external integrations

### Long Term (12+ months)

1. Machine learning for data validation
2. OCR for scanned documents
3. Mobile app
4. Real-time collaboration

---

## Conclusion

This architecture provides a solid foundation for the Tax Forms Engine while remaining flexible for future enhancements. The layered approach ensures maintainability, the technology choices optimize for quality and developer experience, and the design allows for easy extension as requirements evolve.

---

**Document Version:** 1.0  
**Last Updated:** October 2024  
**Author:** Development Team  
**Review Status:** Initial Draft

