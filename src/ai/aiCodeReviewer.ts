import * as https from 'https';

export interface AIReview {
    summary: string;
    issues: AIIssue[];
    suggestions: string[];
    testRecommendations: string[];
    securityConcerns: string[];
    score: number;
}

export interface AIIssue {
    severity: 'critical' | 'high' | 'medium' | 'low';
    line?: number;
    description: string;
    recommendation: string;
}

export class AICodeReviewer {
    private apiKey: string = '';

    constructor(apiKey?: string) {
        if (apiKey) this.apiKey = apiKey;
    }

    async reviewCode(code: string, fileName: string): Promise<AIReview> {
        if (!this.apiKey) {
            return this.getFallbackReview();
        }

        const prompt = `You are a senior code reviewer. Analyze this code and provide:
1. A brief summary
2. Potential issues (with severity levels)
3. Suggestions for improvement
4. Test recommendations
5. Security concerns

Code from ${fileName}:
\`\`\`
${code}
\`\`\`

Respond in JSON format with: summary, issues[], suggestions[], testRecommendations[], securityConcerns[], score (0-100)`;

        try {
            const response = await this.callClaudeAPI(prompt);
            return this.parseAIResponse(response);
        } catch (error) {
            return this.getFallbackReview();
        }
    }

    private async callClaudeAPI(prompt: string): Promise<string> {
        return new Promise((resolve, reject) => {
            const data = JSON.stringify({
                model: 'claude-sonnet-4-20250514',
                max_tokens: 2000,
                messages: [{ role: 'user', content: prompt }]
            });

            const options = {
                hostname: 'api.anthropic.com',
                path: '/v1/messages',
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-api-key': this.apiKey,
                    'anthropic-version': '2023-06-01',
                    'Content-Length': Buffer.byteLength(data)
                }
            };

            const req = https.request(options, (res) => {
                let body = '';
                res.on('data', chunk => body += chunk);
                res.on('end', () => {
                    if (res.statusCode === 200) {
                        const parsed = JSON.parse(body);
                        resolve(parsed.content[0].text);
                    } else {
                        reject(new Error(`API error: ${res.statusCode}`));
                    }
                });
            });

            req.on('error', reject);
            req.write(data);
            req.end();
        });
    }

    private parseAIResponse(response: string): AIReview {
        try {
            const cleaned = response.replace(/```json|```/g, '').trim();
            return JSON.parse(cleaned);
        } catch {
            return this.getFallbackReview();
        }
    }

    private getFallbackReview(): AIReview {
        return {
            summary: 'AI review not available. Configure API key in settings.',
            issues: [],
            suggestions: ['Enable AI review by adding Claude API key'],
            testRecommendations: [],
            securityConcerns: [],
            score: 0
        };
    }
}
