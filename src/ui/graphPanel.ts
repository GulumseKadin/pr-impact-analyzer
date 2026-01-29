import * as vscode from 'vscode';

export class GraphPanel {
    public static currentPanel: GraphPanel | undefined;
    private readonly _panel: vscode.WebviewPanel;
    private _disposables: vscode.Disposable[] = [];
    private _data: any = null;

    private constructor(panel: vscode.WebviewPanel, extensionUri: vscode.Uri) {
        this._panel = panel;
        this._panel.onDidDispose(() => this.dispose(), null, this._disposables);
        this._panel.webview.html = this._getHtmlContent();
        
        this._panel.webview.onDidReceiveMessage(
            message => {
                if (message.type === 'openFile') {
                    vscode.workspace.openTextDocument(message.path).then(doc => {
                        vscode.window.showTextDocument(doc);
                    });
                }
            },
            null,
            this._disposables
        );
    }

    public static createOrShow(extensionUri: vscode.Uri, data?: any) {
        const column = vscode.ViewColumn.Two;

        if (GraphPanel.currentPanel) {
            GraphPanel.currentPanel._panel.reveal(column);
            if (data) {
                GraphPanel.currentPanel.updateData(data);
            }
            return;
        }

        const panel = vscode.window.createWebviewPanel(
            'prImpactGraph',
            'Dependency Graph',
            column,
            {
                enableScripts: true,
                localResourceRoots: [extensionUri],
                retainContextWhenHidden: true
            }
        );

        GraphPanel.currentPanel = new GraphPanel(panel, extensionUri);
        if (data) {
            GraphPanel.currentPanel.updateData(data);
        }
    }

    public updateData(data: any) {
        this._data = data;
        this._panel.webview.postMessage({
            type: 'updateGraph',
            data: this._data
        });
        
        // Instant show - hide loading immediately
        setTimeout(() => {
            this._panel.webview.postMessage({ type: 'forceShow' });
        }, 100);
    }

    public dispose() {
        GraphPanel.currentPanel = undefined;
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
    <title>Dependency Graph</title>
    <script src="https://d3js.org/d3.v7.min.js"></script>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background-color: var(--vscode-editor-background);
            color: var(--vscode-editor-foreground);
            overflow: hidden;
        }

        #container {
            width: 100vw;
            height: 100vh;
            display: flex;
            flex-direction: column;
        }

        #controls {
            padding: 15px 20px;
            background-color: var(--vscode-editor-background);
            border-bottom: 1px solid var(--vscode-panel-border);
            display: flex;
            gap: 15px;
            align-items: center;
        }

        button {
            background-color: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
            border: none;
            padding: 8px 16px;
            border-radius: 4px;
            cursor: pointer;
            font-size: 13px;
            transition: background-color 0.2s;
        }

        button:hover {
            background-color: var(--vscode-button-hoverBackground);
        }

        #stats {
            display: flex;
            gap: 20px;
            margin-left: auto;
            font-size: 13px;
        }

        .stat {
            display: flex;
            align-items: center;
            gap: 6px;
        }

        .stat-value {
            font-weight: 600;
            font-size: 16px;
        }

        .risk-low { color: #4ade80; }
        .risk-medium { color: #fb923c; }
        .risk-high { color: #ef4444; }

        #graph {
            flex: 1;
            position: relative;
        }

        .node {
            cursor: pointer;
            transition: all 0.3s ease;
        }

        .node:hover {
            filter: brightness(1.3);
        }

        .node circle {
            stroke-width: 3px;
        }

        .node.source circle {
            fill: #8b5cf6;
            stroke: #a78bfa;
        }

        .node.affected.low circle {
            fill: #4ade80;
            stroke: #86efac;
        }

        .node.affected.medium circle {
            fill: #fb923c;
            stroke: #fdba74;
        }

        .node.affected.high circle {
            fill: #ef4444;
            stroke: #f87171;
        }

        .node text {
            fill: var(--vscode-editor-foreground);
            font-size: 12px;
            font-weight: 500;
            pointer-events: none;
            text-shadow: 0 1px 2px rgba(0,0,0,0.3);
        }

        .link {
            stroke: var(--vscode-textLink-foreground);
            stroke-opacity: 0.4;
            stroke-width: 2px;
            fill: none;
        }

        .link.highlighted {
            stroke-opacity: 0.8;
            stroke-width: 3px;
        }

        #tooltip {
            position: absolute;
            background-color: var(--vscode-editorHoverWidget-background);
            border: 1px solid var(--vscode-editorHoverWidget-border);
            border-radius: 6px;
            padding: 12px;
            pointer-events: none;
            opacity: 0;
            transition: opacity 0.2s;
            box-shadow: 0 4px 12px rgba(0,0,0,0.3);
            max-width: 300px;
            z-index: 1000;
        }

        #tooltip.visible {
            opacity: 1;
        }

        .tooltip-title {
            font-weight: 600;
            margin-bottom: 8px;
            font-size: 14px;
        }

        .tooltip-content {
            font-size: 12px;
            line-height: 1.6;
        }

        .legend {
            position: absolute;
            bottom: 20px;
            left: 20px;
            background-color: var(--vscode-editorWidget-background);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 6px;
            padding: 12px;
            font-size: 12px;
        }

        .legend-item {
            display: flex;
            align-items: center;
            gap: 8px;
            margin-bottom: 6px;
        }

        .legend-color {
            width: 16px;
            height: 16px;
            border-radius: 50%;
            border: 2px solid rgba(255,255,255,0.3);
        }

        #loading {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            text-align: center;
            font-size: 16px;
            opacity: 0.6;
        }
    </style>
</head>
<body>
    <div id="container">
        <div id="controls">
            <button id="resetBtn">Reset View</button>
            <button id="centerBtn">Center Graph</button>
            <button id="expandBtn">Expand All</button>
            <div id="stats">
                <div class="stat">
                    <span>Files:</span>
                    <span class="stat-value" id="fileCount">0</span>
                </div>
                <div class="stat">
                    <span>Risk:</span>
                    <span class="stat-value" id="riskLevel">-</span>
                </div>
            </div>
        </div>
        <div id="graph">
            <div id="loading">
                Analyzing dependencies...
            </div>
        </div>
        <div class="legend">
            <div class="legend-item">
                <div class="legend-color" style="background-color: #8b5cf6; border-color: #a78bfa;"></div>
                <span>Changed File</span>
            </div>
            <div class="legend-item">
                <div class="legend-color" style="background-color: #4ade80; border-color: #86efac;"></div>
                <span>Low Risk</span>
            </div>
            <div class="legend-item">
                <div class="legend-color" style="background-color: #fb923c; border-color: #fdba74;"></div>
                <span>Medium Risk</span>
            </div>
            <div class="legend-item">
                <div class="legend-color" style="background-color: #ef4444; border-color: #f87171;"></div>
                <span>High Risk</span>
            </div>
        </div>
    </div>
    <div id="tooltip"></div>

    <script>
        const vscode = acquireVsCodeApi();
        let graphData = null;
        let simulation = null;

        window.addEventListener('message', event => {
            const message = event.data;
            if (message.type === 'updateGraph') {
                if (message.data && message.data.affectedFiles) {
                    graphData = message.data;
                    renderGraph(graphData);
                } else {
                    document.getElementById('loading').innerHTML = '<p>No analysis data available. Run analysis first.</p>';
                }
            } else if (message.type === 'forceShow') {
                document.getElementById('loading').style.display = 'none';
            }
        });

        function renderGraph(data) {
            document.getElementById('loading').style.display = 'none';
            
            const graphEl = document.getElementById('graph');
            graphEl.innerHTML = '';
            
            const width = graphEl.clientWidth;
            const height = graphEl.clientHeight;

            const svg = d3.select('#graph')
                .append('svg')
                .attr('width', width)
                .attr('height', height);

            const g = svg.append('g');

            const zoom = d3.zoom()
                .scaleExtent([0.1, 4])
                .on('zoom', (event) => {
                    g.attr('transform', event.transform);
                });

            svg.call(zoom);

            const nodes = createNodes(data);
            const links = createLinks(data, nodes);

            updateStats(data);

            simulation = d3.forceSimulation(nodes)
                .force('link', d3.forceLink(links).id(d => d.id).distance(150))
                .force('charge', d3.forceManyBody().strength(-500))
                .force('center', d3.forceCenter(width / 2, height / 2))
                .force('collision', d3.forceCollide().radius(50));

            const link = g.append('g')
                .selectAll('path')
                .data(links)
                .enter().append('path')
                .attr('class', 'link')
                .attr('marker-end', 'url(#arrowhead)');

            svg.append('defs').append('marker')
                .attr('id', 'arrowhead')
                .attr('viewBox', '-0 -5 10 10')
                .attr('refX', 25)
                .attr('refY', 0)
                .attr('orient', 'auto')
                .attr('markerWidth', 8)
                .attr('markerHeight', 8)
                .append('svg:path')
                .attr('d', 'M 0,-5 L 10 ,0 L 0,5')
                .attr('fill', 'var(--vscode-textLink-foreground)')
                .style('opacity', 0.6);

            const node = g.append('g')
                .selectAll('g')
                .data(nodes)
                .enter().append('g')
                .attr('class', d => \`node \${d.type} \${d.risk || ''}\`)
                .call(d3.drag()
                    .on('start', dragstarted)
                    .on('drag', dragged)
                    .on('end', dragended));

            node.append('circle')
                .attr('r', d => d.type === 'source' ? 25 : 20);

            node.append('text')
                .attr('dy', 35)
                .attr('text-anchor', 'middle')
                .text(d => d.label);

            node.on('mouseover', showTooltip)
                .on('mouseout', hideTooltip)
                .on('click', handleNodeClick);

            simulation.on('tick', () => {
                link.attr('d', d => {
                    const dx = d.target.x - d.source.x;
                    const dy = d.target.y - d.source.y;
                    const dr = Math.sqrt(dx * dx + dy * dy);
                    return \`M\${d.source.x},\${d.source.y}A\${dr},\${dr} 0 0,1 \${d.target.x},\${d.target.y}\`;
                });

                node.attr('transform', d => \`translate(\${d.x},\${d.y})\`);
            });

            document.getElementById('resetBtn').onclick = () => {
                svg.transition().duration(750).call(zoom.transform, d3.zoomIdentity);
            };

            document.getElementById('centerBtn').onclick = () => {
                simulation.alpha(1).restart();
            };

            document.getElementById('expandBtn').onclick = () => {
                simulation.force('charge', d3.forceManyBody().strength(-800));
                simulation.alpha(1).restart();
            };
        }

        function createNodes(data) {
            const nodes = [];
            const nodeMap = new Map();

            if (!data || !data.sourceFile || !data.affectedFiles) {
                return nodes;
            }

            nodes.push({
                id: 'source',
                label: getFileName(data.sourceFile),
                type: 'source',
                fullPath: data.sourceFile
            });
            nodeMap.set(data.sourceFile, nodes[0]);

            data.affectedFiles.forEach(file => {
                const risk = calculateFileRisk(file);
                const node = {
                    id: file.path,
                    label: getFileName(file.path),
                    type: 'affected',
                    risk: risk,
                    fullPath: file.path,
                    reason: file.reason || ''
                };
                nodes.push(node);
                nodeMap.set(file.path, node);
            });

            return nodes;
        }

        function createLinks(data, nodes) {
            const links = [];
            data.affectedFiles.forEach(file => {
                links.push({
                    source: 'source',
                    target: file.path
                });
            });
            return links;
        }

        function calculateFileRisk(file) {
            const reason = file.reason.toLowerCase();
            const importCount = (reason.match(/,/g) || []).length + 1;
            
            if (importCount > 5) return 'high';
            if (importCount > 2) return 'medium';
            return 'low';
        }

        function getFileName(path) {
            return path.split('/').pop().split('\\\\').pop();
        }

        function updateStats(data) {
            document.getElementById('fileCount').textContent = data.affectedFiles.length;
            const riskEl = document.getElementById('riskLevel');
            riskEl.textContent = data.riskLevel.toUpperCase();
            riskEl.className = 'stat-value risk-' + data.riskLevel;
        }

        function showTooltip(event, d) {
            const tooltip = document.getElementById('tooltip');
            tooltip.className = 'visible';
            tooltip.style.left = (event.pageX + 10) + 'px';
            tooltip.style.top = (event.pageY + 10) + 'px';
            
            let content = \`<div class="tooltip-title">\${d.label}</div>\`;
            content += \`<div class="tooltip-content">\`;
            content += \`<div><strong>Path:</strong> \${d.fullPath}</div>\`;
            if (d.reason) {
                content += \`<div style="margin-top: 8px;"><strong>Imports:</strong> \${d.reason}</div>\`;
            }
            if (d.type === 'source') {
                content += \`<div style="margin-top: 8px; color: #8b5cf6;">This is the changed file</div>\`;
            }
            content += \`</div>\`;
            
            tooltip.innerHTML = content;
        }

        function hideTooltip() {
            document.getElementById('tooltip').className = '';
        }

        function handleNodeClick(event, d) {
            vscode.postMessage({
                type: 'openFile',
                path: d.fullPath
            });
        }

        function dragstarted(event, d) {
            if (!event.active) simulation.alphaTarget(0.3).restart();
            d.fx = d.x;
            d.fy = d.y;
        }

        function dragged(event, d) {
            d.fx = event.x;
            d.fy = event.y;
        }

        function dragended(event, d) {
            if (!event.active) simulation.alphaTarget(0);
            d.fx = null;
            d.fy = null;
        }
    </script>
</body>
</html>`;
    }
}
