import * as fs from 'fs';
import * as path from 'path';

export interface DuplicationResult {
    duplications: Duplication[];
    totalDuplicatedLines: number;
    potentialSavings: number;
}

export interface Duplication {
    file1: string;
    file2: string;
    startLine1: number;
    startLine2: number;
    lineCount: number;
    similarity: number;
    code: string;
    suggestion: string;
}

export class DuplicationDetector {
    private minLineCount = 3; // Daha hassas: 3 satır
    private similarityThreshold = 0.75; // Daha hassas: %75

    constructor(private workspaceRoot: string) {}

    async detectDuplications(): Promise<DuplicationResult> {
        const files = this.getAllCodeFiles();
        const duplications: Duplication[] = [];

        // Her dosyayı diğer dosyalarla karşılaştır
        for (let i = 0; i < files.length; i++) {
            for (let j = i + 1; j < files.length; j++) {
                const dupes = await this.compareFiles(files[i], files[j]);
                duplications.push(...dupes);
            }
        }

        // Aynı dosya içinde de ara
        for (const file of files) {
            const selfDupes = await this.findSelfDuplication(file);
            duplications.push(...selfDupes);
        }

        duplications.sort((a, b) => b.lineCount - a.lineCount);

        const totalLines = duplications.reduce((sum, d) => sum + d.lineCount, 0);
        const savings = totalLines * 2;

        return {
            duplications: duplications.slice(0, 50), // İlk 50
            totalDuplicatedLines: totalLines,
            potentialSavings: savings
        };
    }

    private async findSelfDuplication(file: string): Promise<Duplication[]> {
        try {
            const content = fs.readFileSync(file, 'utf-8');
            const lines = content.split('\n');
            const duplications: Duplication[] = [];

            for (let i = 0; i < lines.length - this.minLineCount; i++) {
                for (let j = i + this.minLineCount; j < lines.length - this.minLineCount; j++) {
                    const block1 = lines.slice(i, i + this.minLineCount).join('\n');
                    const block2 = lines.slice(j, j + this.minLineCount).join('\n');
                    
                    if (this.normalizeCode(block1) === this.normalizeCode(block2)) {
                        duplications.push({
                            file1: path.basename(file),
                            file2: path.basename(file) + ' (same file)',
                            startLine1: i + 1,
                            startLine2: j + 1,
                            lineCount: this.minLineCount,
                            similarity: 100,
                            code: block1.substring(0, 200),
                            suggestion: 'Extract to a function to avoid duplication'
                        });
                        
                        j += this.minLineCount; // Skip ahead
                    }
                }
            }

            return duplications;
        } catch (error) {
            return [];
        }
    }

    private async compareFiles(file1: string, file2: string): Promise<Duplication[]> {
        try {
            const content1 = fs.readFileSync(file1, 'utf-8');
            const content2 = fs.readFileSync(file2, 'utf-8');

            const lines1 = this.normalizeCode(content1).split('\n');
            const lines2 = this.normalizeCode(content2).split('\n');

            return this.findDuplicateBlocks(file1, file2, lines1, lines2);
        } catch (error) {
            return [];
        }
    }

    private normalizeCode(code: string): string {
        return code
            .replace(/\/\/.*$/gm, '')
            .replace(/\/\*[\s\S]*?\*\//g, '')
            .replace(/\s+/g, ' ')
            .trim();
    }

    private findDuplicateBlocks(
        file1: string, 
        file2: string, 
        lines1: string[], 
        lines2: string[]
    ): Duplication[] {
        const duplications: Duplication[] = [];

        for (let i = 0; i < lines1.length - this.minLineCount; i++) {
            for (let j = 0; j < lines2.length - this.minLineCount; j++) {
                const match = this.compareBlocks(lines1, lines2, i, j);
                
                if (match.lineCount >= this.minLineCount && 
                    match.similarity >= this.similarityThreshold) {
                    
                    const originalCode = fs.readFileSync(file1, 'utf-8').split('\n')
                        .slice(i, i + match.lineCount)
                        .join('\n');

                    duplications.push({
                        file1: path.basename(file1),
                        file2: path.basename(file2),
                        startLine1: i + 1,
                        startLine2: j + 1,
                        lineCount: match.lineCount,
                        similarity: Math.round(match.similarity * 100),
                        code: originalCode.substring(0, 200),
                        suggestion: this.generateSuggestion(
                            path.basename(file1),
                            path.basename(file2),
                            match.lineCount
                        )
                    });
                }
            }
        }

        return duplications;
    }

    private compareBlocks(
        lines1: string[], 
        lines2: string[], 
        start1: number, 
        start2: number
    ): {lineCount: number, similarity: number} {
        let lineCount = 0;
        let matchingLines = 0;

        while (start1 + lineCount < lines1.length && 
               start2 + lineCount < lines2.length && 
               lineCount < 50) {
            
            const similarity = this.calculateSimilarity(
                lines1[start1 + lineCount],
                lines2[start2 + lineCount]
            );

            if (similarity < this.similarityThreshold) break;

            if (similarity > 0.9) matchingLines++;
            lineCount++;
        }

        const avgSimilarity = lineCount > 0 ? matchingLines / lineCount : 0;

        return {
            lineCount,
            similarity: avgSimilarity
        };
    }

    private calculateSimilarity(line1: string, line2: string): number {
        if (line1 === line2) return 1.0;
        if (!line1 || !line2) return 0.0;

        const len1 = line1.length;
        const len2 = line2.length;
        const maxLen = Math.max(len1, len2);

        if (maxLen === 0) return 1.0;

        const distance = this.levenshteinDistance(line1, line2);
        return 1 - (distance / maxLen);
    }

    private levenshteinDistance(str1: string, str2: string): number {
        const matrix: number[][] = [];

        for (let i = 0; i <= str2.length; i++) {
            matrix[i] = [i];
        }

        for (let j = 0; j <= str1.length; j++) {
            matrix[0][j] = j;
        }

        for (let i = 1; i <= str2.length; i++) {
            for (let j = 1; j <= str1.length; j++) {
                if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
                    matrix[i][j] = matrix[i - 1][j - 1];
                } else {
                    matrix[i][j] = Math.min(
                        matrix[i - 1][j - 1] + 1,
                        matrix[i][j - 1] + 1,
                        matrix[i - 1][j] + 1
                    );
                }
            }
        }

        return matrix[str2.length][str1.length];
    }

    private generateSuggestion(file1: string, file2: string, lineCount: number): string {
        const suggestions = [
            `Extract ${lineCount} lines to a shared utility function`,
            `Create a base class in a common module`,
            `Move to a shared helper file`,
            `Consider using a design pattern (Strategy/Template Method)`
        ];

        if (lineCount > 20) {
            return suggestions[1];
        } else if (lineCount > 10) {
            return suggestions[0];
        } else {
            return suggestions[2];
        }
    }

    private getAllCodeFiles(): string[] {
        const files: string[] = [];
        const extensions = ['.ts', '.tsx', '.js', '.jsx', '.cs', '.py', '.java', '.go', '.php', '.rb'];

        const walk = (dir: string) => {
            try {
                const items = fs.readdirSync(dir);
                items.forEach(item => {
                    // SKIP ALL DEPENDENCY/BUILD/CACHE FOLDERS
                    const skipFolders = [
                        // JavaScript/Node.js
                        'node_modules', '.next', '.nuxt', 'dist', 'build', 'out', '.cache',
                        
                        // .NET (C#/F#/VB.NET)
                        'bin', 'obj', 'packages', '.vs', '.vscode', 
                        'Debug', 'Release', 'x64', 'x86', 'AnyCPU',
                        'TestResults', '.nuget', 'NuGet',
                        
                        // Java/Maven/Gradle
                        'target', '.gradle', '.m2', 'build', 'classes',
                        
                        // Python
                        '__pycache__', '.venv', 'venv', 'env', '.env',
                        'site-packages', '.pytest_cache', '.mypy_cache',
                        'eggs', '.eggs', 'dist', 'build',
                        
                        // Go
                        'vendor',
                        
                        // PHP/Composer
                        'vendor',
                        
                        // Ruby
                        'vendor', 'bundle',
                        
                        // General
                        '.git', '.svn', '.hg',
                        'coverage', '.nyc_output',
                        'bower_components', 'jspm_packages'
                    ];
                    
                    // Case-insensitive check
                    if (skipFolders.some(skip => item.toLowerCase() === skip.toLowerCase()) || 
                        item.startsWith('.')) {
                        return;
                    }
                    
                    const fullPath = path.join(dir, item);
                    const stat = fs.statSync(fullPath);

                    if (stat.isDirectory()) {
                        walk(fullPath);
                    } else if (extensions.includes(path.extname(item).toLowerCase())) {
                        // Only YOUR code
                        files.push(fullPath);
                    }
                });
            } catch (error) {}
        };

        walk(this.workspaceRoot);
        return files.slice(0, 100); // Max 100 files
    }
}
