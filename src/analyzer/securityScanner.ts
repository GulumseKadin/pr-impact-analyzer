import * as fs from 'fs';
import * as path from 'path';

export interface SecurityScan {
    vulnerabilities: Vulnerability[];
    secrets: SecretLeak[];
    overallRisk: 'critical' | 'high' | 'medium' | 'low';
    score: number;
    scannedFiles?: number;
}

export interface Vulnerability {
    type: string;
    file: string;
    line: number;
    severity: 'critical' | 'high' | 'medium' | 'low';
    description: string;
    recommendation: string;
}

export interface SecretLeak {
    file: string;
    line: number;
    type: string;
    preview: string;
}

export class SecurityScanner {
    private secretPatterns = [
        { pattern: /(?:api[_-]?key|apikey)\s*[:=]\s*['"]([^'"]+)['"]/gi, type: 'API Key' },
        { pattern: /(?:password|passwd|pwd)\s*[:=]\s*['"]([^'"]+)['"]/gi, type: 'Password' },
        { pattern: /(?:secret|token)\s*[:=]\s*['"]([^'"]+)['"]/gi, type: 'Secret/Token' },
        { pattern: /ghp_[a-zA-Z0-9]{36}/g, type: 'GitHub Token' },
        { pattern: /sk_live_[a-zA-Z0-9]{24,}/g, type: 'Stripe Key' },
        { pattern: /AKIA[0-9A-Z]{16}/g, type: 'AWS Access Key' }
    ];

    private vulnerabilityPatterns = [
        {
            pattern: /eval\s*\(/g,
            type: 'Code Injection',
            severity: 'critical' as const,
            description: 'eval() usage detected',
            recommendation: 'Avoid eval(). Use safer alternatives like JSON.parse()'
        },
        {
            pattern: /innerHTML\s*=/g,
            type: 'XSS Vulnerability',
            severity: 'high' as const,
            description: 'innerHTML assignment detected',
            recommendation: 'Use textContent or sanitize HTML input'
        },
        {
            pattern: /\$\{.*?\}/g,
            type: 'SQL Injection Risk',
            severity: 'high' as const,
            description: 'String interpolation in potential SQL query',
            recommendation: 'Use parameterized queries'
        },
        {
            pattern: /exec\s*\(/g,
            type: 'Command Injection',
            severity: 'critical' as const,
            description: 'exec() usage detected',
            recommendation: 'Sanitize input or use safer alternatives'
        },
        {
            pattern: /document\.cookie/g,
            type: 'Cookie Manipulation',
            severity: 'medium' as const,
            description: 'Direct cookie access',
            recommendation: 'Use HttpOnly cookies and secure storage'
        }
    ];

    constructor(private workspaceRoot: string) {}

    scanFile(filePath: string): SecurityScan {
        const content = fs.readFileSync(filePath, 'utf-8');
        const lines = content.split('\n');

        const vulnerabilities: Vulnerability[] = [];
        const secrets: SecretLeak[] = [];

        lines.forEach((line, index) => {
            this.vulnerabilityPatterns.forEach(pattern => {
                if (pattern.pattern.test(line)) {
                    vulnerabilities.push({
                        type: pattern.type,
                        file: path.basename(filePath),
                        line: index + 1,
                        severity: pattern.severity,
                        description: pattern.description,
                        recommendation: pattern.recommendation
                    });
                }
            });

            this.secretPatterns.forEach(secretPattern => {
                const matches = line.matchAll(secretPattern.pattern);
                for (const match of matches) {
                    secrets.push({
                        file: path.basename(filePath),
                        line: index + 1,
                        type: secretPattern.type,
                        preview: this.maskSecret(match[0])
                    });
                }
            });
        });

        const score = this.calculateSecurityScore(vulnerabilities, secrets);
        const overallRisk = this.determineOverallRisk(score);

        return {
            vulnerabilities,
            secrets,
            overallRisk,
            score
        };
    }

    scanWorkspace(): SecurityScan {
        const allVulnerabilities: Vulnerability[] = [];
        const allSecrets: SecretLeak[] = [];
        const files = this.getAllCodeFiles();
        let scannedFiles = 0;

        files.forEach(file => {
            try {
                const scan = this.scanFile(file);
                allVulnerabilities.push(...scan.vulnerabilities);
                allSecrets.push(...scan.secrets);
                scannedFiles++;
            } catch (error) {
                // Skip files that can't be scanned
            }
        });

        const score = this.calculateSecurityScore(allVulnerabilities, allSecrets);
        const overallRisk = this.determineOverallRisk(score);

        return {
            vulnerabilities: allVulnerabilities.slice(0, 50),
            secrets: allSecrets,
            overallRisk,
            score,
            scannedFiles
        };
    }

    private maskSecret(secret: string): string {
        if (secret.length <= 8) return '***';
        return secret.substring(0, 4) + '***' + secret.substring(secret.length - 4);
    }

    private calculateSecurityScore(vulnerabilities: Vulnerability[], secrets: SecretLeak[]): number {
        let score = 100;

        vulnerabilities.forEach(vuln => {
            switch (vuln.severity) {
                case 'critical': score -= 20; break;
                case 'high': score -= 10; break;
                case 'medium': score -= 5; break;
                case 'low': score -= 2; break;
            }
        });

        score -= secrets.length * 15;

        return Math.max(0, Math.min(100, score));
    }

    private determineOverallRisk(score: number): 'critical' | 'high' | 'medium' | 'low' {
        if (score < 40) return 'critical';
        if (score < 60) return 'high';
        if (score < 80) return 'medium';
        return 'low';
    }

    private getAllCodeFiles(): string[] {
        const files: string[] = [];
        const extensions = ['.ts', '.tsx', '.js', '.jsx', '.cs', '.py', '.java', '.go', '.php', '.rb'];

        const walk = (dir: string) => {
            try {
                const items = fs.readdirSync(dir);
                items.forEach(item => {
                    // SKIP ALL DEPENDENCY/BUILD/CACHE FOLDERS (ALL TECHNOLOGIES)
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
                        
                        // Go
                        'vendor',
                        
                        // PHP/Composer
                        'vendor',
                        
                        // Ruby
                        'bundle',
                        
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
                        files.push(fullPath);
                    }
                });
            } catch (error) {}
        };

        walk(this.workspaceRoot);
        return files;
    }
}
