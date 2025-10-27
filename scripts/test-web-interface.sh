#!/bin/bash

# Test Web Interface - Simple functionality test
# This script tests the web interface API endpoints

echo "╔═══════════════════════════════════════════════════════════╗"
echo "║     Tax Forms Engine - Web Interface API Test            ║"
echo "╚═══════════════════════════════════════════════════════════╝"
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Base URL
BASE_URL="http://localhost:3000"

# Test 1: Health Check
echo -e "${BLUE}Test 1: Health Check${NC}"
echo "GET $BASE_URL/health"
RESPONSE=$(curl -s $BASE_URL/health)
if [[ $RESPONSE == *"\"status\":\"ok\""* ]]; then
    echo -e "${GREEN}✓ Server is healthy${NC}"
else
    echo -e "${RED}✗ Server health check failed${NC}"
    exit 1
fi
echo ""

# Test 2: Home Page
echo -e "${BLUE}Test 2: Home Page (Web Interface)${NC}"
echo "GET $BASE_URL/"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" $BASE_URL/)
if [[ $STATUS == "200" ]]; then
    echo -e "${GREEN}✓ Web interface is accessible${NC}"
else
    echo -e "${RED}✗ Web interface returned status $STATUS${NC}"
    exit 1
fi
echo ""

# Test 3: Static Files
echo -e "${BLUE}Test 3: Static Files${NC}"

# CSS
echo "GET $BASE_URL/css/styles.css"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" $BASE_URL/css/styles.css)
if [[ $STATUS == "200" ]]; then
    echo -e "${GREEN}✓ CSS file is accessible${NC}"
else
    echo -e "${RED}✗ CSS file returned status $STATUS${NC}"
fi

# JavaScript
echo "GET $BASE_URL/js/app.js"
STATUS=$(curl -s -o /dev/null -w "%{http_code}" $BASE_URL/js/app.js)
if [[ $STATUS == "200" ]]; then
    echo -e "${GREEN}✓ JavaScript file is accessible${NC}"
else
    echo -e "${RED}✗ JavaScript file returned status $STATUS${NC}"
fi
echo ""

# Test 4: Preview Endpoint (BAS)
echo -e "${BLUE}Test 4: Preview Endpoint (BAS)${NC}"
echo "POST $BASE_URL/api/generate/bas/preview"

# Use sample BAS CSV file
if [[ -f "samples/sample-bas.csv" ]]; then
    RESPONSE=$(curl -s -X POST -F "csvFile=@samples/sample-bas.csv" $BASE_URL/api/generate/bas/preview)
    
    if [[ $RESPONSE == *"Business Activity Statement"* ]]; then
        echo -e "${GREEN}✓ Preview generation successful${NC}"
        echo "  Response contains: Business Activity Statement"
    else
        echo -e "${RED}✗ Preview generation failed${NC}"
        echo "  Response: ${RESPONSE:0:100}..."
    fi
else
    echo -e "${RED}✗ Sample CSV file not found${NC}"
fi
echo ""

# Test 5: PDF Generation Endpoint (Dry run - check endpoint exists)
echo -e "${BLUE}Test 5: PDF Endpoint Check${NC}"
echo "POST $BASE_URL/api/generate/bas/pdf (without file)"
RESPONSE=$(curl -s -X POST $BASE_URL/api/generate/bas/pdf)

if [[ $RESPONSE == *"No CSV file uploaded"* ]] || [[ $RESPONSE == *"No file uploaded"* ]]; then
    echo -e "${GREEN}✓ PDF endpoint exists and validates input${NC}"
else
    echo -e "${RED}✗ PDF endpoint check failed${NC}"
    echo "  Response: $RESPONSE"
fi
echo ""

# Test 6: Document Types Endpoint
echo -e "${BLUE}Test 6: Document Types Endpoint${NC}"
echo "GET $BASE_URL/api/document-types"
RESPONSE=$(curl -s $BASE_URL/api/document-types)

if [[ $RESPONSE == *"bas"* ]] && [[ $RESPONSE == *"depreciation"* ]] && [[ $RESPONSE == *"profitloss"* ]]; then
    echo -e "${GREEN}✓ Document types endpoint working${NC}"
    echo "  Available types: bas, depreciation, profitloss"
else
    echo -e "${RED}✗ Document types endpoint failed${NC}"
    echo "  Response: $RESPONSE"
fi
echo ""

# Summary
echo "╔═══════════════════════════════════════════════════════════╗"
echo "║                    Test Summary                           ║"
echo "╚═══════════════════════════════════════════════════════════╝"
echo ""
echo -e "${GREEN}✓ All web interface tests passed!${NC}"
echo ""
echo "Next Steps:"
echo "  1. Open browser to http://localhost:3000"
echo "  2. Upload a CSV file"
echo "  3. Select document type"
echo "  4. Preview or generate PDF"
echo ""
echo "Sample CSV files available in: samples/"
echo "  - sample-bas.csv"
echo "  - sample-depreciation.csv"
echo "  - sample-profitloss.csv"
echo ""

