import * as fs from 'fs';
import * as path from 'path';

export interface FontUsage {
    fontFamily: string;
    files: string[];
    count: number;
    type: 'system' | 'custom' | 'web';
}

export class FontAnalyzer {
    constructor(private workspaceRoot: string) {}

    analyze(): FontUsage[] {
        const fontMap = new Map<string, Set<string>>();
        const files = this.getAllStyleFiles();

        files.forEach(file => {
            try {
                const content = fs.readFileSync(file, 'utf-8');
                const fonts = this.extractFonts(content);
                
                fonts.forEach(font => {
                    if (!fontMap.has(font)) {
                        fontMap.set(font, new Set());
                    }
                    fontMap.get(font)!.add(path.basename(file));
                });
            } catch (error) {}
        });

        const fontUsages: FontUsage[] = [];
        fontMap.forEach((files, fontFamily) => {
            fontUsages.push({
                fontFamily,
                files: Array.from(files),
                count: files.size,
                type: this.detectFontType(fontFamily)
            });
        });

        return fontUsages.sort((a, b) => b.count - a.count);
    }

    private extractFonts(content: string): string[] {
        const fonts: string[] = [];
        
        // CSS: font-family: 'Arial', sans-serif;
        const fontFamilyRegex = /font-family\s*:\s*([^;]+);/gi;
        let match;
        
        while ((match = fontFamilyRegex.exec(content)) !== null) {
            const fontValue = match[1].trim();
            const fontNames = fontValue.split(',').map(f => 
                f.trim().replace(/['"]/g, '')
            );
            fonts.push(...fontNames);
        }

        // @font-face
        const fontFaceRegex = /@font-face\s*{[^}]*font-family\s*:\s*['"]([^'"]+)['"]/gi;
        while ((match = fontFaceRegex.exec(content)) !== null) {
            fonts.push(match[1]);
        }

        return [...new Set(fonts)];
    }

    private detectFontType(fontName: string): 'system' | 'custom' | 'web' {
        const systemFonts = [
            'arial', 'helvetica', 'times', 'courier', 'verdana', 'georgia',
            'palatino', 'garamond', 'bookman', 'comic sans', 'trebuchet',
            'arial black', 'impact', 'segoe ui', 'sans-serif', 'serif',
            'monospace', 'cursive', 'fantasy', '-apple-system', 'system-ui'
        ];

        const webFonts = [
            'roboto', 'open sans', 'lato', 'montserrat', 'raleway',
            'poppins', 'ubuntu', 'playfair', 'source sans', 'inter'
        ];

        const lower = fontName.toLowerCase();
        
        if (systemFonts.some(sf => lower.includes(sf))) return 'system';
        if (webFonts.some(wf => lower.includes(wf))) return 'web';
        return 'custom';
    }

    private getAllStyleFiles(): string[] {
        const files: string[] = [];
        const extensions = ['.css', '.scss', '.sass', '.less', '.styl'];

        const walk = (dir: string) => {
            try {
                const items = fs.readdirSync(dir);
                items.forEach(item => {
                    // SKIP ALL DEPENDENCY FOLDERS
                    const skipFolders = [
                        'node_modules', '.next', '.nuxt', 'dist', 'build', 'out',
                        'bin', 'obj', 'packages', 'target', '.gradle',
                        '__pycache__', '.venv', 'venv', 'vendor', 'bundle',
                        '.git', 'coverage'
                    ];
                    
                    if (skipFolders.some(skip => item.toLowerCase() === skip.toLowerCase()) || 
                        item.startsWith('.')) {
                        return;
                    }
                    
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
}
