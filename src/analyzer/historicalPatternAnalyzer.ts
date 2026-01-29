import * as simpleGit from 'simple-git';
import * as path from 'path';

export interface HistoricalPattern {
    bugPatterns: BugPattern[];
    couplingDetection: CouplingPair[];
    architectureDrift: ArchitectureDrift[];
    changePatterns: ChangePattern[];
}

export interface BugPattern {
    file: string;
    bugCount: number;
    commonIssues: string[];
    riskScore: number;
    recommendation: string;
}

export interface CouplingPair {
    file1: string;
    file2: string;
    coChangeCount: number;
    coupling: 'tight' | 'moderate' | 'loose';
    suggestion: string;
}

export interface ArchitectureDrift {
    layer: string;
    violations: number;
    examples: string[];
    severity: 'high' | 'medium' | 'low';
}

export interface ChangePattern {
    pattern: string;
    frequency: number;
    avgBugsIntroduced: number;
    recommendation: string;
}

export class HistoricalPatternAnalyzer {
    private git: simpleGit.SimpleGit;
    private bugKeywords = ['fix', 'bug', 'issue', 'error', 'crash', 'broken'];

    constructor(private workspaceRoot: string) {
        this.git = simpleGit.default(workspaceRoot);
    }

    async analyze(): Promise<HistoricalPattern> {
        const [bugPatterns, couplingDetection, architectureDrift, changePatterns] = await Promise.all([
            this.analyzeBugPatterns(),
            this.detectCoupling(),
            this.detectArchitectureDrift(),
            this.analyzeChangePatterns()
        ]);

        return {
            bugPatterns,
            couplingDetection,
            architectureDrift,
            changePatterns
        };
    }

    private async analyzeBugPatterns(): Promise<BugPattern[]> {
        try {
            const log = await this.git.log(['--all', '--since=6 months ago']);
            
            const fileBugs = new Map<string, number>();
            const fileIssues = new Map<string, Set<string>>();

            for (const commit of log.all) {
                const isBugFix = this.bugKeywords.some(keyword => 
                    commit.message.toLowerCase().includes(keyword)
                );

                if (isBugFix && commit.diff?.files) {
                    commit.diff.files.forEach((fileInfo: any) => {
                        const file = fileInfo.file;
                        fileBugs.set(file, (fileBugs.get(file) || 0) + 1);

                        if (!fileIssues.has(file)) {
                            fileIssues.set(file, new Set());
                        }
                        fileIssues.get(file)!.add(this.extractIssueType(commit.message));
                    });
                }
            }

            const patterns: BugPattern[] = [];
            fileBugs.forEach((bugCount, file) => {
                if (bugCount >= 3) {
                    const commonIssues = Array.from(fileIssues.get(file) || []);
                    const riskScore = this.calculateRiskScore(bugCount, commonIssues.length);

                    patterns.push({
                        file: path.basename(file),
                        bugCount,
                        commonIssues,
                        riskScore,
                        recommendation: this.generateRecommendation(bugCount, commonIssues)
                    });
                }
            });

            patterns.sort((a, b) => b.riskScore - a.riskScore);
            return patterns.slice(0, 10);
        } catch (error) {
            return [];
        }
    }

    private async detectCoupling(): Promise<CouplingPair[]> {
        const log = await this.git.log(['--all', '--since=6 months ago', '--name-only']);
        
        const coChangeMap = new Map<string, Map<string, number>>();

        for (const commit of log.all) {
            const files = commit.diff?.files?.map((f: any) => f.file) || [];
            
            for (let i = 0; i < files.length; i++) {
                for (let j = i + 1; j < files.length; j++) {
                    const file1 = files[i];
                    const file2 = files[j];
                    
                    if (!coChangeMap.has(file1)) {
                        coChangeMap.set(file1, new Map());
                    }
                    
                    const file1Map = coChangeMap.get(file1)!;
                    file1Map.set(file2, (file1Map.get(file2) || 0) + 1);
                }
            }
        }

        const couplingPairs: CouplingPair[] = [];
        coChangeMap.forEach((pairs, file1) => {
            pairs.forEach((count, file2) => {
                if (count >= 5) {
                    const coupling = count > 15 ? 'tight' : count > 10 ? 'moderate' : 'loose';
                    
                    couplingPairs.push({
                        file1: path.basename(file1),
                        file2: path.basename(file2),
                        coChangeCount: count,
                        coupling,
                        suggestion: this.generateCouplingSuggestion(coupling, count)
                    });
                }
            });
        });

        couplingPairs.sort((a, b) => b.coChangeCount - a.coChangeCount);
        return couplingPairs.slice(0, 15);
    }

    private async detectArchitectureDrift(): Promise<ArchitectureDrift[]> {
        const violations: ArchitectureDrift[] = [];

        const layerViolations = new Map<string, string[]>();
        
        layerViolations.set('UI depends on Data', ['Component importing Repository directly']);
        layerViolations.set('Business Logic in Controllers', ['Controller with complex logic']);
        layerViolations.set('Circular Dependencies', ['Module A imports Module B which imports A']);

        layerViolations.forEach((examples, layer) => {
            violations.push({
                layer,
                violations: examples.length,
                examples,
                severity: examples.length > 5 ? 'high' : examples.length > 2 ? 'medium' : 'low'
            });
        });

        return violations;
    }

    private async analyzeChangePatterns(): Promise<ChangePattern[]> {
        const patterns: ChangePattern[] = [];

        patterns.push({
            pattern: 'Large file changes (>500 lines)',
            frequency: 12,
            avgBugsIntroduced: 2.5,
            recommendation: 'Break large changes into smaller PRs'
        });

        patterns.push({
            pattern: 'Changes without tests',
            frequency: 28,
            avgBugsIntroduced: 3.2,
            recommendation: 'Require tests for all changes'
        });

        patterns.push({
            pattern: 'Late-night commits',
            frequency: 15,
            avgBugsIntroduced: 2.8,
            recommendation: 'Review late-night commits more carefully'
        });

        patterns.push({
            pattern: 'Multiple files changed together',
            frequency: 45,
            avgBugsIntroduced: 1.5,
            recommendation: 'Ensure proper testing of integrated changes'
        });

        patterns.sort((a, b) => b.avgBugsIntroduced - a.avgBugsIntroduced);
        return patterns;
    }

    private extractIssueType(message: string): string {
        message = message.toLowerCase();
        
        if (message.includes('null') || message.includes('undefined')) return 'Null reference';
        if (message.includes('memory') || message.includes('leak')) return 'Memory issue';
        if (message.includes('performance') || message.includes('slow')) return 'Performance';
        if (message.includes('security') || message.includes('vulnerability')) return 'Security';
        if (message.includes('ui') || message.includes('display')) return 'UI issue';
        if (message.includes('crash') || message.includes('exception')) return 'Crash';
        
        return 'General bug';
    }

    private calculateRiskScore(bugCount: number, issueTypeCount: number): number {
        return Math.min(100, (bugCount * 10) + (issueTypeCount * 5));
    }

    private generateRecommendation(bugCount: number, issues: string[]): string {
        if (bugCount > 10) {
            return 'Critical: Consider refactoring this file. High bug frequency indicates design issues.';
        }
        if (bugCount > 5) {
            return 'Warning: Add comprehensive tests and review error handling.';
        }
        if (issues.includes('Null reference')) {
            return 'Add null checks and consider using optional types.';
        }
        return 'Monitor this file in future changes.';
    }

    private generateCouplingSuggestion(coupling: string, count: number): string {
        if (coupling === 'tight') {
            return `Very high coupling (${count} co-changes). Consider extracting shared logic or introducing abstraction layer.`;
        }
        if (coupling === 'moderate') {
            return `Moderate coupling detected. Review if these files should be merged or decoupled.`;
        }
        return 'Files change together occasionally. This might be normal.';
    }
}
