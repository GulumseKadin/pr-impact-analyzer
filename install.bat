@echo off
setlocal enabledelayedexpansion

echo =========================================
echo PR Impact Analyzer - Complete Setup
echo =========================================
echo.

where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Node.js is not installed
    echo Please install Node.js from: https://nodejs.org/
    exit /b 1
)

for /f "tokens=*" %%i in ('node --version') do set NODE_VERSION=%%i
for /f "tokens=*" %%i in ('npm --version') do set NPM_VERSION=%%i

echo Node version: %NODE_VERSION%
echo NPM version: %NPM_VERSION%
echo.

echo Cleaning previous builds...
if exist node_modules rmdir /s /q node_modules
if exist out rmdir /s /q out
if exist *.vsix del /q *.vsix
echo Done
echo.

echo Installing dependencies...
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: npm install failed
    exit /b 1
)
echo Done
echo.

echo Compiling TypeScript...
call npm run compile
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Compilation failed
    echo.
    echo If you see module not found errors, try:
    echo   rmdir /s /q node_modules
    echo   del package-lock.json
    echo   npm install
    echo   npm run compile
    exit /b 1
)
echo Done
echo.

echo Creating VSIX package...
call npm run package
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Package creation failed
    exit /b 1
)
echo Done
echo.

for %%f in (*.vsix) do set VSIX_FILE=%%f

if not defined VSIX_FILE (
    echo ERROR: VSIX file not found
    exit /b 1
)

echo =========================================
echo SUCCESS!
echo =========================================
echo.
echo VSIX file created: %VSIX_FILE%
echo.
echo To install:
echo   code --uninstall-extension your-company.pr-impact-analyzer
echo   code --install-extension %VSIX_FILE%
echo.
echo Then:
echo   1. COMPLETELY close VS Code (all windows)
echo   2. Reopen VS Code
echo   3. Open a workspace folder with a Git repo
echo   4. You should see 'PR Impact Analyzer is ready!' message
echo.
echo Commands to try:
echo   - Ctrl+Shift+P ^> 'PR Impact: Analyze Git Changes'
echo   - Right-click in a file ^> 'PR Impact: Analyze Current File'
echo.
pause
