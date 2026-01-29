import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';

export class PDFExporter {
    static async exportReport(data: any, type: 'security' | 'performance' | 'full') {
        const PDFDocument = require('pdfkit');
        
        const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (!workspaceRoot) {
            vscode.window.showErrorMessage('No workspace found');
            return;
        }

        const fileName = `PR-Impact-${type}-${Date.now()}.pdf`;
        const filePath = path.join(workspaceRoot, fileName);

        const doc = new PDFDocument();
        const stream = fs.createWriteStream(filePath);
        doc.pipe(stream);

        // Header
        doc.fontSize(24).text('PR Impact Analysis Report', { align: 'center' });
        doc.moveDown();
        doc.fontSize(12).text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });
        doc.moveDown(2);

        if (type === 'security') {
            this.addSecuritySection(doc, data);
        } else if (type === 'performance') {
            this.addPerformanceSection(doc, data);
        } else {
            this.addFullReport(doc, data);
        }

        doc.end();

        stream.on('finish', () => {
            vscode.window.showInformationMessage(
                `✅ PDF Report saved: ${fileName}`,
                'Open', 'Show in Folder'
            ).then(selection => {
                if (selection === 'Open') {
                    vscode.commands.executeCommand('vscode.open', vscode.Uri.file(filePath));
                } else if (selection === 'Show in Folder') {
                    vscode.commands.executeCommand('revealFileInOS', vscode.Uri.file(filePath));
                }
            });
        });
    }

    private static addSecuritySection(doc: any, data: any) {
        doc.fontSize(18).text('Security Scan Results');
        doc.moveDown();
        
        doc.fontSize(14).text(`Score: ${data.score}/100`);
        doc.text(`Risk Level: ${data.overallRisk.toUpperCase()}`);
        doc.text(`Vulnerabilities: ${data.vulnerabilities.length}`);
        doc.text(`Secrets: ${data.secrets.length}`);
        doc.moveDown();

        if (data.vulnerabilities.length > 0) {
            doc.fontSize(16).text('Vulnerabilities:');
            doc.moveDown();
            
            data.vulnerabilities.forEach((vuln: any, i: number) => {
                doc.fontSize(12).text(`${i + 1}. ${vuln.type} (${vuln.severity})`, { continued: false });
                doc.fontSize(10).text(`   ${vuln.file}:${vuln.line}`);
                doc.text(`   ${vuln.description}`);
                doc.moveDown();
            });
        }
    }

    private static addPerformanceSection(doc: any, data: any) {
        doc.fontSize(18).text('Performance Analysis');
        doc.moveDown();
        
        doc.fontSize(14).text(`Score: ${data.overallScore}/100`);
        doc.text(`Issues: ${data.impacts.length}`);
        doc.moveDown();

        if (data.impacts.length > 0) {
            doc.fontSize(16).text('Performance Issues:');
            doc.moveDown();
            
            data.impacts.forEach((issue: any, i: number) => {
                doc.fontSize(12).text(`${i + 1}. ${issue.type} (${issue.severity})`);
                doc.fontSize(10).text(`   ${issue.description}`);
                doc.moveDown();
            });
        }
    }

    private static addFullReport(doc: any, data: any) {
        doc.fontSize(18).text('Full Impact Report');
        doc.moveDown();
        doc.fontSize(12).text('Complete analysis of code changes and impact');
    }
}
