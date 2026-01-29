import * as vscode from 'vscode';
import { GitService } from './git/gitService';
import { CodeAnalyzer } from './analyzer/codeAnalyzer';
import { FileHotspotsAnalyzer } from './analyzer/fileHotspotsAnalyzer';
import { MetricsDashboard } from './analyzer/metricsDashboard';
import { HistoricalPatternAnalyzer } from './analyzer/historicalPatternAnalyzer';
import { SecurityScanner } from './analyzer/securityScanner';
import { PerformanceAnalyzer } from './analyzer/performanceAnalyzer';
import { GitHubIntegration } from './github/githubIntegration';
import { ImpactTreeProvider } from './ui/impactTreeProvider';
import { FileTreeProvider } from './ui/fileTreeProvider';
import { HotspotsTreeProvider } from './ui/hotspotsTreeProvider';
import { ChangedFilesTreeProvider } from './ui/changedFilesTreeProvider';
import { GraphPanel } from './ui/graphPanel';
import { DashboardPanel } from './ui/dashboardPanel';
import { PerformancePanel } from './ui/performancePanel';
import { SecurityPanel } from './ui/securityPanel';
import { SettingsPanel } from './ui/settingsPanel';
import { DuplicationPanel } from './ui/duplicationPanel';
import { RiskCodeLensProvider } from './features/riskCodeLens';
import { ImpactPredictor } from './features/impactPredictor';
import { DuplicationDetector } from './features/duplicationDetector';
import { PDFExporter } from './export/pdfExporter';
import { FontAnalyzer } from './analyzer/fontAnalyzer';
import { LicenseAnalyzer } from './analyzer/licenseAnalyzer';
import { BundleSizeAnalyzer } from './analyzer/bundleSizeAnalyzer';

let gitService: GitService;
let analyzer: CodeAnalyzer;
let hotspotsAnalyzer: FileHotspotsAnalyzer;
let metricsDashboard: MetricsDashboard;
let historicalAnalyzer: HistoricalPatternAnalyzer;
let securityScanner: SecurityScanner;
let performanceAnalyzer: PerformanceAnalyzer;
let impactPredictor: ImpactPredictor;
let duplicationDetector: DuplicationDetector;
let codeLensProvider: RiskCodeLensProvider;
let githubIntegration: GitHubIntegration | null = null;
let impactProvider: ImpactTreeProvider;
let fileProvider: FileTreeProvider;
let changedFilesProvider: ChangedFilesTreeProvider;
let hotspotsProvider: HotspotsTreeProvider;

export function activate(context: vscode.ExtensionContext) {
    console.log('PR Impact Analyzer is activating...');
    
    const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
    
    if (!workspaceRoot) {
        console.log('No workspace folder found');
        vscode.window.showWarningMessage('PR Impact Analyzer: Please open a workspace folder');
        return;
    }

    console.log('Workspace root:', workspaceRoot);

    gitService = new GitService(workspaceRoot);
    analyzer = new CodeAnalyzer(workspaceRoot);
    hotspotsAnalyzer = new FileHotspotsAnalyzer(workspaceRoot);
    metricsDashboard = new MetricsDashboard(workspaceRoot);
    historicalAnalyzer = new HistoricalPatternAnalyzer(workspaceRoot);
    securityScanner = new SecurityScanner(workspaceRoot);
    performanceAnalyzer = new PerformanceAnalyzer(workspaceRoot);
    impactPredictor = new ImpactPredictor(workspaceRoot);
    duplicationDetector = new DuplicationDetector(workspaceRoot);
    codeLensProvider = new RiskCodeLensProvider();
    
    const fontAnalyzer = new FontAnalyzer(workspaceRoot);
    const licenseAnalyzer = new LicenseAnalyzer(workspaceRoot);
    const bundleSizeAnalyzer = new BundleSizeAnalyzer(workspaceRoot);
    
    impactProvider = new ImpactTreeProvider();
    fileProvider = new FileTreeProvider();
    changedFilesProvider = new ChangedFilesTreeProvider();
    hotspotsProvider = new HotspotsTreeProvider();

    vscode.window.registerTreeDataProvider('prImpact.summary', impactProvider);
    vscode.window.registerTreeDataProvider('prImpact.changedFiles', changedFilesProvider);
    vscode.window.registerTreeDataProvider('prImpact.files', fileProvider);
    vscode.window.registerTreeDataProvider('prImpact.hotspots', hotspotsProvider);

    const codeLensDisposable = vscode.languages.registerCodeLensProvider(
        { pattern: '**/*.{ts,tsx,js,jsx,cs,py}' },
        codeLensProvider
    );
    context.subscriptions.push(codeLensDisposable);

    const analyzeChanges = vscode.commands.registerCommand('prImpact.analyzeChanges', async () => {
        await analyzeGitChanges();
    });

    const analyzeFile = vscode.commands.registerCommand('prImpact.analyzeCurrentFile', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showErrorMessage('No active file');
            return;
        }
        await analyzeCurrentFile(editor.document.uri.fsPath);
    });

    const showGraph = vscode.commands.registerCommand('prImpact.showGraph', async () => {
        const latestData = impactProvider.getLatestData();
        
        if (!latestData) {
            const response = await vscode.window.showWarningMessage(
                'No analysis data available. Run analysis first?',
                'Analyze Now', 'Cancel'
            );
            
            if (response === 'Analyze Now') {
                await vscode.commands.executeCommand('prImpact.analyzeChanges');
                setTimeout(() => {
                    const newData = impactProvider.getLatestData();
                    if (newData) {
                        GraphPanel.createOrShow(context.extensionUri, newData);
                    }
                }, 500);
            }
            return;
        }
        
        GraphPanel.createOrShow(context.extensionUri, latestData);
        vscode.window.showInformationMessage('Dependency graph opened!');
    });

    const refresh = vscode.commands.registerCommand('prImpact.refresh', async () => {
        await analyzeGitChanges();
    });

    const analyzeHotspots = vscode.commands.registerCommand('prImpact.analyzeHotspots', async () => {
        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: 'Analyzing file hotspots...',
            cancellable: false
        }, async () => {
            const hotspots = await hotspotsAnalyzer.analyze(30);
            hotspotsProvider.updateData(hotspots);
            
            if (hotspots.mostChanged.length === 0) {
                vscode.window.showWarningMessage(
                    'No hotspots found. This feature requires a Git repository with commit history.',
                    'OK'
                );
            } else {
                vscode.window.showInformationMessage(
                    `Found ${hotspots.mostChanged.length} hotspot files`
                );
            }
        });
    });

    const setupGitHub = vscode.commands.registerCommand('prImpact.setupGitHub', async () => {
        const token = await vscode.window.showInputBox({
            prompt: 'Enter your GitHub Personal Access Token',
            password: true,
            placeHolder: 'ghp_xxxxxxxxxxxx'
        });

        if (token) {
            await vscode.workspace.getConfiguration('prImpact').update('githubToken', token, true);
            
            const remoteUrl = await gitService.getRemoteUrl();
            if (remoteUrl) {
                const parsed = GitHubIntegration.parseGitHubRemote(remoteUrl);
                if (parsed) {
                    githubIntegration = new GitHubIntegration({
                        owner: parsed.owner,
                        repo: parsed.repo,
                        token: token
                    });
                    vscode.window.showInformationMessage('GitHub integration setup complete!');
                } else {
                    vscode.window.showErrorMessage('Could not parse GitHub remote URL');
                }
            }
        }
    });

    const postToGitHub = vscode.commands.registerCommand('prImpact.postToGitHub', async () => {
        if (!githubIntegration) {
            const setup = await vscode.window.showWarningMessage(
                'GitHub integration not configured. Setup now?',
                'Setup', 'Cancel'
            );
            if (setup === 'Setup') {
                await vscode.commands.executeCommand('prImpact.setupGitHub');
            }
            return;
        }

        const latestData = impactProvider.getLatestData();
        if (!latestData) {
            vscode.window.showWarningMessage('No analysis data available. Run analysis first.');
            return;
        }

        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: 'Posting to GitHub PR...',
            cancellable: false
        }, async () => {
            try {
                const prNumber = await githubIntegration!.getCurrentPR();
                if (!prNumber) {
                    vscode.window.showErrorMessage('No open PR found');
                    return;
                }

                await githubIntegration!.postPRComment(prNumber, latestData);
                vscode.window.showInformationMessage(`Posted analysis to PR #${prNumber}`);
            } catch (error: any) {
                vscode.window.showErrorMessage(`Failed to post to GitHub: ${error.message}`);
            }
        });
    });

    const showDashboard = vscode.commands.registerCommand('prImpact.showDashboard', async () => {
        DashboardPanel.createOrShow(context.extensionUri);
        
        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: '📊 Generating metrics...',
            cancellable: false
        }, async (progress) => {
            progress.report({ increment: 0, message: 'Analyzing code health...' });
            const metrics = await metricsDashboard.generateDashboard();
            
            progress.report({ increment: 100, message: 'Done!' });
            DashboardPanel.createOrShow(context.extensionUri, metrics);
            
            vscode.window.showInformationMessage(
                `✅ Dashboard Generated!\n\n` +
                `📈 Health Score: ${metrics.codeHealth.overallScore}/100\n` +
                `⏰ Technical Debt: ${metrics.technicalDebt.totalDebtHours}h\n` +
                `🧪 Test Coverage: ${metrics.codeHealth.testCoverage}%`,
                'OK'
            );
        });
    });

    const analyzeHistory = vscode.commands.registerCommand('prImpact.analyzeHistory', async () => {
        try {
            const remoteUrl = await gitService.getRemoteUrl();
            if (!remoteUrl) {
                vscode.window.showWarningMessage(
                    'Historical analysis requires a Git repository. Please open a Git-tracked workspace.',
                    'OK'
                );
                return;
            }

            await vscode.window.withProgress({
                location: vscode.ProgressLocation.Notification,
                title: 'Analyzing historical patterns...',
                cancellable: false
            }, async () => {
                const patterns = await historicalAnalyzer.analyze();
                
                let message = `Historical Analysis:\n\n`;
                message += `Bug Patterns: ${patterns.bugPatterns.length} files with recurring bugs\n`;
                message += `Coupling Issues: ${patterns.couplingDetection.length} tightly coupled file pairs\n`;
                message += `Architecture Violations: ${patterns.architectureDrift.length} detected\n`;
                
                vscode.window.showInformationMessage(message, 'View Details').then(selection => {
                    if (selection === 'View Details') {
                        const report = JSON.stringify(patterns, null, 2);
                        const doc = vscode.workspace.openTextDocument({
                            content: report,
                            language: 'json'
                        });
                        doc.then(d => vscode.window.showTextDocument(d));
                    }
                });
            });
        } catch (error: any) {
            vscode.window.showErrorMessage(
                'Historical analysis requires a Git repository. Please open a Git-tracked workspace.'
            );
        }
    });

    const securityScan = vscode.commands.registerCommand('prImpact.securityScan', async () => {
        try {
            // ÖNCE scan'i yap (sync)
            const scan = securityScanner.scanWorkspace();
            
            // Panel'i aç
            SecurityPanel.createOrShow(context.extensionUri);
            
            // Data'yı HEMEN gönder (birden fazla deneme)
            setTimeout(() => SecurityPanel.currentPanel?.updateData(scan), 100);
            setTimeout(() => SecurityPanel.currentPanel?.updateData(scan), 300);
            setTimeout(() => SecurityPanel.currentPanel?.updateData(scan), 500);
            
            // Bildirim göster
            const riskEmoji = scan.overallRisk === 'critical' ? '🚨' :
                            scan.overallRisk === 'high' ? '⚠️' :
                            scan.overallRisk === 'medium' ? '⚡' : '✅';
            
            vscode.window.showInformationMessage(
                `${riskEmoji} Security Scan Complete!\n\n` +
                `🔍 Files Scanned: ${scan.scannedFiles || 0}\n` +
                `⚠️ Vulnerabilities: ${scan.vulnerabilities.length}\n` +
                `🔑 Secrets Found: ${scan.secrets.length}\n` +
                `📊 Score: ${scan.score}/100`,
                'OK'
            );
        } catch (error) {
            vscode.window.showErrorMessage(`❌ Security scan failed: ${error}`);
        }
    });

    const performanceCheck = vscode.commands.registerCommand('prImpact.performanceCheck', async () => {
        const editor = vscode.window.activeTextEditor;
        let analysis;
        
        if (editor) {
            const choice = await vscode.window.showQuickPick(
                ['📄 Analyze Current File', '📦 Analyze All Changes'],
                { placeHolder: 'What would you like to analyze?' }
            );
            
            if (!choice) return;
            
            await vscode.window.withProgress({
                location: vscode.ProgressLocation.Notification,
                title: '⚡ Analyzing performance...',
                cancellable: false
            }, async (progress) => {
                if (choice.includes('Current File')) {
                    progress.report({ message: 'Analyzing current file...' });
                    analysis = performanceAnalyzer.analyzeFile(editor.document.uri.fsPath);
                } else {
                    progress.report({ message: 'Finding changed files...' });
                    const changedFiles = await gitService.getChangedFiles();
                    if (changedFiles.length === 0) {
                        vscode.window.showWarningMessage('⚠️ No changed files to analyze');
                        return;
                    }
                    progress.report({ message: `Analyzing ${changedFiles.length} files...` });
                    analysis = performanceAnalyzer.analyzeChanges(changedFiles);
                }
                
                PerformancePanel.createOrShow(context.extensionUri, analysis);
                
                const scoreEmoji = analysis.overallScore >= 80 ? '✅' :
                                  analysis.overallScore >= 60 ? '⚡' : '⚠️';
                
                vscode.window.showInformationMessage(
                    `${scoreEmoji} Performance Analysis Complete!\n\n` +
                    `📊 Score: ${analysis.overallScore}/100\n` +
                    `⚠️ Issues: ${analysis.impacts.length}\n` +
                    `📦 Bundle: +${Math.round(analysis.bundleSizeEstimate / 1000)}KB`,
                    'OK'
                );
            });
        } else {
            const changedFiles = await gitService.getChangedFiles();
            if (changedFiles.length === 0) {
                vscode.window.showWarningMessage('⚠️ No changed files to analyze');
                return;
            }
            analysis = performanceAnalyzer.analyzeChanges(changedFiles);
            PerformancePanel.createOrShow(context.extensionUri, analysis);
        }
    });

    const predictImpact = vscode.commands.registerCommand('prImpact.predictImpact', async () => {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
            vscode.window.showWarningMessage('⚠️ Open a file first to predict impact', 'OK');
            return;
        }

        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: '🔮 Predicting impact...',
            cancellable: false
        }, async (progress) => {
            progress.report({ message: 'Analyzing dependencies...' });
            const prediction = await impactPredictor.predictImpact(editor.document.uri.fsPath);
            
            const riskEmoji = prediction.riskLevel === 'critical' ? '🚨' :
                            prediction.riskLevel === 'high' ? '⚠️' :
                            prediction.riskLevel === 'medium' ? '⚡' : '✅';
            
            vscode.window.showInformationMessage(
                `${riskEmoji} Impact Prediction\n\n` +
                `📊 Affected Files: ${prediction.estimatedAffectedFiles}\n` +
                `🔥 Critical Paths: ${prediction.criticalPaths.length}\n` +
                `⏱️ Est. Test Time: ${prediction.estimatedTestTime} min\n` +
                `📈 Risk: ${prediction.riskLevel.toUpperCase()}\n\n` +
                `Recommendations:\n${prediction.recommendations.slice(0, 2).join('\n')}`,
                { modal: true }
            );
        });
    });

    const detectDuplication = vscode.commands.registerCommand('prImpact.detectDuplication', async () => {
        // Panel'i önce aç
        DuplicationPanel.createOrShow(context.extensionUri);
        
        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: '🔍 Scanning for duplicated code...',
            cancellable: false
        }, async (progress) => {
            progress.report({ increment: 50, message: 'Comparing files...' });
            const result = await duplicationDetector.detectDuplications();
            
            progress.report({ increment: 100 });
            
            // Data'yı panel'e gönder
            DuplicationPanel.createOrShow(context.extensionUri, result);
            
            if (result.duplications.length === 0) {
                vscode.window.showInformationMessage('✅ No code duplications found!', 'OK');
            } else {
                vscode.window.showInformationMessage(
                    `⚠️ Found ${result.duplications.length} duplications!\n\n` +
                    `📊 Total Duplicated Lines: ${result.totalDuplicatedLines}\n` +
                    `💾 Potential Savings: ${result.potentialSavings} lines`,
                    'View Details'
                ).then(selection => {
                    if (selection === 'View Details') {
                        DuplicationPanel.createOrShow(context.extensionUri, result);
                    }
                });
            }
        });
    });

    const show3DGraph = vscode.commands.registerCommand('prImpact.show3DGraph', () => {
        const panel = vscode.window.createWebviewPanel(
            '3dGraph',
            '3D Dependency Visualizer',
            vscode.ViewColumn.One,
            { enableScripts: true }
        );

        panel.webview.html = get3DGraphHTML();
    });

function get3DGraphHTML(): string {
    return `<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <style>
        body { margin: 0; overflow: hidden; background: #000; }
        #info {
            position: absolute;
            top: 10px;
            left: 10px;
            color: white;
            font-family: monospace;
            background: rgba(0,0,0,0.7);
            padding: 15px;
            border-radius: 8px;
        }
        #controls {
            position: absolute;
            bottom: 20px;
            left: 20px;
            color: white;
            font-family: monospace;
        }
        button {
            background: #667eea;
            color: white;
            border: none;
            padding: 10px 20px;
            margin: 5px;
            border-radius: 5px;
            cursor: pointer;
        }
    </style>
</head>
<body>
    <div id="info">
        <h3>3D Dependency Graph</h3>
        <div id="stats">Click and drag to rotate | Scroll to zoom</div>
    </div>
    <div id="controls">
        <button onclick="resetCamera()">Reset View</button>
        <button onclick="toggleRotation()">Auto Rotate</button>
    </div>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
    <script>
        let scene, camera, renderer, nodes = [];
        let autoRotate = true;

        function init() {
            scene = new THREE.Scene();
            camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
            camera.position.z = 50;

            renderer = new THREE.WebGLRenderer({ antialias: true });
            renderer.setSize(window.innerWidth, window.innerHeight);
            document.body.appendChild(renderer.domElement);

            const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
            scene.add(ambientLight);

            const pointLight = new THREE.PointLight(0xffffff, 1);
            pointLight.position.set(50, 50, 50);
            scene.add(pointLight);

            createGraph();
            animate();
        }

        function createGraph() {
            const geometry = new THREE.SphereGeometry(1, 32, 32);
            
            for (let i = 0; i < 20; i++) {
                const material = new THREE.MeshPhongMaterial({
                    color: Math.random() * 0xffffff
                });
                const sphere = new THREE.Mesh(geometry, material);
                
                sphere.position.x = (Math.random() - 0.5) * 40;
                sphere.position.y = (Math.random() - 0.5) * 40;
                sphere.position.z = (Math.random() - 0.5) * 40;
                
                scene.add(sphere);
                nodes.push(sphere);
            }

            for (let i = 0; i < nodes.length - 1; i++) {
                if (Math.random() > 0.6) {
                    const points = [];
                    points.push(nodes[i].position);
                    points.push(nodes[i + 1].position);
                    
                    const lineGeometry = new THREE.BufferGeometry().setFromPoints(points);
                    const lineMaterial = new THREE.LineBasicMaterial({ color: 0x00ffff });
                    const line = new THREE.Line(lineGeometry, lineMaterial);
                    scene.add(line);
                }
            }
        }

        function animate() {
            requestAnimationFrame(animate);
            
            if (autoRotate) {
                scene.rotation.y += 0.005;
            }
            
            renderer.render(scene, camera);
        }

        function resetCamera() {
            camera.position.set(0, 0, 50);
            scene.rotation.set(0, 0, 0);
        }

        function toggleRotation() {
            autoRotate = !autoRotate;
        }

        window.addEventListener('resize', () => {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        });

        init();
    </script>
</body>
</html>`;
}

    const healthMonitor = vscode.commands.registerCommand('prImpact.healthMonitor', async () => {
        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: 'Generating health report...',
            cancellable: false
        }, async () => {
            const metrics = await metricsDashboard.generateDashboard();
            DashboardPanel.createOrShow(context.extensionUri, metrics);
        });
    });

    const toggleCodeLens = vscode.commands.registerCommand('prImpact.toggleCodeLens', () => {
        codeLensProvider.refresh();
        vscode.window.showInformationMessage('Code Lens refreshed!');
    });

    const showComplexityDetails = vscode.commands.registerCommand('prImpact.showComplexityDetails', 
        (uri: vscode.Uri, line: number, complexity: any) => {
            vscode.window.showInformationMessage(
                `Complexity Details:\nScore: ${complexity.score}\nReason: ${complexity.reason}`,
                'OK'
            );
        }
    );

    const suggestOptimization = vscode.commands.registerCommand('prImpact.suggestOptimization',
        (uri: vscode.Uri, line: number) => {
            vscode.window.showInformationMessage(
                'Optimization Suggestions:\n' +
                '• Use hash maps instead of nested loops\n' +
                '• Consider caching results\n' +
                '• Break early when possible',
                'Got it'
            );
        }
    );

    const refactorSuggestion = vscode.commands.registerCommand('prImpact.refactorSuggestion',
        (uri: vscode.Uri, func: any) => {
            vscode.window.showWarningMessage(
                `Function "${func.name}":\n` +
                `Complexity: ${func.complexity}\n` +
                `Lines: ${func.lines}\n\n` +
                `Suggestions:\n` +
                `• Extract smaller functions\n` +
                `• Reduce nesting depth\n` +
                `• Apply Single Responsibility`,
                'Refactor Later'
            );
        }
    );

    const showImportImpact = vscode.commands.registerCommand('prImpact.showImportImpact',
        async (uri: vscode.Uri, symbol: string) => {
            await vscode.commands.executeCommand('prImpact.analyzeCurrentFile');
        }
    );

    const showSettings = vscode.commands.registerCommand('prImpact.showSettings', () => {
        SettingsPanel.createOrShow(context.extensionUri);
    });

    const exportSecurityPDF = vscode.commands.registerCommand('prImpact.exportSecurityPDF', async () => {
        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: '📄 Generating PDF...',
            cancellable: false
        }, async () => {
            const scan = securityScanner.scanWorkspace();
            await PDFExporter.exportReport(scan, 'security');
        });
    });

    const exportPerformancePDF = vscode.commands.registerCommand('prImpact.exportPerformancePDF', async () => {
        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: '📄 Generating PDF...',
            cancellable: false
        }, async () => {
            const changedFiles = await gitService.getChangedFiles();
            if (changedFiles.length === 0) {
                vscode.window.showWarningMessage('⚠️ No changed files to analyze');
                return;
            }
            const analysis = performanceAnalyzer.analyzeChanges(changedFiles);
            await PDFExporter.exportReport(analysis, 'performance');
        });
    });

    const exportFullPDF = vscode.commands.registerCommand('prImpact.exportFullPDF', async () => {
        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: '📄 Generating Full Report PDF...',
            cancellable: false
        }, async () => {
            const changedFiles = await gitService.getChangedFiles();
            const results = await analyzer.analyzeMultipleFiles(changedFiles);
            await PDFExporter.exportReport(results, 'full');
        });
    });

    const analyzeFonts = vscode.commands.registerCommand('prImpact.analyzeFonts', async () => {
        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: '🔤 Analyzing fonts...',
            cancellable: false
        }, async () => {
            const fonts = fontAnalyzer.analyze();
            
            if (fonts.length === 0) {
                vscode.window.showInformationMessage('ℹ️ No fonts found in CSS/SCSS files');
                return;
            }

            const message = `🔤 Font Analysis\n\n` +
                `Total Fonts: ${fonts.length}\n` +
                `System Fonts: ${fonts.filter(f => f.type === 'system').length}\n` +
                `Web Fonts: ${fonts.filter(f => f.type === 'web').length}\n` +
                `Custom Fonts: ${fonts.filter(f => f.type === 'custom').length}\n\n` +
                `Most Used:\n${fonts.slice(0, 5).map(f => 
                    `• ${f.fontFamily} (${f.count} files)`
                ).join('\n')}`;
            
            vscode.window.showInformationMessage(message, { modal: true });
        });
    });

    const analyzeLicenses = vscode.commands.registerCommand('prImpact.analyzeLicenses', async () => {
        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: '📜 Analyzing licenses...',
            cancellable: false
        }, async () => {
            const licenses = licenseAnalyzer.analyze();
            
            if (licenses.length === 0) {
                vscode.window.showWarningMessage('⚠️ No package.json or node_modules found');
                return;
            }

            const copyleft = licenses.filter(l => l.riskLevel === 'copyleft');
            const unknown = licenses.filter(l => l.riskLevel === 'unknown');
            
            let message = `📜 License Analysis\n\n`;
            message += licenseAnalyzer.generateSummary(licenses);
            
            if (copyleft.length > 0) {
                message += `\n\n⚠️ Copyleft Licenses (${copyleft.length}):\n`;
                message += copyleft.slice(0, 3).map(l => `• ${l.package}: ${l.license}`).join('\n');
            }
            
            if (unknown.length > 0) {
                message += `\n\n❓ Unknown Licenses (${unknown.length}):\n`;
                message += unknown.slice(0, 3).map(l => `• ${l.package}`).join('\n');
            }
            
            vscode.window.showInformationMessage(message, { modal: true });
        });
    });

    const analyzeBundleSize = vscode.commands.registerCommand('prImpact.analyzeBundleSize', async () => {
        await vscode.window.withProgress({
            location: vscode.ProgressLocation.Notification,
            title: '📦 Analyzing bundle size...',
            cancellable: false
        }, async () => {
            const analysis = bundleSizeAnalyzer.analyze();
            
            if (analysis.totalSize === 0) {
                vscode.window.showWarningMessage('⚠️ No build files found (dist/build/out)');
                return;
            }

            const message = `📦 Bundle Size Analysis\n\n` +
                `Total Size: ${bundleSizeAnalyzer.formatSize(analysis.totalSize)}\n\n` +
                `Largest Files:\n${analysis.largestFiles.slice(0, 5).map(f =>
                    `• ${f.file}: ${bundleSizeAnalyzer.formatSize(f.size)} (${f.percentage.toFixed(1)}%)`
                ).join('\n')}\n\n` +
                `Optimization Tips:\n${analysis.optimization.slice(0, 3).map(t => `• ${t}`).join('\n')}`;
            
            vscode.window.showInformationMessage(message, { modal: true });
        });
    });

    context.subscriptions.push(
        analyzeChanges, 
        analyzeFile, 
        showGraph, 
        refresh, 
        analyzeHotspots, 
        setupGitHub, 
        postToGitHub,
        showDashboard,
        analyzeHistory,
        securityScan,
        performanceCheck,
        predictImpact,
        detectDuplication,
        show3DGraph,
        healthMonitor,
        toggleCodeLens,
        showComplexityDetails,
        suggestOptimization,
        refactorSuggestion,
        showImportImpact,
        showSettings,
        exportSecurityPDF,
        exportPerformancePDF,
        exportFullPDF,
        analyzeFonts,
        analyzeLicenses,
        analyzeBundleSize
    );

    vscode.workspace.onDidSaveTextDocument(async (document) => {
        if (document.uri.scheme === 'file') {
            await analyzeCurrentFile(document.uri.fsPath);
        }
    });
    
    console.log('PR Impact Analyzer activated successfully!');
    vscode.window.showInformationMessage('✅ PR Impact Analyzer is ready!', 'OK');
}

async function analyzeGitChanges() {
    await vscode.window.withProgress({
        location: vscode.ProgressLocation.Notification,
        title: '🔍 Analyzing code changes...',
        cancellable: false
    }, async (progress) => {
        try {
            progress.report({ increment: 10, message: 'Finding changed files...' });
            const changedFiles = await gitService.getChangedFiles();
            
            if (changedFiles.length === 0) {
                vscode.window.showWarningMessage(
                    '⚠️ No code changes detected\n\nMake sure you have:\n• Modified some files\n• Saved your changes',
                    'OK'
                );
                return;
            }

            progress.report({ increment: 30, message: `Analyzing ${changedFiles.length} files...` });
            
            const results = await analyzer.analyzeMultipleFiles(changedFiles);
            
            progress.report({ increment: 80, message: 'Generating impact report...' });
            
            // Update sidebar - show ALL changed files + affected files
            impactProvider.updateData(results);
            changedFilesProvider.updateData(changedFiles); // GİT'TEKİ TÜM DEĞİŞİKLİKLER
            fileProvider.updateData(changedFiles); // Changed files

            progress.report({ increment: 100 });

            const riskEmoji = results.riskLevel === 'high' ? '🚨' :
                            results.riskLevel === 'medium' ? '⚠️' : '✅';
            
            vscode.window.showInformationMessage(
                `${riskEmoji} Analysis Complete!\n\n` +
                `📝 Changed Files: ${changedFiles.length}\n` +
                `📊 Affected Files: ${results.affectedFiles.length}\n` +
                `⚡ Risk Level: ${results.riskLevel.toUpperCase()}\n` +
                `📦 Exports: ${results.exports.length}`,
                'View Graph', 'OK'
            ).then(selection => {
                if (selection === 'View Graph') {
                    vscode.commands.executeCommand('prImpact.showGraph');
                }
            });
        } catch (error) {
            vscode.window.showErrorMessage(`❌ Analysis failed: ${error}`);
        }
    });
}

async function analyzeCurrentFile(filePath: string) {
    try {
        const result = await analyzer.analyzeFile(filePath);
        impactProvider.updateData(result);
        fileProvider.updateData(result.affectedFiles);
    } catch (error) {
        console.error('Analysis error:', error);
    }
}

export function deactivate() {}
