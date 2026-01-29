import * as vscode from 'vscode';

export interface DuplicationResult {
    duplications: Array<{
        file1: string;
        file2: string;
        startLine1: number;
        startLine2: number;
        lineCount: number;
        similarity: number;
        code: string;
        suggestion: string;
    }>;
    totalDuplicatedLines: number;
    potentialSavings: number;
}

export class DuplicationPanel {
    public static currentPanel: DuplicationPanel | undefined;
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
                            vscode.window.showTextDocument(doc, vscode.ViewColumn.Two).then(editor => {
                                const line = message.line - 1;
                                const range = new vscode.Range(line, 0, line + message.lineCount, 0);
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

    public static createOrShow(extensionUri: vscode.Uri, data?: DuplicationResult) {
        if (DuplicationPanel.currentPanel) {
            DuplicationPanel.currentPanel._panel.reveal(vscode.ViewColumn.One);
            if (data) {
                DuplicationPanel.currentPanel.updateData(data);
            }
            return;
        }

        const panel = vscode.window.createWebviewPanel(
            'duplicationPanel',
            'Code Duplication Analysis',
            vscode.ViewColumn.One,
            { enableScripts: true, retainContextWhenHidden: true }
        );

        DuplicationPanel.currentPanel = new DuplicationPanel(panel, extensionUri);
        DuplicationPanel.currentPanel._panel.webview.html = DuplicationPanel.currentPanel._getHtmlContent();
        
        if (data) {
            setTimeout(() => {
                DuplicationPanel.currentPanel!.updateData(data);
            }, 100);
        }
    }

    public updateData(data: DuplicationResult) {
        this._panel.webview.postMessage({ type: 'updateData', data });
    }

    public dispose() {
        DuplicationPanel.currentPanel = undefined;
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
    <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: var(--vscode-editor-background);
            color: var(--vscode-editor-foreground);
            padding: 20px;
        }
        
        .header {
            background: var(--vscode-editorWidget-background);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 8px;
            padding: 24px;
            margin-bottom: 20px;
        }
        
        .header h1 {
            font-size: 24px;
            margin-bottom: 16px;
        }
        
        .stats {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 16px;
        }
        
        .stat-box {
            background: var(--vscode-editor-background);
            padding: 16px;
            border-radius: 6px;
            text-align: center;
        }
        
        .stat-value {
            font-size: 32px;
            font-weight: 700;
            color: var(--vscode-textLink-foreground);
        }
        
        .stat-label {
            font-size: 12px;
            color: var(--vscode-descriptionForeground);
            margin-top: 4px;
        }
        
        .duplication-card {
            background: var(--vscode-editorWidget-background);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 8px;
            padding: 20px;
            margin-bottom: 16px;
            cursor: pointer;
            transition: transform 0.2s, box-shadow 0.2s;
        }
        
        .duplication-card:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        }
        
        .card-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 12px;
        }
        
        .similarity-badge {
            padding: 4px 12px;
            border-radius: 12px;
            font-size: 12px;
            font-weight: 600;
        }
        
        .similarity-high { background: #ef4444; color: white; }
        .similarity-medium { background: #f59e0b; color: white; }
        .similarity-low { background: #10b981; color: white; }
        
        .file-info {
            display: flex;
            gap: 16px;
            margin-bottom: 12px;
        }
        
        .file-location {
            flex: 1;
            font-family: 'Courier New', monospace;
            font-size: 13px;
            color: var(--vscode-textLink-foreground);
        }
        
        .code-preview {
            background: var(--vscode-editor-background);
            padding: 12px;
            border-radius: 4px;
            font-family: 'Courier New', monospace;
            font-size: 12px;
            overflow-x: auto;
            margin: 12px 0;
            white-space: pre;
        }
        
        .suggestion {
            background: rgba(59, 130, 246, 0.1);
            border-left: 3px solid #3b82f6;
            padding: 12px;
            border-radius: 4px;
            font-size: 13px;
            margin-top: 12px;
        }
        
        .empty-state {
            text-align: center;
            padding: 60px 20px;
            color: var(--vscode-descriptionForeground);
        }
        
        .empty-icon {
            font-size: 48px;
            margin-bottom: 16px;
        }
        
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
    <div id="loading">
        <div class="spinner"></div>
        <p>Detecting code duplications...</p>
    </div>
    
    <div id="content" style="display: none;">
        <div class="header">
            <h1>🔍 Code Duplication Analysis</h1>
            <div class="stats">
                <div class="stat-box">
                    <div class="stat-value" id="dupCount">0</div>
                    <div class="stat-label">Duplications Found</div>
                </div>
                <div class="stat-box">
                    <div class="stat-value" id="totalLines">0</div>
                    <div class="stat-label">Duplicated Lines</div>
                </div>
                <div class="stat-box">
                    <div class="stat-value" id="savings">0</div>
                    <div class="stat-label">Potential Savings</div>
                </div>
            </div>
        </div>
        
        <div id="duplications"></div>
    </div>

    <script>
        const vscode = acquireVsCodeApi();
        
        window.addEventListener('message', event => {
            const message = event.data;
            if (message.type === 'updateData') {
                renderDuplications(message.data);
            }
        });
        
        function renderDuplications(data) {
            document.getElementById('loading').style.display = 'none';
            document.getElementById('content').style.display = 'block';
            
            document.getElementById('dupCount').textContent = data.duplications.length;
            document.getElementById('totalLines').textContent = data.totalDuplicatedLines;
            document.getElementById('savings').textContent = data.potentialSavings;
            
            const container = document.getElementById('duplications');
            container.innerHTML = '';
            
            if (data.duplications.length === 0) {
                container.innerHTML = \`
                    <div class="empty-state">
                        <div class="empty-icon">✓</div>
                        <h2>No Duplications Found!</h2>
                        <p>Your code is clean and DRY (Don't Repeat Yourself)</p>
                    </div>
                \`;
                return;
            }
            
            data.duplications.forEach((dup, index) => {
                const similarity = Math.round(dup.similarity * 100);
                const badgeClass = similarity >= 90 ? 'similarity-high' :
                                  similarity >= 75 ? 'similarity-medium' : 'similarity-low';
                
                const card = document.createElement('div');
                card.className = 'duplication-card';
                card.innerHTML = \`
                    <div class="card-header">
                        <h3>Duplication #\${index + 1}</h3>
                        <span class="similarity-badge \${badgeClass}">\${similarity}% Similar</span>
                    </div>
                    <div class="file-info">
                        <div class="file-location">
                            📁 \${dup.file1}:\${dup.startLine1}
                        </div>
                        <div class="file-location">
                            📁 \${dup.file2}:\${dup.startLine2}
                        </div>
                    </div>
                    <div class="code-preview">\${escapeHtml(dup.code.substring(0, 200))}...</div>
                    <div class="suggestion">💡 \${dup.suggestion}</div>
                \`;
                
                card.onclick = () => {
                    vscode.postMessage({
                        type: 'openFile',
                        file: dup.file1,
                        line: dup.startLine1,
                        lineCount: dup.lineCount
                    });
                };
                
                container.appendChild(card);
            });
        }
        
        function escapeHtml(text) {
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        }
    </script>
</body>
</html>`;
    }
}
