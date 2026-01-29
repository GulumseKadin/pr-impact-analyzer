import * as fs from 'fs';
import * as path from 'path';

export interface LicenseInfo {
    package: string;
    version: string;
    license: string;
    riskLevel: 'safe' | 'permissive' | 'copyleft' | 'unknown';
    description?: string;
}

export class LicenseAnalyzer {
    constructor(private workspaceRoot: string) {}

    analyze(): LicenseInfo[] {
        const licenses: LicenseInfo[] = [];
        
        // Try to find package.json in workspace
        const possiblePaths = [
            path.join(this.workspaceRoot, 'package.json'),
            path.join(this.workspaceRoot, '..', 'package.json'),
            // Search in subdirectories
            ...this.findPackageJsonFiles()
        ];

        let packageJsonPath = possiblePaths.find(p => fs.existsSync(p));
        
        if (!packageJsonPath) {
            return licenses;
        }

        try {
            const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));
            const baseDir = path.dirname(packageJsonPath);
            const nodeModulesPath = path.join(baseDir, 'node_modules');

            if (!fs.existsSync(nodeModulesPath)) {
                // Try parent directory
                const parentNodeModules = path.join(baseDir, '..', 'node_modules');
                if (!fs.existsSync(parentNodeModules)) {
                    return licenses;
                }
            }

            const allDeps = {
                ...packageJson.dependencies,
                ...packageJson.devDependencies
            };

            Object.keys(allDeps).forEach(pkgName => {
                const pkgPath = path.join(nodeModulesPath, pkgName, 'package.json');
                
                try {
                    if (fs.existsSync(pkgPath)) {
                        const pkgJson = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
                        
                        licenses.push({
                            package: pkgName,
                            version: pkgJson.version || allDeps[pkgName],
                            license: pkgJson.license || 'Unknown',
                            riskLevel: this.assessLicenseRisk(pkgJson.license),
                            description: pkgJson.description
                        });
                    }
                } catch (error) {}
            });
        } catch (error) {}

        return licenses.sort((a, b) => {
            const riskOrder = { copyleft: 0, unknown: 1, permissive: 2, safe: 3 };
            return riskOrder[a.riskLevel] - riskOrder[b.riskLevel];
        });
    }

    private findPackageJsonFiles(): string[] {
        const files: string[] = [];
        
        const walk = (dir: string, depth: number = 0) => {
            if (depth > 2) return; // Only search 2 levels deep
            
            try {
                const items = fs.readdirSync(dir);
                items.forEach(item => {
                    if (item === 'node_modules' || item.startsWith('.')) return;
                    
                    const fullPath = path.join(dir, item);
                    const stat = fs.statSync(fullPath);

                    if (stat.isDirectory()) {
                        walk(fullPath, depth + 1);
                    } else if (item === 'package.json') {
                        files.push(fullPath);
                    }
                });
            } catch (error) {}
        };

        walk(this.workspaceRoot);
        return files;
    }

    private assessLicenseRisk(license: string): 'safe' | 'permissive' | 'copyleft' | 'unknown' {
        if (!license) return 'unknown';

        const lower = license.toLowerCase();

        // Safe (very permissive)
        const safe = ['mit', 'apache', 'bsd', 'isc', 'cc0', 'unlicense', 'wtfpl'];
        if (safe.some(s => lower.includes(s))) return 'safe';

        // Permissive
        const permissive = ['cc-by'];
        if (permissive.some(p => lower.includes(p))) return 'permissive';

        // Copyleft (requires sharing source)
        const copyleft = ['gpl', 'agpl', 'lgpl', 'mpl', 'epl', 'cpl'];
        if (copyleft.some(c => lower.includes(c))) return 'copyleft';

        return 'unknown';
    }

    generateSummary(licenses: LicenseInfo[]): string {
        const byRisk = licenses.reduce((acc, lic) => {
            acc[lic.riskLevel] = (acc[lic.riskLevel] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);

        return `License Summary:
Safe (MIT, Apache, etc): ${byRisk.safe || 0}
Permissive: ${byRisk.permissive || 0}
Copyleft (GPL, etc): ${byRisk.copyleft || 0}
Unknown: ${byRisk.unknown || 0}

Total Packages: ${licenses.length}`;
    }
}
