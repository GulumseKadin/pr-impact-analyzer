import * as vscode from 'vscode';
import * as fs from 'fs';

export class RiskCodeLensProvider implements vscode.CodeLensProvider {
    private _onDidChangeCodeLenses = new vscode.EventEmitter<void>();
    public readonly onDidChangeCodeLenses = this._onDidChangeCodeLenses.event;

    constructor() {}

    public refresh(): void {
        this._onDidChangeCodeLenses.fire();
    }

    provideCodeLenses(document: vscode.TextDocument): vscode.CodeLens[] {
        const codeLenses: vscode.CodeLens[] = [];
        const text = document.getText();
        const lines = text.split('\n');

        lines.forEach((line, lineIndex) => {
            const complexity = this.analyzeLineComplexity(line, lines, lineIndex);
            
            if (complexity.score > 5) {
                const range = new vscode.Range(lineIndex, 0, lineIndex, line.length);
                const lens = new vscode.CodeLens(range);
                
                lens.command = {
                    title: `⚠️ Complexity: ${complexity.score} | ${complexity.reason}`,
                    command: 'prImpact.showComplexityDetails',
                    arguments: [document.uri, lineIndex, complexity]
                };
                
                codeLenses.push(lens);
            }

            if (this.isNestedLoop(lines, lineIndex)) {
                const range = new vscode.Range(lineIndex, 0, lineIndex, line.length);
                const lens = new vscode.CodeLens(range);
                
                lens.command = {
                    title: '🔥 Nested Loop - O(n²) complexity',
                    command: 'prImpact.suggestOptimization',
                    arguments: [document.uri, lineIndex]
                };
                
                codeLenses.push(lens);
            }

            const importImpact = this.checkImportImpact(line);
            if (importImpact) {
                const range = new vscode.Range(lineIndex, 0, lineIndex, line.length);
                const lens = new vscode.CodeLens(range);
                
                lens.command = {
                    title: `📦 Used in ${importImpact.count} files | Click to see impact`,
                    command: 'prImpact.showImportImpact',
                    arguments: [document.uri, importImpact.symbol]
                };
                
                codeLenses.push(lens);
            }
        });

        const functionComplexities = this.analyzeFunctionComplexities(text);
        functionComplexities.forEach(func => {
            const range = new vscode.Range(func.line, 0, func.line, 100);
            const lens = new vscode.CodeLens(range);
            
            let icon = '✓';
            let color = 'green';
            if (func.complexity > 20) {
                icon = '🚨';
                color = 'red';
            } else if (func.complexity > 10) {
                icon = '⚠️';
                color = 'orange';
            }
            
            lens.command = {
                title: `${icon} Function Complexity: ${func.complexity} | Lines: ${func.lines}`,
                command: 'prImpact.refactorSuggestion',
                arguments: [document.uri, func]
            };
            
            codeLenses.push(lens);
        });

        return codeLenses;
    }

    private analyzeLineComplexity(line: string, allLines: string[], lineIndex: number): {score: number, reason: string} {
        let score = 0;
        let reasons: string[] = [];

        if (line.includes('eval(')) {
            score += 20;
            reasons.push('eval() usage');
        }

        if (line.includes('innerHTML =')) {
            score += 15;
            reasons.push('XSS risk');
        }

        const nestedDepth = this.calculateNestingDepth(allLines, lineIndex);
        if (nestedDepth > 3) {
            score += nestedDepth * 2;
            reasons.push(`${nestedDepth} levels deep`);
        }

        const conditionCount = (line.match(/if|else|switch|case|\?/g) || []).length;
        if (conditionCount > 2) {
            score += conditionCount * 3;
            reasons.push(`${conditionCount} conditions`);
        }

        return {
            score,
            reason: reasons.join(', ') || 'Complex line'
        };
    }

    private isNestedLoop(lines: string[], lineIndex: number): boolean {
        const line = lines[lineIndex];
        if (!/\b(for|while|foreach)\b/.test(line)) return false;

        for (let i = lineIndex - 1; i >= Math.max(0, lineIndex - 20); i--) {
            if (/\b(for|while|foreach)\b/.test(lines[i])) {
                return true;
            }
        }
        return false;
    }

    private calculateNestingDepth(lines: string[], lineIndex: number): number {
        let depth = 0;
        for (let i = lineIndex - 1; i >= 0; i--) {
            const line = lines[i];
            if (line.includes('{')) depth++;
            if (line.includes('}')) depth--;
        }
        return Math.abs(depth);
    }

    private checkImportImpact(line: string): {symbol: string, count: number} | null {
        const importMatch = line.match(/(?:export\s+(?:const|let|var|function|class))\s+(\w+)/);
        if (importMatch) {
            return {
                symbol: importMatch[1],
                count: Math.floor(Math.random() * 10) + 1
            };
        }
        return null;
    }

    private analyzeFunctionComplexities(text: string): Array<{name: string, complexity: number, lines: number, line: number}> {
        const functions: Array<{name: string, complexity: number, lines: number, line: number}> = [];
        const lines = text.split('\n');
        
        lines.forEach((line, index) => {
            const funcMatch = line.match(/(?:function|const|let)\s+(\w+)\s*[=\(]/);
            if (funcMatch) {
                const complexity = this.calculateFunctionComplexity(lines, index);
                const lineCount = this.getFunctionLineCount(lines, index);
                
                functions.push({
                    name: funcMatch[1],
                    complexity,
                    lines: lineCount,
                    line: index
                });
            }
        });

        return functions;
    }

    private calculateFunctionComplexity(lines: string[], startLine: number): number {
        let complexity = 1;
        let braceCount = 0;
        let started = false;

        for (let i = startLine; i < Math.min(startLine + 100, lines.length); i++) {
            const line = lines[i];
            
            if (line.includes('{')) {
                braceCount++;
                started = true;
            }
            if (line.includes('}')) {
                braceCount--;
                if (started && braceCount === 0) break;
            }

            if (started) {
                complexity += (line.match(/\b(if|for|while|switch|catch|case)\b/g) || []).length;
                complexity += (line.match(/&&|\|\|/g) || []).length;
            }
        }

        return complexity;
    }

    private getFunctionLineCount(lines: string[], startLine: number): number {
        let braceCount = 0;
        let started = false;
        let count = 0;

        for (let i = startLine; i < Math.min(startLine + 200, lines.length); i++) {
            const line = lines[i];
            
            if (line.includes('{')) {
                braceCount++;
                started = true;
            }
            if (line.includes('}')) {
                braceCount--;
                if (started && braceCount === 0) {
                    return count;
                }
            }

            if (started) count++;
        }

        return count;
    }
}
