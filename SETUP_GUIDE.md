# PR Impact Analyzer - Kurulum ve Test Rehberi

## Hızlı Başlangıç

### 1. Dependency Kurulumu

```bash
cd pr-impact-analyzer
npm install
```

### 2. Compile

```bash
npm run compile
```

### 3. Test (Geliştirme Modunda)

VS Code içinde F5'e basın. Yeni bir "Extension Development Host" penceresi açılacak.

### 4. Extension'ı Kullanma

Açılan yeni VS Code penceresinde:

1. Bir workspace/folder açın (Git reposu olmalı)
2. Sol sidebar'da "PR Impact" ikonuna tıklayın
3. Komutları çalıştırın:
   - `Ctrl+Shift+P` > "Analyze Git Changes"
   - Bir dosyayı açın ve sağ tık > "Analyze Current File Impact"

### 5. VSIX Paketi Oluşturma

```bash
npm install -g @vscode/vsce
npm run package
```

Bu komut `pr-impact-analyzer-1.0.0.vsix` dosyası oluşturacak.

### 6. VSIX'ten Kurulum

```bash
code --install-extension pr-impact-analyzer-1.0.0.vsix
```

Ya da VS Code içinde:
- Extensions view > "..." > "Install from VSIX..." > dosyayı seç

## Test Senaryoları

### Test 1: Git Changes Analysis

1. Workspace'te bir dosya değiştirin
2. Kaydedin
3. Command Palette'te "Analyze Git Changes" çalıştırın
4. Sol sidebar'da etkilenen dosyaları görmelisiniz

### Test 2: Single File Analysis

1. Bir TypeScript/JavaScript dosyası açın
2. Sağ tık > "Analyze Current File Impact"
3. Bu dosyayı import eden dosyalar listelenmeli

### Test 3: Dependency Graph

1. Analiz yaptıktan sonra
2. Command Palette > "Show Dependency Graph"
3. Yeni bir panel açılacak

### Test 4: Unit Tests

```bash
npm test
```

## Marketplace'e Yayınlama

### Ön Hazırlık

1. package.json'da publisher ismini güncelleyin
2. README.md'yi şirketinize göre düzenleyin
3. Icon'u değiştirin (opsiyonel)

### Publisher Hesabı Oluşturma

1. https://marketplace.visualstudio.com/manage adresine gidin
2. Microsoft hesabıyla giriş yapın
3. "Create publisher" butonuna tıklayın
4. Publisher ID oluşturun

### Personal Access Token

1. https://dev.azure.com
2. User Settings > Personal Access Tokens
3. "New Token" oluşturun
4. Scope: Marketplace > Manage

### Yayınlama

```bash
vsce login your-publisher-name
vsce publish
```

## Sorun Giderme

### "Cannot find module" hatası

```bash
npm install
npm run compile
```

### Git bulunamadı

Repository'nizin git ile initialize olduğundan emin olun:
```bash
git init
```

### Extension aktive olmuyor

1. Output panelini açın (View > Output)
2. Dropdown'dan "Extension Host" seçin
3. Hata mesajlarını kontrol edin

## Özelleştirme

### Risk Seviyesi Threshold'larını Değiştirme

`src/analyzer/codeAnalyzer.ts` dosyasında:

```typescript
private calculateRisk(impactCount: number): 'low' | 'medium' | 'high' {
    if (impactCount > 15) return 'high';    // Burası değiştirilebilir
    if (impactCount > 5) return 'medium';   // Burası değiştirilebilir
    return 'low';
}
```

### Desteklenen Dosya Uzantıları

`src/analyzer/codeAnalyzer.ts` ve `src/git/gitService.ts` içinde:

```typescript
const extensions = ['.ts', '.tsx', '.js', '.jsx', '.py', '.java'];
```

### Excluded Patterns

`src/analyzer/codeAnalyzer.ts`:

```typescript
if (item === 'node_modules' || item.startsWith('.')) return;
```

## Performans İyileştirme

Büyük codebase'ler için:

1. Cache mekanizması mevcut (`fileCache` Map)
2. Paralel analiz eklenebilir
3. Worker threads kullanılabilir

## Destek

Sorularınız için: [your-email@company.com]
