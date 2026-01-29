import * as vscode from 'vscode';
import { AnalysisResult } from '../analyzer/codeAnalyzer';

export class ImpactTreeProvider implements vscode.TreeDataProvider<ImpactItem> {
    private _onDidChangeTreeData = new vscode.EventEmitter<ImpactItem | undefined | null>();
    readonly onDidChangeTreeData = this._onDidChangeTreeData.event;
    private data: AnalysisResult | null = null;

    updateData(data: AnalysisResult) {
        this.data = data;
        this._onDidChangeTreeData.fire(undefined);
    }

    getLatestData(): AnalysisResult | null {
        return this.data;
    }

    getTreeItem(element: ImpactItem): vscode.TreeItem {
        return element;
    }

    getChildren(element?: ImpactItem): Thenable<ImpactItem[]> {
        if (!this.data) {
            return Promise.resolve([]);
        }

        if (!element) {
            const items: ImpactItem[] = [];

            const riskItem = new ImpactItem(
                `Risk Level: ${this.data.riskLevel.toUpperCase()}`,
                vscode.TreeItemCollapsibleState.None
            );
            riskItem.iconPath = new vscode.ThemeIcon(
                this.data.riskLevel === 'high' ? 'error' :
                this.data.riskLevel === 'medium' ? 'warning' : 'pass'
            );
            items.push(riskItem);

            const impactItem = new ImpactItem(
                `Total Impact: ${this.data.totalImpact} files`,
                vscode.TreeItemCollapsibleState.None
            );
            impactItem.iconPath = new vscode.ThemeIcon('files');
            items.push(impactItem);

            if (this.data.exports.length > 0) {
                const exportsItem = new ImpactItem(
                    `Exports: ${this.data.exports.length} symbols`,
                    vscode.TreeItemCollapsibleState.Collapsed
                );
                exportsItem.iconPath = new vscode.ThemeIcon('symbol-method');
                items.push(exportsItem);
            }

            return Promise.resolve(items);
        } else {
            if (element.label?.toString().startsWith('Exports:')) {
                return Promise.resolve(
                    this.data.exports.slice(0, 10).map(exp => {
                        const item = new ImpactItem(exp, vscode.TreeItemCollapsibleState.None);
                        item.iconPath = new vscode.ThemeIcon('symbol-function');
                        return item;
                    })
                );
            }
        }

        return Promise.resolve([]);
    }
}

class ImpactItem extends vscode.TreeItem {
    constructor(
        public readonly label: string,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState
    ) {
        super(label, collapsibleState);
    }
}
