# PR Impact Analyzer v1.0.0 - Complete Guide

🚀 Professional code impact analysis extension for VS Code with real-time dependency tracking, security scanning, and performance analysis.

## 📋 Table of Contents
- [Features](#features)
- [Installation](#installation)
- [Quick Start](#quick-start)
- [All Commands](#all-commands)
- [Features Deep Dive](#features-deep-dive)
- [Configuration](#configuration)
- [Best Practices](#best-practices)
- [Troubleshooting](#troubleshooting)
- [Future Roadmap](#future-roadmap)

---

## ✨ Features

### Core Analysis
- **Multi-Language Support**: TypeScript, JavaScript, C#, Python, Java
- **Real-Time Impact Analysis**: See which files are affected by your changes
- **VS Code Git Integration**: Uses native Git API for accurate change detection
- **Risk Level Calculation**: Automatic risk assessment (Low/Medium/High)
- **Dependency Tracking**: Export/import analysis across files

### Advanced Features
- **Interactive D3.js Dependency Graph**: Visualize file relationships
- **Security Vulnerability Scanner**: Detect XSS, SQL injection, secrets
- **Performance Impact Analyzer**: Find nested loops, bundle size impact
- **Code Duplication Detector**: Identify duplicate code blocks
- **File Hotspots Analysis**: Track frequently changed files
- **Metrics Dashboard**: Code health, technical debt, test coverage
- **Historical Pattern Analysis**: Bug patterns, coupling detection
- **Impact Predictor**: Predict impact before coding
- **Live Code Lens**: Inline risk indicators while coding
- **GitHub Integration**: Post analysis to PR comments

### Language-Specific
- **.NET Support**: Full C# project analysis (classes, interfaces, namespaces)
- **TypeScript/JavaScript**: Import/export tracking
- **Python/Java**: Basic dependency analysis

---

## 📦 Installation

### From VSIX
```bash
# Extract the package
tar -xzf pr-impact-analyzer-v1.0.0-FIXED-ALL.tar.gz
cd pr-impact-analyzer

# Install dependencies and build
npm install
npm run compile

# Package
npm run package

# Install in VS Code
code --install-extension pr-impact-analyzer-1.0.0.vsix
```

### From Source
```bash
git clone <repository-url>
cd pr-impact-analyzer
npm install
npm run compile
```

---

## 🚀 Quick Start

### 1. First Analysis
1. Make changes to some files in your project
2. Open Command Palette (`Cmd+Shift+P` or `Ctrl+Shift+P`)
3. Run: **"PR Impact: Analyze Git Changes"**
4. View results in the **PR IMPACT** sidebar

### 2. View Dependency Graph
1. After analysis, run: **"PR Impact: Show Dependency Graph"**
2. Interactive graph opens in new tab
3. Click nodes to navigate to files
4. Use mouse wheel to zoom, drag to pan

### 3. Security Scan
1. Run: **"PR Impact: Security Scan"**
2. See vulnerabilities and secrets
3. Click on issues to jump to file location

### 4. Performance Check
1. Run: **"PR Impact: Performance Analysis"**
2. Choose: Current File or All Changes
3. View performance issues and recommendations

---

## 🎯 All Commands

| Command | Shortcut | Description |
|---------|----------|-------------|
| **PR Impact: Analyze Git Changes** | - | Analyze all changed files |
| **PR Impact: Analyze Current File** | - | Analyze single file impact |
| **PR Impact: Show Dependency Graph** | - | Interactive D3.js visualization |
| **PR Impact: Show Metrics Dashboard** | - | Code health & metrics |
| **PR Impact: Security Scan** | - | Find vulnerabilities & secrets |
| **PR Impact: Performance Analysis** | - | Detect performance issues |
| **PR Impact: Analyze File Hotspots** | - | Find frequently changed files |
| **PR Impact: Predict Impact** | - | Predict impact before coding |
| **PR Impact: Detect Code Duplication** | - | Find duplicate code |
| **PR Impact: Analyze Historical Patterns** | - | Bug patterns & coupling |
| **PR Impact: 3D Dependency Visualizer** | - | 3D graph with Three.js |
| **PR Impact: Code Health Monitor** | - | Track health over time |
| **PR Impact: Setup GitHub Integration** | - | Configure GitHub token |
| **PR Impact: Post to GitHub PR** | - | Post analysis to PR |
| **PR Impact: Toggle Live Code Lens** | - | Enable/disable inline hints |

---

## 🔍 Features Deep Dive

### 1. Analyze Git Changes
**What it does:**
- Detects all modified files using VS Code Git API
- Analyzes dependencies for each file
- Calculates risk level based on impact
- Shows affected files and exports

**Output:**
- Sidebar with risk level, changed files, affected files
- Emoji-rich notifications with detailed stats
- Click "View Graph" to see visual representation

### 2. Interactive Dependency Graph
**Features:**
- D3.js force-directed layout
- Color-coded nodes (purple=source, green=low risk, orange=medium, red=high)
- Click nodes to open files
- Zoom, pan, drag functionality
- Real-time statistics

**Controls:**
- Mouse wheel: Zoom in/out
- Click & drag: Move nodes
- Drag background: Pan view
- Buttons: Reset View, Center Graph, Expand All

### 3. Security Scanner
**Detects:**
- **Critical**: eval(), exec(), hardcoded secrets
- **High**: innerHTML (XSS), SQL injection patterns
- **Medium**: Cookie manipulation, unsafe patterns

**Secret Detection:**
- API keys
- Passwords
- GitHub tokens
- Stripe keys
- AWS access keys

**Output:**
- Security score (0-100)
- Vulnerability list with severity
- Click to jump to code location
- Recommendations for fixes

### 4. Performance Analyzer
**Detects:**
- Nested loops (O(n²) complexity)
- Sequential async operations
- Inefficient array operations
- Bundle size impact
- SELECT * queries

**Output:**
- Performance score (0-100)
- Issue list with severity
- Bundle size estimation
- Optimization recommendations

### 5. Metrics Dashboard
**Displays:**
- Code Health Score (0-100)
- Technical Debt (hours)
- Test Coverage (%)
- Team Velocity
- Maintainability Index

**Charts:**
- Risk Trends (7-day timeline)
- Debt by Category (doughnut)
- Health Breakdown (radar)
- Files Needing Attention

### 6. File Hotspots
**Analysis:**
- Last 30 days of Git history
- Tracks commit frequency
- Identifies multiple contributors
- Hotspot score calculation

**Formula:**
```
Hotspot Score = (commits × 10) + (contributors × 5)
```

### 7. Code Duplication Detector
**Algorithm:**
- Levenshtein distance comparison
- Minimum 5-line blocks
- 80%+ similarity threshold
- Cross-file analysis

**Output:**
- Duplicated line count
- Potential savings
- Refactoring suggestions

### 8. Historical Pattern Analysis
**Features:**
- Bug pattern detection
- Coupling analysis (co-changing files)
- Architecture drift tracking
- Change pattern identification

**Use Cases:**
- "This file always causes bugs"
- "These files always change together"
- "UI layer depends on Data layer" (violation)

### 9. Impact Predictor
**Predicts:**
- Number of affected files
- Critical paths involved
- Estimated test time
- Risk level

**Recommendations:**
- Create separate branch
- Split into smaller PRs
- Notify team
- Run full test suite

### 10. Live Code Lens
**Shows inline:**
- Function complexity scores
- Nested loop warnings
- Export usage count
- Security risks
- TODO/FIXME tracking

**Triggers:**
- Opens automatically on TypeScript/JavaScript/C# files
- Click to see details
- Refresh with toggle command

### 11. GitHub Integration
**Setup:**
1. Run: **PR Impact: Setup GitHub Integration**
2. Enter GitHub Personal Access Token
3. Token stored securely in VS Code settings

**Usage:**
1. Make changes and analyze
2. Run: **PR Impact: Post to GitHub PR**
3. Automatically finds open PR
4. Posts formatted comment with:
   - Risk level with emoji
   - Changed files count
   - Affected files table
   - Recommendations

### 12. .NET C# Support
**Analyzes:**
- Namespaces
- Using directives
- Classes & interfaces
- Methods & properties
- Cross-file dependencies

**Excluded:**
- bin/ folders
- obj/ folders
- packages/ folders

---

## ⚙️ Configuration

### VS Code Settings

```json
{
  // Risk thresholds
  "prImpact.riskThresholds": {
    "low": 5,
    "medium": 15
  },
  
  // Auto-analyze on save
  "prImpact.autoAnalyzeOnSave": true,
  
  // Show notifications
  "prImpact.showNotifications": true,
  
  // GitHub token (set via command)
  "prImpact.githubToken": "",
  
  // Exclude patterns
  "prImpact.excludePatterns": [
    "**/node_modules/**",
    "**/bin/**",
    "**/obj/**",
    "**/dist/**",
    "**/build/**"
  ]
}
```

### Customization

**Change Risk Thresholds:**
```json
"prImpact.riskThresholds": {
  "low": 3,      // 1-3 files = low risk
  "medium": 10   // 4-10 files = medium, 11+ = high
}
```

**Disable Auto-Analysis:**
```json
"prImpact.autoAnalyzeOnSave": false
```

---

## 💡 Best Practices

### Daily Workflow
1. **Morning:** Run Metrics Dashboard to check code health
2. **Before Coding:** Use Impact Predictor on file you'll modify
3. **While Coding:** Watch Live Code Lens for complexity warnings
4. **After Coding:** Run Analyze Git Changes
5. **Before Commit:** Run Security Scan and Performance Check
6. **Before PR:** Post analysis to GitHub PR

### Team Usage
- **Weekly:** Review File Hotspots together
- **Monthly:** Analyze Historical Patterns for trends
- **Quarterly:** Check Metrics Dashboard for long-term health
- **Set Goals:** Target code health score, reduce technical debt

### Integration Tips
1. **Pre-commit Hook:** Add analysis to git pre-commit
2. **CI/CD:** Run security scan in pipeline
3. **PR Template:** Include impact analysis section
4. **Code Review:** Check dependency graph before approval

---

## 🐛 Troubleshooting

### "No changed files found"
**Cause:** Git not detecting changes
**Solutions:**
1. Make sure files are saved
2. Check if workspace has Git initialized
3. Verify files aren't in .gitignore
4. Extension uses VS Code Git API - check Source Control panel

### Security Scan stuck on "Loading"
**Cause:** Large workspace or slow file system
**Solution:**
1. Wait 10-15 seconds (timeout triggers)
2. Check extension output for errors
3. Try scanning current file only

### Dependency Graph shows wrong files
**Cause:** Analysis cached or stale
**Solution:**
1. Run "Analyze Git Changes" again
2. Reload VS Code window
3. Clear analysis with Refresh command

### CodeLens not appearing
**Cause:** Not activated for file type
**Solution:**
1. Check file extension (.ts, .js, .jsx, .tsx, .cs, .py)
2. Run "Toggle Live Code Lens" to refresh
3. Reload VS Code window

### GitHub Integration fails
**Cause:** Invalid token or no open PR
**Solutions:**
1. Verify GitHub token has `repo` scope
2. Check if there's an open PR on current branch
3. Run Setup GitHub Integration again

---

## 🚀 Future Roadmap

### Phase 1: Enhanced AI Integration (Q2 2026)
- **Smart Code Suggestions**: Context-aware refactoring tips
- **Automatic Test Generation**: Generate tests for changed code
- **Breaking Change Detection**: Identify API breaking changes
- **Semantic Bug Detection**: AI-powered bug prediction

### Phase 2: Advanced Collaboration (Q3 2026)
- **Real-Time Collaboration**: See what teammates are editing
- **Conflict Prevention**: Warn before edit collisions
- **Code Review Automation**: Auto-assign reviewers based on expertise
- **Team Dashboard Web App**: Centralized metrics for entire team

### Phase 3: Enterprise Features (Q4 2026)
- **Multi-Repository Support**: Track dependencies across microservices
- **Custom Rule Engine**: Define team-specific analysis rules
- **Compliance Reporting**: Generate audit reports
- **Integration Hub**: Jira, Slack, Teams notifications

### Phase 4: Advanced Analytics (2027)
- **Machine Learning Predictions**: Predict bug likelihood
- **Code Smell Detection**: Advanced anti-pattern detection
- **Performance Profiling**: Actual runtime metrics
- **Architecture Visualization**: System-wide dependency maps

---

## 📊 Metrics Explained

### Code Health Score
**Formula:**
```
Health = (Test Coverage × 0.4) + 
         (Documentation × 0.2) + 
         (Maintainability × 0.4)
```

**Interpretation:**
- 80-100: Excellent
- 60-79: Good
- 40-59: Needs Improvement
- 0-39: Critical

### Technical Debt
**Calculation:**
- TODO: 2 hours each
- FIXME: 4 hours each
- HACK: 8 hours each
- High Complexity: 0.5h per point over 50
- Missing Tests: 8 hours per file

### Risk Levels
- **Low**: 1-5 affected files
- **Medium**: 6-15 affected files
- **High**: 15+ affected files

### Hotspot Score
```
Score = (Commits × 10) + (Contributors × 5)
```

---

## 🤝 Contributing

We welcome contributions! Areas where you can help:

1. **New Language Support**: Add analyzers for Go, Rust, etc.
2. **More Security Patterns**: Expand vulnerability detection
3. **Performance Optimizations**: Speed up large workspace analysis
4. **UI/UX Improvements**: Better visualizations
5. **Documentation**: More examples and use cases

---

## 📄 License

MIT License - See LICENSE file for details

---

## 🙏 Acknowledgments

Built with:
- **D3.js**: Interactive visualizations
- **Three.js**: 3D dependency graph
- **Chart.js**: Metrics charts
- **simple-git**: Git integration
- **VS Code Extension API**: Core functionality

---

## 📞 Support

- **Issues**: GitHub Issues
- **Email**: support@example.com
- **Discussions**: GitHub Discussions

---

## 📚 Additional Resources

- [VS Code Extension API](https://code.visualstudio.com/api)
- [Git Workflow Best Practices](https://example.com/git-workflow)
- [Code Review Checklist](https://example.com/review-checklist)

---

**Made with ❤️ for developers who care about code quality**

Version: 1.0.0 | Last Updated: January 2026
