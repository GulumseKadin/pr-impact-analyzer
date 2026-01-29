# Troubleshooting Guide

## Compilation Errors

### Error: File not under 'rootDir'

**Hata:**
```
error TS6059: File is not under 'rootDir'
```

**Çözüm:**
`tsconfig.json` zaten düzeltildi. Eğer hala görüyorsanız:

```bash
rm -rf out node_modules
npm install
npm run compile
```

### Error: Cannot find module

**Hata:**
```
Cannot find module 'simple-git'
```

**Çözüm:**
```bash
npm install
```

### Error: TypeScript version mismatch

**Hata:**
```
TypeScript version mismatch
```

**Çözüm:**
```bash
npm install typescript@latest --save-dev
npm run compile
```

## Extension Errors

### Extension not activating

**Belirti:** Extension yüklü ama çalışmıyor

**Kontrol:**
1. VS Code version: 1.85.0 veya üzeri olmalı
2. Output panel açın: View > Output > "Extension Host"
3. Error mesajlarını okuyun

**Çözüm:**
```bash
# Extension'ı kaldır
code --uninstall-extension your-company.pr-impact-analyzer

# Yeniden yükle
code --install-extension pr-impact-analyzer-1.0.0.vsix

# VS Code'u yeniden başlat
```

### Commands not appearing

**Belirti:** Command Palette'te komutlar görünmüyor

**Çözüm:**
1. Developer: Reload Window (Ctrl+R / Cmd+R)
2. Workspace'in bir Git repository olduğundan emin olun
3. Extension'ı yeniden yükleyin

### Sidebar not showing

**Belirti:** "PR Impact" ikonu görünmüyor

**Çözüm:**
1. View > Appearance > Activity Bar (aktif olmalı)
2. Activity Bar üzerinde sağ tık > "PR Impact Analyzer" check edilmiş olmalı
3. VS Code'u yeniden başlatın

## Git Errors

### Git not found

**Hata:**
```
Git is not installed or not in PATH
```

**Çözüm:**
1. Git yüklü mü kontrol et: `git --version`
2. Yoksa yükle: https://git-scm.com/downloads
3. VS Code'u yeniden başlat

### Not a git repository

**Hata:**
```
fatal: not a git repository
```

**Çözüm:**
```bash
cd your-project
git init
```

### No changes detected

**Belirti:** "No changed files found" mesajı

**Kontrol:**
1. `git status` çalıştır
2. Değiştirilmiş dosya var mı?
3. Dosyalar staged mi? (Olması gerekmiyor)

**Çözüm:**
Bir dosyayı değiştir ve kaydet. Extension otomatik analiz yapacak.

## Analysis Errors

### Empty results

**Belirti:** Analiz çalışıyor ama sonuç boş

**Sebep:**
1. Dosya tipi desteklenmiyor olabilir
2. Import/export yok
3. Circular dependency

**Çözüm:**
1. Desteklenen dosya tipleri: .ts, .tsx, .js, .jsx, .py, .java
2. Dosyada export olduğundan emin olun
3. Debug mode'da detaylı log'lara bakın

### Wrong files detected

**Belirti:** İlgisiz dosyalar etkilendi olarak gösteriliyor

**Sebep:**
Benzer isimlendirme veya yaygın fonksiyon isimleri

**Çözüm:**
Bu normal bir davranış. Extension import path'lerini kontrol eder.
False positive'ler olabilir ama güvenli tarafta kalmak için gösterilir.

## Performance Issues

### Slow analysis

**Belirti:** Analiz 10+ saniye sürüyor

**Sebep:**
Çok büyük codebase (10,000+ dosya)

**Çözüm:**
1. İlk analiz yavaştır, sonrakiler cache sayesinde hızlıdır
2. Gereksiz dosyaları exclude edin (tsconfig.json)
3. node_modules zaten exclude edilmiş

**Optimizasyon:**
```json
// tsconfig.json exclude kısmına ekle
"exclude": [
  "node_modules",
  ".vscode-test",
  "demo",
  "out",
  "dist",
  "build",
  "coverage",
  "**/*.spec.ts",
  "**/*.test.ts"
]
```

### High memory usage

**Belirti:** VS Code yavaşlıyor

**Çözüm:**
1. VS Code'u yeniden başlat
2. Diğer extension'ları geçici olarak kapat
3. Workspace'i küçült (sadece ilgili klasörleri aç)

## Package/Publish Errors

### vsce not found

**Hata:**
```
command not found: vsce
```

**Çözüm:**
```bash
npm install -g @vscode/vsce
```

### Missing publisher

**Hata:**
```
Missing publisher name
```

**Çözüm:**
`package.json` içinde:
```json
{
  "publisher": "your-company-name"
}
```

### Package fails

**Hata:**
```
ERROR  Failed to package extension
```

**Çözüm:**
1. README.md olmalı ✓
2. Icon olmalı (opsiyonel)
3. LICENSE dosyası (opsiyonel ama önerilen)

```bash
npm run compile
npm run package
```

## Test Errors

### Tests not running

**Hata:**
```
Cannot find module @vscode/test-electron
```

**Çözüm:**
```bash
npm install @vscode/test-electron --save-dev
npm test
```

### Test timeout

**Hata:**
```
Error: Timeout
```

**Çözüm:**
VS Code test framework bazen yavaş başlar:
```bash
# Daha uzun timeout
npm test -- --timeout 60000
```

## Common Setup Issues

### npm install fails

**Çözüm:**
```bash
# Cache temizle
npm cache clean --force

# Node version kontrol (14+ olmalı)
node --version

# Yeniden dene
rm -rf node_modules package-lock.json
npm install
```

### Permission denied

**Unix/Mac:**
```bash
chmod +x quick-setup.sh
./quick-setup.sh
```

**Windows:**
Administrator olarak CMD/PowerShell aç

### VS Code version too old

**Hata:**
```
requires VS Code 1.85.0 or higher
```

**Çözüm:**
VS Code'u güncelle: Help > Check for Updates

## Debug Mode

Detaylı log görmek için:

1. F5 tuşuna bas (Extension Development Host açılır)
2. Original VS Code'da Output paneli aç
3. "Extension Host" seçin
4. console.log mesajları burada görünür

Veya:

1. Help > Toggle Developer Tools
2. Console tab
3. Extension log'ları burada

## Still Having Issues?

### Information to collect:

1. VS Code version: Help > About
2. Extension version: Extensions view
3. Operating System
4. Error message (tam text)
5. Steps to reproduce

### Quick Diagnostic:

```bash
# VS Code version
code --version

# Extension list
code --list-extensions

# Git version
git --version

# Node version
node --version
npm --version
```

### Clean reinstall:

```bash
# Extension'ı tamamen kaldır
code --uninstall-extension your-company.pr-impact-analyzer

# Cache temizle
rm -rf ~/.vscode/extensions/your-company.pr-impact-analyzer-*

# Yeniden compile ve yükle
cd pr-impact-analyzer
rm -rf node_modules out
npm install
npm run compile
npm run package
code --install-extension pr-impact-analyzer-1.0.0.vsix

# VS Code'u kapat ve yeniden aç (Reload Window değil, tamamen kapat)
```

## Known Limitations

1. Sadece açık workspace'i analiz eder
2. Dynamic import'lar tespit edilmeyebilir
3. Çok büyük dosyalar (10,000+ satır) yavaş olabilir
4. Bazı edge case'lerde false positive/negative olabilir

## Contact Support

Hala çözülmediyse:
- GitHub: Issue aç
- Slack: #dev-tools
- Email: support@company.com

Include:
- Error message
- VS Code version
- Steps to reproduce
- Screenshot (varsa)
