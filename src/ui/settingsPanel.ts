import * as vscode from 'vscode';

export class SettingsPanel {
    public static currentPanel: SettingsPanel | undefined;
    private readonly _panel: vscode.WebviewPanel;
    private _disposables: vscode.Disposable[] = [];

    private constructor(panel: vscode.WebviewPanel, extensionUri: vscode.Uri) {
        this._panel = panel;
        this._panel.onDidDispose(() => this.dispose(), null, this._disposables);
        
        this._panel.webview.onDidReceiveMessage(
            message => {
                if (message.type === 'saveSettings') {
                    this.saveSettings(message.settings);
                } else if (message.type === 'getSettings') {
                    this.sendCurrentSettings();
                }
            },
            null,
            this._disposables
        );
    }

    public static createOrShow(extensionUri: vscode.Uri) {
        if (SettingsPanel.currentPanel) {
            SettingsPanel.currentPanel._panel.reveal(vscode.ViewColumn.One);
            return;
        }

        const panel = vscode.window.createWebviewPanel(
            'settingsPanel',
            'PR Impact Settings',
            vscode.ViewColumn.One,
            { enableScripts: true, retainContextWhenHidden: true }
        );

        SettingsPanel.currentPanel = new SettingsPanel(panel, extensionUri);
        SettingsPanel.currentPanel._panel.webview.html = SettingsPanel.currentPanel._getHtmlContent();
        
        setTimeout(() => {
            SettingsPanel.currentPanel!.sendCurrentSettings();
        }, 100);
    }

    private sendCurrentSettings() {
        const config = vscode.workspace.getConfiguration('prImpact');
        
        const settings = {
            riskLow: config.get('riskThresholds.low', 5),
            riskMedium: config.get('riskThresholds.medium', 15),
            autoAnalyze: config.get('autoAnalyzeOnSave', true),
            showNotifications: config.get('showNotifications', true),
            githubToken: config.get('githubToken', ''),
            excludePatterns: config.get('excludePatterns', [
                '**/node_modules/**',
                '**/bin/**',
                '**/obj/**'
            ])
        };

        this._panel.webview.postMessage({ type: 'currentSettings', settings });
    }

    private async saveSettings(settings: any) {
        const config = vscode.workspace.getConfiguration('prImpact');
        
        try {
            await config.update('riskThresholds', {
                low: settings.riskLow,
                medium: settings.riskMedium
            }, vscode.ConfigurationTarget.Workspace);
            
            await config.update('autoAnalyzeOnSave', settings.autoAnalyze, vscode.ConfigurationTarget.Workspace);
            await config.update('showNotifications', settings.showNotifications, vscode.ConfigurationTarget.Workspace);
            await config.update('githubToken', settings.githubToken, vscode.ConfigurationTarget.Workspace);
            await config.update('excludePatterns', settings.excludePatterns, vscode.ConfigurationTarget.Workspace);

            vscode.window.showInformationMessage('✅ Settings saved successfully!', 'OK');
        } catch (error) {
            vscode.window.showErrorMessage(`❌ Failed to save settings: ${error}`);
        }
    }

    public dispose() {
        SettingsPanel.currentPanel = undefined;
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
        .container { max-width: 800px; margin: 0 auto; }
        
        .header {
            margin-bottom: 30px;
        }
        
        .header h1 {
            font-size: 28px;
            margin-bottom: 8px;
        }
        
        .header p {
            color: var(--vscode-descriptionForeground);
        }
        
        .section {
            background: var(--vscode-editorWidget-background);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 8px;
            padding: 24px;
            margin-bottom: 20px;
        }
        
        .section-title {
            font-size: 18px;
            font-weight: 600;
            margin-bottom: 16px;
        }
        
        .form-group {
            margin-bottom: 20px;
        }
        
        .form-label {
            display: block;
            font-size: 14px;
            font-weight: 500;
            margin-bottom: 8px;
        }
        
        .form-help {
            font-size: 12px;
            color: var(--vscode-descriptionForeground);
            margin-top: 4px;
        }
        
        input[type="number"],
        input[type="text"],
        textarea {
            width: 100%;
            padding: 8px 12px;
            background: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border: 1px solid var(--vscode-input-border);
            border-radius: 4px;
            font-size: 14px;
        }
        
        textarea {
            min-height: 100px;
            font-family: 'Courier New', monospace;
        }
        
        .checkbox-group {
            display: flex;
            align-items: center;
            gap: 8px;
        }
        
        input[type="checkbox"] {
            width: 18px;
            height: 18px;
            cursor: pointer;
        }
        
        .slider-group {
            margin-bottom: 24px;
        }
        
        .slider-label {
            display: flex;
            justify-content: space-between;
            margin-bottom: 8px;
        }
        
        .slider-value {
            font-weight: 600;
            color: var(--vscode-textLink-foreground);
        }
        
        input[type="range"] {
            width: 100%;
            height: 6px;
            border-radius: 3px;
            background: var(--vscode-input-background);
            outline: none;
        }
        
        .range-labels {
            display: flex;
            justify-content: space-between;
            font-size: 12px;
            color: var(--vscode-descriptionForeground);
            margin-top: 4px;
        }
        
        .button-group {
            display: flex;
            gap: 12px;
            margin-top: 30px;
        }
        
        button {
            padding: 10px 20px;
            border: none;
            border-radius: 4px;
            font-size: 14px;
            font-weight: 500;
            cursor: pointer;
            transition: opacity 0.2s;
        }
        
        button:hover { opacity: 0.8; }
        
        .btn-primary {
            background: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
        }
        
        .btn-secondary {
            background: var(--vscode-button-secondaryBackground);
            color: var(--vscode-button-secondaryForeground);
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>⚙️ PR Impact Settings</h1>
            <p>Configure risk thresholds, notifications, and more</p>
        </div>
        
        <div class="section">
            <div class="section-title">🎯 Risk Thresholds</div>
            
            <div class="slider-group">
                <div class="slider-label">
                    <span>Low Risk Threshold</span>
                    <span class="slider-value" id="lowValue">5</span>
                </div>
                <input type="range" id="riskLow" min="1" max="20" value="5">
                <div class="range-labels">
                    <span>1 file</span>
                    <span>20 files</span>
                </div>
                <div class="form-help">Files affected: 1 to this value = Low risk</div>
            </div>
            
            <div class="slider-group">
                <div class="slider-label">
                    <span>Medium Risk Threshold</span>
                    <span class="slider-value" id="mediumValue">15</span>
                </div>
                <input type="range" id="riskMedium" min="5" max="50" value="15">
                <div class="range-labels">
                    <span>5 files</span>
                    <span>50 files</span>
                </div>
                <div class="form-help">Files affected: Low to this value = Medium, above = High</div>
            </div>
        </div>
        
        <div class="section">
            <div class="section-title">🔔 Notifications</div>
            
            <div class="form-group">
                <div class="checkbox-group">
                    <input type="checkbox" id="autoAnalyze" checked>
                    <label for="autoAnalyze">Auto-analyze on file save</label>
                </div>
                <div class="form-help">Automatically run analysis when you save a file</div>
            </div>
            
            <div class="form-group">
                <div class="checkbox-group">
                    <input type="checkbox" id="showNotifications" checked>
                    <label for="showNotifications">Show notifications</label>
                </div>
                <div class="form-help">Display notifications for analysis results</div>
            </div>
        </div>
        
        <div class="section">
            <div class="section-title">🔑 GitHub Integration</div>
            
            <div class="form-group">
                <label class="form-label" for="githubToken">Personal Access Token</label>
                <input type="text" id="githubToken" placeholder="ghp_xxxxxxxxxxxxx">
                <div class="form-help">GitHub token for posting analysis to PR comments (requires 'repo' scope)</div>
            </div>
        </div>
        
        <div class="section">
            <div class="section-title">🚫 Exclude Patterns</div>
            
            <div class="form-group">
                <label class="form-label" for="excludePatterns">File/Folder Patterns (one per line)</label>
                <textarea id="excludePatterns">**/node_modules/**
**/bin/**
**/obj/**
**/dist/**
**/build/**</textarea>
                <div class="form-help">Files matching these patterns will be excluded from analysis</div>
            </div>
        </div>
        
        <div class="button-group">
            <button class="btn-primary" onclick="saveSettings()">💾 Save Settings</button>
            <button class="btn-secondary" onclick="resetSettings()">🔄 Reset to Defaults</button>
        </div>
    </div>

    <script>
        const vscode = acquireVsCodeApi();
        
        // Update slider values
        document.getElementById('riskLow').addEventListener('input', (e) => {
            document.getElementById('lowValue').textContent = e.target.value;
        });
        
        document.getElementById('riskMedium').addEventListener('input', (e) => {
            document.getElementById('mediumValue').textContent = e.target.value;
        });
        
        // Listen for current settings
        window.addEventListener('message', event => {
            const message = event.data;
            if (message.type === 'currentSettings') {
                loadSettings(message.settings);
            }
        });
        
        function loadSettings(settings) {
            document.getElementById('riskLow').value = settings.riskLow;
            document.getElementById('lowValue').textContent = settings.riskLow;
            
            document.getElementById('riskMedium').value = settings.riskMedium;
            document.getElementById('mediumValue').textContent = settings.riskMedium;
            
            document.getElementById('autoAnalyze').checked = settings.autoAnalyze;
            document.getElementById('showNotifications').checked = settings.showNotifications;
            document.getElementById('githubToken').value = settings.githubToken;
            document.getElementById('excludePatterns').value = settings.excludePatterns.join('\\n');
        }
        
        function saveSettings() {
            const settings = {
                riskLow: parseInt(document.getElementById('riskLow').value),
                riskMedium: parseInt(document.getElementById('riskMedium').value),
                autoAnalyze: document.getElementById('autoAnalyze').checked,
                showNotifications: document.getElementById('showNotifications').checked,
                githubToken: document.getElementById('githubToken').value,
                excludePatterns: document.getElementById('excludePatterns').value.split('\\n').filter(p => p.trim())
            };
            
            vscode.postMessage({ type: 'saveSettings', settings });
        }
        
        function resetSettings() {
            if (confirm('Reset all settings to defaults?')) {
                loadSettings({
                    riskLow: 5,
                    riskMedium: 15,
                    autoAnalyze: true,
                    showNotifications: true,
                    githubToken: '',
                    excludePatterns: ['**/node_modules/**', '**/bin/**', '**/obj/**', '**/dist/**', '**/build/**']
                });
                saveSettings();
            }
        }
        
        // Request current settings on load
        vscode.postMessage({ type: 'getSettings' });
    </script>
</body>
</html>`;
    }
}
