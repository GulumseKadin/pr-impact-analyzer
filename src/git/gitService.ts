import * as simpleGit from 'simple-git';
import * as path from 'path';
import * as vscode from 'vscode';

export class GitService {
    private git: simpleGit.SimpleGit;

    constructor(private workspaceRoot: string) {
        this.git = simpleGit.default(workspaceRoot);
    }

    async getChangedFiles(): Promise<string[]> {
        // Use VS Code Git API first
        const gitExtension = vscode.extensions.getExtension('vscode.git')?.exports;
        const gitAPI = gitExtension?.getAPI(1);
        
        if (gitAPI && gitAPI.repositories.length > 0) {
            const repo = gitAPI.repositories[0];
            const changes = repo.state.workingTreeChanges;
            const staged = repo.state.indexChanges;
            
            const allChanges = [...changes, ...staged];
            const changedFiles = allChanges
                .map((change: any) => change.uri.fsPath)
                .filter((file: string) => this.isCodeFile(file));
            
            if (changedFiles.length > 0) {
                console.log('Found changes via VS Code Git API:', changedFiles.length);
                return changedFiles;
            }
        }

        // Fallback to simple-git
        try {
            const status = await this.git.status();
            const changedFiles: string[] = [];

            [...status.modified, ...status.created, ...status.not_added].forEach(file => {
                if (this.isCodeFile(file)) {
                    changedFiles.push(path.join(this.workspaceRoot, file));
                }
            });

            if (changedFiles.length > 0) {
                console.log('Found changes via simple-git:', changedFiles.length);
                return changedFiles;
            }
        } catch (error) {
            console.log('Git not available, using recently modified files');
        }

        // Final fallback: recently modified files
        return this.getRecentlyModifiedFiles();
    }

    private getRecentlyModifiedFiles(): string[] {
        const fs = require('fs');
        const files = this.getAllCodeFiles();
        const recentFiles: Array<{path: string, time: number}> = [];
        
        files.forEach(file => {
            try {
                const stats = fs.statSync(file);
                const hoursSinceModified = (Date.now() - stats.mtime.getTime()) / (1000 * 60 * 60);
                
                if (hoursSinceModified < 48) {
                    recentFiles.push({ path: file, time: stats.mtime.getTime() });
                }
            } catch (error) {}
        });

        recentFiles.sort((a, b) => b.time - a.time);
        console.log('Using recently modified files:', recentFiles.length);
        return recentFiles.slice(0, 20).map(f => f.path);
    }

    private getAllCodeFiles(): string[] {
        const fs = require('fs');
        const files: string[] = [];
        const extensions = ['.ts', '.tsx', '.js', '.jsx', '.cs', '.py', '.java'];

        const walk = (dir: string) => {
            try {
                const items = fs.readdirSync(dir);
                items.forEach((item: string) => {
                    if (item === 'node_modules' || item.startsWith('.') || 
                        item === 'bin' || item === 'obj' || item === 'dist' || 
                        item === 'build') return;
                    
                    const fullPath = path.join(dir, item);
                    const stat = fs.statSync(fullPath);

                    if (stat.isDirectory()) {
                        walk(fullPath);
                    } else if (extensions.includes(path.extname(item))) {
                        files.push(fullPath);
                    }
                });
            } catch (error) {}
        };

        walk(this.workspaceRoot);
        return files;
    }

    async getDiff(file: string): Promise<string> {
        try {
            const relativePath = path.relative(this.workspaceRoot, file);
            const diff = await this.git.diff(['HEAD', relativePath]);
            return diff;
        } catch (error) {
            return '';
        }
    }

    private isCodeFile(file: string): boolean {
        const codeExtensions = ['.ts', '.tsx', '.js', '.jsx', '.py', '.java', '.go', '.rs', '.cs'];
        const ext = path.extname(file);
        return codeExtensions.includes(ext);
    }

    async getRemoteUrl(): Promise<string | null> {
        try {
            const remotes = await this.git.getRemotes(true);
            const origin = remotes.find(r => r.name === 'origin');
            return origin?.refs?.fetch || null;
        } catch (error) {
            return null;
        }
    }
}
