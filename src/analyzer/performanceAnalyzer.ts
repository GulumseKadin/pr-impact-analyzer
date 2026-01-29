import * as fs from 'fs';
import * as path from 'path';

export interface PerformanceAnalysis {
    impacts: PerformanceImpact[];
    bundleSizeEstimate: number;
    recommendations: string[];
    overallScore: number;
}

export interface PerformanceImpact {
    file: string;
    type: string;
    severity: 'critical' | 'high' | 'medium' | 'low';
    description: string;
    estimatedImpact: string;
    line?: number;
}

export class PerformanceAnalyzer {
    private performancePatterns = [
        {
            pattern: /for\s*\([^)]*\)\s*{[^}]*for\s*\(/g,
            type: 'Nested Loop',
            severity: 'critical' as const,
            description: 'Nested loops detected - O(n²) or worse complexity',
            impact: 'Response time increases quadratically with data size'
        },
        {
            pattern: /while\s*\([^)]*\)\s*{[^}]*while\s*\(/g,
            type: 'Nested While Loop',
            severity: 'critical' as const,
            description: 'Nested while loops - potential infinite loop risk',
            impact: 'High CPU usage, may freeze UI'
        },
        {
            pattern: /\.map\([^)]+\)\.filter\(/g,
            type: 'Chained Array Operations',
            severity: 'medium' as const,
            description: 'Multiple array iterations - inefficient',
            impact: 'Consider reduce() or for...of to combine operations'
        },
        {
            pattern: /\.forEach\([^)]+\)\s*{[^}]*\.push\(/g,
            type: 'forEach with push',
            severity: 'low' as const,
            description: 'Use map() instead of forEach + push',
            impact: 'Less readable and slightly slower'
        },
        {
            pattern: /document\.querySelector[^)]*\)\s*{/g,
            type: 'DOM Query in Loop',
            severity: 'high' as const,
            description: 'DOM queries should be cached',
            impact: 'Causes layout thrashing and reflows'
        },
        {
            pattern: /console\.log\(/g,
            type: 'Console.log in Production',
            severity: 'low' as const,
            description: 'Console logs impact performance',
            impact: 'Remove or use conditional logging'
        },
        {
            pattern: /JSON\.parse\(JSON\.stringify/g,
            type: 'Deep Clone Anti-pattern',
            severity: 'medium' as const,
            description: 'Inefficient object cloning method',
            impact: 'Use structuredClone() or proper deep clone library'
        },
        {
            pattern: /setInterval\(/g,
            type: 'Polling Detected',
            severity: 'medium' as const,
            description: 'setInterval creates continuous overhead',
            impact: 'Consider WebSockets, SSE, or event-driven approach'
        },
        {
            pattern: /new\s+Date\([^)]*\)\s*\.\s*getTime\(\)/g,
            type: 'Inefficient Timestamp',
            severity: 'low' as const,
            description: 'Use Date.now() instead',
            impact: 'Minor performance improvement'
        },
        {
            pattern: /try\s*{[^}]*}\s*catch/g,
            type: 'Try-Catch Usage',
            severity: 'low' as const,
            description: 'Try-catch has performance cost',
            impact: 'Use sparingly, validate input instead'
        },
        {
            pattern: /eval\(/g,
            type: 'eval() Usage',
            severity: 'critical' as const,
            description: 'eval() is extremely slow and dangerous',
            impact: 'Avoid at all costs - use proper parsing'
        },
        {
            pattern: /innerHTML\s*=/g,
            type: 'innerHTML Assignment',
            severity: 'medium' as const,
            description: 'innerHTML causes full reparse',
            impact: 'Use createElement() or insertAdjacentHTML()'
        },
        {
            pattern: /SELECT.*FROM/gi,
            type: 'SELECT Query',
            severity: 'high' as const,
            description: 'Selecting all columns',
            impact: 'Specify only needed columns'
        },
        {
            pattern: /await.*?for\s*\(/g,
            type: 'Sequential Async',
            severity: 'high' as const,
            description: 'Sequential async operations in loop',
            impact: 'Use Promise.all() for parallel execution'
        }
    ];

    constructor(private workspaceRoot: string) {}

    analyzeFile(filePath: string): PerformanceAnalysis {
        const content = fs.readFileSync(filePath, 'utf-8');
        const lines = content.split('\n');
        const impacts: PerformanceImpact[] = [];

        lines.forEach((line, index) => {
            this.performancePatterns.forEach(pattern => {
                if (pattern.pattern.test(line)) {
                    impacts.push({
                        file: path.basename(filePath),
                        type: pattern.type,
                        severity: pattern.severity,
                        description: pattern.description,
                        estimatedImpact: pattern.impact,
                        line: index + 1
                    });
                }
            });
        });

        const bundleSizeEstimate = this.estimateBundleSize(content);
        const recommendations = this.generateRecommendations(impacts, bundleSizeEstimate);
        const overallScore = this.calculatePerformanceScore(impacts);

        return {
            impacts,
            bundleSizeEstimate,
            recommendations,
            overallScore
        };
    }

    analyzeChanges(changedFiles: string[]): PerformanceAnalysis {
        const allImpacts: PerformanceImpact[] = [];
        let totalBundleSize = 0;

        changedFiles.forEach(file => {
            const analysis = this.analyzeFile(file);
            allImpacts.push(...analysis.impacts);
            totalBundleSize += analysis.bundleSizeEstimate;
        });

        const recommendations = this.generateRecommendations(allImpacts, totalBundleSize);
        const overallScore = this.calculatePerformanceScore(allImpacts);

        return {
            impacts: allImpacts,
            bundleSizeEstimate: totalBundleSize,
            recommendations,
            overallScore
        };
    }

    private estimateBundleSize(content: string): number {
        const lines = content.split('\n').length;
        const imports = (content.match(/import.*from/g) || []).length;
        
        let size = lines * 50;
        size += imports * 1000;
        
        if (content.includes('lodash')) size += 20000;
        if (content.includes('moment')) size += 50000;
        if (content.includes('jquery')) size += 85000;
        
        return size;
    }

    private generateRecommendations(impacts: PerformanceImpact[], bundleSize: number): string[] {
        const recommendations: string[] = [];

        const criticalIssues = impacts.filter(i => i.severity === 'critical').length;
        const highIssues = impacts.filter(i => i.severity === 'high').length;

        if (criticalIssues > 0) {
            recommendations.push(`Fix ${criticalIssues} critical performance issue(s) before merging`);
        }

        if (highIssues > 2) {
            recommendations.push(`Review ${highIssues} high-impact performance patterns`);
        }

        if (bundleSize > 100000) {
            recommendations.push(`Bundle size increased by ~${Math.round(bundleSize / 1000)}KB. Consider code splitting.`);
        }

        const nestedLoops = impacts.filter(i => i.type === 'Nested Loop');
        if (nestedLoops.length > 0) {
            recommendations.push('Optimize nested loops - consider using hash maps or breaking early');
        }

        const sequentialAsync = impacts.filter(i => i.type === 'Sequential Async');
        if (sequentialAsync.length > 0) {
            recommendations.push('Parallelize async operations using Promise.all()');
        }

        if (recommendations.length === 0) {
            recommendations.push('No significant performance concerns detected');
        }

        return recommendations;
    }

    private calculatePerformanceScore(impacts: PerformanceImpact[]): number {
        let score = 100;

        impacts.forEach(impact => {
            switch (impact.severity) {
                case 'critical': score -= 20; break;
                case 'high': score -= 10; break;
                case 'medium': score -= 5; break;
                case 'low': score -= 2; break;
            }
        });

        return Math.max(0, Math.min(100, score));
    }
}
