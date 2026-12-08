# 🌍 DONA NOVA — Açık Kaynak Geliştirme Yol Haritası (Roadmap)

> **Resmi Açık Kaynak Repo:** [github.com/dobby-aidev/dona-nova-showcase](https://github.com/dobby-aidev/dona-nova-showcase)  
> **Canlı Radar Platformu:** [nova.donacodex.com](https://nova.donacodex.com)  
> **Mimari:** Next.js 16 (App Router + Turbopack) + Three.js / React Three Fiber + Cloudflare Pages & OpenNext

Bu belge, **DONA NOVA** projesinin gelecekteki geliştirme adımlarını, mimari standartlarını ve açık kaynak katkı aşamalarını belirler. Projeyi her açtığınızda güncel durum ve sıradaki adımlar bu belgeden takip edilir.

---

## 🏗️ Proje Mimarisi & Dizin Düzeni

Proje, Cloudflare Workers ve Edge uyumlu modern monorepo-hazır Next.js mimarisine sahiptir:

```
dona-nova-showcase/
├── .github/
│   ├── ISSUE_TEMPLATE/       # Hata & Özellik bildirim şablonları
│   └── workflows/
│       ├── deploy.yml        # Cloudflare Workers otomatik dağıtım
│       └── ci.yml            # Lint & Typecheck doğrulama hattı
├── docs/                     # Sistem mimarisi, veri bültenleri ve tasarım kılavuzları
├── CONTRIBUTING.md           # Açık kaynak katkı kuralları
├── LICENSE                   # MIT Lisansı
├── README.md                 # Ana repo vitrini & hızlı başlangıç
│   (Yerel kökte: ROADMAP.md  # Bu geliştirme yol haritası)
└── app/                      # 👉 ÇALIŞAN UYGULAMA GÖVDESİ (Next.js Application Root)
    ├── package.json          # Bağımlılıklar & komutlar
    ├── tsconfig.json         # TypeScript yapılandırması
    ├── wrangler.toml         # Cloudflare Workers Edge ayarları
    ├── open-next.config.ts   # OpenNext Cloudflare köprüsü
    ├── public/
    │   ├── data/facilities.json # 3,160+ Küresel altyapı veri seti
    │   └── textures/         # NASA Blue Marble, Gece ışıkları ve topoloji dokuları
    └── src/
        ├── app/              # Next.js App Router (Sayfalar & API Route'ları)
        │   ├── api/data/     # Birleşik Telemetri API Endpoint'i
        │   ├── data-sources/ # Veri metodolojisi sayfası
        │   ├── pricing/      # Plan & altyapı şeffaflık sayfası
        │   └── globals.css   # Obsidian-Gold tema token'ları
        ├── components/
        │   ├── globe/        # Three.js 3D Dijital İkiz Küre Motoru (GlobeCanvas)
        │   ├── layout/       # AppHeader, AppSidebar, CosmicBackground
        │   └── ui/           # AssetDetailPanel, CommandPalette, DataBadge, vb.
        ├── features/explore/ # Radar & Altyapı Keşif Deneyimi (ExplorePage)
        ├── lib/data-sources/ # EIA, ENTSO-E, Electricity Maps & WRI Client'ları
        ├── mcp/              # Model Context Protocol (MCP v1.2.0) Sunucusu
        └── types/            # Ortak Tip Tanımları (InfrastructureAsset)
```

> **Önemli Kural:** Geliştirme yaparken veya bağımlılık yüklerken daima `app/` dizini içinde çalışınız (`cd app && npm run dev`).

---

## 🧭 Aşama Durumu (Phases)

### ✅ FAZ 0: Tip Konsolidasyonu & Temizlik (TAMAMLANDI)
* [x] **Ortak Tip Sistemi:** `AssetDetailPanel.tsx` içindeki yerel `interface Asset` kaldırıldı, tüm sistem [`InfrastructureAsset`](file:///app/src/types/infrastructure.ts) tipinde birleştirildi.
* [x] **HotspotLocation Uyumluluğu:** [`GlobeCanvas.tsx`](file:///app/src/components/globe/GlobeCanvas.tsx) `HotspotLocation` tipi doğrudan `InfrastructureAsset` takma adına bağlandı.
* [x] **Null-Safe Metrikler:** İsteğe bağlı `capacity`, `completionYear`, `type` alanları güvenli hale getirildi.
* [x] **Wrangler Date Güncellemesi:** Cloudflare Workers uyumluluk tarihi `2025-09-01` olarak güncellendi.
* [x] **TypeScript Doğrulaması:** Sıfır hata ile tam tip güvenliği sağlandı (`tsc --noEmit` exit 0).

---

### 🟡 FAZ 1: Canlı Veri & WebGL Performans Yükseltmesi (Sıradaki Adım)
1. **Canlı Şebeke Veri Entegrasyonu:**
   * `/api/data` rotasına gerçek zamanlı EIA (ABD), ENTSO-E (Avrupa) ve Electricity Maps karbon yoğunluğu telemetrisi bağlandı.
   * `facilities.json` statik verisine canlı güncellik rozetleri (`DataBadge`) entegre edilecek.
2. **Three.js WebGL InstancedMesh:**
   * 3,160+ altyapı noktası bireysel mesh/Html pinlerinden `THREE.InstancedMesh` yapısına dönüştürülerek düşük donanımlı cihazlarda 60 FPS akıcılık sağlanacak.
   * Görüş alanı dışındaki noktalar için Frustum Culling aktif edilecek.
3. **Akıllı Arama (Fuzzy Search):**
   * `CommandPalette` ve `ExplorePage` arama kutusu `Fuse.js` ile güçlendirilip yazım hatalarına ve TR karakterlerine toleranslı hale getirilecek.
   * Aktif arama/filtre durumu URL parametrelerine yansıtılacak (`?type=solar&country=TR`).

---

### 🟢 FAZ 2: Analitik & AI Telemetri Entegrasyonu
1. **Tesis Karşılaştırma Modu (Compare Mode):**
   * Kullanıcıların küre üzerinde 2-4 tesis seçip kapasite, emisyon ve üretim stabilitesini yan yana karşılaştırabilmesi (`ComparePanel.tsx`).
2. **Tarihsel Zaman Çizelgesi (Timeline Slider):**
   * 1990–2026 zaman çizelgesi kaydırıcısı ile küresel enerji santrallerinin inşa ve devreye giriş kronolojisi canlandırılacak.
3. **Model Context Protocol (MCP v1.2.0) Yayını:**
   * Claude Desktop, Cursor ve AI ajanlarının küresel enerji altyapısını doğrudan sorgulayabilmesi için `src/mcp/server.ts` stdio / SSE desteğiyle sunulacak.
4. **Gömülebilir Radar Widget'ı (`/embed`):**
   * Diğer web sitelerine `iframe` ile eklenebilen hafif, minimalist 3D küre görünümü sunulacak.

---

### 🔵 FAZ 3: Açık Kaynak Topluluğu & Ekosistem
1. **GitHub Actions CI Doğrulaması:** Her PR'da `tsc --noEmit` ve `npm run build` testleri çalıştırılacak.
2. **Topluluk Veri Katkısı Otomasyonu:** Yeni santral veya altyapı tesisi eklemek için GitHub Issue şablonu oluşturulacak.
3. **Çoklu Dil Desteği:** TR ve EN yanına DE, FR, ES katkıları kabul edilecek.

---

## ⚡ Hızlı Geliştirme Komutları

```bash
# Proje dizinine gir
cd app

# Bağımlılıkları yükle
npm install

# Yerel geliştirme sunucusu (http://localhost:3000)
npm run dev

# Tip kontrolü (TypeScript)
npx tsc --noEmit

# Üretim derlemesi testi
npm run build
```

---

<p align="center">
  <b>© 2026 Dona Codex • Açık Kaynak Küresel Fiziksel Altyapı İstihbaratı</b>
</p>
