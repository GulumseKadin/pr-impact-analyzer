import * as fs from 'fs';
import * as path from 'path';

export interface DotNetAnalysisResult {
    namespaces: string[];
    usings: string[];
    classes: string[];
    interfaces: string[];
    methods: string[];
    properties: string[];
}

export class DotNetAnalyzer {
    constructor(private workspaceRoot: string) {}

    analyzeCSharpFile(filePath: string): DotNetAnalysisResult {
        const content = fs.readFileSync(filePath, 'utf-8');
        
        return {
            namespaces: this.extractNamespaces(content),
            usings: this.extractUsings(content),
            classes: this.extractClasses(content),
            interfaces: this.extractInterfaces(content),
            methods: this.extractMethods(content),
            properties: this.extractProperties(content)
        };
    }

    private extractNamespaces(content: string): string[] {
        const namespaces: string[] = [];
        const namespaceRegex = /namespace\s+([\w.]+)/g;
        let match;
        
        while ((match = namespaceRegex.exec(content)) !== null) {
            namespaces.push(match[1]);
        }
        
        return namespaces;
    }

    private extractUsings(content: string): string[] {
        const usings: string[] = [];
        const usingRegex = /using\s+([\w.]+);/g;
        let match;
        
        while ((match = usingRegex.exec(content)) !== null) {
            usings.push(match[1]);
        }
        
        return usings;
    }

    private extractClasses(content: string): string[] {
        const classes: string[] = [];
        const classRegex = /(?:public|private|protected|internal)?\s*(?:static|abstract|sealed)?\s*class\s+(\w+)/g;
        let match;
        
        while ((match = classRegex.exec(content)) !== null) {
            classes.push(match[1]);
        }
        
        return classes;
    }

    private extractInterfaces(content: string): string[] {
        const interfaces: string[] = [];
        const interfaceRegex = /(?:public|private|protected|internal)?\s*interface\s+(I\w+)/g;
        let match;
        
        while ((match = interfaceRegex.exec(content)) !== null) {
            interfaces.push(match[1]);
        }
        
        return interfaces;
    }

    private extractMethods(content: string): string[] {
        const methods: string[] = [];
        const methodRegex = /(?:public|private|protected|internal)\s+(?:static|virtual|override|async)?\s*\w+\s+(\w+)\s*\(/g;
        let match;
        
        while ((match = methodRegex.exec(content)) !== null) {
            if (!['if', 'for', 'while', 'switch', 'catch'].includes(match[1])) {
                methods.push(match[1]);
            }
        }
        
        return methods;
    }

    private extractProperties(content: string): string[] {
        const properties: string[] = [];
        const propertyRegex = /(?:public|private|protected|internal)\s+\w+\s+(\w+)\s*{\s*get/g;
        let match;
        
        while ((match = propertyRegex.exec(content)) !== null) {
            properties.push(match[1]);
        }
        
        return properties;
    }

    findDependencies(filePath: string): string[] {
        const content = fs.readFileSync(filePath, 'utf-8');
        const usings = this.extractUsings(content);
        const dependencies: string[] = [];

        const allFiles = this.getAllCSharpFiles();
        
        for (const file of allFiles) {
            if (file === filePath) continue;
            
            const fileContent = fs.readFileSync(file, 'utf-8');
            const fileNamespaces = this.extractNamespaces(fileContent);
            
            for (const ns of fileNamespaces) {
                if (usings.some(u => u.startsWith(ns) || ns.startsWith(u))) {
                    dependencies.push(file);
                    break;
                }
            }
        }
        
        return dependencies;
    }

    private getAllCSharpFiles(): string[] {
        const files: string[] = [];
        const extensions = ['.cs'];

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
