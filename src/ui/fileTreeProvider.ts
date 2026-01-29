import * as vscode from 'vscode';
import * as path from 'path';
import { AffectedFile } from '../analyzer/codeAnalyzer';

export class FileTreeProvider implements vscode.TreeDataProvider<FileItem> {
    private _onDidChangeTreeData = new vscode.EventEmitter<FileItem | undefined | null>();
    readonly onDidChangeTreeData = this._onDidChangeTreeData.event;
    private files: AffectedFile[] = [];

    updateData(files: AffectedFile[] | string[]) {
        if (files.length > 0 && typeof files[0] === 'string') {
            this.files = (files as string[]).map(f => ({
                path: f,
                reason: 'Changed file'
            }));
        } else {
            this.files = files as AffectedFile[];
        }
        this._onDidChangeTreeData.fire(undefined);
    }

    getTreeItem(element: FileItem): vscode.TreeItem {
        return element;
    }

    getChildren(element?: FileItem): Thenable<FileItem[]> {
        if (element) {
            return Promise.resolve([]);
        }

        if (this.files.length === 0) {
            return Promise.resolve([]);
        }

        const items = this.files.map(file => {
            const item = new FileItem(
                path.basename(file.path),
                file.path,
                file.reason,
                vscode.TreeItemCollapsibleState.None
            );
            
            item.iconPath = new vscode.ThemeIcon('file-code');
            
            const args: any[] = [vscode.Uri.file(file.path)];
            
            if (file.lineNumber) {
                args.push({
                    selection: new vscode.Range(
                        new vscode.Position(file.lineNumber - 1, 0),
                        new vscode.Position(file.lineNumber - 1, 0)
                    )
                });
            }
            
            item.command = {
                command: 'vscode.open',
                title: 'Open File',
                arguments: args
            };

            return item;
        });

        return Promise.resolve(items);
    }
}

class FileItem extends vscode.TreeItem {
    constructor(
        public readonly label: string,
        public readonly filePath: string,
        public readonly reason: string,
        public readonly collapsibleState: vscode.TreeItemCollapsibleState
    ) {
        super(label, collapsibleState);
        this.tooltip = `${filePath}\n\n${reason}`;
        this.description = reason;
    }
}
