#!/bin/bash

echo "PR Impact Analyzer - Quick Setup"
echo "================================="
echo ""

if ! command -v node &> /dev/null; then
    echo "Node.js is not installed. Please install Node.js first."
    exit 1
fi

if ! command -v npm &> /dev/null; then
    echo "npm is not installed. Please install npm first."
    exit 1
fi

echo "Installing dependencies..."
npm install

if [ $? -ne 0 ]; then
    echo "Failed to install dependencies"
    exit 1
fi

echo ""
echo "Compiling TypeScript..."
npm run compile

if [ $? -ne 0 ]; then
    echo "Failed to compile"
    exit 1
fi

echo ""
echo "Creating VSIX package..."
npm run package

if [ $? -ne 0 ]; then
    echo "Failed to create package"
    exit 1
fi

echo ""
echo "Success! VSIX file created: pr-impact-analyzer-1.0.0.vsix"
echo ""
echo "To install:"
echo "  code --install-extension pr-impact-analyzer-1.0.0.vsix"
echo ""
echo "Or in VS Code:"
echo "  1. Open Extensions view (Ctrl+Shift+X)"
echo "  2. Click '...' menu"
echo "  3. Select 'Install from VSIX...'"
echo "  4. Choose the .vsix file"
echo ""
