import * as vscode from 'vscode';
import * as path from 'path';

export class ChangedFilesTreeProvider implements vscode.TreeDataProvider<ChangedFileItem> {
    private _onDidChangeTreeData = new vscode.EventEmitter<ChangedFileItem | undefined | null>();
    readonly onDidChangeTreeData = this._onDidChangeTreeData.event;
    private files: string[] = [];

    updateData(files: string[]) {
        this.files = files;
        this._onDidChangeTreeData.fire(undefined);
    }

    getTreeItem(element: ChangedFileItem): vscode.TreeItem {
        return element;
    }

    getChildren(element?: ChangedFileItem): Thenable<ChangedFileItem[]> {
        if (element) {
            return Promise.resolve([]);
        }

        if (this.files.length === 0) {
            return Promise.resolve([]);
        }

        const items = this.files.map(file => {
            const item = new ChangedFileItem(
                path.basename(file),
                file,
                vscode.TreeItemCollapsibleState.None
            );
            
            item.iconPath = new vscode.ThemeIcon('file-code', new vscode.ThemeColor('charts.yellow'));
            
            item.command = {
                command: 'vscode.open',
                title: 'Open File',
                arguments: [vscode.Uri.file(file)]
            };

            return item;
        });

        return Promise.resolve(items);
    }
}

class ChangedFileItem extends vscode.TreeItem {
    constructor(
        public readonly label: string,
        public readonly filePath: string,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState
    ) {
        super(label, collapsibleState);
        this.tooltip = `${filePath}\n\n✏️ Modified in current branch`;
        this.description = '(modified)';
    }
}
