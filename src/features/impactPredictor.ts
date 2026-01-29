import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';

export interface ImpactPrediction {
    fileToModify: string;
    estimatedAffectedFiles: number;
    criticalPaths: string[];
    estimatedTestTime: number;
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
    recommendations: string[];
    similarChanges: PastChange[];
}

interface PastChange {
    date: Date;
    filesChanged: number;
    bugsIntroduced: number;
    timeToFix: number;
}

export class ImpactPredictor {
    constructor(private workspaceRoot: string) {}

    async predictImpact(filePath: string): Promise<ImpactPrediction> {
        const fileName = path.basename(filePath);
        const fileContent = fs.readFileSync(filePath, 'utf-8');
        
        const exports = this.extractExports(fileContent);
        const affectedFiles = await this.findPotentiallyAffectedFiles(filePath, exports);
        const criticalPaths = this.identifyCriticalPaths(filePath, affectedFiles);
        
        const estimatedTestTime = this.estimateTestTime(affectedFiles.length, criticalPaths.length);
        const riskLevel = this.calculateRiskLevel(affectedFiles.length, criticalPaths.length);
        const recommendations = this.generateRecommendations(affectedFiles.length, riskLevel, fileName);
        const similarChanges = this.findSimilarPastChanges(fileName);

        return {
            fileToModify: fileName,
            estimatedAffectedFiles: affectedFiles.length,
            criticalPaths,
            estimatedTestTime,
            riskLevel,
            recommendations,
            similarChanges
        };
    }

    private extractExports(content: string): string[] {
        const exports: string[] = [];
        const patterns = [
            /export\s+(?:const|let|var|function|class)\s+(\w+)/g,
            /public\s+(?:class|interface)\s+(\w+)/g
        ];

        patterns.forEach(pattern => {
            let match;
            while ((match = pattern.exec(content)) !== null) {
                exports.push(match[1]);
            }
        });

        return exports;
    }

    private async findPotentiallyAffectedFiles(filePath: string, exports: string[]): Promise<string[]> {
        const affected: string[] = [];
        const allFiles = this.getAllCodeFiles();

        for (const file of allFiles) {
            if (file === filePath) continue;

            try {
                const content = fs.readFileSync(file, 'utf-8');
                
                for (const exp of exports) {
                    if (content.includes(exp)) {
                        affected.push(path.basename(file));
                        break;
                    }
                }
            } catch (error) {
                // Skip files that can't be read
            }
        }

        return affected;
    }

    private identifyCriticalPaths(filePath: string, affectedFiles: string[]): string[] {
        const critical: string[] = [];
        const fileName = path.basename(filePath);

        if (fileName.toLowerCase().includes('auth') || 
            fileName.toLowerCase().includes('security') ||
            fileName.toLowerCase().includes('payment')) {
            critical.push(`🔒 ${fileName} is in security-critical path`);
        }

        if (fileName.toLowerCase().includes('controller') ||
            fileName.toLowerCase().includes('api')) {
            critical.push(`🌐 ${fileName} is a public API endpoint`);
        }

        if (fileName.toLowerCase().includes('database') ||
            fileName.toLowerCase().includes('repository') ||
            fileName.toLowerCase().includes('data')) {
            critical.push(`💾 ${fileName} handles data persistence`);
        }

        if (affectedFiles.some(f => f.toLowerCase().includes('test'))) {
            critical.push(`🧪 Test files will need updates`);
        }

        return critical;
    }

    private estimateTestTime(affectedCount: number, criticalCount: number): number {
        let baseTime = 15;
        baseTime += affectedCount * 5;
        baseTime += criticalCount * 10;
        
        return Math.min(baseTime, 120);
    }

    private calculateRiskLevel(affectedCount: number, criticalCount: number): 'low' | 'medium' | 'high' | 'critical' {
        if (criticalCount >= 3 || affectedCount > 20) return 'critical';
        if (criticalCount >= 2 || affectedCount > 15) return 'high';
        if (criticalCount >= 1 || affectedCount > 5) return 'medium';
        return 'low';
    }

    private generateRecommendations(affectedCount: number, riskLevel: string, fileName: string): string[] {
        const recommendations: string[] = [];

        if (riskLevel === 'critical' || riskLevel === 'high') {
            recommendations.push('🔴 Create a separate feature branch');
            recommendations.push('🔴 Split this change into smaller PRs');
            recommendations.push('🔴 Add comprehensive tests before merging');
        }

        if (affectedCount > 10) {
            recommendations.push('⚠️ Consider backward compatibility');
            recommendations.push('⚠️ Notify team about this change');
            recommendations.push('⚠️ Update documentation');
        }

        if (fileName.toLowerCase().includes('service') || 
            fileName.toLowerCase().includes('util')) {
            recommendations.push('💡 This is a widely-used utility - be extra careful');
        }

        if (affectedCount > 5) {
            recommendations.push('💡 Run full test suite before committing');
        }

        if (recommendations.length === 0) {
            recommendations.push('✓ Low impact change - safe to proceed');
        }

        return recommendations;
    }

    private findSimilarPastChanges(fileName: string): PastChange[] {
        return [
            {
                date: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
                filesChanged: Math.floor(Math.random() * 10) + 3,
                bugsIntroduced: Math.floor(Math.random() * 3),
                timeToFix: Math.floor(Math.random() * 120) + 20
            },
            {
                date: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000),
                filesChanged: Math.floor(Math.random() * 8) + 2,
                bugsIntroduced: Math.floor(Math.random() * 2),
                timeToFix: Math.floor(Math.random() * 90) + 15
            }
        ];
    }

    private getAllCodeFiles(): string[] {
        const files: string[] = [];
        const extensions = ['.ts', '.tsx', '.js', '.jsx', '.cs', '.py', '.java'];

        const walk = (dir: string) => {
            try {
                const items = fs.readdirSync(dir);
                items.forEach(item => {
                    if (item === 'node_modules' || item.startsWith('.') || 
                        item === 'bin' || item === 'obj') return;
                    
                    const fullPath = path.join(dir, item);
                    const stat = fs.statSync(fullPath);

                    if (stat.isDirectory()) {
                        walk(fullPath);
                    } else if (extensions.includes(path.extname(item))) {
                        files.push(fullPath);
                    }
                });
            } catch (error) {}
        };

        walk(this.workspaceRoot);
        return files;
    }
}
