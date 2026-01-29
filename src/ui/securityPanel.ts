import * as vscode from 'vscode';
import { SecurityScan } from '../analyzer/securityScanner';

export class SecurityPanel {
    public static currentPanel: SecurityPanel | undefined;
    private readonly _panel: vscode.WebviewPanel;
    private _disposables: vscode.Disposable[] = [];

    private constructor(panel: vscode.WebviewPanel, extensionUri: vscode.Uri) {
        this._panel = panel;
        this._panel.onDidDispose(() => this.dispose(), null, this._disposables);
        
        this._panel.webview.onDidReceiveMessage(
            message => {
                if (message.type === 'openFile') {
                    const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
                    if (workspaceRoot) {
                        const path = require('path');
                        const filePath = path.join(workspaceRoot, message.file);
                        vscode.workspace.openTextDocument(filePath).then(doc => {
                            vscode.window.showTextDocument(doc).then(editor => {
                                const line = message.line - 1;
                                const range = new vscode.Range(line, 0, line, 0);
                                editor.selection = new vscode.Selection(range.start, range.end);
                                editor.revealRange(range, vscode.TextEditorRevealType.InCenter);
                            });
                        });
                    }
                }
            },
            null,
            this._disposables
        );
    }

    public static createOrShow(extensionUri: vscode.Uri, data?: SecurityScan) {
        const column = vscode.ViewColumn.Two;

        if (SecurityPanel.currentPanel) {
            SecurityPanel.currentPanel._panel.reveal(column);
            if (data) {
                SecurityPanel.currentPanel.updateData(data);
            }
            return;
        }

        const panel = vscode.window.createWebviewPanel(
            'securityPanel',
            'Security Scan Results',
            column,
            { enableScripts: true, retainContextWhenHidden: true }
        );

        SecurityPanel.currentPanel = new SecurityPanel(panel, extensionUri);
        
        // Set HTML IMMEDIATELY
        SecurityPanel.currentPanel._panel.webview.html = SecurityPanel.currentPanel._getHtmlContent();
        
        if (data) {
            // Send data after a tiny delay to ensure HTML is loaded
            setTimeout(() => {
                SecurityPanel.currentPanel!.updateData(data);
            }, 100);
        }
    }

    public updateData(data: SecurityScan) {
        this._panel.webview.postMessage({ type: 'updateSecurity', data });
    }

    public dispose() {
        SecurityPanel.currentPanel = undefined;
        this._panel.dispose();
        while (this._disposables.length) {
            const disposable = this._disposables.pop();
            if (disposable) disposable.dispose();
        }
    }

    private _getHtmlContent(): string {
        return `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: var(--vscode-editor-background);
            color: var(--vscode-editor-foreground);
            padding: 20px;
        }
        .container { max-width: 1400px; margin: 0 auto; }
        
        .header {
            background: var(--vscode-editorWidget-background);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 8px;
            padding: 24px;
            margin-bottom: 20px;
        }
        
        .score-section {
            display: flex;
            align-items: center;
            gap: 30px;
            margin-bottom: 20px;
        }
        
        .score-badge {
            width: 120px;
            height: 120px;
            border-radius: 60px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 48px;
            font-weight: 700;
            border: 5px solid;
        }
        
        .score-excellent { border-color: #10b981; color: #10b981; background: rgba(16, 185, 129, 0.1); }
        .score-good { border-color: #3b82f6; color: #3b82f6; background: rgba(59, 130, 246, 0.1); }
        .score-warning { border-color: #f59e0b; color: #f59e0b; background: rgba(245, 158, 11, 0.1); }
        .score-danger { border-color: #ef4444; color: #ef4444; background: rgba(239, 68, 68, 0.1); }
        
        .score-details { flex: 1; }
        .score-title { font-size: 24px; font-weight: 600; margin-bottom: 8px; }
        .score-subtitle { font-size: 14px; color: var(--vscode-descriptionForeground); }
        
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 15px;
        }
        
        .stat-card {
            background: var(--vscode-editor-background);
            padding: 16px;
            border-radius: 6px;
            text-align: center;
        }
        
        .stat-value {
            font-size: 32px;
            font-weight: 700;
            margin-bottom: 4px;
        }
        
        .stat-label {
            font-size: 12px;
            color: var(--vscode-descriptionForeground);
            text-transform: uppercase;
        }
        
        .section {
            background: var(--vscode-editorWidget-background);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 8px;
            padding: 20px;
            margin-bottom: 20px;
        }
        
        .section-title {
            font-size: 18px;
            font-weight: 600;
            margin-bottom: 16px;
            padding-bottom: 12px;
            border-bottom: 2px solid var(--vscode-panel-border);
        }
        
        .item {
            padding: 16px;
            margin-bottom: 12px;
            border-radius: 6px;
            border-left: 4px solid;
            background: var(--vscode-editor-background);
            cursor: pointer;
            transition: transform 0.2s;
        }
        
        .item:hover { transform: translateX(4px); }
        
        .item-critical { border-color: #ef4444; }
        .item-high { border-color: #f59e0b; }
        .item-medium { border-color: #3b82f6; }
        .item-low { border-color: #10b981; }
        
        .item-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 8px;
        }
        
        .item-type { font-size: 15px; font-weight: 600; }
        
        .badge {
            padding: 4px 10px;
            border-radius: 12px;
            font-size: 11px;
            font-weight: 600;
            text-transform: uppercase;
        }
        
        .badge-critical { background: #ef4444; color: white; }
        .badge-high { background: #f59e0b; color: white; }
        .badge-medium { background: #3b82f6; color: white; }
        .badge-low { background: #10b981; color: white; }
        
        .item-desc {
            font-size: 13px;
            color: var(--vscode-descriptionForeground);
            margin-bottom: 8px;
        }
        
        .item-file {
            font-family: 'Courier New', monospace;
            font-size: 12px;
            color: var(--vscode-textLink-foreground);
            text-decoration: underline;
            cursor: pointer;
        }
        
        .item-rec {
            margin-top: 10px;
            padding: 10px;
            background: rgba(59, 130, 246, 0.1);
            border-radius: 4px;
            font-size: 13px;
        }
        
        .empty-state {
            text-align: center;
            padding: 40px;
            color: var(--vscode-descriptionForeground);
        }
        
        .empty-icon { font-size: 48px; margin-bottom: 10px; }
        
        #loading {
            text-align: center;
            padding: 60px;
        }
        
        .spinner {
            width: 50px;
            height: 50px;
            border: 4px solid var(--vscode-panel-border);
            border-top: 4px solid var(--vscode-textLink-foreground);
            border-radius: 50%;
            animation: spin 1s linear infinite;
            margin: 0 auto 20px;
        }
        
        @keyframes spin {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
        }
    </style>
</head>
<body>
    <div class="container">
        <div id="loading">
            <div class="spinner"></div>
            <p>Scanning for vulnerabilities...</p>
        </div>
        
        <div id="content" style="display: none;">
            <div class="header">
                <div class="score-section">
                    <div class="score-badge" id="scoreBadge">0</div>
                    <div class="score-details">
                        <div class="score-title" id="scoreTitle">Security Score</div>
                        <div class="score-subtitle" id="scoreSubtitle">Overall Risk: LOW</div>
                    </div>
                </div>
                
                <div class="stats-grid">
                    <div class="stat-card">
                        <div class="stat-value" id="vulnCount">0</div>
                        <div class="stat-label">Vulnerabilities</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value" id="secretCount">0</div>
                        <div class="stat-label">Secrets</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value" id="criticalCount">0</div>
                        <div class="stat-label">Critical</div>
                    </div>
                    <div class="stat-card">
                        <div class="stat-value" id="fileCount">0</div>
                        <div class="stat-label">Files Scanned</div>
                    </div>
                </div>
            </div>
            
            <div class="section">
                <div class="section-title">🔒 Vulnerabilities</div>
                <div id="vulnList"></div>
            </div>
            
            <div class="section">
                <div class="section-title">🔑 Detected Secrets</div>
                <div id="secretList"></div>
            </div>
        </div>
    </div>

    <script>
        const vscode = acquireVsCodeApi();
        
        window.addEventListener('message', event => {
            const msg = event.data;
            if (msg.type === 'updateSecurity') {
                renderSecurity(msg.data);
            }
        });
        
        function renderSecurity(data) {
            console.log('Rendering security data:', data);
            
            // Hide loading
            document.getElementById('loading').style.display = 'none';
            document.getElementById('content').style.display = 'block';
            
            // Score badge
            const badge = document.getElementById('scoreBadge');
            badge.textContent = data.score;
            
            const scoreClass = data.score >= 80 ? 'score-excellent' :
                              data.score >= 60 ? 'score-good' :
                              data.score >= 40 ? 'score-warning' : 'score-danger';
            badge.className = 'score-badge ' + scoreClass;
            
            // Title
            document.getElementById('scoreTitle').textContent = 'Security Score: ' + data.score + '/100';
            document.getElementById('scoreSubtitle').textContent = 'Overall Risk: ' + data.overallRisk.toUpperCase();
            
            // Stats
            document.getElementById('vulnCount').textContent = data.vulnerabilities.length;
            document.getElementById('secretCount').textContent = data.secrets.length;
            
            const critical = data.vulnerabilities.filter(v => v.severity === 'critical').length;
            document.getElementById('criticalCount').textContent = critical;
            document.getElementById('fileCount').textContent = data.scannedFiles || 0;
            
            // Vulnerabilities
            const vulnList = document.getElementById('vulnList');
            vulnList.innerHTML = '';
            
            if (data.vulnerabilities.length === 0) {
                vulnList.innerHTML = '<div class="empty-state"><div class="empty-icon">✓</div><p>No vulnerabilities detected</p></div>';
            } else {
                data.vulnerabilities.forEach(vuln => {
                    const div = document.createElement('div');
                    div.className = 'item item-' + vuln.severity;
                    div.innerHTML = 
                        '<div class="item-header">' +
                        '<div class="item-type">' + vuln.type + '</div>' +
                        '<span class="badge badge-' + vuln.severity + '">' + vuln.severity + '</span>' +
                        '</div>' +
                        '<div class="item-desc">' + vuln.description + '</div>' +
                        '<div class="item-file" onclick="openFile(\'' + vuln.file + '\', ' + vuln.line + ')">' +
                        vuln.file + ':' + vuln.line + '</div>' +
                        '<div class="item-rec">💡 ' + vuln.recommendation + '</div>';
                    vulnList.appendChild(div);
                });
            }
            
            // Secrets
            const secretList = document.getElementById('secretList');
            secretList.innerHTML = '';
            
            if (data.secrets.length === 0) {
                secretList.innerHTML = '<div class="empty-state"><div class="empty-icon">✓</div><p>No secrets detected</p></div>';
            } else {
                data.secrets.forEach(secret => {
                    const div = document.createElement('div');
                    div.className = 'item item-critical';
                    div.innerHTML =
                        '<div class="item-header">' +
                        '<div class="item-type">' + secret.type + '</div>' +
                        '<span class="badge badge-critical">CRITICAL</span>' +
                        '</div>' +
                        '<div class="item-file" onclick="openFile(\'' + secret.file + '\', ' + secret.line + ')">' +
                        secret.file + ':' + secret.line + '</div>' +
                        '<div class="item-rec">🔐 ' + secret.preview + '</div>';
                    secretList.appendChild(div);
                });
            }
        }
        
        function openFile(fileName, line) {
            vscode.postMessage({ type: 'openFile', file: fileName, line: line });
        }
        
        // Auto-hide loading after 5 seconds if no data received
        setTimeout(() => {
            const loading = document.getElementById('loading');
            if (loading.style.display !== 'none') {
                loading.innerHTML = '<p>⚠️ No data received. Please try running the scan again.</p>';
            }
        }, 5000);
    </script>
</body>
</html>`;
    }
}
