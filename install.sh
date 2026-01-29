#!/bin/bash

set -e

echo "========================================="
echo "PR Impact Analyzer - Complete Setup"
echo "========================================="
echo ""

# Check Node.js
if ! command -v node &> /dev/null; then
    echo "ERROR: Node.js is not installed"
    echo "Please install Node.js from: https://nodejs.org/"
    exit 1
fi

echo "Node version: $(node --version)"
echo "NPM version: $(npm --version)"
echo ""

# Clean previous builds
echo "Cleaning previous builds..."
rm -rf node_modules out *.vsix
echo "Done"
echo ""

# Install dependencies
echo "Installing dependencies..."
npm install
if [ $? -ne 0 ]; then
    echo "ERROR: npm install failed"
    exit 1
fi
echo "Done"
echo ""

# Compile TypeScript
echo "Compiling TypeScript..."
npm run compile
if [ $? -ne 0 ]; then
    echo "ERROR: Compilation failed"
    echo ""
    echo "If you see module not found errors, try:"
    echo "  rm -rf node_modules package-lock.json"
    echo "  npm install"
    echo "  npm run compile"
    exit 1
fi
echo "Done"
echo ""

# Create VSIX package
echo "Creating VSIX package..."
npm run package
if [ $? -ne 0 ]; then
    echo "ERROR: Package creation failed"
    exit 1
fi
echo "Done"
echo ""

# Find the VSIX file
VSIX_FILE=$(ls *.vsix 2>/dev/null | head -1)

if [ -z "$VSIX_FILE" ]; then
    echo "ERROR: VSIX file not found"
    exit 1
fi

echo "========================================="
echo "SUCCESS!"
echo "========================================="
echo ""
echo "VSIX file created: $VSIX_FILE"
echo ""
echo "To install:"
echo "  code --uninstall-extension your-company.pr-impact-analyzer"
echo "  code --install-extension $VSIX_FILE"
echo ""
echo "Then:"
echo "  1. COMPLETELY close VS Code (all windows)"
echo "  2. Reopen VS Code"
echo "  3. Open a workspace folder with a Git repo"
echo "  4. You should see 'PR Impact Analyzer is ready!' message"
echo ""
echo "Commands to try:"
echo "  - Ctrl+Shift+P > 'PR Impact: Analyze Git Changes'"
echo "  - Right-click in a file > 'PR Impact: Analyze Current File'"
echo ""
