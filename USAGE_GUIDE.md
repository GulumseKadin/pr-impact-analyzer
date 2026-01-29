# PR Impact Analyzer - Kullanım Kılavuzu

## İçindekiler

1. [Kurulum](#kurulum)
2. [İlk Kullanım](#ilk-kullanım)
3. [Özellikler](#özellikler)
4. [Test Senaryoları](#test-senaryoları)
5. [Şirkete Sunum](#şirkete-sunum)

## Kurulum

### Otomatik Kurulum (Önerilen)

**Linux/Mac:**
```bash
./quick-setup.sh
```

**Windows:**
```bash
quick-setup.bat
```

### Manuel Kurulum

```bash
npm install
npm run compile
npm run package
code --install-extension pr-impact-analyzer-1.0.0.vsix
```

## İlk Kullanım

### 1. VS Code'u Başlatın

Extension kurulduktan sonra VS Code'u yeniden başlatın.

### 2. Workspace Açın

Bir Git repository açın. Extension sadece Git repository'lerinde çalışır.

### 3. Sidebar'ı Açın

Sol tarafta "PR Impact" ikonunu göreceksiniz. Tıklayın.

### 4. İlk Analiz

Command Palette açın (Ctrl+Shift+P veya Cmd+Shift+P) ve şunu yazın:
```
Analyze Git Changes
```

## Özellikler

### 1. Git Changes Analysis

**Ne yapar:** 
Çalışma dizinindeki tüm değişmiş dosyaları tespit eder ve her birinin etkisini analiz eder.

**Nasıl kullanılır:**
1. Dosyalarınızı değiştirin
2. Command Palette > "Analyze Git Changes"
3. Sonuçları sidebar'da görün

**Sonuçlar:**
- Risk seviyesi (Low/Medium/High)
- Etkilenen dosya sayısı
- Export edilen semboller
- Detaylı dosya listesi

### 2. Current File Analysis

**Ne yapar:**
Açık olan dosyanın etkisini anında analiz eder.

**Nasıl kullanılır:**
1. Herhangi bir kod dosyasını açın
2. Sağ tık menüsünden "Analyze Current File Impact" seçin
3. Ya da dosyayı kaydedin (otomatik analiz)

**Ne görürsünüz:**
- Bu dosyayı import eden tüm dosyalar
- Her import'un satır numarası
- Import edilen spesifik fonksiyon/class isimleri

### 3. Dependency Graph

**Ne yapar:**
Kod bağımlılıklarını görsel olarak gösterir.

**Nasıl kullanılır:**
1. Önce bir analiz yapın
2. Command Palette > "Show Dependency Graph"
3. Yeni bir panel açılır

**Graph üzerinde:**
- İstatistikler görürsünüz
- Risk seviyesi renk kodlu
- Toplam analiz sayısı

### 4. Tree View

**Sol sidebar'da iki panel var:**

**Impact Summary:**
- Risk Level (ikon renkli)
- Total Impact (etkilenen dosya sayısı)
- Exports (export edilen semboller listesi)

**Affected Files:**
- Tıklanabilir dosya listesi
- Her dosyanın etkilenme sebebi
- Satır numarasına direkt atlama

## Test Senaryoları

### Senaryo 1: Basit Function Değişikliği

1. `demo/utils.ts` dosyasını açın
2. `calculateTotal` fonksiyonunu değiştirin
3. Kaydedin
4. Sidebar'da `cart.ts` dosyasının etkilendiğini görün

### Senaryo 2: Multiple File Changes

1. Birkaç dosya değiştirin
2. Command Palette > "Analyze Git Changes"
3. Toplam etkiyi görün
4. Risk seviyesinin nasıl hesaplandığını izleyin

### Senaryo 3: High Risk Detection

1. Çok kullanılan bir utility fonksiyonunu değiştirin
2. Analiz yapın
3. High risk uyarısı görmeli ve 15+ dosya etkilenmeli

### Senaryo 4: Dependency Graph

1. Karmaşık bir dosya ağı oluşturun
2. "Show Dependency Graph" çalıştırın
3. Visual graph'i inceleyin

## Şirkete Sunum

### Sunum Sırası

#### 1. Problem Statement (2 dakika)

"Code review sırasında en büyük sorunumuz nedir?"
- PR'ların hangi dosyaları etkilediğini bilmiyoruz
- Unexpected breaking change'ler oluyor
- Review süresi çok uzun

#### 2. Demo: Canlı Analiz (5 dakika)

**Adım 1: Basit bir fonksiyon değiştir**
```typescript
// utils.ts içinde
export const formatCurrency = (amount: number): string => {
    return `$${amount.toFixed(2)}`;  // 2'yi 3'e çevir
};
```

**Adım 2: Analiz yap**
Command Palette > "Analyze Git Changes"

**Adım 3: Sonuçları göster**
"Bakın, sadece bu küçük değişiklik 2 dosyayı etkiliyor"

#### 3. Advanced Features (3 dakika)

**Real-time Analysis:**
- Dosya kaydettiğinizde otomatik analiz
- Anında feedback

**Risk Assessment:**
- Low: 0-5 dosya
- Medium: 6-15 dosya
- High: 15+ dosya

**Smart Detection:**
- Import/export ilişkilerini takip eder
- Satır numarası ile spesifik yer gösterir

#### 4. Faydalar (2 dakika)

**Time Savings:**
"Manuel kontrol yerine 30 saniyede analiz"

**Quality:**
"Breaking change'leri merge'den önce yakala"

**Confidence:**
"PR'ın etkisini bildiğinizde daha güvenli değişiklik yap"

#### 5. Next Steps (1 dakika)

"Pilot program: 1 takımda 2 hafta deneyelim"
"Feedback alalım ve geliştirmeye devam edelim"

### Demo Hazırlığı Checklist

- [ ] Extension yüklü ve çalışıyor
- [ ] Demo repository hazır
- [ ] İnternet bağlantısı var (Git için)
- [ ] VS Code temiz ve düzenli
- [ ] Demo senaryosu prova edildi
- [ ] Backup planı hazır (video kaydı)

### Sık Sorulan Sorular

**S: Büyük codebase'lerde yavaş olur mu?**
C: İlk analiz biraz sürebilir ama cache sayesinde sonraki analizler hızlı.

**S: Hangi dilleri destekliyor?**
C: TypeScript, JavaScript, Python, Java. Daha fazlası eklenebilir.

**S: Test coverage kontrolü var mı?**
C: Şu anda yok ama roadmap'te var.

**S: CI/CD'ye entegre edilebilir mi?**
C: Evet, CLI versiyonu yapılabilir.

**S: Maliyet?**
C: Açık kaynak araçlarla yapıldı, lisans maliyeti yok.

## Gelecek Özellikler (Roadmap)

### v1.1
- [ ] Test coverage integration
- [ ] Breaking change detection
- [ ] Historical data analysis

### v1.2
- [ ] CI/CD integration
- [ ] GitHub PR comments
- [ ] Team collaboration features

### v2.0
- [ ] AI-powered impact prediction
- [ ] Multi-repository support
- [ ] Performance optimization

## Destek ve Geri Bildirim

Extension hakkında önerileriniz için:
- GitHub Issues açabilirsiniz
- Slack'te #dev-tools kanalına yazabilirsiniz
- Direkt bana ulaşabilirsiniz

## Lisans

Internal use only - Şirket içi kullanım için.
