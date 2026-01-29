import * as vscode from 'vscode';
import { PerformanceAnalysis } from '../analyzer/performanceAnalyzer';

export class PerformancePanel {
    public static currentPanel: PerformancePanel | undefined;
    private readonly _panel: vscode.WebviewPanel;
    private _disposables: vscode.Disposable[] = [];

    private constructor(panel: vscode.WebviewPanel, extensionUri: vscode.Uri) {
        this._panel = panel;
        this._panel.onDidDispose(() => this.dispose(), null, this._disposables);
        this._panel.webview.html = this._getHtmlContent();
    }

    public static createOrShow(extensionUri: vscode.Uri, data?: PerformanceAnalysis) {
        if (PerformancePanel.currentPanel) {
            PerformancePanel.currentPanel._panel.reveal(vscode.ViewColumn.Two);
            if (data) {
                PerformancePanel.currentPanel.updateData(data);
            }
            return;
        }

        const panel = vscode.window.createWebviewPanel(
            'performancePanel',
            'Performance Analysis',
            vscode.ViewColumn.Two,
            { enableScripts: true, retainContextWhenHidden: true }
        );

        PerformancePanel.currentPanel = new PerformancePanel(panel, extensionUri);
        if (data) {
            PerformancePanel.currentPanel.updateData(data);
        }
    }

    public updateData(data: PerformanceAnalysis) {
        this._panel.webview.postMessage({ type: 'updatePerformance', data });
    }

    public dispose() {
        PerformancePanel.currentPanel = undefined;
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
            padding: 30px;
        }
        .container { max-width: 1200px; margin: 0 auto; }
        .header {
            background: var(--vscode-editorWidget-background);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 12px;
            padding: 30px;
            margin-bottom: 25px;
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        .score-section { text-align: center; }
        .score-circle {
            width: 100px;
            height: 100px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 32px;
            font-weight: 700;
            margin: 0 auto 10px;
            border: 4px solid;
        }
        .score-excellent { border-color: #10b981; color: #10b981; background: rgba(16, 185, 129, 0.1); }
        .score-good { border-color: #3b82f6; color: #3b82f6; background: rgba(59, 130, 246, 0.1); }
        .score-warning { border-color: #f59e0b; color: #f59e0b; background: rgba(245, 158, 11, 0.1); }
        .score-danger { border-color: #ef4444; color: #ef4444; background: rgba(239, 68, 68, 0.1); }
        .score-label { font-size: 14px; color: #999; }
        .stats {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 20px;
        }
        .stat-item {
            text-align: center;
            padding: 15px;
            background: var(--vscode-editor-background);
            border-radius: 8px;
        }
        .stat-value { font-size: 36px; font-weight: 700; margin-bottom: 5px; }
        .stat-label { font-size: 13px; color: #999; text-transform: uppercase; }
        .section {
            background: var(--vscode-editorWidget-background);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 12px;
            padding: 25px;
            margin-bottom: 20px;
        }
        .section-title {
            font-size: 18px;
            font-weight: 600;
            margin-bottom: 20px;
            padding-bottom: 10px;
            border-bottom: 2px solid var(--vscode-panel-border);
        }
        .item {
            padding: 15px;
            margin-bottom: 12px;
            border-radius: 8px;
            border-left: 4px solid;
            background: var(--vscode-editor-background);
            transition: all 0.2s;
        }
        .item:hover { transform: translateX(5px); }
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
        .severity-badge {
            padding: 3px 10px;
            border-radius: 12px;
            font-size: 11px;
            font-weight: 600;
            text-transform: uppercase;
        }
        .badge-critical { background: #ef4444; color: white; }
        .badge-high { background: #f59e0b; color: white; }
        .badge-medium { background: #3b82f6; color: white; }
        .badge-low { background: #10b981; color: white; }
        .item-desc { font-size: 13px; color: #999; margin-bottom: 8px; }
        .rec-item {
            padding: 12px;
            background: rgba(59, 130, 246, 0.1);
            border-radius: 6px;
            margin-bottom: 10px;
            font-size: 14px;
        }
        .empty-state { text-align: center; padding: 40px; color: #999; }
        #loading { text-align: center; padding: 60px; color: #999; }
        .spinner {
            border: 3px solid var(--vscode-panel-border);
            border-top: 3px solid var(--vscode-textLink-foreground);
            border-radius: 50%;
            width: 40px;
            height: 40px;
            animation: spin 1s linear infinite;
            margin: 0 auto 20px;
        }
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
    </style>
</head>
<body>
    <div class="container">
        <div id="loading">
            <div class="spinner"></div>
            <p>Analyzing performance...</p>
        </div>
        <div id="content" style="display: none;">
            <div class="header">
                <div class="score-section">
                    <div class="score-circle" id="scoreCircle">0</div>
                    <div class="score-label">PERFORMANCE SCORE</div>
                </div>
                <div class="stats">
                    <div class="stat-item">
                        <div class="stat-value" id="bundleSize">0 KB</div>
                        <div class="stat-label">Bundle Impact</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-value" id="issueCount">0</div>
                        <div class="stat-label">Issues</div>
                    </div>
                    <div class="stat-item">
                        <div class="stat-value" id="criticalCount">0</div>
                        <div class="stat-label">Critical</div>
                    </div>
                </div>
            </div>
            <div class="section">
                <div class="section-title">⚡ Performance Issues</div>
                <div id="issueList"></div>
            </div>
            <div class="section">
                <div class="section-title">💡 Recommendations</div>
                <div id="recList"></div>
            </div>
        </div>
    </div>
    <script>
        const vscode = acquireVsCodeApi();
        window.addEventListener('message', event => {
            if (event.data.type === 'updatePerformance') {
                renderPerformance(event.data.data);
            }
        });
        function renderPerformance(data) {
            document.getElementById('loading').style.display = 'none';
            document.getElementById('content').style.display = 'block';
            const circle = document.getElementById('scoreCircle');
            circle.textContent = data.overallScore;
            const scoreClass = data.overallScore >= 80 ? 'score-excellent' :
                              data.overallScore >= 60 ? 'score-good' :
                              data.overallScore >= 40 ? 'score-warning' : 'score-danger';
            circle.className = 'score-circle ' + scoreClass;
            document.getElementById('bundleSize').textContent = Math.round(data.bundleSizeEstimate / 1000) + ' KB';
            document.getElementById('issueCount').textContent = data.impacts.length;
            const critical = data.impacts.filter(i => i.severity === 'critical').length;
            document.getElementById('criticalCount').textContent = critical;
            const issueList = document.getElementById('issueList');
            issueList.innerHTML = '';
            if (data.impacts.length === 0) {
                issueList.innerHTML = '<div class="empty-state">✓ No performance issues detected</div>';
            } else {
                data.impacts.forEach(issue => {
                    const div = document.createElement('div');
                    div.className = 'item item-' + issue.severity;
                    div.innerHTML = '<div class="item-header"><div class="item-type">' + issue.type + '</div><span class="severity-badge badge-' + issue.severity + '">' + issue.severity + '</span></div><div class="item-desc">' + issue.description + '</div><div class="item-desc" style="font-style: italic; margin-top: 8px;">💡 ' + issue.estimatedImpact + '</div>';
                    issueList.appendChild(div);
                });
            }
            const recList = document.getElementById('recList');
            recList.innerHTML = '';
            data.recommendations.forEach(rec => {
                const div = document.createElement('div');
                div.className = 'rec-item';
                div.textContent = rec;
                recList.appendChild(div);
            });
        }
    </script>
</body>
</html>`;
    }
}
