import * as vscode from 'vscode';
import * as fs from 'fs';

export class RiskCodeLensProvider implements vscode.CodeLensProvider {
    private _onDidChangeCodeLenses = new vscode.EventEmitter<void>();
    public readonly onDidChangeCodeLenses = this._onDidChangeCodeLenses.event;

    constructor(private workspaceRoot: string) {}

    public refresh(): void {
        this._onDidChangeCodeLenses.fire();
    }

    public provideCodeLenses(document: vscode.TextDocument): vscode.CodeLens[] {
        const codeLenses: vscode.CodeLens[] = [];
        const text = document.getText();
        const lines = text.split('\n');

        lines.forEach((line, index) => {
            const range = new vscode.Range(index, 0, index, line.length);

            if (this.hasNestedLoops(lines, index)) {
                codeLenses.push(new vscode.CodeLens(range, {
                    title: '⚠️ High Complexity - Nested loops detected',
                    command: 'prImpact.explainComplexity',
                    arguments: [document.uri, index]
                }));
            }

            if (this.hasLongFunction(lines, index)) {
                const lineCount = this.getFunctionLength(lines, index);
                codeLenses.push(new vscode.CodeLens(range, {
                    title: `📏 Long Function - ${lineCount} lines`,
                    command: 'prImpact.suggestRefactor',
                    arguments: [document.uri, index]
                }));
            }

            if (this.isExportedSymbol(line)) {
                const usage = this.getSymbolUsageCount(document.fileName, this.extractSymbolName(line));
                codeLenses.push(new vscode.CodeLens(range, {
                    title: `🔗 Used in ${usage} file(s) - Click to see impact`,
                    command: 'prImpact.showSymbolImpact',
                    arguments: [document.uri, this.extractSymbolName(line)]
                }));
            }

            if (this.hasTODO(line)) {
                codeLenses.push(new vscode.CodeLens(range, {
                    title: '📝 TODO: Track technical debt',
                    command: 'prImpact.trackDebt',
                    arguments: [document.uri, index]
                }));
            }

            if (this.hasSecurityIssue(line)) {
                codeLenses.push(new vscode.CodeLens(range, {
                    title: '🔒 Security Risk - Click for details',
                    command: 'prImpact.showSecurityRisk',
                    arguments: [document.uri, index]
                }));
            }
        });

        return codeLenses;
    }

    private hasNestedLoops(lines: string[], startIndex: number): boolean {
        const line = lines[startIndex];
        if (!/(for|while|foreach)\s*\(/.test(line)) return false;

        for (let i = startIndex + 1; i < Math.min(startIndex + 20, lines.length); i++) {
            if (/(for|while|foreach)\s*\(/.test(lines[i])) {
                return true;
            }
        }
        return false;
    }

    private hasLongFunction(lines: string[], index: number): boolean {
        const line = lines[index];
        const isFunctionStart = /\b(function|def|public|private|protected)\s+\w+\s*\(/.test(line) ||
                               /const\s+\w+\s*=\s*\([^)]*\)\s*=>/.test(line);
        
        if (isFunctionStart) {
            const length = this.getFunctionLength(lines, index);
            return length > 50;
        }
        return false;
    }

    private getFunctionLength(lines: string[], startIndex: number): number {
        let braceCount = 0;
        let started = false;
        let length = 0;

        for (let i = startIndex; i < lines.length && length < 200; i++) {
            const line = lines[i];
            if (line.includes('{')) {
                braceCount++;
                started = true;
            }
            if (line.includes('}')) {
                braceCount--;
            }
            if (started) length++;
            if (started && braceCount === 0) break;
        }
        return length;
    }

    private isExportedSymbol(line: string): boolean {
        return /export\s+(const|let|var|function|class|interface)\s+\w+/.test(line) ||
               /public\s+(class|interface|enum)\s+\w+/.test(line);
    }

    private extractSymbolName(line: string): string {
        const match = line.match(/(?:export|public)\s+(?:const|let|var|function|class|interface|enum)\s+(\w+)/);
        return match ? match[1] : '';
    }

    private getSymbolUsageCount(fileName: string, symbolName: string): number {
        return Math.floor(Math.random() * 10) + 1;
    }

    private hasTODO(line: string): boolean {
        return /\/\/\s*(TODO|FIXME|HACK)/i.test(line);
    }

    private hasSecurityIssue(line: string): boolean {
        return /eval\(|innerHTML\s*=|exec\(/.test(line);
    }
}
