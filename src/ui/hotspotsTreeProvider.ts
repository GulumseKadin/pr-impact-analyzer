import * as vscode from 'vscode';
import { HotspotData, FileHotspot } from '../analyzer/fileHotspotsAnalyzer';

export class HotspotsTreeProvider implements vscode.TreeDataProvider<HotspotItem> {
    private _onDidChangeTreeData = new vscode.EventEmitter<HotspotItem | undefined | null>();
    readonly onDidChangeTreeData = this._onDidChangeTreeData.event;
    private data: HotspotData | null = null;

    updateData(data: HotspotData) {
        this.data = data;
        this._onDidChangeTreeData.fire(undefined);
    }

    getTreeItem(element: HotspotItem): vscode.TreeItem {
        return element;
    }

    getChildren(element?: HotspotItem): Thenable<HotspotItem[]> {
        if (!this.data) {
            return Promise.resolve([]);
        }

        if (!element) {
            const items: HotspotItem[] = [];

            const changedHeader = new HotspotItem(
                'Most Changed Files',
                vscode.TreeItemCollapsibleState.Expanded
            );
            changedHeader.iconPath = new vscode.ThemeIcon('flame');
            changedHeader.contextValue = 'header';
            items.push(changedHeader);

            return Promise.resolve(items);
        }

        if (element.label === 'Most Changed Files') {
            return Promise.resolve(
                this.data.mostChanged.slice(0, 10).map(hotspot => {
                    const item = new HotspotItem(
                        hotspot.file,
                        vscode.TreeItemCollapsibleState.None
                    );
                    
                    item.description = `${hotspot.commits} commits`;
                    item.tooltip = this.createTooltip(hotspot);
                    item.iconPath = this.getIconForScore(hotspot.score);
                    
                    return item;
                })
            );
        }

        return Promise.resolve([]);
    }

    private createTooltip(hotspot: FileHotspot): string {
        return `File: ${hotspot.file}
Commits: ${hotspot.commits}
Contributors: ${hotspot.contributors.length}
Last Changed: ${hotspot.lastChanged.toLocaleDateString()}
Score: ${hotspot.score}

Top Contributors:
${hotspot.contributors.slice(0, 3).join('\n')}`;
    }

    private getIconForScore(score: number): vscode.ThemeIcon {
        if (score > 100) return new vscode.ThemeIcon('error', new vscode.ThemeColor('errorForeground'));
        if (score > 50) return new vscode.ThemeIcon('warning', new vscode.ThemeColor('editorWarning.foreground'));
        return new vscode.ThemeIcon('info', new vscode.ThemeColor('charts.green'));
    }
}

class HotspotItem extends vscode.TreeItem {
    constructor(
        public readonly label: string,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState
    ) {
        super(label, collapsibleState);
    }
}
