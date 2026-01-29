# PR Impact Analyzer v2.0

Advanced code change impact analysis with interactive visualizations, file hotspots, and GitHub integration.

## Features

### 1. Interactive Dependency Graph
- D3.js powered interactive visualization
- Color-coded risk levels (Green/Yellow/Red)
- Click nodes to navigate to files
- Zoom, pan, and drag nodes
- Real-time force-directed layout

### 2. File Hotspots Analysis
- Identify most frequently changed files
- Track file change frequency over time
- View top contributors per file
- Historical change patterns
- Hotspot scoring algorithm

### 3. GitHub PR Integration
- Automatically post analysis to GitHub PRs
- Beautiful markdown formatted comments
- Risk level badges and emoji indicators
- Affected files table with impact reasons
- Recommendations for high-risk changes

### 4. Core Analysis Features
- Git change detection
- Real-time file impact analysis
- Export/import tracking
- Risk level calculation
- Customizable thresholds

## Installation

```bash
./install.sh    # Mac/Linux
install.bat     # Windows
```

## Quick Start

### 1. Analyze Git Changes
`Cmd+Shift+P` → "PR Impact: Analyze Git Changes"

### 2. View Interactive Graph
`Cmd+Shift+P` → "PR Impact: Show Dependency Graph"
- Zoom with mouse wheel
- Drag nodes to rearrange
- Click nodes to open files
- Reset view button available

### 3. Check File Hotspots
`Cmd+Shift+P` → "PR Impact: Analyze File Hotspots"
- See most changed files in last 30 days
- Identify problem areas
- Track change frequency

### 4. Setup GitHub Integration
`Cmd+Shift+P` → "PR Impact: Setup GitHub Integration"
1. Enter your GitHub Personal Access Token
2. Token is stored securely in VS Code settings
3. Auto-detects repo from git remote

### 5. Post to GitHub PR
`Cmd+Shift+P` → "PR Impact: Post Analysis to GitHub PR"
- Automatically finds open PR
- Posts formatted analysis comment
- Includes risk assessment and recommendations

## GitHub Token Setup

1. Go to GitHub Settings → Developer Settings → Personal Access Tokens
2. Generate new token with `repo` scope
3. Copy the token
4. Run "PR Impact: Setup GitHub Integration"
5. Paste token when prompted

## Commands

| Command | Description |
|---------|-------------|
| `PR Impact: Analyze Git Changes` | Analyze all modified files |
| `PR Impact: Analyze Current File` | Analyze open file impact |
| `PR Impact: Show Dependency Graph` | Interactive D3.js visualization |
| `PR Impact: Analyze File Hotspots` | Find frequently changed files |
| `PR Impact: Setup GitHub Integration` | Configure GitHub token |
| `PR Impact: Post Analysis to GitHub PR` | Comment on PR with analysis |

## Configuration

```json
{
  "prImpact.riskThresholds": {
    "low": 5,
    "medium": 15
  },
  "prImpact.autoAnalyzeOnSave": true,
  "prImpact.showNotifications": true,
  "prImpact.githubToken": ""
}
```

## Interactive Graph Controls

- **Mouse Wheel**: Zoom in/out
- **Click + Drag**: Pan the view
- **Drag Node**: Reposition nodes
- **Click Node**: Open file in editor
- **Reset Button**: Center and reset view
- **Expand Button**: Increase spacing

## Graph Legend

- **Purple Node**: Changed source file
- **Green Node**: Low risk (1-5 files affected)
- **Orange Node**: Medium risk (6-15 files affected)
- **Red Node**: High risk (15+ files affected)

## File Hotspots

Hotspot score calculated by:
```
score = (commits × 10) + (contributors × 5)
```

Files with high scores may indicate:
- Frequently changing code
- Potential refactoring targets
- Areas needing more tests
- Team bottlenecks

## GitHub Integration

Posted comment includes:
- Risk level with emoji indicator
- Affected files count
- Changed exports list
- Table of affected files with reasons
- Recommendations for high-risk PRs

Example comment:
```markdown
## PR Impact Analysis

**Risk Level:** ⚠️ MEDIUM

**Impact Summary:**
- Changed File: `utils.ts`
- Affected Files: **8**
- Exported Symbols: **3**

### Affected Files
| File | Impact Reason |
|------|---------------|
| `cart.ts` | Imports: calculateTotal, formatCurrency |
| `display.ts` | Imports: formatCurrency |
...
```

## Best Practices

1. **Run analysis before creating PR**
   - Know impact upfront
   - Add necessary tests
   - Split large changes

2. **Check hotspots weekly**
   - Identify problem files
   - Plan refactoring
   - Improve code health

3. **Use GitHub integration**
   - Automated PR comments
   - Team visibility
   - Consistent reviews

4. **Configure thresholds**
   - Adjust to your team size
   - Match your workflow
   - Update as needed

## Keyboard Shortcuts

Add custom shortcuts in VS Code:
```json
{
  "key": "ctrl+shift+i",
  "command": "prImpact.analyzeChanges"
},
{
  "key": "ctrl+shift+g",
  "command": "prImpact.showGraph"
}
```

## Troubleshooting

### Graph not showing
- Run analysis first
- Check console for errors
- Reload window

### GitHub posting fails
- Verify token has `repo` scope
- Check internet connection
- Ensure PR exists and is open

### Hotspots empty
- Ensure git history exists
- Check last 30 days has commits
- Verify code file extensions

## Future Roadmap

- AI-powered impact prediction
- Test coverage integration
- CI/CD pipeline support
- Team dashboard
- Historical trend analysis
- Breaking change detection

## Support

- GitHub Issues: Report bugs
- Discussions: Feature requests
- Email: support@company.com

## License

Internal use only
