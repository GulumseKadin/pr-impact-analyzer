import * as fs from 'fs';
import * as path from 'path';
import { DotNetAnalyzer } from './dotnetAnalyzer';

export interface AnalysisResult {
    sourceFile: string;
    affectedFiles: AffectedFile[];
    totalImpact: number;
    riskLevel: 'low' | 'medium' | 'high';
    exports: string[];
    dependencies: string[];
    language: 'typescript' | 'javascript' | 'csharp' | 'other' | 'multiple';
}

export interface AffectedFile {
    path: string;
    reason: string;
    lineNumber?: number;
}

export class CodeAnalyzer {
    private fileCache: Map<string, string> = new Map();
    private dotnetAnalyzer: DotNetAnalyzer;

    constructor(private workspaceRoot: string) {
        this.dotnetAnalyzer = new DotNetAnalyzer(workspaceRoot);
    }

    async analyzeFile(filePath: string): Promise<AnalysisResult> {
        const content = this.readFile(filePath);
        const language = this.detectLanguage(filePath);
        let exports: string[] = [];
        let affectedFiles: AffectedFile[] = [];

        if (language === 'csharp') {
            const analysis = this.dotnetAnalyzer.analyzeCSharpFile(filePath);
            exports = [...analysis.classes, ...analysis.interfaces, ...analysis.methods];
            const dependencies = this.dotnetAnalyzer.findDependencies(filePath);
            
            affectedFiles = dependencies.map(dep => ({
                path: dep,
                reason: `Uses namespace from this file`
            }));
        } else {
            exports = this.extractExports(content, filePath);
            affectedFiles = await this.findAffectedFiles(filePath, exports);
        }

        const totalImpact = affectedFiles.length;
        const riskLevel = this.calculateRisk(totalImpact);

        return {
            sourceFile: filePath,
            affectedFiles,
            totalImpact,
            riskLevel,
            exports,
            dependencies: [],
            language
        };
    }

    private detectLanguage(filePath: string): 'typescript' | 'javascript' | 'csharp' | 'other' {
        const ext = path.extname(filePath);
        if (ext === '.ts' || ext === '.tsx') return 'typescript';
        if (ext === '.js' || ext === '.jsx') return 'javascript';
        if (ext === '.cs') return 'csharp';
        return 'other';
    }

    async analyzeMultipleFiles(files: string[]): Promise<AnalysisResult> {
        const allAffected = new Map<string, AffectedFile>();
        const allExports: string[] = [];
        const sourceFiles: string[] = [];

        for (const file of files) {
            try {
                const result = await this.analyzeFile(file);
                sourceFiles.push(path.basename(file));
                allExports.push(...result.exports);
                
                result.affectedFiles.forEach(af => {
                    if (!allAffected.has(af.path)) {
                        allAffected.set(af.path, af);
                    }
                });
            } catch (error) {
                console.error(`Error analyzing ${file}:`, error);
            }
        }

        const affectedFiles = Array.from(allAffected.values());
        const totalImpact = affectedFiles.length;

        return {
            sourceFile: `${files.length} changed files: ${sourceFiles.join(', ')}`,
            affectedFiles,
            totalImpact,
            riskLevel: this.calculateRisk(totalImpact),
            exports: allExports,
            dependencies: [],
            language: 'multiple'
        };
    }

    private extractExports(content: string, filePath: string): string[] {
        const exports: string[] = [];
        const lines = content.split('\n');

        const exportPatterns = [
            /export\s+(?:const|let|var|function|class)\s+(\w+)/g,
            /export\s+default\s+(?:function\s+)?(\w+)/g,
            /export\s*{([^}]+)}/g
        ];

        lines.forEach((line, index) => {
            exportPatterns.forEach(pattern => {
                const matches = line.matchAll(pattern);
                for (const match of matches) {
                    if (match[1]) {
                        const names = match[1].split(',').map(n => n.trim());
                        exports.push(...names);
                    }
                }
            });
        });

        return [...new Set(exports)];
    }

    private async findAffectedFiles(sourceFile: string, exports: string[]): Promise<AffectedFile[]> {
        const affected: AffectedFile[] = [];
        const allFiles = this.getAllCodeFiles();
        const sourceName = path.basename(sourceFile, path.extname(sourceFile));

        for (const file of allFiles) {
            if (file === sourceFile) continue;

            const content = this.readFile(file);
            const imports = this.extractImports(content);

            const relevantImports = imports.filter(imp => 
                imp.from.includes(sourceName) || imp.from.includes(path.basename(sourceFile))
            );

            if (relevantImports.length > 0) {
                relevantImports.forEach(imp => {
                    const importedSymbols = imp.symbols.filter(s => exports.includes(s));
                    if (importedSymbols.length > 0) {
                        affected.push({
                            path: file,
                            reason: `Imports: ${importedSymbols.join(', ')}`,
                            lineNumber: imp.lineNumber
                        });
                    }
                });
            }
        }

        return affected;
    }

    private extractImports(content: string): Array<{from: string, symbols: string[], lineNumber: number}> {
        const imports: Array<{from: string, symbols: string[], lineNumber: number}> = [];
        const lines = content.split('\n');

        lines.forEach((line, index) => {
            const namedImportMatch = line.match(/import\s+{([^}]+)}\s+from\s+['"]([^'"]+)['"]/);
            if (namedImportMatch) {
                const symbols = namedImportMatch[1].split(',').map(s => s.trim());
                imports.push({
                    from: namedImportMatch[2],
                    symbols,
                    lineNumber: index + 1
                });
            }

            const defaultImportMatch = line.match(/import\s+(\w+)\s+from\s+['"]([^'"]+)['"]/);
            if (defaultImportMatch) {
                imports.push({
                    from: defaultImportMatch[2],
                    symbols: [defaultImportMatch[1]],
                    lineNumber: index + 1
                });
            }
        });

        return imports;
    }

    private getAllCodeFiles(): string[] {
        const files: string[] = [];
        const extensions = ['.ts', '.tsx', '.js', '.jsx', '.py', '.java', '.cs'];

        const walk = (dir: string) => {
            try {
                const items = fs.readdirSync(dir);
                items.forEach(item => {
                    if (item === 'node_modules' || item.startsWith('.') || item === 'bin' || item === 'obj') return;
                    
                    const fullPath = path.join(dir, item);
                    const stat = fs.statSync(fullPath);

                    if (stat.isDirectory()) {
                        walk(fullPath);
                    } else if (extensions.includes(path.extname(item))) {
                        files.push(fullPath);
                    }
                });
            } catch (error) {
                console.error('Walk error:', error);
            }
        };

        walk(this.workspaceRoot);
        return files;
    }

    private readFile(filePath: string): string {
        if (this.fileCache.has(filePath)) {
            return this.fileCache.get(filePath)!;
        }

        try {
            const content = fs.readFileSync(filePath, 'utf-8');
            this.fileCache.set(filePath, content);
            return content;
        } catch (error) {
            return '';
        }
    }

    private calculateRisk(impactCount: number): 'low' | 'medium' | 'high' {
        const config = this.getConfig();
        const thresholds = config.riskThresholds;
        
        if (impactCount > thresholds.medium) return 'high';
        if (impactCount > thresholds.low) return 'medium';
        return 'low';
    }

    private getConfig() {
        return {
            riskThresholds: {
                low: 5,
                medium: 15
            }
        };
    }
}
