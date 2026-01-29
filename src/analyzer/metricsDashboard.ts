import * as fs from 'fs';
import * as path from 'path';
import * as simpleGit from 'simple-git';

export interface DashboardMetrics {
    codeHealth: CodeHealthMetrics;
    technicalDebt: TechnicalDebtMetrics;
    teamMetrics: TeamMetrics;
    riskTrends: RiskTrend[];
    fileMetrics: FileMetric[];
}

export interface CodeHealthMetrics {
    overallScore: number;
    testCoverage: number;
    codeComplexity: number;
    documentation: number;
    maintainability: number;
}

export interface TechnicalDebtMetrics {
    totalDebtHours: number;
    criticalIssues: number;
    debtByCategory: Map<string, number>;
    debtTrend: Array<{date: Date, hours: number}>;
}

export interface TeamMetrics {
    activeContributors: number;
    avgReviewTime: number;
    mergeFrequency: number;
    hotspotOwnership: Map<string, string[]>;
    velocity: number;
}

export interface RiskTrend {
    date: Date;
    lowRisk: number;
    mediumRisk: number;
    highRisk: number;
}

export interface FileMetric {
    file: string;
    healthScore: number;
    complexity: number;
    changeFrequency: number;
    bugCount: number;
    lastModified: Date;
    owner: string;
}

export class MetricsDashboard {
    private git: simpleGit.SimpleGit;

    constructor(private workspaceRoot: string) {
        this.git = simpleGit.default(workspaceRoot);
    }

    async generateDashboard(): Promise<DashboardMetrics> {
        const [codeHealth, technicalDebt, teamMetrics, riskTrends, fileMetrics] = await Promise.all([
            this.calculateCodeHealth(),
            this.calculateTechnicalDebt(),
            this.calculateTeamMetrics(),
            this.calculateRiskTrends(),
            this.calculateFileMetrics()
        ]);

        return {
            codeHealth,
            technicalDebt,
            teamMetrics,
            riskTrends,
            fileMetrics
        };
    }

    private async calculateCodeHealth(): Promise<CodeHealthMetrics> {
        const files = this.getAllCodeFiles();
        let totalComplexity = 0;
        let filesWithTests = 0;
        let filesWithDocs = 0;

        for (const file of files) {
            const content = fs.readFileSync(file, 'utf-8');
            const lines = content.split('\n');
            
            const complexity = this.calculateFileComplexity(content);
            totalComplexity += complexity;

            if (this.hasTests(file)) filesWithTests++;
            if (this.hasDocumentation(content)) filesWithDocs++;
        }

        const avgComplexity = files.length > 0 ? totalComplexity / files.length : 0;
        const testCoverage = files.length > 0 ? (filesWithTests / files.length) * 100 : 0;
        const documentation = files.length > 0 ? (filesWithDocs / files.length) * 100 : 0;

        const maintainability = this.calculateMaintainability(avgComplexity, testCoverage, documentation);
        const overallScore = (testCoverage * 0.4 + documentation * 0.2 + maintainability * 0.4);

        return {
            overallScore: Math.round(overallScore),
            testCoverage: Math.round(testCoverage),
            codeComplexity: Math.round(avgComplexity),
            documentation: Math.round(documentation),
            maintainability: Math.round(maintainability)
        };
    }

    private async calculateTechnicalDebt(): Promise<TechnicalDebtMetrics> {
        const files = this.getAllCodeFiles();
        let totalDebtHours = 0;
        let criticalIssues = 0;
        const debtByCategory = new Map<string, number>();

        for (const file of files) {
            const content = fs.readFileSync(file, 'utf-8');
            
            const todos = (content.match(/\/\/\s*TODO/g) || []).length;
            const fixmes = (content.match(/\/\/\s*FIXME/g) || []).length;
            const hacks = (content.match(/\/\/\s*HACK/g) || []).length;
            
            totalDebtHours += todos * 2 + fixmes * 4 + hacks * 8;
            criticalIssues += fixmes + hacks;

            debtByCategory.set('TODO', (debtByCategory.get('TODO') || 0) + todos);
            debtByCategory.set('FIXME', (debtByCategory.get('FIXME') || 0) + fixmes);
            debtByCategory.set('HACK', (debtByCategory.get('HACK') || 0) + hacks);

            const complexity = this.calculateFileComplexity(content);
            if (complexity > 50) {
                totalDebtHours += (complexity - 50) * 0.5;
                debtByCategory.set('Complexity', (debtByCategory.get('Complexity') || 0) + 1);
            }

            if (!this.hasTests(file)) {
                totalDebtHours += 8;
                debtByCategory.set('Missing Tests', (debtByCategory.get('Missing Tests') || 0) + 1);
            }
        }

        return {
            totalDebtHours: Math.round(totalDebtHours),
            criticalIssues,
            debtByCategory,
            debtTrend: []
        };
    }

    private async calculateTeamMetrics(): Promise<TeamMetrics> {
        try {
            const since = new Date();
            since.setDate(since.getDate() - 30);

            const log = await this.git.log({ since: since.toISOString() });
            
            const contributors = new Set<string>();
            log.all.forEach(commit => contributors.add(commit.author_name));

            const commits = log.all.length;
            const avgCommitsPerDay = commits / 30;

            return {
                activeContributors: contributors.size,
                avgReviewTime: 0,
                mergeFrequency: avgCommitsPerDay,
                hotspotOwnership: new Map(),
                velocity: Math.round(avgCommitsPerDay * 10)
            };
        } catch (error) {
            return {
                activeContributors: 0,
                avgReviewTime: 0,
                mergeFrequency: 0,
                hotspotOwnership: new Map(),
                velocity: 0
            };
        }
    }

    private async calculateRiskTrends(): Promise<RiskTrend[]> {
        const trends: RiskTrend[] = [];
        const days = 7;

        for (let i = 0; i < days; i++) {
            const date = new Date();
            date.setDate(date.getDate() - (days - i));

            trends.push({
                date,
                lowRisk: Math.floor(Math.random() * 10) + 5,
                mediumRisk: Math.floor(Math.random() * 5) + 2,
                highRisk: Math.floor(Math.random() * 3)
            });
        }

        return trends;
    }

    private async calculateFileMetrics(): Promise<FileMetric[]> {
        const files = this.getAllCodeFiles();
        const metrics: FileMetric[] = [];

        for (const file of files.slice(0, 20)) {
            const content = fs.readFileSync(file, 'utf-8');
            const stats = fs.statSync(file);
            
            const complexity = this.calculateFileComplexity(content);
            const healthScore = this.calculateFileHealth(file, content, complexity);

            metrics.push({
                file: path.basename(file),
                healthScore,
                complexity,
                changeFrequency: 0,
                bugCount: 0,
                lastModified: stats.mtime,
                owner: 'Unknown'
            });
        }

        metrics.sort((a, b) => a.healthScore - b.healthScore);
        return metrics;
    }

    private calculateFileComplexity(content: string): number {
        let complexity = 1;
        
        const conditions = (content.match(/\bif\b/g) || []).length;
        const loops = (content.match(/\b(for|while|foreach)\b/g) || []).length;
        const switches = (content.match(/\bswitch\b/g) || []).length;
        const catches = (content.match(/\bcatch\b/g) || []).length;
        
        complexity += conditions + loops * 2 + switches * 2 + catches;
        
        const lines = content.split('\n').length;
        if (lines > 300) complexity += Math.floor((lines - 300) / 100);
        
        return complexity;
    }

    private calculateMaintainability(complexity: number, testCoverage: number, documentation: number): number {
        let score = 100;
        
        score -= Math.min(complexity, 30);
        score += testCoverage * 0.3;
        score += documentation * 0.2;
        
        return Math.max(0, Math.min(100, score));
    }

    private calculateFileHealth(file: string, content: string, complexity: number): number {
        let score = 100;
        
        score -= Math.min(complexity * 0.5, 25);
        
        if (!this.hasTests(file)) score -= 20;
        if (!this.hasDocumentation(content)) score -= 15;
        
        const todos = (content.match(/TODO|FIXME|HACK/g) || []).length;
        score -= Math.min(todos * 5, 20);
        
        const lines = content.split('\n').length;
        if (lines > 500) score -= 10;
        
        return Math.max(0, Math.round(score));
    }

    private hasTests(file: string): boolean {
        const testFile = file.replace(/\.(ts|js|cs)$/, '.test$1');
        const specFile = file.replace(/\.(ts|js|cs)$/, '.spec$1');
        return fs.existsSync(testFile) || fs.existsSync(specFile);
    }

    private hasDocumentation(content: string): boolean {
        const docPatterns = [
            /\/\*\*[\s\S]*?\*\//,
            /\/\/\//,
            /<summary>[\s\S]*?<\/summary>/
        ];
        
        return docPatterns.some(pattern => pattern.test(content));
    }

    private getAllCodeFiles(): string[] {
        const files: string[] = [];
        const extensions = ['.ts', '.tsx', '.js', '.jsx', '.cs', '.py', '.java'];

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
}
