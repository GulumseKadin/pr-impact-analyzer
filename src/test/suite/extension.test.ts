import * as assert from 'assert';
import * as vscode from 'vscode';
import { CodeAnalyzer } from '../../analyzer/codeAnalyzer';
import * as fs from 'fs';
import * as path from 'path';

suite('PR Impact Analyzer Test Suite', () => {
    vscode.window.showInformationMessage('Starting tests...');

    test('Code Analyzer should extract exports', async () => {
        const testContent = `
export const testFunction = () => {};
export class TestClass {}
export default function defaultFunc() {}
        `;
        
        const analyzer = new CodeAnalyzer(process.cwd());
        const exports = (analyzer as any).extractExports(testContent, 'test.ts');
        
        assert.ok(exports.length > 0, 'Should extract exports');
        assert.ok(exports.includes('testFunction'), 'Should find testFunction');
        assert.ok(exports.includes('TestClass'), 'Should find TestClass');
    });

    test('Code Analyzer should calculate risk levels', () => {
        const analyzer = new CodeAnalyzer(process.cwd());
        
        const lowRisk = (analyzer as any).calculateRisk(3);
        const mediumRisk = (analyzer as any).calculateRisk(8);
        const highRisk = (analyzer as any).calculateRisk(20);
        
        assert.strictEqual(lowRisk, 'low');
        assert.strictEqual(mediumRisk, 'medium');
        assert.strictEqual(highRisk, 'high');
    });

    test('Extension should be present', () => {
        assert.ok(vscode.extensions.getExtension('your-company.pr-impact-analyzer'));
    });
});
