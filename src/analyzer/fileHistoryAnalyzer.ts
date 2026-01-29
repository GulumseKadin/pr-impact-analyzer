import * as simpleGit from 'simple-git';

export class FileHistoryAnalyzer {
    private git: simpleGit.SimpleGit;

    constructor(private workspaceRoot: string) {
        this.git = simpleGit.default(workspaceRoot);
    }

    async getFileHistory(filePath: string, days: number = 30): Promise<FileHistoryData> {
        const since = new Date();
        since.setDate(since.getDate() - days);

        const log = await this.git.log({
            file: filePath,
            since: since.toISOString()
        });

        return {
            totalCommits: log.total,
            recentCommits: log.all.slice(0, 10),
            changeFrequency: this.calculateFrequency(Array.from(log.all), days),
            topContributors: this.getTopContributors(Array.from(log.all))
        };
    }

    private calculateFrequency(commits: any[], days: number): string {
        const commitsPerDay = commits.length / days;
        if (commitsPerDay > 1) return 'Very High';
        if (commitsPerDay > 0.5) return 'High';
        if (commitsPerDay > 0.2) return 'Medium';
        return 'Low';
    }

    private getTopContributors(commits: any[]): Array<{name: string, count: number}> {
        const contributors = new Map<string, number>();
        commits.forEach(commit => {
            const name = commit.author_name;
            contributors.set(name, (contributors.get(name) || 0) + 1);
        });

        return Array.from(contributors.entries())
            .map(([name, count]) => ({name, count}))
            .sort((a, b) => b.count - a.count)
            .slice(0, 5);
    }
}

interface FileHistoryData {
    totalCommits: number;
    recentCommits: any[];
    changeFrequency: string;
    topContributors: Array<{name: string, count: number}>;
}
