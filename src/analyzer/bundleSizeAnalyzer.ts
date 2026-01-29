import * as fs from 'fs';
import * as path from 'path';

export interface BundleAnalysis {
    totalSize: number;
    largestFiles: Array<{file: string, size: number, percentage: number}>;
    byExtension: Map<string, number>;
    optimization: string[];
}

export class BundleSizeAnalyzer {
    constructor(private workspaceRoot: string) {}

    analyze(): BundleAnalysis {
        const files = this.getAllBuildFiles();
        let totalSize = 0;
        const fileSizes: Array<{file: string, size: number}> = [];
        const extSizes = new Map<string, number>();

        files.forEach(file => {
            try {
                const stats = fs.statSync(file);
                const size = stats.size;
                totalSize += size;

                fileSizes.push({
                    file: path.basename(file),
                    size
                });

                const ext = path.extname(file);
                extSizes.set(ext, (extSizes.get(ext) || 0) + size);
            } catch (error) {}
        });

        fileSizes.sort((a, b) => b.size - a.size);

        const largestFiles = fileSizes.slice(0, 10).map(f => ({
            ...f,
            percentage: (f.size / totalSize) * 100
        }));

        const optimization = this.generateOptimizationTips(totalSize, largestFiles);

        return {
            totalSize,
            largestFiles,
            byExtension: extSizes,
            optimization
        };
    }

    private getAllBuildFiles(): string[] {
        const files: string[] = [];
        const buildDirs = ['dist', 'build', 'out', '.next/static', 'public', 'src'];

        buildDirs.forEach(dir => {
            const fullPath = path.join(this.workspaceRoot, dir);
            if (fs.existsSync(fullPath)) {
                this.walkDir(fullPath, files);
            }
        });

        // If no files found, scan entire workspace
        if (files.length === 0) {
            this.walkDir(this.workspaceRoot, files, 2); // 2 levels deep
        }

        return files;
    }

    private walkDir(dir: string, files: string[], maxDepth: number = 10, currentDepth: number = 0) {
        if (currentDepth > maxDepth) return;
        
        try {
            const items = fs.readdirSync(dir);
            items.forEach(item => {
                // SKIP ALL DEPENDENCY/BUILD/CACHE FOLDERS (ALL TECHNOLOGIES)
                const skipFolders = [
                    // JavaScript/Node.js
                    'node_modules', '.next', '.nuxt', '.cache',
                    
                    // .NET
                    'bin', 'obj', 'packages', '.vs', '.vscode',
                    'Debug', 'Release', 'x64', 'x86', 'AnyCPU',
                    'TestResults', '.nuget', 'NuGet',
                    
                    // Java/Maven/Gradle
                    'target', '.gradle', '.m2', 'classes',
                    
                    // Python
                    '__pycache__', '.venv', 'venv', 'env',
                    'site-packages', '.pytest_cache', '.mypy_cache',
                    
                    // Go/PHP/Ruby
                    'vendor', 'bundle',
                    
                    // General
                    '.git', '.svn', 'coverage', 'bower_components'
                ];
                
                if (skipFolders.some(skip => item.toLowerCase() === skip.toLowerCase()) || 
                    item.startsWith('.')) {
                    return;
                }
                
                const fullPath = path.join(dir, item);
                const stat = fs.statSync(fullPath);

                if (stat.isDirectory()) {
                    this.walkDir(fullPath, files, maxDepth, currentDepth + 1);
                } else {
                    const ext = path.extname(item);
                    if (['.js', '.ts', '.jsx', '.tsx', '.css', '.scss'].includes(ext)) {
                        files.push(fullPath);
                    }
                }
            });
        } catch (error) {}
    }

    private generateOptimizationTips(totalSize: number, largest: any[]): string[] {
        const tips: string[] = [];
        const totalMB = totalSize / (1024 * 1024);

        if (totalMB > 5) {
            tips.push('Bundle size is large (>5MB). Consider code splitting.');
        }

        if (largest.some(f => f.size > 1024 * 1024)) {
            tips.push('Some files are very large (>1MB). Use dynamic imports.');
        }

        if (largest.some(f => f.file.includes('vendor'))) {
            tips.push('Vendor bundle detected. Consider splitting vendors.');
        }

        tips.push('Enable minification and compression (gzip/brotli).');
        tips.push('Use tree-shaking to remove unused code.');

        return tips;
    }

    formatSize(bytes: number): string {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
    }
}
