# GitHub Repository Analyzer — MVP Implementation Plan

## Genel Bakış

Kullanıcı bir GitHub repo URL'si girer → sistem GitHub API ile repoyu okur → dosya ağacını çıkarır → önemli dosyaları seçer → OpenAI'ye gönderir → zengin bir analiz raporu üretir.

İlk sürümde veritabanı yok, her analiz session-based çalışır.

---

## Kullanıcı Review Gerektiren Kararlar

> [!IMPORTANT]
> **OpenAI API Key**: Kullanıcı kendi API anahtarını `.env.local` dosyasına ekleyecek. İstersen UI üzerinden de girilmesine izin verebiliriz — bu tercih sana bırakıldı.

> [!IMPORTANT]
> **GitHub Token**: Public repolar için token şart değil, fakat rate limit (60 req/saat) var. Private repolar için GitHub Personal Access Token gerekli. Bunu da `.env.local`'a alıyoruz.

> [!WARNING]
> **Büyük Repolar**: Dosya sayısı çok fazla olursa (1000+ dosya) tüm içeriği OpenAI'ye göndermek mümkün değil. Çözüm: **akıllı chunking** — sadece önemli dosyaları (README, package.json, main entry, config) + dosya ağacını gönderiyoruz.

---

## Açık Sorular (Onay Öncesi Netleştirilecekler)

1. **API Route vs Ayrı Backend**: Next.js API routes yeterli mi, yoksa ayrı bir Node.js/Express server ister misin? → **Öneri: Next.js API routes** (daha az karmaşıklık, MVP için ideal)
2. **Streaming**: AI yanıtı uzun sürebilir. OpenAI streaming kullanarak yanıtı gerçek zamanlı gösterelim mi? → **Öneri: Evet, streaming** (daha iyi UX)
3. **Report Dili**: AI raporu Türkçe mi üretsin, İngilizce mi, yoksa kullanıcı seçsin mi? → **Öneri: Varsayılan İngilizce, UI'da seçenek**

---

## Teknoloji Kararları

| Katman | Teknoloji | Neden |
|---|---|---|
| Frontend + Backend | Next.js 14 (App Router) | Full-stack, API routes dahil |
| AI | OpenAI GPT-4o | Büyük context window, kod anlama |
| Repo Okuma | GitHub REST API (Octokit) | Kurulum gerektirmez, clone yok |
| Styling | Vanilla CSS + CSS Variables | Hafif, developer-tool estetiği |
| Markdown Render | `react-markdown` + `rehype-highlight` | Kod bloklarında syntax highlight |
| HTTP İstekleri | Native fetch (Next.js) | Ekstra paket gereksiz |

---

## Klasör Mimarisi

```
repoAnalyzer/
├── src/
│   ├── app/
│   │   ├── layout.tsx              # Root layout, font, metadata
│   │   ├── page.tsx                # Ana sayfa — URL girişi
│   │   ├── globals.css             # Design system, CSS variables
│   │   ├── analyze/
│   │   │   └── page.tsx            # Analiz sonuç sayfası
│   │   └── api/
│   │       └── analyze/
│   │           └── route.ts        # Ana API endpoint (POST)
│   ├── components/
│   │   ├── HeroInput.tsx           # URL giriş kutusu + buton
│   │   ├── ReportSection.tsx       # Her bir rapor bölümü kartı
│   │   ├── FileTree.tsx            # Dosya ağacı görsel bileşeni
│   │   ├── LoadingState.tsx        # Analiz süreci animasyonu
│   │   ├── ErrorBoundary.tsx       # Hata yönetimi
│   │   └── MarkdownRenderer.tsx    # Markdown → styled HTML
│   ├── lib/
│   │   ├── github.ts               # GitHub API işlemleri (Octokit)
│   │   ├── openai.ts               # OpenAI istemcisi + prompt builder
│   │   ├── analyzer.ts             # Orkestrasyön mantığı
│   │   ├── fileSelector.ts         # Hangi dosyaları analiz edeceğini seçer
│   │   └── prompts.ts              # Tüm sistem ve kullanıcı promptları
│   └── types/
│       └── index.ts                # TypeScript tip tanımları
├── .env.local                      # API key'ler (git'e commit edilmez)
├── .env.example                    # Örnek env dosyası
├── next.config.ts
├── package.json
└── tsconfig.json
```

---

## Sistem Çalışma Akışı

```
Kullanıcı URL Girer
        ↓
POST /api/analyze
        ↓
[1] GitHub API: Repo metadata çek (isim, dil, star, açıklama)
        ↓
[2] GitHub API: Dosya ağacı çek (recursive tree)
        ↓
[3] fileSelector: Önemli dosyaları seç (max 20 dosya)
    - README.md, package.json, tsconfig, .env.example
    - Ana entry point (index, main, app)
    - Config dosyaları
    - Toplam token limitini aşmayacak şekilde
        ↓
[4] GitHub API: Seçilen dosyaların içeriğini çek (paralel)
        ↓
[5] Prompt Builder: Tüm veriyi tek bir yapılandırılmış prompt'a dönüştür
        ↓
[6] OpenAI API: GPT-4o'ya gönder (streaming)
        ↓
[7] Frontend: Stream'i dinle, bölüm bölüm render et
        ↓
Kullanıcı Raporu Görür
```

---

## Rapor Yapısı (9 Bölüm)

| # | Bölüm | İkon |
|---|---|---|
| 1 | Projenin Genel Amacı | 🎯 |
| 2 | Kullanılan Teknolojiler | 🛠️ |
| 3 | Klasör Yapısı | 📁 |
| 4 | Mimari Nasıl Çalışıyor? | 🏗️ |
| 5 | Önemli Dosyalar | 📄 |
| 6 | Bug / Güvenlik / Kötü Pratikler | 🔍 |
| 7 | README Oluşturma / İyileştirme | 📝 |
| 8 | Geliştirme Önerileri | 💡 |
| 9 | Yeni Başlayan İçin Rehber | 🚀 |

---

## MVP Yapılacaklar Listesi

### Faz 1 — Proje İskeleti
- [ ] Next.js projesi oluştur (App Router, TypeScript)
- [ ] Gerekli bağımlılıkları yükle
- [ ] `.env.local` ve `.env.example` oluştur
- [ ] Temel klasör yapısını kur

### Faz 2 — Backend (API Routes + Lib)
- [ ] `github.ts`: Octokit ile repo metadata, dosya ağacı, dosya içeriği çekme
- [ ] `fileSelector.ts`: Hangi dosyaların analiz edileceğini belirle
- [ ] `prompts.ts`: Sistem promptu ve kullanıcı promptu yaz
- [ ] `openai.ts`: OpenAI istemcisi, streaming desteği
- [ ] `analyzer.ts`: Tüm adımları orkestre eden ana mantık
- [ ] `route.ts`: POST /api/analyze endpoint'i

### Faz 3 — Frontend
- [ ] `globals.css`: Design system (dark theme, CSS variables, typography)
- [ ] `layout.tsx`: Root layout
- [ ] `page.tsx`: Ana sayfa (URL girişi)
- [ ] `HeroInput.tsx`: Büyük, şık URL giriş bileşeni
- [ ] `LoadingState.tsx`: "Analiz ediliyor..." animasyonu
- [ ] `ReportSection.tsx`: Her rapor bölümü için kart bileşeni
- [ ] `FileTree.tsx`: Dosya ağacı görselleştirmesi
- [ ] `MarkdownRenderer.tsx`: Markdown render bileşeni
- [ ] `analyze/page.tsx`: Sonuç sayfası

### Faz 4 — Polish & UX
- [ ] Hata yönetimi (invalid URL, private repo, API limit)
- [ ] Responsive tasarım
- [ ] Loading skeleton
- [ ] "Raporu Kopyala" / "Markdown olarak indir" butonu

---

## Doğrulama Planı

### Otomatik Test Komutları
```bash
npm run build   # TypeScript hataları yok mu?
npm run dev     # Dev server çalışıyor mu?
```

### Manuel Doğrulama
1. Public bir GitHub repo URL'si gir → rapor üret
2. Geçersiz URL gir → anlamlı hata mesajı çıkmalı
3. Büyük bir repo dene (örn: facebook/react) → chunking çalışmalı
4. README olmayan bir repo dene → README oluşturma bölümü aktif olmalı
