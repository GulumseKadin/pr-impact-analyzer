# Quick Test Instructions

## After Installation

### 1. Reload VS Code
Press `Ctrl+Shift+P` (or `Cmd+Shift+P` on Mac) and type:
```
Developer: Reload Window
```

### 2. Check Extension is Active
Open Command Palette and type:
```
PR Impact
```

You should see:
- PR Impact: Analyze Git Changes
- PR Impact: Analyze Current File
- PR Impact: Show Dependency Graph
- PR Impact: Refresh

### 3. Test Git Changes Analysis

**Step 1:** Make sure you're in a Git repository
```bash
git status
```

**Step 2:** Modify a file (any .ts, .js, .py file)

**Step 3:** Command Palette > "PR Impact: Analyze Git Changes"

**Step 4:** Check the sidebar (Activity Bar on the left) for "PR Impact" icon

### 4. Test Current File Analysis

**Step 1:** Open any code file (.ts, .js, etc.)

**Step 2:** Right-click in the editor

**Step 3:** Select "PR Impact: Analyze Current File"

**Step 4:** Check results in the sidebar

### 5. View Dependency Graph

**Step 1:** After running an analysis

**Step 2:** Command Palette > "PR Impact: Show Dependency Graph"

**Step 3:** A new panel opens with the graph

## Troubleshooting

### Commands not showing
1. Make sure extension is installed: Extensions view > search "PR Impact"
2. Reload window: `Developer: Reload Window`
3. Check workspace is a Git repo: `git status`

### Sidebar not visible
1. Click the Activity Bar (left side)
2. Look for "PR Impact" icon
3. If not there, View > Appearance > Activity Bar

### Right-click menu missing
1. Make sure you're clicking inside a code file
2. File must be .ts, .tsx, .js, .jsx, .py, or .java
3. Reload window if just installed

### No results
1. Make sure you have changed files: `git status`
2. Check file types are supported
3. Make sure files have exports and imports

## Testing with Demo Files

Use the included demo files:

**Step 1:** Open demo folder in VS Code

**Step 2:** Modify `demo/utils.ts`:
```typescript
export const calculateTotal = (items: number[]): number => {
    // Add a comment or change something
    return items.reduce((sum, item) => sum + item, 0);
};
```

**Step 3:** Save the file

**Step 4:** Command Palette > "PR Impact: Analyze Git Changes"

**Expected Result:**
- Risk Level: Low or Medium
- Affected Files: cart.ts, display.ts
- Both files import from utils.ts

## Complete Reinstall (if nothing works)

```bash
# Uninstall
code --uninstall-extension your-company.pr-impact-analyzer

# Clean
rm -rf ~/.vscode/extensions/your-company.pr-impact-analyzer-*

# Reinstall
cd pr-impact-analyzer
npm run compile
npm run package
code --install-extension pr-impact-analyzer-1.0.0.vsix

# Close VS Code completely (not just window)
# Reopen VS Code
```

## Verify Installation

```bash
# List installed extensions
code --list-extensions | grep pr-impact

# Should show:
# your-company.pr-impact-analyzer
```

## Debug Mode (for detailed logs)

1. Open a new VS Code window
2. Press F5 (opens Extension Development Host)
3. In the original window, View > Output
4. Select "Extension Host" from dropdown
5. See console logs here
