import * as simpleGit from 'simple-git';
import * as path from 'path';

export interface HotspotData {
    mostChanged: FileHotspot[];
    mostAffected: FileHotspot[];
    heatmap: Map<string, number>;
}

export interface FileHotspot {
    file: string;
    score: number;
    commits: number;
    lastChanged: Date;
    contributors: string[];
}

export class FileHotspotsAnalyzer {
    private git: simpleGit.SimpleGit;
    private cache: Map<string, FileHotspot> = new Map();

    constructor(private workspaceRoot: string) {
        this.git = simpleGit.default(workspaceRoot);
    }

    async analyze(days: number = 30): Promise<HotspotData> {
        try {
            const since = new Date();
            since.setDate(since.getDate() - days);

            const log = await this.git.log({
                since: since.toISOString(),
                '--name-only': null
            });

            const fileStats = new Map<string, {
                commits: number,
                contributors: Set<string>,
                lastChanged: Date
            }>();

            log.all.forEach(commit => {
                const files = commit.diff?.files || [];
                files.forEach((fileInfo: any) => {
                    const file = fileInfo.file;
                    if (!this.isCodeFile(file)) return;

                    if (!fileStats.has(file)) {
                        fileStats.set(file, {
                            commits: 0,
                            contributors: new Set(),
                            lastChanged: new Date(commit.date)
                        });
                    }

                    const stats = fileStats.get(file)!;
                    stats.commits++;
                    stats.contributors.add(commit.author_name);
                    
                    const commitDate = new Date(commit.date);
                    if (commitDate > stats.lastChanged) {
                        stats.lastChanged = commitDate;
                    }
                });
            });

            const hotspots: FileHotspot[] = [];
            fileStats.forEach((stats, file) => {
                const score = this.calculateHotspotScore(stats.commits, stats.contributors.size);
                hotspots.push({
                    file: path.basename(file),
                    score,
                    commits: stats.commits,
                    lastChanged: stats.lastChanged,
                    contributors: Array.from(stats.contributors)
                });
            });

            hotspots.sort((a, b) => b.score - a.score);

            const heatmap = new Map<string, number>();
            hotspots.forEach(h => {
                heatmap.set(h.file, h.score);
            });

            return {
                mostChanged: hotspots.slice(0, 20),
                mostAffected: hotspots.slice(0, 20),
                heatmap
            };
        } catch (error) {
            // Git not available, return empty data
            return {
                mostChanged: [],
                mostAffected: [],
                heatmap: new Map()
            };
        }
    }

    private calculateHotspotScore(commits: number, contributors: number): number {
        return (commits * 10) + (contributors * 5);
    }

    private isCodeFile(file: string): boolean {
        const codeExtensions = ['.ts', '.tsx', '.js', '.jsx', '.py', '.java', '.go', '.rs'];
        const ext = path.extname(file);
        return codeExtensions.includes(ext);
    }
}
