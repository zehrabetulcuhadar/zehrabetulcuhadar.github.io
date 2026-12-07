/**
 * Ana sayfanın metinleri, iki dilde. Yalnızca derleme sırasında okunur: sayfa her dil için ayrı,
 * hazır HTML olarak üretilir (/ ve /en/). Tarayıcıda dil değiştiren bir betik yoktur.
 *
 * Deneyimler, beceriler ve bağlantılar src/data/site.ts dosyasından gelir (galaksiyle ortak).
 */
import type { Lang } from './sky';

export interface HomeCopy {
  title: string;
  description: string;
  skip: string;
  nav: { about: string; growth: string; writing: string; soon: string; contact: string; galaxy: string; menu: string };
  other: { label: string; href: string; code: string };
  theme: { label: string; night: string; dusk: string; day: string };
  /** Gökyüzü ayarları paneli (Svelte adasına gider: yalnızca düz metin, fonksiyon yok) */
  sky: {
    label: string;
    season: string;
    auto: string;
    /** "Türkiye'de şu an" + mevsim adı */
    now: string;
    seasons: Record<'winter' | 'spring' | 'summer' | 'autumn', string>;
    seasonNote: string;
    eclipseNext: string;
    eclipseLive: string;
    eclipseNote: string;
    eclipseNone: string;
    kinds: Record<string, string>;
    watch: string;
    watchSolar: string;
    watchLunar: string;
    close: string;
    /** canlandırmanın başlığındaki ek: gerçek tutulma olmadığını söyler */
    demo: string;
    /** Gösterinin altı aşaması: başlangıç, yarı, son ışık, tam tutulma, dönüş, bitiş */
    solarStages: string[];
    lunarStages: string[];
  };
  hero: { role: string; line: string; legend: string; legendDay: string; read: string; cue: string };
  about: {
    title: string;
    lead: string;
    body: string;
    path: string;
    tools: string;
    front: string;
    back: string;
    /** Yapay zekâ kartı: etiket, başlık, açıklama */
    ai: string;
    aiTitle: string;
    aiText: string;
    /** "Bu site" kartı */
    site: string;
    siteTitle: string;
    siteText: string;
  };
  growth: {
    title: string;
    lead: string;
    chain: string[];
    chainNote: string;
    why: { h: string; p: string };
    how: { h: string; p: string };
    topicsH: string;
    topicsLead: string;
    count: (posts: number, topics: number) => string;
    posts: (n: number) => string;
    /** gözlemevi: sayaç etiketi, konu bağlantısı, düğmeler, ipucu */
    planet: string;
    topicAll: string;
    prev: string;
    next: string;
    hint: string;
    galaxy: string;
  };
  writing: {
    title: string;
    lead: string;
    newest: string;
    all: string;
    count: (n: number) => string;
    min: (n: number) => string;
  };
  soon: { title: string; lead: string; tag: string; items: { name: string; text: string }[] };
  contact: {
    title: string;
    lead: string;
    body: string;
    elsewhere: string;
    form: {
      name: string;
      email: string;
      message: string;
      send: string;
      sending: string;
      sent: string;
      error: string;
      privacy: string;
      subject: string;
      errors: { name: string; email: string; emailInvalid: string; message: string; messageShort: string };
      fix: string;
      wait: string;
      limit: string;
      captcha: string;
    };
  };
  roof: { pre: string; ask: string; go: string; cat: string; dog: string; alt: string };
  foot: { rights: string; posts: string; built: string; top: string };
}

/** Konuların tek satırlık açıklamaları (konu adları ve renkleri site.ts'teki `topics` listesinden gelir). */
export const topicNotes: Record<string, Record<Lang, string>> = {
  basics: {
    tr: 'Her şeyin altındaki temel: veri biçimleri, hatalar, bilgisayarın kendisi',
    en: 'The ground under everything: data formats, errors, the machine itself',
  },
  backend: {
    tr: 'İsteğin gittiği yer: sunucu, API, tutarlılık',
    en: 'Where the request goes: servers, APIs, consistency',
  },
  frontend: {
    tr: 'Tarayıcıda olup biten: CSS, istekler, güvenlik kuralları',
    en: 'What happens in the browser: CSS, requests, security rules',
  },
  data: { tr: 'Verinin durduğu yer: veritabanı, model, indeks', en: 'Where data lives: databases, models, indexes' },
  quality: {
    tr: 'Kodun güvenilir kalması: test ve code review',
    en: 'Keeping code trustworthy: tests and code review',
  },
  architecture: {
    tr: 'Parçaların bir araya gelişi: kararlar ve ödünleşimler',
    en: 'How the parts fit together: decisions and trade-offs',
  },
  ai: { tr: 'Yapay zekâyla çalışmak ve ürettiğini denetlemek', en: 'Working with AI and reviewing what it produces' },
  english: {
    tr: 'Mesleğin dili: commit mesajı, code review yorumu',
    en: 'The language of the craft: commit messages, review comments',
  },
  news: { tr: 'Sektörde olup biten ve ondan çıkan dersler', en: 'What happens in the industry and what it teaches' },
};

export const home: Record<Lang, HomeCopy> = {
  tr: {
    title: 'Zehra Betül Çuhadar · Learning Galaxy by Zero',
    description:
      "Yazılım geliştirme uzmanı Zehra Betül Çuhadar'ın kişisel sitesi ve blogu. Angular, .NET, yazılım temelleri, mimari ve yapay zekâ üzerine notlar: öğrendiği her konu bir yıldız, her başlık bir gezegen.",
    skip: 'İçeriğe geç',
    nav: {
      about: 'Hakkımda',
      growth: 'Gelişim alanım',
      writing: 'Yazılar',
      soon: 'Yakında',
      contact: 'İletişim',
      galaxy: 'Galaksi',
      menu: 'Menü',
    },
    other: { label: 'English', href: '/en/', code: 'EN' },
    theme: { label: 'Gökyüzünün saati', night: 'Gece', dusk: 'Gün batımı', day: 'Gündüz' },
    sky: {
      label: 'Gökyüzü ayarları',
      season: 'Mevsim',
      auto: 'Otomatik',
      now: "Türkiye'de şu an",
      seasons: { spring: 'İlkbahar', summer: 'Yaz', autumn: 'Sonbahar', winter: 'Kış' },
      seasonNote: 'Mevsim bütün sayfaya yansır: gökyüzü, havada uçuşanlar, çatıdaki eşyalar.',
      eclipseNext: 'Sıradaki tutulma',
      eclipseLive: 'Şu an tutulma var',
      eclipseNote: 'O gün bu sayfanın göğü de tutulacak. Beklemeden görmek istersen:',
      eclipseNone: 'Listede yakın bir tutulma yok.',
      kinds: {
        'solar-total': 'Tam güneş tutulması',
        'solar-annular': 'Halkalı güneş tutulması',
        'solar-partial': 'Parçalı güneş tutulması',
        'lunar-total': 'Tam ay tutulması',
        'lunar-partial': 'Parçalı ay tutulması',
      },
      watch: 'İzle',
      watchSolar: 'Güneş tutulmasını izle',
      watchLunar: 'Ay tutulmasını izle',
      close: 'Kapat',
      demo: 'canlandırma',
      solarStages: [
        "Ay, Güneş'in önüne girmeye başladı.",
        'Işık azalıyor, hava serinliyor.',
        'Son ışık: elmas yüzük.',
        "Tam tutulma. Güneş'in tacı göründü, gündüz vakti gece oldu ve yıldızlar çıktı.",
        'İlk ışık geri geldi.',
        'Ay yoluna devam ediyor, gün kaldığı yerden sürüyor.',
      ],
      lunarStages: [
        "Ay, Dünya'nın gölgesine giriyor.",
        "Gölge ilerliyor, Ay'ın bir yanı kararıyor.",
        'Son parlak dilim de kayboluyor.',
        "Tam tutulma. Ay bakır rengine döndü: üzerine Dünya'daki bütün gün doğumlarının ve gün batımlarının ışığı düşüyor.",
        'Ay gölgeden çıkmaya başladı.',
        'Dolunay geri geldi.',
      ],
    },
    hero: {
      role: 'Yazılım geliştirme uzmanı',
      line: 'Öğrendikçe gökyüzümü büyütüyorum.',
      legend: "ZBÇ'deki her parlak yıldız bir yazı",
      legendDay: "ZBÇ'deki her büyük kuş bir yazı",
      read: 'Yazıyı oku',
      cue: 'Kaydır',
    },
    about: {
      title: 'Hakkımda',
      lead: 'Yazılım geliştirme uzmanıyım.',
      body: "Seyir Mobil'de Angular ve .NET ile çalışıyorum. Kendimi geliştirmeye devam ediyorum; öğrendikçe galaksimi büyütüyorum.",
      path: 'Bugüne kadar',
      tools: 'Kullandıklarım',
      front: 'Ön uç',
      back: 'Arka uç ve veri',
      ai: 'Yapay zekâ · Claude Code',
      aiTitle: 'Yönü ben veririm',
      aiText:
        'Ne yapılacağına ve nasıl yapılacağına ben karar veririm. Çıkan kodu okur, denerim; içime sinmezse geri çeviririm.',
      site: 'Bu site',
      siteTitle: 'Birlikte yapıldı',
      siteText: 'Fikir, yön ve son karar benim; tasarımı ve kodu Claude Code ile birlikte çıkardık.',
    },
    growth: {
      title: 'Gelişim alanım',
      lead: 'İşimde kullandığım teknolojilerin altında ne olduğunu da bilmek istiyorum.',
      chain: ['İşlemci', 'İşletim sistemi', 'Ağ', 'Veritabanı', 'Yazılım mimarisi'],
      chainNote: 'En alttan başlıyorum. Her basamak bir üsttekini taşıyor.',
      why: {
        h: 'Neden?',
        p: 'Yapay zekâ artık kodun büyük kısmını yazabiliyor. Bu yüzden doğru soruyu sormak ve cevabı denetleyebilmek her zamankinden daha değerli; bu da işin altındakini ne kadar iyi bildiğime bağlı. Ben de bu alanı kişisel oyun parkım gibi kullanmaya karar verdim.',
      },
      how: {
        h: 'Nasıl?',
        p: 'Öğrendiğim her konuyu kısa bir yazıya dönüştürüyorum. Her yazı bu gökyüzünde bir yıldız, her konu bir gezegen. Burası beni motive eden, gelişme hevesimi canlı tutan notlarımın yeri; herkese açık bir not defteri.',
      },
      topicsH: 'Konular',
      topicsLead:
        'Her konunun kendi gezegeni var. Bir şey öğrenip yazdıkça o gezegenin göğüne bir yıldız daha ekleniyor.',
      count: (p, t) => `${t} konu, ${p} yazı`,
      posts: (n) => (n ? `Bu gezegenin ${n} yıldızı var` : 'Bu gezegenin henüz yıldızı yok'),
      planet: 'Konu gezegeni',
      topicAll: 'Bu konudaki yazılar',
      prev: 'Önceki gezegen',
      next: 'Sonraki gezegen',
      hint: 'Halkayı çevir ya da ok tuşlarını kullan.',
      galaxy: 'Hepsini galakside gör',
    },
    writing: {
      title: 'Yazılar',
      lead: 'Son eklenen yıldızlar.',
      newest: 'En yeni yıldız',
      all: 'Tüm yazılar',
      count: (n) => `Gökyüzünde ${n} yıldız var`,
      min: (n) => `${n} dk okuma`,
    },
    soon: {
      title: 'Yakında',
      lead: 'Üzerinde düşündüklerim. Hazır olduklarında burada parlayacaklar.',
      tag: 'yakında',
      items: [
        { name: 'Kütüphane', text: 'Sıfırdan yazmak istediğim açık kaynak bir kütüphane.' },
        { name: 'Atölye', text: 'Kendi gezegenini tasarla, indir, kendi galaksini kur.' },
        { name: 'Meraklısına', text: 'Gezegenlerin ve takımyıldızların efsaneleri, yanlarında gerçekleri.' },
      ],
    },
    contact: {
      title: 'Bana ulaşın',
      lead: 'Merhaba demek ister misin?',
      body: 'Bir yazı hakkında söylemek istediğin bir şey mi var, ya da sadece merhaba mı demek istiyorsun? Buradayım. Gelişim önerilerine de her zaman açığım.',
      elsewhere: 'Başka yerlerde',
      form: {
        name: 'Adın',
        email: 'E-postan',
        message: 'Mesajın',
        send: 'Gönder',
        sending: 'Gönderiliyor…',
        sent: 'Mesajın yola çıktı. Teşekkür ederim, en kısa zamanda dönerim.',
        error: "Gönderilemedi. Biraz sonra tekrar dener misin? İstersen LinkedIn'den de yazabilirsin.",
        privacy: 'Bilgilerin yalnızca sana dönüş yapmam için kullanılır.',
        subject: 'Siteden yeni mesaj',
        errors: {
          name: 'Adını yazar mısın?',
          email: 'Sana dönebilmem için e-posta adresin gerekiyor.',
          emailInvalid: 'Bu adres eksik görünüyor. Örnek: ad@ornek.com',
          message: 'Mesaj kısmı boş kalmış.',
          messageShort: 'Biraz daha yazar mısın? En az 10 karakter.',
        },
        fix: 'İşaretli alanlara bir bakar mısın?',
        wait: 'Mesajın az önce gönderildi. Yenisi için bir dakika bekler misin?',
        limit: "Bugünlük yeterince mesaj gönderdin. Acil bir şey varsa LinkedIn'den yazabilirsin.",
        captcha: 'Göndermeden önce “robot değilim” kutusunu işaretler misin?',
      },
    },
    roof: {
      pre: 'Buraya kadar geldiysen',
      ask: 'Galaksimi gözlemlemek ister misin?',
      go: 'Teleskobun başına geç',
      cat: 'Avcı takımyıldızındaki yıldızın adını taşıyor',
      dog: 'Gece göğünün en parlak yıldızının adını taşıyor',
      alt: 'Bir çatı katı: teleskop, Zehra, duvarda yürüyen kedi Bellatrix, kilimde yatan köpek Sirius; arkada şehrin silueti.',
    },
    foot: {
      rights: 'Tüm hakları saklıdır',
      posts: 'Tüm yazılar',
      built: 'Bu sayfa nasıl yapıldı',
      top: 'Gökyüzüne dön',
    },
  },
  en: {
    title: 'Zehra Betül Çuhadar · Learning Galaxy by Zero',
    description:
      'Personal site and blog of software developer Zehra Betül Çuhadar. Notes on Angular, .NET, software fundamentals, architecture and AI: every post is a star, every topic a planet.',
    skip: 'Skip to content',
    nav: {
      about: 'About',
      growth: 'Growth area',
      writing: 'Writing',
      soon: 'Coming soon',
      contact: 'Contact',
      galaxy: 'Galaxy',
      menu: 'Menu',
    },
    other: { label: 'Türkçe', href: '/', code: 'TR' },
    theme: { label: 'Time of sky', night: 'Night', dusk: 'Sunset', day: 'Day' },
    sky: {
      label: 'Sky settings',
      season: 'Season',
      auto: 'Automatic',
      now: 'In Türkiye it is now',
      seasons: { spring: 'Spring', summer: 'Summer', autumn: 'Autumn', winter: 'Winter' },
      seasonNote: 'The season shows across the whole page: the sky, what drifts in the air, the things on the roof.',
      eclipseNext: 'Next eclipse',
      eclipseLive: 'An eclipse is happening now',
      eclipseNote: 'On that day the sky of this page will be eclipsed too. If you would rather not wait:',
      eclipseNone: 'No upcoming eclipse in the list.',
      kinds: {
        'solar-total': 'Total solar eclipse',
        'solar-annular': 'Annular solar eclipse',
        'solar-partial': 'Partial solar eclipse',
        'lunar-total': 'Total lunar eclipse',
        'lunar-partial': 'Partial lunar eclipse',
      },
      watch: 'Watch',
      watchSolar: 'Watch a solar eclipse',
      watchLunar: 'Watch a lunar eclipse',
      close: 'Close',
      demo: 'replay',
      solarStages: [
        'The Moon has started to move in front of the Sun.',
        'The light is fading and the air is cooling.',
        'The last light: the diamond ring.',
        'Totality. The Sun’s corona is visible and stars are out in the middle of the day.',
        'The first light is back.',
        'The Moon moves on and the day carries on where it left off.',
      ],
      lunarStages: [
        'The Moon is entering the Earth’s shadow.',
        'The shadow advances and one side of the Moon darkens.',
        'The last bright sliver disappears.',
        'Totality. The Moon has turned copper: it is lit by every sunrise and sunset on Earth at once.',
        'The Moon is leaving the shadow.',
        'The full Moon is back.',
      ],
    },
    hero: {
      role: 'Software development specialist',
      line: 'I grow my sky as I learn.',
      legend: 'Every bright star in ZBÇ is a post',
      legendDay: 'Each of the bigger birds in ZBÇ is a post',
      read: 'Read the post',
      cue: 'Scroll',
    },
    about: {
      title: 'About',
      lead: 'I am a software development specialist.',
      body: 'I work with Angular and .NET at Seyir Mobil. I keep improving myself; the more I learn, the bigger my galaxy grows.',
      path: 'So far',
      tools: 'What I use',
      front: 'Frontend',
      back: 'Backend and data',
      ai: 'AI · Claude Code',
      aiTitle: 'I set the direction',
      aiText:
        'I decide what gets built and how. I read the code that comes out and test it; if it does not feel right, I send it back.',
      site: 'This site',
      siteTitle: 'Made together',
      siteText:
        'The idea, the direction and the final say are mine; Claude Code and I worked out the design and the code together.',
    },
    growth: {
      title: 'Growth area',
      lead: 'I also want to know what lies underneath the technologies I use at work.',
      chain: ['Processor', 'Operating system', 'Network', 'Database', 'Software architecture'],
      chainNote: 'I start at the bottom. Each step carries the one above it.',
      why: {
        h: 'Why?',
        p: 'AI can now write most of the code. That makes asking the right question and being able to check the answer more valuable than ever, and that depends on how well I know what is underneath. So I decided to use this space as my personal playground.',
      },
      how: {
        h: 'How?',
        p: 'I turn every topic I learn into a short post. Every post is a star in this sky, every topic a planet. This is the home of the notes that keep me motivated and keep my urge to grow alive; a notebook open to everyone.',
      },
      topicsH: 'Topics',
      topicsLead:
        'Every topic has a planet of its own. Each time I learn something and write it down, one more star joins that planet’s sky.',
      count: (p, t) => `${t} topics, ${p} posts`,
      posts: (n) => (n ? `This planet has ${n} ${n === 1 ? 'star' : 'stars'}` : 'This planet has no stars yet'),
      planet: 'Topic planet',
      topicAll: 'Posts on this topic',
      prev: 'Previous planet',
      next: 'Next planet',
      hint: 'Turn the ring or use the arrow keys.',
      galaxy: 'See them all in the galaxy',
    },
    writing: {
      title: 'Writing',
      lead: 'The latest stars.',
      newest: 'The newest star',
      all: 'All posts',
      count: (n) => `${n} stars in the sky`,
      min: (n) => `${n} min read`,
    },
    soon: {
      title: 'Coming soon',
      lead: 'Things I am thinking about. They will shine here when they are ready.',
      tag: 'soon',
      items: [
        { name: 'A library', text: 'An open source library I want to write from scratch.' },
        { name: 'Workshop', text: 'Design your own planet, download it, build your own galaxy.' },
        { name: 'For the curious', text: 'The myths of the planets and constellations, with the facts beside them.' },
      ],
    },
    contact: {
      title: 'Say hello',
      lead: 'Would you like to say hello?',
      body: 'Is there something you want to say about a post, or do you just want to say hello? I am here. I am always open to suggestions for improvement, too.',
      elsewhere: 'Elsewhere',
      form: {
        name: 'Your name',
        email: 'Your email',
        message: 'Your message',
        send: 'Send',
        sending: 'Sending…',
        sent: 'Your message is on its way. Thank you, I will get back to you soon.',
        error: 'It could not be sent. Could you try again in a moment? You can also write to me on LinkedIn.',
        privacy: 'Your details are only used so that I can reply to you.',
        subject: 'New message from the site',
        errors: {
          name: 'Could you tell me your name?',
          email: 'I need your email address to write back.',
          emailInvalid: 'This address looks incomplete. Example: name@example.com',
          message: 'The message is empty.',
          messageShort: 'Could you write a little more? At least 10 characters.',
        },
        fix: 'Could you check the marked fields?',
        wait: 'Your message was just sent. Could you wait a minute before the next one?',
        limit: 'That is enough messages for today. If it is urgent, you can write to me on LinkedIn.',
        captcha: 'Could you tick the “I am not a robot” box before sending?',
      },
    },
    roof: {
      pre: 'Now that you have come this far',
      ask: 'Would you like to observe my galaxy?',
      go: 'Step up to the telescope',
      cat: 'Named after the star in the constellation Orion',
      dog: 'Named after the brightest star in the night sky',
      alt: 'A rooftop: a telescope, Zehra, Bellatrix the cat walking along the wall, Sirius the dog lying on the rug; the city skyline behind.',
    },
    foot: {
      rights: 'All rights reserved',
      posts: 'All posts',
      built: 'How this page is built',
      top: 'Back to the sky',
    },
  },
};

/** Deneyim satırlarının İngilizce karşılıkları (site.ts'teki sırayla). */
export const experienceEn = [
  { role: 'Software Development Specialist', meta: 'Full time', when: 'July 2024 – Present' },
  { role: 'Front End Web Developer', meta: 'Intern', when: 'July – August 2023' },
  { role: 'Web Developer', meta: 'Intern', when: 'July 2022' },
];
/**
 * İletişim formu: mesajlar Web3Forms üzerinden e-postana düşer (ücretsiz: ayda 250 mesaj; sunucu gerekmez).
 * Anahtar için web3forms.com'da e-posta adresini yazman yeter; gelen anahtarı aşağıya yapıştır.
 * Anahtar herkese açık olabilir (yalnızca senin adresine mesaj göndermeye yarar). Boşken form sayfada görünmez.
 *
 * Bot ve art arda gönderim önlemleri (scripts/home/form.ts):
 *  - gizli "botcheck" alanı (insanlar görmez; dolduran bottur) ve sayfa açıldıktan sonraki ilk saniyelerde gönderimi yok sayma
 *  - aynı tarayıcıdan dakikada 1, saatte 3 mesaj
 *  - Web3Forms'un kendi spam süzgeci ve alan adı kısıtı (panelinden yalnızca kendi alan adına izin verebilirsin)
 * Daha fazlası gerekirse `captcha: true` yap ve Web3Forms panelinde hCaptcha'yı aç: gönder düğmesinin üstünde
 * "robot değilim" kutusu çıkar. Kutu üçüncü taraf betik yüklediği için varsayılan olarak kapalıdır;
 * açarsan astro.config.mjs içinde `homeCsp({ captcha: true })` yaz (güvenlik politikası o betiğe izin versin).
 */
export const contactForm = {
  key: '',
  endpoint: 'https://api.web3forms.com/submit',
  captcha: false,
};

/** "Bu sitede" satırı (Hakkımda): sitenin yapımında kullanılanlar. */
export const siteTools = ['Astro', 'TypeScript', 'Svelte', 'Three.js', 'GSAP', 'Canvas', 'SVG', 'GitHub Pages'];

/** Sayfanın altındaki "nasıl yapıldı" satırı: kullanılan teknolojiler ve belgeleri. */
export const stack = [
  { name: 'Astro', url: 'https://astro.build/' },
  { name: 'Svelte', url: 'https://svelte.dev/' },
  { name: 'OffscreenCanvas + Web Worker', url: 'https://developer.mozilla.org/docs/Web/API/OffscreenCanvas' },
  { name: 'View Transitions', url: 'https://developer.mozilla.org/docs/Web/API/View_Transition_API' },
  { name: 'Scroll-driven animations', url: 'https://developer.mozilla.org/docs/Web/CSS/CSS_scroll-driven_animations' },
  { name: 'Popover API', url: 'https://developer.mozilla.org/docs/Web/API/Popover_API' },
  { name: 'Speculation Rules', url: 'https://developer.mozilla.org/docs/Web/API/Speculation_Rules_API' },
];
