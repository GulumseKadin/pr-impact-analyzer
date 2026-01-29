import * as https from 'https';
import { AnalysisResult } from '../analyzer/codeAnalyzer';

export interface GitHubConfig {
    owner: string;
    repo: string;
    token: string;
}

export class GitHubIntegration {
    constructor(private config: GitHubConfig) {}

    async postPRComment(prNumber: number, analysis: AnalysisResult): Promise<boolean> {
        const comment = this.formatComment(analysis);
        
        return this.makeGitHubRequest(
            `/repos/${this.config.owner}/${this.config.repo}/issues/${prNumber}/comments`,
            'POST',
            { body: comment }
        );
    }

    async getCurrentPR(): Promise<number | null> {
        try {
            const response = await this.makeGitHubRequest(
                `/repos/${this.config.owner}/${this.config.repo}/pulls?state=open&per_page=1`,
                'GET'
            );

            if (Array.isArray(response) && response.length > 0) {
                return response[0].number;
            }
        } catch (error) {
            console.error('Failed to get current PR:', error);
        }
        
        return null;
    }

    private formatComment(analysis: AnalysisResult): string {
        const riskEmoji = {
            'low': '✅',
            'medium': '⚠️',
            'high': '🚨'
        };

        let comment = `## PR Impact Analysis\n\n`;
        comment += `**Risk Level:** ${riskEmoji[analysis.riskLevel]} ${analysis.riskLevel.toUpperCase()}\n\n`;
        comment += `**Impact Summary:**\n`;
        comment += `- Changed File: \`${analysis.sourceFile.split('/').pop()}\`\n`;
        comment += `- Affected Files: **${analysis.affectedFiles.length}**\n`;
        comment += `- Exported Symbols: **${analysis.exports.length}**\n\n`;

        if (analysis.affectedFiles.length > 0) {
            comment += `### Affected Files\n\n`;
            comment += `| File | Impact Reason |\n`;
            comment += `|------|---------------|\n`;
            
            analysis.affectedFiles.slice(0, 10).forEach(file => {
                const fileName = file.path.split('/').pop();
                const reason = file.reason.substring(0, 50);
                comment += `| \`${fileName}\` | ${reason} |\n`;
            });

            if (analysis.affectedFiles.length > 10) {
                comment += `\n*... and ${analysis.affectedFiles.length - 10} more files*\n`;
            }
        }

        if (analysis.riskLevel === 'high') {
            comment += `\n### Recommendations\n`;
            comment += `- Review all affected files carefully\n`;
            comment += `- Ensure comprehensive test coverage\n`;
            comment += `- Consider breaking this into smaller PRs\n`;
        }

        comment += `\n---\n`;
        comment += `*Analyzed by PR Impact Analyzer*`;

        return comment;
    }

    private makeGitHubRequest(path: string, method: string, data?: any): Promise<any> {
        return new Promise((resolve, reject) => {
            const postData = data ? JSON.stringify(data) : undefined;
            
            const options = {
                hostname: 'api.github.com',
                port: 443,
                path: path,
                method: method,
                headers: {
                    'User-Agent': 'PR-Impact-Analyzer',
                    'Authorization': `token ${this.config.token}`,
                    'Accept': 'application/vnd.github.v3+json',
                    'Content-Type': 'application/json',
                    ...(postData ? { 'Content-Length': Buffer.byteLength(postData) } : {})
                }
            };

            const req = https.request(options, (res) => {
                let body = '';
                
                res.on('data', (chunk) => {
                    body += chunk;
                });
                
                res.on('end', () => {
                    if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
                        try {
                            resolve(body ? JSON.parse(body) : true);
                        } catch (e) {
                            resolve(true);
                        }
                    } else {
                        reject(new Error(`GitHub API error: ${res.statusCode} - ${body}`));
                    }
                });
            });

            req.on('error', (e) => {
                reject(e);
            });

            if (postData) {
                req.write(postData);
            }
            
            req.end();
        });
    }

    static parseGitHubRemote(remoteUrl: string): { owner: string, repo: string } | null {
        const httpsMatch = remoteUrl.match(/github\.com[:/]([^/]+)\/([^/.]+)/);
        if (httpsMatch) {
            return {
                owner: httpsMatch[1],
                repo: httpsMatch[2].replace('.git', '')
            };
        }
        return null;
    }
}
