import * as vscode from 'vscode';
import { DashboardMetrics } from '../analyzer/metricsDashboard';

export class DashboardPanel {
    public static currentPanel: DashboardPanel | undefined;
    private readonly _panel: vscode.WebviewPanel;
    private _disposables: vscode.Disposable[] = [];

    private constructor(panel: vscode.WebviewPanel, extensionUri: vscode.Uri) {
        this._panel = panel;
        this._panel.onDidDispose(() => this.dispose(), null, this._disposables);
        this._panel.webview.html = this._getHtmlContent();
    }

    public static createOrShow(extensionUri: vscode.Uri, data?: DashboardMetrics) {
        const column = vscode.ViewColumn.One;

        if (DashboardPanel.currentPanel) {
            DashboardPanel.currentPanel._panel.reveal(column);
            if (data) {
                DashboardPanel.currentPanel.updateData(data);
            }
            return;
        }

        const panel = vscode.window.createWebviewPanel(
            'metricsDashboard',
            'Metrics Dashboard',
            column,
            {
                enableScripts: true,
                localResourceRoots: [extensionUri],
                retainContextWhenHidden: true
            }
        );

        DashboardPanel.currentPanel = new DashboardPanel(panel, extensionUri);
        if (data) {
            DashboardPanel.currentPanel.updateData(data);
        }
    }

    public updateData(data: DashboardMetrics) {
        this._panel.webview.postMessage({
            type: 'updateDashboard',
            data: data
        });
    }

    public dispose() {
        DashboardPanel.currentPanel = undefined;
        this._panel.dispose();
        while (this._disposables.length) {
            const disposable = this._disposables.pop();
            if (disposable) {
                disposable.dispose();
            }
        }
    }

    private _getHtmlContent(): string {
        return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Metrics Dashboard</title>
    <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: var(--vscode-editor-background);
            color: var(--vscode-editor-foreground);
            padding: 20px;
        }

        .dashboard {
            max-width: 1400px;
            margin: 0 auto;
        }

        h1 {
            font-size: 28px;
            font-weight: 600;
            margin-bottom: 30px;
            color: var(--vscode-editor-foreground);
        }

        .metrics-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 20px;
            margin-bottom: 30px;
        }

        .metric-card {
            background: var(--vscode-editorWidget-background);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 12px;
            padding: 24px;
            transition: transform 0.2s, box-shadow 0.2s;
        }

        .metric-card:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }

        .metric-label {
            font-size: 14px;
            opacity: 0.7;
            margin-bottom: 8px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }

        .metric-value {
            font-size: 36px;
            font-weight: 700;
            margin-bottom: 4px;
        }

        .metric-value.excellent { color: #4ade80; }
        .metric-value.good { color: #60a5fa; }
        .metric-value.warning { color: #fb923c; }
        .metric-value.danger { color: #ef4444; }

        .metric-subtitle {
            font-size: 12px;
            opacity: 0.6;
        }

        .chart-container {
            background: var(--vscode-editorWidget-background);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 12px;
            padding: 24px;
            margin-bottom: 20px;
        }

        .chart-title {
            font-size: 18px;
            font-weight: 600;
            margin-bottom: 20px;
        }

        .chart-wrapper {
            position: relative;
            height: 300px;
        }

        .file-list {
            background: var(--vscode-editorWidget-background);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 12px;
            padding: 24px;
        }

        .file-item {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 12px;
            border-bottom: 1px solid var(--vscode-panel-border);
            transition: background 0.2s;
        }

        .file-item:hover {
            background: var(--vscode-list-hoverBackground);
        }

        .file-item:last-child {
            border-bottom: none;
        }

        .file-name {
            font-family: 'Courier New', monospace;
            font-size: 13px;
        }

        .file-health {
            display: flex;
            align-items: center;
            gap: 12px;
        }

        .health-bar {
            width: 100px;
            height: 8px;
            background: var(--vscode-input-background);
            border-radius: 4px;
            overflow: hidden;
        }

        .health-fill {
            height: 100%;
            transition: width 0.3s;
        }

        .health-score {
            font-weight: 600;
            min-width: 35px;
            text-align: right;
        }

        .debt-category {
            display: flex;
            justify-content: space-between;
            padding: 8px 0;
            font-size: 14px;
        }

        .debt-value {
            font-weight: 600;
            color: var(--vscode-textLink-foreground);
        }

        #loading {
            text-align: center;
            padding: 60px 20px;
            opacity: 0.6;
        }

        .spinner {
            border: 3px solid var(--vscode-panel-border);
            border-top: 3px solid var(--vscode-textLink-foreground);
            border-radius: 50%;
            width: 40px;
            height: 40px;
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
    <div class="dashboard">
        <h1>Code Health & Metrics Dashboard</h1>
        
        <div id="loading">
            <div class="spinner"></div>
            <p>Analyzing codebase metrics...</p>
        </div>

        <div id="content" style="display: none;">
            <div class="metrics-grid" id="metricsGrid"></div>
            
            <div class="chart-container">
                <div class="chart-title">Risk Trends (Last 7 Days)</div>
                <div class="chart-wrapper">
                    <canvas id="riskChart"></canvas>
                </div>
            </div>

            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px;">
                <div class="chart-container">
                    <div class="chart-title">Technical Debt by Category</div>
                    <div class="chart-wrapper">
                        <canvas id="debtChart"></canvas>
                    </div>
                </div>

                <div class="chart-container">
                    <div class="chart-title">Code Health Breakdown</div>
                    <div class="chart-wrapper">
                        <canvas id="healthChart"></canvas>
                    </div>
                </div>
            </div>

            <div class="file-list">
                <div class="chart-title">Files Needing Attention</div>
                <div id="fileList"></div>
            </div>
        </div>
    </div>

    <script>
        const vscode = acquireVsCodeApi();
        let charts = {};

        window.addEventListener('message', event => {
            const message = event.data;
            if (message.type === 'updateDashboard') {
                renderDashboard(message.data);
            }
        });

        function renderDashboard(data) {
            document.getElementById('loading').style.display = 'none';
            document.getElementById('content').style.display = 'block';

            renderMetricCards(data.codeHealth, data.technicalDebt, data.teamMetrics);
            renderRiskTrends(data.riskTrends);
            renderDebtChart(data.technicalDebt);
            renderHealthChart(data.codeHealth);
            renderFileList(data.fileMetrics);
        }

        function renderMetricCards(health, debt, team) {
            const grid = document.getElementById('metricsGrid');
            grid.innerHTML = '';

            const metrics = [
                {
                    label: 'Overall Health',
                    value: health.overallScore + '%',
                    subtitle: 'Code quality score',
                    class: getHealthClass(health.overallScore)
                },
                {
                    label: 'Test Coverage',
                    value: health.testCoverage + '%',
                    subtitle: 'Files with tests',
                    class: getHealthClass(health.testCoverage)
                },
                {
                    label: 'Technical Debt',
                    value: debt.totalDebtHours + 'h',
                    subtitle: 'Estimated hours',
                    class: debt.totalDebtHours > 100 ? 'danger' : debt.totalDebtHours > 50 ? 'warning' : 'good'
                },
                {
                    label: 'Active Contributors',
                    value: team.activeContributors,
                    subtitle: 'Last 30 days',
                    class: 'good'
                },
                {
                    label: 'Maintainability',
                    value: health.maintainability + '%',
                    subtitle: 'Ease of maintenance',
                    class: getHealthClass(health.maintainability)
                },
                {
                    label: 'Team Velocity',
                    value: team.velocity,
                    subtitle: 'Commits per week',
                    class: 'good'
                }
            ];

            metrics.forEach(metric => {
                const card = document.createElement('div');
                card.className = 'metric-card';
                card.innerHTML = \`
                    <div class="metric-label">\${metric.label}</div>
                    <div class="metric-value \${metric.class}">\${metric.value}</div>
                    <div class="metric-subtitle">\${metric.subtitle}</div>
                \`;
                grid.appendChild(card);
            });
        }

        function renderRiskTrends(trends) {
            const ctx = document.getElementById('riskChart');
            
            if (charts.risk) charts.risk.destroy();

            charts.risk = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: trends.map(t => new Date(t.date).toLocaleDateString()),
                    datasets: [
                        {
                            label: 'Low Risk',
                            data: trends.map(t => t.lowRisk),
                            borderColor: '#4ade80',
                            backgroundColor: 'rgba(74, 222, 128, 0.1)',
                            fill: true
                        },
                        {
                            label: 'Medium Risk',
                            data: trends.map(t => t.mediumRisk),
                            borderColor: '#fb923c',
                            backgroundColor: 'rgba(251, 146, 60, 0.1)',
                            fill: true
                        },
                        {
                            label: 'High Risk',
                            data: trends.map(t => t.highRisk),
                            borderColor: '#ef4444',
                            backgroundColor: 'rgba(239, 68, 68, 0.1)',
                            fill: true
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            labels: { color: 'var(--vscode-editor-foreground)' }
                        }
                    },
                    scales: {
                        y: { 
                            ticks: { color: 'var(--vscode-editor-foreground)' },
                            grid: { color: 'rgba(128, 128, 128, 0.1)' }
                        },
                        x: { 
                            ticks: { color: 'var(--vscode-editor-foreground)' },
                            grid: { color: 'rgba(128, 128, 128, 0.1)' }
                        }
                    }
                }
            });
        }

        function renderDebtChart(debt) {
            const ctx = document.getElementById('debtChart');
            
            if (charts.debt) charts.debt.destroy();

            const categories = Array.from(debt.debtByCategory.entries());
            
            charts.debt = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: categories.map(([k]) => k),
                    datasets: [{
                        data: categories.map(([, v]) => v),
                        backgroundColor: [
                            '#60a5fa',
                            '#fb923c',
                            '#ef4444',
                            '#a78bfa',
                            '#f472b6'
                        ]
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            labels: { color: 'var(--vscode-editor-foreground)' }
                        }
                    }
                }
            });
        }

        function renderHealthChart(health) {
            const ctx = document.getElementById('healthChart');
            
            if (charts.health) charts.health.destroy();

            charts.health = new Chart(ctx, {
                type: 'radar',
                data: {
                    labels: ['Test Coverage', 'Documentation', 'Maintainability', 'Low Complexity'],
                    datasets: [{
                        label: 'Current',
                        data: [
                            health.testCoverage,
                            health.documentation,
                            health.maintainability,
                            Math.max(0, 100 - health.codeComplexity)
                        ],
                        borderColor: '#60a5fa',
                        backgroundColor: 'rgba(96, 165, 250, 0.2)'
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        r: {
                            ticks: { color: 'var(--vscode-editor-foreground)' },
                            grid: { color: 'rgba(128, 128, 128, 0.2)' },
                            pointLabels: { color: 'var(--vscode-editor-foreground)' }
                        }
                    },
                    plugins: {
                        legend: {
                            labels: { color: 'var(--vscode-editor-foreground)' }
                        }
                    }
                }
            });
        }

        function renderFileList(files) {
            const list = document.getElementById('fileList');
            list.innerHTML = '';

            files.slice(0, 10).forEach(file => {
                const item = document.createElement('div');
                item.className = 'file-item';
                
                const healthColor = file.healthScore > 70 ? '#4ade80' :
                                   file.healthScore > 40 ? '#fb923c' : '#ef4444';
                
                item.innerHTML = \`
                    <div class="file-name">\${file.file}</div>
                    <div class="file-health">
                        <div class="health-bar">
                            <div class="health-fill" style="width: \${file.healthScore}%; background: \${healthColor};"></div>
                        </div>
                        <span class="health-score" style="color: \${healthColor};">\${file.healthScore}</span>
                    </div>
                \`;
                
                list.appendChild(item);
            });
        }

        function getHealthClass(score) {
            if (score >= 80) return 'excellent';
            if (score >= 60) return 'good';
            if (score >= 40) return 'warning';
            return 'danger';
        }
    </script>
</body>
</html>`;
    }
}
