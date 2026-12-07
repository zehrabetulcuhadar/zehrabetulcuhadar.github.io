# Learning Galaxy

## Çalıştırma

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # dist/ klasörüne derler
```

## Sitenin yapısı

Site iki ayrı deneyimden oluşur ve ikisi aynı depodan derlenir:

| Adres                                | Ne                                               | Nasıl                                                                                                   |
| ------------------------------------ | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `/` ve `/en/`                        | Ana sayfa: gökyüzünden çatıya inen tek sayfa     | Düz HTML + CSS, tarayıcıda ~6 kB betik + boştayken yüklenen küçük bir Svelte adası. 3B sahne yüklenmez. |
| `/galaksi/`                          | Galaksi: 3B sahne, gezegenler, kedi-ay, teleskop | Three.js. Yalnızca bu adreste yüklenir.                                                                 |
| `/yazi/…`, `/en/post/…`, `/yazilar/` | Yazıların kendi sayfaları ve liste               | Düz HTML; arama motorları bunları okur.                                                                 |

Ana sayfadaki çatıda duran teleskop galaksiye götürür; galaksinin üst çubuğundaki ev düğmesi ana sayfaya döner.

### Ana sayfada kullanılan teknolojiler ve nedenleri

- **Astro** (statik çıktı): sayfa derlemede hazır HTML olur; her dil ayrı adrestir (`/`, `/en/`), tarayıcıda dil değiştiren betik yoktur.
- **Astro Fonts API**: fontlar depodadır (`src/assets/fonts`), Astro ölçüsü eşleştirilmiş yedek font üretir, böylece font gelince sayfa zıplamaz. Başlıklar Newsreader, metin Commissioner.
- **Derlemede üretilen SVG takımyıldızlar**: ZBÇ ve bölüm başlıkları yıldızdan yıldıza çekilen çizgilerle yazılır; harf şekilleri `src/data/constellation.ts` içinde hesaplanır, tarayıcıya hazır SVG gider, çizilme animasyonu yalnızca CSS'tir.
- **OffscreenCanvas + Web Worker**: yıldız alanı ve havada uçuşanlar (kar, yağmur, yaprak, çiçek) ayrı bir iş parçacığında çizilir (`src/scripts/home/sky.worker.ts`); kaydırma ve tıklama çizimi beklemez. Desteklemeyen tarayıcıda aynı kod sayfanın içinde çalışır.
- **View Transitions**: gökyüzünün saati değişirken dairesel açılma; ana sayfada tıklanan yazı başlığı, yazı sayfasındaki başlığa dönüşerek geçer (sayfalar arası geçiş, `@view-transition`).
- **Kaydırmaya bağlı CSS animasyonları** (`animation-timeline`): içeriklerin belirmesi ve yukarı dön düğmesindeki okuma halkası JavaScript olmadan çalışır.
- **Popover API**: telefon menüsü betiksiz açılıp kapanır.
- **Speculation Rules**: üzerine gelinen yazı önceden hazırlanır, tıklayınca anında açılır.
- **Svelte 5** (tek ada): gökyüzü ayarları paneli (`SkySettings.svelte`). Sayfanın durum tutan tek parçası burası: mevsim seçimi, internetten gelen hava durumu ve saate bağlı tutulma birbirine bağlı. Svelte seçildi çünkü çalışma zamanı kütüphanesi taşımaz, bileşeni derlemede küçük bir JavaScript'e çevirir (React ya da Vue aynı iş için birkaç kat fazla kod indirir). Ada, sayfa boştayken yüklenir (`client:idle`); sayfanın geri kalanı düz HTML kalır.
- **Open-Meteo**: mevsim otomatikken gündüz göğü İstanbul'un o anki havasını gösterir (güneş, bulut, yağmur, kar). Ücretsizdir, anahtar ya da hesap gerekmez; ziyaretçiye ait bilgi gönderilmez. Cevap gelmezse sayfa parçalı bulutlu bir gökle devam eder.
- **Tutulmalar**: `src/data/eclipses.ts` içindeki tarihler NASA'nın tutulma listesinden alınmıştır (2027–2030). O saatlerde sayfa gerçekten tutulma gösterir.
- Ana sayfa GSAP, Lenis ya da Three.js yüklemez.

Lighthouse (telefon ve masaüstü): performans, erişilebilirlik, en iyi uygulamalar ve SEO 100.

## Klasörler

- `src/pages/index.astro`, `src/pages/en/index.astro`: ana sayfa (Türkçe, İngilizce); ikisi de `src/components/HomePage.astro` bileşenini kullanır
- `src/components/home/`: ana sayfanın bölümleri (`Hero`, `About`, `Growth`, `Writing`, `Soon`, `Contact`), gökyüzü (`SkyBackdrop`, `SkyPosts`, `Constellation`), üst çubuk (`Nav`, `SkyDial`, `SkySettings.svelte`), imza (`Logo`), çatı katı (`Rooftop`) ve yukarı dön düğmesi (`ToTop`)
- `src/data/home.ts`: ana sayfanın iki dildeki metinleri
- `src/scripts/home/`: ana sayfanın betiği (`main.ts`), gökyüzü çizimi (`sky-core.ts`) ve onu çalıştıran worker (`sky.worker.ts`), mevsim, hava durumu ve tutulma kararları (`env.ts`)
- `src/data/eclipses.ts`: tutulma tarihleri
- `src/styles/home.css`: ana sayfanın renkleri (gece, gün batımı, gündüz) ve ortak stilleri
- `src/layouts/Home.astro`: ana sayfanın iskeleti · `src/layouts/Base.astro`: galaksi ve yazı sayfalarının iskeleti · `src/components/Seo.astro`: ikisinin ortak arama motoru etiketleri
- `src/pages/galaksi/index.astro` ve `src/components/GalaxyPage.astro`: galaksi (bölümler: giriş, hakkımda, gelişim, gökyüzü, iletişim)
- `src/pages/404.astro`: bulunamayan sayfa
- `src/data/site.ts`: deneyimler, beceriler, bağlantılar, gezegenler ve Spotify çalma listeleri (ana sayfa ve galaksi ortak kullanır)
- `src/data/sky.ts`: yazıları [learning-sky](https://github.com/zehrabetulcuhadar/learning-sky) deposundan okur. Bilgisayarda bu klasörün yanında `learning-sky` klasörü varsa oradan (henüz göndermediğin yazıları da görürsün), yoksa GitHub'dan alır. Yalnızca `status: "published"` olan ve tarihi gelmiş yazılar görünür. Sitede elle yazı tutulmaz.
- `src/components/`: açılış (`Intro.astro`), galaksideki yazı görünümü (`Reader.astro`) ve yazıların kendi sayfaları (`PostPage.astro`, `PostList.astro`, `PostShell.astro`)
- `src/pages/yazi/` ve `src/pages/en/post/`: her yazının arama motorlarının okuyabildiği kendi sayfası; `yazilar/` ve `en/posts/` tüm yazılar listesi
- `src/pages/sitemap.xml.ts`, `src/pages/rss.xml.ts`, `src/data/seo.ts`: site haritası, RSS ve yapısal veri (arama motorları için)
- `src/scripts/galaxy/`: 3D sahne; gezegen karakterleri `characters/` altında
- `src/scripts/intro.ts`: galaksinin açılış animasyonları (varsayılan: kod editörü ve bomba)
- `src/scripts/theme-switch.ts`: galaksideki gece gündüz düğmesinin sahnesi
- `src/scripts/i18n.ts`: galaksinin Türkçe ve İngilizce metinleri
- `src/styles/`: renkler, temalar ve ortak düğme dili
- `design/gece-gunduz-dugmesi.html`: gece gündüz düğmesi için üç tasarım denemesi (yayına girmez)

## Kısayollar

- Galakside açılışı yeniden izlemek için adresin sonuna `#kod`, `#terminal` ya da `#bomba` ekle.
- Her gezegende çok sayıda yazı olunca nasıl göründüğünü denemek için `#dolu` ekle.
- Ana sayfayı başka bir tarihte açılmış gibi görmek için adrese `?zaman=2027-08-02T10:07Z` ekle (mevsim ve tutulma o ana göre gelir). Tutulmayı beklemeden görmek için gökyüzü ayarlarındaki "Şimdi göster" de kullanılabilir.

## Yayın

`main` dalına her push'ta `.github/workflows/deploy.yml` siteyi derleyip yayınlar.
Repo ayarlarında **Settings → Pages → Source: GitHub Actions** seçili olmalı.

## Lisans

© 2026 Zehra Betül Çuhadar. Tüm hakları saklıdır. Bu depo açık kaynak değildir: kod, tasarım, karakterler, animasyonlar ve metinler izinsiz kopyalanamaz, değiştirilemez, dağıtılamaz ve ticari amaçla kullanılamaz. Ayrıntılar `LICENSE` dosyasında.

All rights reserved. This repository is not open source; see `LICENSE`.
