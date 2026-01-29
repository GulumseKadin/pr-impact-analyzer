/**
 * Utility functions for PR Impact Analyzer
 */

/**
 * Check if a folder should be skipped during file system traversal
 * Covers all major technologies: Node.js, .NET, Java, Python, Go, PHP, Ruby
 */
export function shouldSkipFolder(folderName: string): boolean {
    const skipFolders = [
        // JavaScript/TypeScript/Node.js
        'node_modules',
        '.next',           // Next.js build
        '.nuxt',           // Nuxt.js build
        'dist',            // Distribution/build output
        'build',           // Build output
        'out',             // Output folder
        '.cache',          // Cache folder
        'bower_components',
        'jspm_packages',
        
        // .NET (C#/F#/VB.NET)
        'bin',             // Binary output
        'obj',             // Object files
        'packages',        // NuGet packages
        '.vs',             // Visual Studio cache
        '.vscode',         // VS Code settings
        'Debug',           // Debug build
        'Release',         // Release build
        'x64',             // Platform-specific
        'x86',
        'AnyCPU',
        'TestResults',     // Test output
        '.nuget',          // NuGet cache
        'NuGet',
        
        // Java/Maven/Gradle/Ant
        'target',          // Maven build output
        '.gradle',         // Gradle cache
        '.m2',             // Maven local repository
        'build',           // Gradle/Ant build
        'classes',         // Compiled classes
        'lib',             // Libraries (sometimes)
        
        // Python
        '__pycache__',     // Python bytecode cache
        '.venv',           // Virtual environment
        'venv',
        'env',
        '.env',
        'site-packages',   // Installed packages
        '.pytest_cache',   // Pytest cache
        '.mypy_cache',     // MyPy cache
        '.tox',            // Tox environments
        'eggs',            // Python eggs
        '.eggs',
        'dist',            // Distribution
        'build',           // Build output
        
        // Go
        'vendor',          // Go vendor dependencies
        
        // PHP/Composer
        'vendor',          // Composer dependencies
        
        // Ruby/Bundler
        'vendor',          // Bundler dependencies
        'bundle',          // Bundle cache
        '.bundle',
        
        // Rust/Cargo
        'target',          // Cargo build output
        
        // Version Control
        '.git',
        '.svn',
        '.hg',
        '.bzr',
        
        // IDEs
        '.idea',           // JetBrains IDEs
        '.eclipse',        // Eclipse
        '.settings',       // Eclipse settings
        
        // Testing/Coverage
        'coverage',        // Coverage reports
        '.nyc_output',     // NYC coverage
        'htmlcov',         // Python coverage HTML
        
        // Logs
        'logs',
        'log',
        
        // Temporary
        'tmp',
        'temp'
    ];
    
    // Case-insensitive comparison
    const lowerFolder = folderName.toLowerCase();
    
    // Check if folder is in skip list
    if (skipFolders.some(skip => lowerFolder === skip.toLowerCase())) {
        return true;
    }
    
    // Skip hidden folders (starting with .)
    if (folderName.startsWith('.')) {
        return true;
    }
    
    return false;
}

/**
 * Get code file extensions for different languages
 */
export function getCodeExtensions(): string[] {
    return [
        // JavaScript/TypeScript
        '.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs',
        
        // .NET
        '.cs',      // C#
        '.fs',      // F#
        '.vb',      // VB.NET
        
        // Java
        '.java',
        
        // Python
        '.py', '.pyw',
        
        // Go
        '.go',
        
        // PHP
        '.php',
        
        // Ruby
        '.rb',
        
        // Rust
        '.rs',
        
        // C/C++
        '.c', '.cpp', '.cc', '.cxx', '.h', '.hpp',
        
        // Swift
        '.swift',
        
        // Kotlin
        '.kt', '.kts',
        
        // Scala
        '.scala'
    ];
}

/**
 * Get style file extensions
 */
export function getStyleExtensions(): string[] {
    return ['.css', '.scss', '.sass', '.less', '.styl'];
}

/**
 * Check if file is a code file
 */
export function isCodeFile(filePath: string): boolean {
    const ext = filePath.substring(filePath.lastIndexOf('.')).toLowerCase();
    return getCodeExtensions().includes(ext);
}

/**
 * Check if file is a style file
 */
export function isStyleFile(filePath: string): boolean {
    const ext = filePath.substring(filePath.lastIndexOf('.')).toLowerCase();
    return getStyleExtensions().includes(ext);
}
