# PR Impact Analyzer

Analyze code changes and their impact on your codebase directly in VS Code.

## Features

- **Git Change Analysis**: Automatically detects modified files and analyzes their impact
- **Real-time File Analysis**: Analyze any file to see what depends on it
- **Visual Dependency Graph**: Interactive visualization of code dependencies
- **Risk Assessment**: Automatic risk level calculation (Low, Medium, High)
- **Smart Detection**: Finds affected files based on imports and exports

## Usage

### Analyze Git Changes

1. Make changes to your code
2. Open Command Palette (Ctrl+Shift+P / Cmd+Shift+P)
3. Run: "Analyze Git Changes"
4. View results in the PR Impact sidebar

### Analyze Current File

1. Open any code file
2. Right-click in the editor
3. Select "Analyze Current File Impact"
4. Or save the file to trigger automatic analysis

### View Dependency Graph

1. Run analysis first
2. Open Command Palette
3. Run: "Show Dependency Graph"
4. Interactive graph opens in a new panel

## Installation

### From VSIX File

1. Download the `.vsix` file
2. Open VS Code
3. Go to Extensions view (Ctrl+Shift+X)
4. Click "..." menu > "Install from VSIX..."
5. Select the downloaded file

### From Source

```bash
npm install
npm run compile
npm run package
code --install-extension pr-impact-analyzer-1.0.0.vsix
```

## Testing

Run the test suite:

```bash
npm test
```

## Requirements

- VS Code 1.85.0 or higher
- Git repository
- Supported languages: TypeScript, JavaScript, Python, Java

## Configuration

No configuration required. Works out of the box.

## Known Issues

- Large codebases may take longer to analyze
- Only analyzes code files in the workspace

## Release Notes

### 1.0.0

Initial release:
- Git change analysis
- File impact analysis
- Dependency graph visualization
- Risk level calculation
- Tree view UI

## Support

For issues and feature requests, please contact your team lead.

## License

Proprietary - Internal use only
