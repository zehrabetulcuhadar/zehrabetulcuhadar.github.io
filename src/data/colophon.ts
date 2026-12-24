/**
 * "Neyi nasıl yaptım" sayfasının metinleri (/colophon/ ve /en/colophon/).
 * Sitenin perde arkası: depolar, dallar, kendi kendine çalışan işler, araçlar ve ayarlar.
 *
 * Bu sayfa herkese açıktır: gizli anahtar, hesap kimliği, yönetim paneli ayrıntısı ya da kişisel bilgi yazılmaz.
 * Bir iş akışı, araç ya da kural değişince burası da elle güncellenir (ve src/data/updated.ts'teki tarihi).
 */
import type { Lang } from './sky';

export interface ColophonLink {
  name: string;
  url?: string;
  /** nerede ve ne için kullanıldığı */
  text: string;
}

export interface ColophonCopy {
  title: string;
  description: string;
  path: string;
  other: string;
  hero: { kicker: string; name: string; lead: string; body: string[]; updated: string; jump: string };
  /** sayfa içi atlama bağlantıları: bölüm kimliği ve adı */
  toc: [id: string, label: string][];
  repos: {
    title: string;
    intro: string;
    items: { name: string; url: string; text: string; tag: string }[];
  };
  branches: {
    title: string;
    intro: string;
    /** çizimdeki şeritlerin adları ve açıklamaları (main, dev, feat, fix) */
    lanes: [name: string, note: string][];
    /** çizimdeki küçük notlar: squash, sürüm, eşitleme */
    marks: { squash: string; release: string; sync: string; tag: string };
    alt: string;
    steps: { name: string; text: string }[];
    guard: string;
  };
  auto: {
    title: string;
    intro: string;
    journeyTitle: string;
    journey: string[];
    jobsTitle: string;
    jobsNote: string;
    jobs: { repo: string; name: string; file: string; when: string[]; text: string }[];
  };
  tools: {
    title: string;
    intro: string;
    groups: { name: string; items: ColophonLink[] }[];
  };
  settings: {
    title: string;
    intro: string;
    items: { name: string; text: string }[];
  };
  more: { title: string; text: string; readme: string; contributing: string };
}

const REPO = 'https://github.com/zehrabetulcuhadar/zehrabetulcuhadar.github.io';
export const colophonRepo = REPO;

export const colophon: Record<Lang, ColophonCopy> = {
  tr: {
    title: 'Neyi nasıl yaptım · Learning Galaxy by Zero',
    description:
      'Bu siteyi nasıl yaptığımı ve nasıl yayına aldığımı anlatıyorum: depolarım, dal düzenim, kendi kendine çalışan GitHub Actions işleri, kullandığım araçlar ve ayarlar.',
    path: '/colophon/',
    other: '/en/colophon/',
    hero: {
      kicker: 'Perde arkası',
      name: 'Neyi nasıl yaptım',
      lead: 'Bu siteyi nasıl yaptığımı ve nasıl yayına aldığımı burada anlatıyorum.',
      body: [
        'Bir yazı gönderdiğimde arka planda neler oluyor, kod canlıya çıkana kadar hangi dallardan geçiyor, hangi aracı nerede kullanıyorum, hepsini bu sayfada topladım. Merak eden olursa diye.',
        'Kodun çoğunu yapay zekâ asistanı Claude ile birlikte yazıyorum. Değişiklikleri o bilgisayarımdaki klasöre yazıyor, ben okuyup deniyorum ve commit’liyorum. Commit, push ve birleştirme her zaman benim elimden çıkıyor.',
      ],
      updated: 'Son güncelleme: 24 Aralık 2026',
      jump: 'Bu sayfada',
    },
    toc: [
      ['repos', 'Depolar'],
      ['branches', 'Dallar'],
      ['automation', 'Otomatik işler'],
      ['tools', 'Araçlar'],
      ['settings', 'Ayarlar'],
    ],
    repos: {
      title: 'Depolar',
      intro: 'Site tek bir depodan derleniyor ama arkasında birlikte çalışan birkaç depo var. Hepsi herkese açık.',
      items: [
        {
          name: 'zehrabetulcuhadar.github.io',
          url: REPO,
          tag: 'Site',
          text: 'Sitenin kodu bu depoda: ana sayfa, galaksi, atölye, commit gezegeni ve yazı sayfaları. Yazıların kendisi burada değil.',
        },
        {
          name: 'learning-sky',
          url: 'https://github.com/zehrabetulcuhadar/learning-sky',
          tag: 'Yazılar',
          text: 'Yazılarımı burada tutuyorum. Her yazı bir klasör, içinde iki dilde metin ve küçük bir bilgi dosyası var. Gezegenler ve gökyüzü resimleri de bu depoda üretiliyor.',
        },
        {
          name: 'zehrabetulcuhadar',
          url: 'https://github.com/zehrabetulcuhadar/zehrabetulcuhadar',
          tag: 'Profil',
          text: 'GitHub profilimin README’si. Gökyüzü, yıldız sayacı ve commit gezegeni kendiliğinden güncelleniyor.',
        },
        {
          name: 'Planedaro',
          url: 'https://github.com/planedaro/planedaro',
          tag: 'Kütüphane',
          text: 'Yazdığım gezegen kütüphanesi. Atölye sayfasındaki tezgâh bu kütüphanenin tek dosyalık derlemesi, site sadece o dosyayı kopyalıyor.',
        },
      ],
    },
    branches: {
      title: 'Dallar',
      intro:
        'Canlıdaki site ile yarım kalan işler ayrı yerlerde duruyor. Her işi kendi kısa dalında yapıyorum, biten işler dev’de toplanıyor, hazır olunca hepsini birlikte yayına alıyorum.',
      lanes: [
        ['main', 'canlıdaki site'],
        ['dev', 'biten işler burada toplanıyor'],
        ['feat/…', 'yeni bir şey'],
        ['fix/…', 'bir düzeltme'],
      ],
      marks: { squash: 'squash', release: 'merge commit', sync: 'geri eşitle', tag: 'vX.Y.Z' },
      alt: 'Dal çizimi: main ve dev iki uzun çizgi. feat ve fix dalları dev’den ayrılıyor ve dev’e birer commit olarak dönüyor. dev, merge commit ile main’e geçiyor ve sürüm etiketi alıyor, sonra main dev’e geri eşitleniyor.',
      steps: [
        {
          name: 'Kısa bir dal açıyorum',
          text: 'Güncel dev’den, işi anlatan İngilizce bir adla: feat/workshop-page, fix/nav-overflow, style/…, docs/…, chore/…. Aynı anda tek bir iş dalında çalışıyorum.',
        },
        {
          name: 'Küçük commit’ler atıyorum',
          text: 'Conventional Commits biçiminde ve İngilizce, örneğin feat(home): add star knowledge graph. Her commit tek bir değişikliği anlatıyor.',
        },
        {
          name: 'dev’e PR açıyorum',
          text: 'Değişikliği GitHub’da PR olarak okuyorum. Biçim ve derleme denetimi geçmeden birleştiremiyorum. Squash ile birleştirdiğim için dalın bütün ara adımları dev’de tek bir commit oluyor.',
        },
        {
          name: 'dev’i main’e alıyorum',
          text: 'dev hazır olunca main’e PR açıyorum, bu kez squash değil merge commit ile. Birleşince site kendiliğinden yayına çıkıyor. Sürüme vX.Y.Z etiketi ve bir GitHub Release ekliyorum.',
        },
        {
          name: 'Geri eşitliyorum',
          text: 'Yayından sonra main’i yine bir PR ile dev’e geri alıyorum, böylece iki dal bir sonraki işe aynı yerden başlıyor. Canlıda acil bir hata çıkarsa düzeltmeyi main’den açıyorum, sonra onu da dev’e taşıyorum.',
        },
      ],
      guard:
        'main ve dev dallarını kurallarla korudum. Silinemiyorlar, üzerlerine zorla yazılamıyor (force push) ve doğrudan commit alamıyorlar. İçeri tek giriş yolu PR.',
    },
    auto: {
      title: 'Otomatik işler',
      intro:
        'Bir yazıyı gönderdikten sonra başka bir şey yapmama gerek kalmıyor. GitHub Actions işleri sırayla birbirine haber veriyor.',
      journeyTitle: 'Bir yazı nasıl yıldız oluyor',
      journey: [
        'Yazıyı learning-sky’a gönderiyorum (push).',
        'Oradaki iş gökyüzü resimlerini, konu sayfalarını ve yazı listesini üretip kendisi commit’liyor.',
        'Siteye ve profilime gökyüzünün değiştiğini haber veriyor.',
        'Site baştan derleniyor, yazılar o anda GitHub’dan okunuyor.',
        'Yazı yayında. Galakside yeni bir yıldız, profilimde bir yıldız daha var.',
      ],
      jobsTitle: 'Bütün işler',
      jobsNote: 'Saatler İstanbul saatiyle.',
      jobs: [
        {
          repo: 'learning-sky',
          name: 'Update learning sky',
          file: 'sky.yml',
          when: ['yazı push’u', 'her gece 00.10', 'elle'],
          text: 'build_sky.py ile gökyüzü SVG’lerini, konu sayfalarını ve sky.json’ı üretiyor, bot olarak commit’liyor. Bir şey değiştiyse siteye ve profile haber veriyor. Gece de çalışıyor ki ileri tarihli yazılar gününde görünsün.',
        },
        {
          repo: 'site',
          name: 'Siteyi yayınla',
          file: 'deploy.yml',
          when: ['main’e push', 'learning-sky’dan haber', 'her gün 06.17', 'elle'],
          text: 'npm ci, derleme ve GitHub Pages’e yayın. Her sabah bir kez daha çalışıyor, bir haber gelmezse site yine de en geç ertesi sabah güncelleniyor. dev’e ya da iş dallarına push yayın yapmıyor.',
        },
        {
          repo: 'site',
          name: 'CI',
          file: 'ci.yml',
          when: ['her PR', 'dev’e push'],
          text: 'npm ci, Prettier ile biçim denetimi ve tam derleme. Bu denetim geçmeden PR birleşmiyor.',
        },
        {
          repo: 'site',
          name: 'CodeQL ve Dependabot',
          file: 'GitHub ayarı',
          when: ['main’e PR', 'yeni açık bulununca'],
          text: 'CodeQL kodu güvenlik açıklarına karşı tarıyor. Dependabot bir bağımlılıkta bilinen bir açık çıkınca uyarıyor ve düzeltme PR’ı açıyor. Gizli anahtar taraması da açık, içinde anahtar olan bir push gönderilmeden duruyor.',
        },
        {
          repo: 'profil',
          name: 'Update learning sky',
          file: 'update-sky.yml',
          when: ['learning-sky’dan haber', '3 saatte bir', 'elle'],
          text: 'learning-sky’ın hazırladığı gökyüzü bölümünü README’ye kopyalıyor. Haber ulaşmazsa diye üç saatte bir de çalışıyor.',
        },
        {
          repo: 'profil',
          name: 'Commit planet',
          file: 'planet.yml',
          when: ['her sabah 06.40', 'elle'],
          text: 'planedaro/commit-planet Action’ı GitHub katkılarımı okuyor, planet.json’ı ve README’deki gezegen resmini yeniliyor. Sitedeki 3B commit gezegeni de aynı veriyi kullanıyor.',
        },
      ],
    },
    tools: {
      title: 'Araçlar',
      intro: 'Hangi aracı nerede ve ne için kullandığımı burada listeledim.',
      groups: [
        {
          name: 'Kod yazarken',
          items: [
            {
              name: 'VS Code',
              url: 'https://code.visualstudio.com/',
              text: 'Bütün depolarda kullanıyorum. Kişisel depolarımda GitHub Dark Dimmed teması var, iş projelerimden ayrı görünsünler diye.',
            },
            {
              name: 'Git',
              url: 'https://git-scm.com/',
              text: 'Commit, dal ve PR işlerini VS Code’un kaynak denetimi panelinden yapıyorum.',
            },
            {
              name: 'Claude',
              url: 'https://claude.ai/',
              text: 'Kodu birlikte yazdığım yapay zekâ asistanı. Sayfaları farklı ekran genişliklerinde o deniyor. Son kararı ben veriyorum, commit’i ben atıyorum.',
            },
            {
              name: 'Prettier',
              url: 'https://prettier.io/',
              text: 'Kodun biçimini tek bir kurala bağlıyor. CI da aynı denetimi yapıyor.',
            },
          ],
        },
        {
          name: 'Sitenin içinde',
          items: [
            {
              name: 'Astro',
              url: 'https://astro.build/',
              text: 'Bütün sayfalar derleme sırasında hazır HTML’e dönüşüyor. Her dilin kendi adresi var (/ ve /en/).',
            },
            {
              name: 'TypeScript',
              url: 'https://www.typescriptlang.org/',
              text: 'Bütün betikler ve veri dosyaları TypeScript.',
            },
            {
              name: 'Svelte',
              url: 'https://svelte.dev/',
              text: 'Sadece ana sayfadaki gökyüzü ayarları panelinde. Sayfanın geri kalanı düz HTML.',
            },
            {
              name: 'Three.js',
              url: 'https://threejs.org/',
              text: 'Galaksi, gezegen karakterleri ve commit gezegeni için. Sadece o sayfalarda yükleniyor. Karakterler resim değil, kodla çiziliyor.',
            },
            {
              name: 'meshoptimizer',
              url: 'https://meshoptimizer.org/',
              text: 'Galakside uzaktaki gezegenler için daha sade şekiller üretiyor.',
            },
            { name: 'Lenis', url: 'https://lenis.darkroom.engineering/', text: 'Galaksideki yumuşak kaydırma.' },
            {
              name: 'marked + Shiki',
              url: 'https://shiki.style/',
              text: 'Yazıların Markdown’ı ve kod renklendirmesi derleme sırasında hazırlanıyor, yazı sayfalarına renklendirme kodu gitmiyor.',
            },
          ],
        },
        {
          name: 'Tarayıcının kendi özellikleri',
          items: [
            {
              name: 'Web Worker + OffscreenCanvas',
              url: 'https://developer.mozilla.org/docs/Web/API/OffscreenCanvas',
              text: 'Ana sayfadaki gökyüzü ayrı bir iş parçacığında çiziliyor, bu yüzden kaydırma takılmıyor.',
            },
            {
              name: 'View Transitions',
              url: 'https://developer.mozilla.org/docs/Web/API/View_Transition_API',
              text: 'Gökyüzünün saati değişirken ve teleskoptan galaksiye geçerken.',
            },
            {
              name: 'Kaydırmaya bağlı CSS animasyonları',
              url: 'https://developer.mozilla.org/docs/Web/CSS/CSS_scroll-driven_animations',
              text: 'Bölümler ekrana girerken yukarı kayıyor, JavaScript kullanmadan.',
            },
            {
              name: 'Popover API',
              url: 'https://developer.mozilla.org/docs/Web/API/Popover_API',
              text: 'Menüde ve panellerde.',
            },
            {
              name: 'Speculation Rules',
              url: 'https://developer.mozilla.org/docs/Web/API/Speculation_Rules_API',
              text: 'Fareyle bir yazının üstüne gelince sayfa önceden hazırlanıyor, tıklayınca hemen açılıyor.',
            },
          ],
        },
        {
          name: 'Görsel ve yazı tipi',
          items: [
            {
              name: 'Blender',
              url: 'https://www.blender.org/',
              text: 'Commit gezegeninin modeli Blender’da. Tüyleri ve veriye bağlı her şeyi tarayıcı ekliyor.',
            },
            {
              name: 'Planedaro',
              url: 'https://github.com/planedaro/planedaro',
              text: 'Atölyedeki gezegen tezgâhı, kendi kütüphanem.',
            },
            {
              name: 'Texturina',
              url: 'https://fonts.google.com/specimen/Texturina',
              text: 'Sitede kullandığım tek yazı tipi, sitenin kendisinden yükleniyor. Başlıklardaki takımyıldızlar ise yazı tipi değil, derleme sırasında yıldız yıldız hesaplanıyor.',
            },
            {
              name: 'JetBrains Mono',
              url: 'https://www.jetbrains.com/lp/mono/',
              text: 'Sadece kod bloklarında.',
            },
          ],
        },
        {
          name: 'Yayın ve altyapı',
          items: [
            { name: 'GitHub Pages', url: 'https://pages.github.com/', text: 'Site burada yayında.' },
            {
              name: 'GitHub Actions',
              url: 'https://github.com/features/actions',
              text: 'Yukarıda anlattığım bütün otomatik işler.',
            },
            {
              name: 'Cloudflare',
              url: 'https://www.cloudflare.com/',
              text: 'Alan adı ve DNS, iletişim formunun küçük sunucusu (Worker), bot doğrulaması (Turnstile) ve çerezsiz ziyaret sayımı (Web Analytics).',
            },
            {
              name: 'Resend',
              url: 'https://resend.com/',
              text: 'Formdan gelen mesajı bana e-posta olarak iletiyor. Mesaj hiçbir yerde saklanmıyor.',
            },
          ],
        },
        {
          name: 'Deneme',
          items: [
            {
              name: 'Playwright',
              url: 'https://playwright.dev/',
              text: 'Her değişiklikten sonra sayfaları telefondan geniş ekrana kadar farklı genişliklerde, gece ve gündüz, iki dilde açıp deniyoruz.',
            },
            {
              name: 'Lighthouse',
              url: 'https://developer.chrome.com/docs/lighthouse',
              text: 'Hız, erişilebilirlik ve arama motoru puanlarına bakmak için.',
            },
          ],
        },
      ],
    },
    settings: {
      title: 'Ayarlar',
      intro: 'Sayfada görünmeyen ama her sayfada geçerli olan kararlarım.',
      items: [
        {
          name: 'Depoda gizli anahtar yok',
          text: 'Depolarım ve geçmişleri herkese açık. Anahtarlar Cloudflare’de duruyor. Zaten sayfada görünen değerler, form adresi gibi, GitHub Actions değişkenlerinde. Yerel ayar dosyalarını hiç commit’lemiyorum.',
        },
        {
          name: 'İçerik güvenlik politikası',
          text: 'Derlemenin sonunda ana sayfa, atölye, commit gezegeni ve bu sayfa için bir güvenlik politikası yazılıyor. Sayfa sadece kendi betiklerini çalıştırıyor ve sadece izin verdiğim yerlere bağlanıyor. Bir betik değişince izin listesi kendiliğinden yenileniyor.',
        },
        {
          name: 'Çerez yok',
          text: 'Ziyaretleri çerez kullanmadan sayıyorum, sadece hangi sayfanın kaç kez açıldığını görüyorum. Kim olduğun ya da nereden geldiğin kaydedilmiyor. Formdan yazdığın mesaj bana iletiliyor, saklanmıyor.',
        },
        {
          name: 'Yapay zekâ botları',
          text: 'Model eğitmek için veri toplayan botlara siteyi kapattım. Birinin sorusuna kaynak olarak sayfa gösteren arama botlarına açık bıraktım. Kısa bir llms.txt dosyası sitenin ne olduğunu anlatıyor.',
        },
        {
          name: 'Adresler İngilizce',
          text: 'Türkçe sayfalarda da adresler İngilizce: /galaxy/, /posts/, /workshop/. Eski Türkçe adresler en az bir yıl boyunca yenilerine yönleniyor, paylaşılmış bağlantılar kırılmıyor.',
        },
        {
          name: 'Arama motorları',
          text: 'Her yazının kendi HTML sayfası var. İki dil arasında hreflang bağlantıları, yapılandırılmış veri, gerçek tarihli site haritası ve iki dilde RSS de var.',
        },
        {
          name: 'Hafif ana sayfa',
          text: 'Ana sayfa 3B yüklemiyor, stiller sayfanın içinde geliyor ve yazı tipi önceden isteniyor. Ağır olan galaksi sadece kendi adresinde açılıyor.',
        },
        {
          name: 'Hareket',
          text: 'Cihazında hareketi azalttıysan animasyonlar duruyor ve çizimler bitmiş hâlleriyle görünüyor. Takımyıldız başlıkların arkasında ekran okuyucuların okuyabileceği gerçek metin var.',
        },
        {
          name: 'Lisans',
          text: 'Kod, tasarım ve karakterlerin tüm hakları saklı. Depoyu, site nasıl çalışıyor görülebilsin diye açık tutuyorum. Yazılar CC BY-NC-ND 4.0 lisanslı.',
        },
      ],
    },
    more: {
      title: 'Daha fazlası',
      text: 'Bütün ayrıntılar deponun içinde, İngilizce olarak.',
      readme: 'README: yapı ve teknik seçimler',
      contributing: 'CONTRIBUTING: dallar, commit’ler, sürümler',
    },
  },
  en: {
    title: 'How I built this · Learning Galaxy by Zero',
    description:
      'How I build this site and how I publish it: my repositories, my branch flow, the GitHub Actions jobs that run on their own, the tools I use and my settings.',
    path: '/en/colophon/',
    other: '/colophon/',
    hero: {
      kicker: 'Behind the scenes',
      name: 'How I built this',
      lead: 'Here I explain how I build this site and how I publish it.',
      body: [
        'What happens in the background when I send a post, which branches the code passes through before it goes live, which tool I use where: I put it all on this page, in case anyone is curious.',
        'I write most of the code together with an AI assistant, Claude. It writes the changes into the folder on my computer, and I read them, try them and commit them. Commits, pushes and merges always come from me.',
      ],
      updated: 'Last updated: 24 December 2026',
      jump: 'On this page',
    },
    toc: [
      ['repos', 'Repos'],
      ['branches', 'Branches'],
      ['automation', 'Automation'],
      ['tools', 'Tools'],
      ['settings', 'Settings'],
    ],
    repos: {
      title: 'Repos',
      intro:
        'The site is built from one repository, but a few repositories work together behind it. All of them are public.',
      items: [
        {
          name: 'zehrabetulcuhadar.github.io',
          url: REPO,
          tag: 'Site',
          text: 'The code of the site lives here: the home page, the galaxy, the workshop, the commit planet and the post pages. The posts themselves are not here.',
        },
        {
          name: 'learning-sky',
          url: 'https://github.com/zehrabetulcuhadar/learning-sky',
          tag: 'Posts',
          text: 'This is where I keep my posts. Each post is a folder with the text in two languages and a small info file. The planets and the sky pictures are made in this repository too.',
        },
        {
          name: 'zehrabetulcuhadar',
          url: 'https://github.com/zehrabetulcuhadar/zehrabetulcuhadar',
          tag: 'Profile',
          text: 'The README of my GitHub profile. Its sky, star counter and commit planet update on their own.',
        },
        {
          name: 'Planedaro',
          url: 'https://github.com/planedaro/planedaro',
          tag: 'Library',
          text: 'The planet library I am writing. The bench on the workshop page is its single-file build, and the site only copies that file.',
        },
      ],
    },
    branches: {
      title: 'Branches',
      intro:
        'The live site and unfinished work stay in separate places. I do each piece of work on its own short branch, finished work collects in dev, and when it is ready I publish it all together.',
      lanes: [
        ['main', 'the live site'],
        ['dev', 'finished work collects here'],
        ['feat/…', 'something new'],
        ['fix/…', 'a fix'],
      ],
      marks: { squash: 'squash', release: 'merge commit', sync: 'sync back', tag: 'vX.Y.Z' },
      alt: 'Branch drawing: main and dev are two long lines. feat and fix branches leave dev and come back to it as one commit each. dev goes into main with a merge commit and gets a version tag, then main is synced back into dev.',
      steps: [
        {
          name: 'I open a short branch',
          text: 'From an up-to-date dev, with an English name that says what the work is: feat/workshop-page, fix/nav-overflow, style/…, docs/…, chore/…. I work on one branch at a time.',
        },
        {
          name: 'I make small commits',
          text: 'In Conventional Commits style, for example feat(home): add star knowledge graph. Each commit describes one change.',
        },
        {
          name: 'I open a PR into dev',
          text: 'I read the change on GitHub as a pull request. I cannot merge it until the format and build check passes. Because I merge with squash, all the small steps of the branch become one commit on dev.',
        },
        {
          name: 'I take dev into main',
          text: 'When dev is ready, I open a pull request into main, this time with a merge commit instead of squash. Once it is merged, the site goes live by itself. I add a vX.Y.Z tag and a GitHub Release.',
        },
        {
          name: 'I sync back',
          text: 'After a release I merge main back into dev with another pull request, so both branches start the next piece of work from the same point. If there is an urgent bug on the live site, I fix it from main and then carry the fix into dev.',
        },
      ],
      guard:
        'I protected main and dev with rules. They cannot be deleted, overwritten (force push) or committed to directly. The only way in is a pull request.',
    },
    auto: {
      title: 'Automation',
      intro:
        'Once I send a post, I do not need to do anything else. GitHub Actions jobs pass the news to each other in turn.',
      journeyTitle: 'How a post becomes a star',
      journey: [
        'I push the post to learning-sky.',
        'The job there makes the sky pictures, the topic pages and the post list, and commits them itself.',
        'It tells the site and my profile that the sky has changed.',
        'The site is built again, and the posts are read from GitHub at that moment.',
        'The post is live. There is a new star in the galaxy and one more on my profile.',
      ],
      jobsTitle: 'Every job',
      jobsNote: 'Times are Istanbul time (UTC+3).',
      jobs: [
        {
          repo: 'learning-sky',
          name: 'Update learning sky',
          file: 'sky.yml',
          when: ['post push', 'every night 00:10', 'manual'],
          text: 'Runs build_sky.py to make the sky SVGs, topic pages and sky.json, and commits them as a bot. If anything changed, it tells the site and the profile. It also runs at night so that future-dated posts show up on their day.',
        },
        {
          repo: 'site',
          name: 'Siteyi yayınla (publish the site)',
          file: 'deploy.yml',
          when: ['push to main', 'news from learning-sky', 'every day 06:17', 'manual'],
          text: 'npm ci, build and publish to GitHub Pages. It also runs once every morning, so if some news does not arrive, the site still updates by the next morning at the latest. Pushing to dev or a work branch does not publish anything.',
        },
        {
          repo: 'site',
          name: 'CI',
          file: 'ci.yml',
          when: ['every pull request', 'push to dev'],
          text: 'npm ci, a Prettier format check and a full build. A pull request does not merge until this check passes.',
        },
        {
          repo: 'site',
          name: 'CodeQL and Dependabot',
          file: 'GitHub setting',
          when: ['pull request to main', 'new advisory'],
          text: 'CodeQL scans the code for security problems. Dependabot warns me when a dependency has a known vulnerability and opens a pull request to fix it. Secret scanning is on too, so a push that contains a key is stopped before it goes through.',
        },
        {
          repo: 'profile',
          name: 'Update learning sky',
          file: 'update-sky.yml',
          when: ['news from learning-sky', 'every 3 hours', 'manual'],
          text: 'Copies the sky section that learning-sky prepared into the README. It also runs every three hours in case the news does not arrive.',
        },
        {
          repo: 'profile',
          name: 'Commit planet',
          file: 'planet.yml',
          when: ['every morning 06:40', 'manual'],
          text: 'The planedaro/commit-planet Action reads my GitHub contributions and renews planet.json and the planet picture in the README. The 3D commit planet on the site uses the same data.',
        },
      ],
    },
    tools: {
      title: 'Tools',
      intro: 'Here is which tool I use, where and for what.',
      groups: [
        {
          name: 'Writing code',
          items: [
            {
              name: 'VS Code',
              url: 'https://code.visualstudio.com/',
              text: 'I use it for every repository. My personal ones use the GitHub Dark Dimmed theme so that they look different from my work projects.',
            },
            {
              name: 'Git',
              url: 'https://git-scm.com/',
              text: 'I do commits, branches and pull requests from VS Code’s source control panel.',
            },
            {
              name: 'Claude',
              url: 'https://claude.ai/',
              text: 'The AI assistant I write the code with. It tests the pages at different screen widths. I make the final decision and I make the commit.',
            },
            {
              name: 'Prettier',
              url: 'https://prettier.io/',
              text: 'Keeps the code format under one set of rules. CI runs the same check.',
            },
          ],
        },
        {
          name: 'Inside the site',
          items: [
            {
              name: 'Astro',
              url: 'https://astro.build/',
              text: 'Every page becomes ready-made HTML at build time. Each language has its own address (/ and /en/).',
            },
            {
              name: 'TypeScript',
              url: 'https://www.typescriptlang.org/',
              text: 'All scripts and data files are in TypeScript.',
            },
            {
              name: 'Svelte',
              url: 'https://svelte.dev/',
              text: 'Only for the sky settings panel on the home page. The rest of the page is plain HTML.',
            },
            {
              name: 'Three.js',
              url: 'https://threejs.org/',
              text: 'For the galaxy, the planet characters and the commit planet. It loads only on those pages. The characters are drawn in code, not with images.',
            },
            {
              name: 'meshoptimizer',
              url: 'https://meshoptimizer.org/',
              text: 'Makes simpler shapes for the distant planets in the galaxy.',
            },
            { name: 'Lenis', url: 'https://lenis.darkroom.engineering/', text: 'The smooth scrolling in the galaxy.' },
            {
              name: 'marked + Shiki',
              url: 'https://shiki.style/',
              text: 'The Markdown of the posts and the code highlighting are prepared at build time, so post pages ship no highlighting code.',
            },
          ],
        },
        {
          name: 'Built into the browser',
          items: [
            {
              name: 'Web Worker + OffscreenCanvas',
              url: 'https://developer.mozilla.org/docs/Web/API/OffscreenCanvas',
              text: 'The sky on the home page is drawn on a separate thread, so scrolling does not stutter.',
            },
            {
              name: 'View Transitions',
              url: 'https://developer.mozilla.org/docs/Web/API/View_Transition_API',
              text: 'When the sky changes its hour, and when you go from the telescope into the galaxy.',
            },
            {
              name: 'Scroll-driven CSS animations',
              url: 'https://developer.mozilla.org/docs/Web/CSS/CSS_scroll-driven_animations',
              text: 'Sections slide up as they come into view, without JavaScript.',
            },
            {
              name: 'Popover API',
              url: 'https://developer.mozilla.org/docs/Web/API/Popover_API',
              text: 'In the menu and the panels.',
            },
            {
              name: 'Speculation Rules',
              url: 'https://developer.mozilla.org/docs/Web/API/Speculation_Rules_API',
              text: 'When you hover over a post, its page is prepared in advance, so it opens right away when you click.',
            },
          ],
        },
        {
          name: 'Visuals and type',
          items: [
            {
              name: 'Blender',
              url: 'https://www.blender.org/',
              text: 'The model of the commit planet is made in Blender. The browser adds the fur and everything that depends on data.',
            },
            {
              name: 'Planedaro',
              url: 'https://github.com/planedaro/planedaro',
              text: 'The planet bench in the workshop, my own library.',
            },
            {
              name: 'Texturina',
              url: 'https://fonts.google.com/specimen/Texturina',
              text: 'The only typeface I use on the site, loaded from the site itself. The constellations in the titles are not a font. They are calculated star by star at build time.',
            },
            {
              name: 'JetBrains Mono',
              url: 'https://www.jetbrains.com/lp/mono/',
              text: 'Only in code blocks.',
            },
          ],
        },
        {
          name: 'Hosting and services',
          items: [
            { name: 'GitHub Pages', url: 'https://pages.github.com/', text: 'Where the site is published.' },
            {
              name: 'GitHub Actions',
              url: 'https://github.com/features/actions',
              text: 'All the automated jobs I described above.',
            },
            {
              name: 'Cloudflare',
              url: 'https://www.cloudflare.com/',
              text: 'The domain and DNS, the small server behind the contact form (Worker), the bot check (Turnstile) and cookieless visit counts (Web Analytics).',
            },
            {
              name: 'Resend',
              url: 'https://resend.com/',
              text: 'Sends me a message from the form as an email. The message is not stored anywhere.',
            },
          ],
        },
        {
          name: 'Testing',
          items: [
            {
              name: 'Playwright',
              url: 'https://playwright.dev/',
              text: 'After every change we open and try the pages at different widths, from phone to wide screen, at night and by day, in both languages.',
            },
            {
              name: 'Lighthouse',
              url: 'https://developer.chrome.com/docs/lighthouse',
              text: 'To check speed, accessibility and search scores.',
            },
          ],
        },
      ],
    },
    settings: {
      title: 'Settings',
      intro: 'Decisions you do not see on the page, but that apply to every page.',
      items: [
        {
          name: 'No secrets in the repository',
          text: 'My repositories and their history are public. Keys stay in Cloudflare. Values that are visible on the page anyway, like the form address, are in GitHub Actions variables. I never commit local settings files.',
        },
        {
          name: 'Content security policy',
          text: 'At the end of the build, the home page, the workshop, the commit planet and this page get a security policy. The page runs only its own scripts and connects only to places I allowed. When a script changes, the allow list updates itself.',
        },
        {
          name: 'No cookies',
          text: 'I count visits without cookies, and I only see how many times each page was opened. Who you are and where you came from are not recorded. A message you send through the form is delivered to me and not stored.',
        },
        {
          name: 'AI bots',
          text: 'I closed the site to bots that collect data to train models. I left it open to search bots that show a page as a source for someone’s question. A short llms.txt file says what the site is.',
        },
        {
          name: 'English addresses',
          text: 'The addresses are in English on Turkish pages too: /galaxy/, /posts/, /workshop/. Old Turkish addresses redirect to the new ones for at least a year, so shared links keep working.',
        },
        {
          name: 'Search engines',
          text: 'Every post has its own HTML page. There are also hreflang links between the two languages, structured data, a sitemap with real dates and RSS in both languages.',
        },
        {
          name: 'A light home page',
          text: 'The home page loads no 3D, its styles come inside the page and the font is requested early. The heavy galaxy opens only at its own address.',
        },
        {
          name: 'Motion',
          text: 'If you reduced motion on your device, the animations stop and the drawings appear finished. Behind every constellation title there is real text that screen readers can read.',
        },
        {
          name: 'License',
          text: 'All rights to the code, design and characters are reserved. I keep the repository public so that you can see how the site works. The posts are licensed CC BY-NC-ND 4.0.',
        },
      ],
    },
    more: {
      title: 'More',
      text: 'All the details are in the repository, in English.',
      readme: 'README: structure and tech choices',
      contributing: 'CONTRIBUTING: branches, commits, releases',
    },
  },
};
