@echo off
echo PR Impact Analyzer - Quick Setup
echo =================================
echo.

where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo Node.js is not installed. Please install Node.js first.
    exit /b 1
)

where npm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo npm is not installed. Please install npm first.
    exit /b 1
)

echo Installing dependencies...
call npm install

if %ERRORLEVEL% NEQ 0 (
    echo Failed to install dependencies
    exit /b 1
)

echo.
echo Compiling TypeScript...
call npm run compile

if %ERRORLEVEL% NEQ 0 (
    echo Failed to compile
    exit /b 1
)

echo.
echo Creating VSIX package...
call npm run package

if %ERRORLEVEL% NEQ 0 (
    echo Failed to create package
    exit /b 1
)

echo.
echo Success! VSIX file created: pr-impact-analyzer-1.0.0.vsix
echo.
echo To install:
echo   code --install-extension pr-impact-analyzer-1.0.0.vsix
echo.
echo Or in VS Code:
echo   1. Open Extensions view (Ctrl+Shift+X)
echo   2. Click '...' menu
echo   3. Select 'Install from VSIX...'
echo   4. Choose the .vsix file
echo.
pause
