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
  nav: {
    about: string;
    growth: string;
    writing: string;
    soon: string;
    contact: string;
    workshop: string;
    galaxy: string;
    menu: string;
    close: string;
  };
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
    /** havada uçuşanları açıp kapatan anahtar */
    air: string;
    airOn: string;
    airOff: string;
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
  hero: { role: string; line: string; read: string; cue: string };
  about: {
    title: string;
    lead: string;
    body: string;
    path: string;
    /** eğitim satırı: zaman çizgisinin son yıldızı */
    edu: { school: string; field: string; kind: string; when: string };
    /** kurslar ve sertifikalar listesinin başlığı */
    courses: string;
    tools: string;
    front: string;
    back: string;
    /** "Kullandıklarım"ın üçüncü sütunu: bu sitenin yapımında kullanılanlar */
    here: string;
    /** yıldızlardan çizilmiş iki figür (insan + yapay zekâ): etiket, cümle, açıklama, figürlerin adları */
    duoLabel: string;
    duoTitle: string;
    duoText: string;
    duoAlt: string;
    me: string;
    ai: string;
  };
  growth: {
    title: string;
    lead: string;
    /** bilgi ağının açıklaması: parlak yıldız, sönük yıldız, kesik çizgi */
    keyLit: string;
    keyDim: string;
    keyLink: string;
    why: { h: string; p: string };
    how: { h: string; p: string };
    topicsH: string;
    topicsLead: string;
    count: (posts: number, topics: number) => string;
    posts: (n: number) => string;
    /** gözlemevi: sayaç etiketi, konu bağlantısı, düğmeler, ipucu */
    planet: string;
    /** dosya gezgininin başlığı */
    tree: string;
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
  soon: {
    title: string;
    lead: string;
    tag: string;
    /**
     * tag: kartın kendi etiketi (yoksa üstteki "yakında"). Bağlantısı olan kart yanar (state: 'dev' yarı, 'live' tam).
     * href + go: kartın altındaki bağlantı; preview varsa üzerine gelince sayfanın önizlemesi açılır.
     * logo: adın yanında çizilen işaret. code: kaynak kodun yeri (href yoksa "yakında" olarak sönük durur).
     */
    items: {
      name: string;
      text: string;
      tag?: string;
      state?: 'dev' | 'live';
      href?: string;
      go?: string;
      preview?: 'workshop';
      logo?: 'planedaro';
      code?: { label: string; href?: string; soon?: string };
    }[];
  };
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
      /** gönder düğmesinin yanındaki kısa not; boşsa gösterilmez */
      privacy: string;
      errors: { name: string; email: string; emailInvalid: string; message: string; messageShort: string };
      fix: string;
      wait: string;
      limit: string;
      busy: string;
      captcha: string;
      consent: string;
      consentError: string;
    };
  };
  roof: { pre: string; ask: string; go: string; cat: string; dog: string; alt: string };
  /** gate: yönetim paneline giden şakalı kapının bağlantısı (çatı katında) */
  foot: { rights: string; posts: string; built: string; top: string; gate: string };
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
      workshop: 'Atölye',
      galaxy: 'Galaksi',
      menu: 'Menü',
      close: 'Menüyü kapat',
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
      air: 'Havada uçuşanlar',
      airOn: 'Açık: kar, yaprak, çiçek ve ateş böcekleri görünür',
      airOff: 'Kapalı: gökyüzü sakin',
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
      read: 'Yazıyı oku',
      cue: 'Kaydır',
    },
    about: {
      title: 'Hakkımda',
      lead: "Seyir Mobil'de Angular ve .NET ile web uygulamaları geliştiriyorum.",
      body: 'Her gün kullandığım araçların altında ne olduğunu merak ediyorum. Bu sitede onları en temelden, sırayla öğreniyor ve not alıyorum.',
      path: 'Bugüne kadar',
      edu: {
        school: 'İstanbul Esenyurt Üniversitesi',
        field: 'Bilgisayar Mühendisliği',
        kind: 'Lisans',
        when: 'Eylül 2020 – Haziran 2024',
      },
      courses: 'Kurslar ve sertifikalar',
      tools: 'Kullandıklarım',
      front: 'Ön uç',
      back: 'Arka uç ve veri',
      here: 'Bu sitede',
      duoLabel: 'İnsan + yapay zekâ',
      duoTitle: 'Beraber pek çok şey mümkün.',
      duoText:
        'Bu siteyi Claude Code ile birlikte yaptım. Ben hayal ettim ve anlattım, o çizdi ve kodladı; içimize sinmeyeni birlikte baştan yaptık. İşimde de böyle çalışıyorum: çıkan kodu okuyor, deniyor, anlamadığım satırı öğrenmeden geçmiyorum.',
      duoAlt: 'Yıldızlardan çizilmiş iki figür: bir insan ve bir yapay zekâ, aralarındaki yıldıza birlikte uzanıyor.',
      me: 'Ben',
      ai: 'Yapay zekâ',
    },
    growth: {
      title: 'Gelişim alanım',
      lead: 'İşimde kullandığım teknolojilerin altında ne olduğunu da bilmek istiyorum.',
      keyLit: 'Hakkında yazdım',
      keyDim: 'Sırada',
      keyLink: 'Birbiriyle ilgili',
      why: {
        h: 'Neden?',
        p: 'Yapay zekâ artık kodun büyük kısmını yazabiliyor. Bu yüzden doğru soruyu sormak ve cevabı denetleyebilmek her zamankinden daha değerli; bu da işin altındakini ne kadar iyi bildiğime bağlı. Ben de bu alanı kişisel çalışma alanım olarak kullanmaya karar verdim.',
      },
      how: {
        h: 'Nasıl?',
        p: 'Öğrendiğim her konuyu kısa bir yazıya dönüştürüyorum. Her yazı bu gökyüzünde bir yıldız, her konu bir gezegen. Burası beni motive eden, gelişme hevesimi canlı tutan notlarımın yeri; herkese açık bir not defteri.',
      },
      topicsH: 'Konular',
      topicsLead: 'Her konunun bir gezegeni var. Bir şey öğrenip yazdıkça o gezegenin göğüne bir yıldız ekliyorum.',
      count: (p, t) => `${t} konu, ${p} yazı`,
      posts: (n) => (n ? `Bu gezegenin ${n} yıldızı var` : 'Bu gezegenin henüz yıldızı yok'),
      planet: 'Konu gezegeni',
      tree: 'Gezegenler ve yıldızları',
      topicAll: 'Bu konudaki yazılar',
      prev: 'Önceki gezegen',
      next: 'Sonraki gezegen',
      hint: 'Kendiliğinden döner. Halkayı çevirebilir ya da bir klasör seçebilirsin.',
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
        {
          name: 'Planedaro',
          text: 'Sıfırdan yazdığım gezegen ve galaksi kütüphanesi: kodla gezegen ve galaksi kurmayı sağlar. Açık kaynak.',
          tag: 'gelişmekte',
          state: 'dev',
          logo: 'planedaro',
          code: { label: 'GitHub', href: 'https://github.com/planedaro/planedaro' },
        },
        {
          name: 'Atölye',
          text: 'Kendi gezegenini kur, üstündeki her şeyi yerleştir ve düzenle, indir, kendi galaksini kur. Planedaro ile yapıldı.',
          tag: 'yeni',
          state: 'live',
          href: '/workshop/',
          go: 'Atölyeye git',
          preview: 'workshop',
        },
        {
          name: 'Neyi nasıl yaptım',
          text: 'Bu siteyi nasıl yaptığımı anlattığım sayfa: depolar, dallar, otomatik işler, araçlar ve ayarlar.',
          tag: 'yeni',
          state: 'live',
          href: '/colophon/',
          go: 'Sayfaya git',
        },
        { name: 'Meraklısına', text: 'Gezegenlerin ve takımyıldızların efsaneleri, yanlarında gerçekleri.' },
      ],
    },
    contact: {
      title: 'Bana ulaş',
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
        privacy: '',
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
        busy: "Bugün çok mesaj geldi, form yarına kadar dinleniyor. Bu arada LinkedIn'den yazabilirsin.",
        captcha: 'Güvenlik doğrulaması tamamlanmadı. Birkaç saniye bekleyip tekrar dener misin?',
        consent:
          'Adın, e-postan ve mesajın yalnızca sana dönüş yapmam için, Cloudflare ve Resend (ABD) üzerinden bana e-postayla iletilir; sitede saklanmaz. Bunu kabul ediyorum.',
        consentError: 'Göndermek için bu kutuyu işaretlemen gerekiyor.',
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
      gate: 'Yönetim kapısı',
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
      workshop: 'Workshop',
      galaxy: 'Galaxy',
      menu: 'Menu',
      close: 'Close menu',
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
      air: 'Drifting in the air',
      airOn: 'On: snow, leaves, petals and fireflies are shown',
      airOff: 'Off: the sky stays calm',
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
      read: 'Read the post',
      cue: 'Scroll',
    },
    about: {
      title: 'About',
      lead: 'I build web applications with Angular and .NET at Seyir Mobil.',
      body: 'I am curious about what sits underneath the tools I use every day. On this site I learn them from the ground up, in order, and take notes.',
      path: 'So far',
      edu: {
        school: 'İstanbul Esenyurt University',
        field: 'Computer Engineering',
        kind: 'BSc',
        when: 'September 2020 – June 2024',
      },
      courses: 'Courses and certificates',
      tools: 'What I use',
      front: 'Frontend',
      back: 'Backend and data',
      here: 'On this site',
      duoLabel: 'Human + AI',
      duoTitle: 'Together, a lot becomes possible.',
      duoText:
        'I made this site together with Claude Code. I imagined it and described it, it drew and coded; whatever did not feel right, we redid together. I work the same way in my job: I read the code that comes out, try it, and do not move on from a line I do not understand.',
      duoAlt: 'Two figures drawn with stars: a human and an AI, reaching together for the star between them.',
      me: 'Me',
      ai: 'AI',
    },
    growth: {
      title: 'Growth area',
      lead: 'I also want to know what lies underneath the technologies I use at work.',
      keyLit: 'Written about',
      keyDim: 'Up next',
      keyLink: 'Related',
      why: {
        h: 'Why?',
        p: 'AI can now write most of the code. That makes asking the right question and being able to check the answer more valuable than ever, and that depends on how well I know what is underneath. So I decided to use this space as my personal workspace.',
      },
      how: {
        h: 'How?',
        p: 'I turn every topic I learn into a short post. Every post is a star in this sky, every topic a planet. This is the home of the notes that keep me motivated and keep my urge to grow alive; a notebook open to everyone.',
      },
      topicsH: 'Topics',
      topicsLead:
        'Every topic has a planet. Each time I learn something and write it down, I add a star to that planet’s sky.',
      count: (p, t) => `${t} topics, ${p} posts`,
      posts: (n) => (n ? `This planet has ${n} ${n === 1 ? 'star' : 'stars'}` : 'This planet has no stars yet'),
      planet: 'Topic planet',
      tree: 'Planets and their stars',
      topicAll: 'Posts on this topic',
      prev: 'Previous planet',
      next: 'Next planet',
      hint: 'It turns on its own. You can turn the ring or pick a folder.',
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
        {
          name: 'Planedaro',
          text: 'A planet and galaxy library I am writing from scratch: it lets you build planets and galaxies in code. It is open source.',
          tag: 'in development',
          state: 'dev',
          logo: 'planedaro',
          code: { label: 'GitHub', href: 'https://github.com/planedaro/planedaro' },
        },
        {
          name: 'Workshop',
          text: 'Build your own planet, place and edit everything on it, download it, build your own galaxy. Made with Planedaro.',
          tag: 'new',
          state: 'live',
          href: '/en/workshop/',
          go: 'Go to the workshop',
          preview: 'workshop',
        },
        {
          name: 'How I built this',
          text: 'The page where I explain how I build this site: repos, branches, automation, tools and settings.',
          tag: 'new',
          state: 'live',
          href: '/en/colophon/',
          go: 'Go to the page',
        },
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
        privacy: '',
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
        busy: 'A lot of messages came in today, so the form is resting until tomorrow. You can write to me on LinkedIn meanwhile.',
        captcha: 'The security check did not finish. Could you wait a few seconds and try again?',
        consent:
          'Your name, email and message are sent to me by email through Cloudflare and Resend (USA), only so that I can reply; nothing is stored on the site. I agree.',
        consentError: 'Please tick this box to send.',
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
      gate: 'Admin gate',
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
 * İletişim formu. Mesaj, sitenin kendi küçük sunucusuna (Cloudflare Worker, bkz. worker/) gider; sunucu
 * Turnstile doğrulamasını, kişi başı ve günlük sınırı denetler, geçerse Resend ile e-postana iletir.
 *
 * İki değer derleme sırasında ortam değişkeninden gelir (ikisi de herkese açıktır, gizli değildir):
 *  - PUBLIC_CONTACT_ENDPOINT: Worker'ın adresi (ör. https://contact.<hesabın>.workers.dev)
 *  - PUBLIC_TURNSTILE_SITE_KEY: Cloudflare Turnstile site anahtarı
 * Yayında: GitHub → Settings → Secrets and variables → Actions → Variables. Bilgisayarında: .env (bkz. .env.example).
 * İkisi de boşsa form sayfada çizilmez, yalnızca diğer adresler görünür.
 * PUBLIC_FORM_DEMO=1 ile derlenen önizlemede form gösterilir ama göndermez.
 *
 * Tarayıcıdaki önlemler (scripts/home/form.ts) kullanıcıya hızlı yanıt içindir; asıl koruma sunucudadır.
 */
export const contactForm = {
  endpoint: import.meta.env.PUBLIC_CONTACT_ENDPOINT ?? '',
  siteKey: import.meta.env.PUBLIC_TURNSTILE_SITE_KEY ?? '',
};

/** "Bu sitede" sütunu (Hakkımda → Kullandıklarım): sitenin yapımında kullanılanlar. */
/**
 * Kurslar ve sertifikalar (LinkedIn profilindeki listeden; aynı serinin basamakları tek satırda toplandı).
 * Yeni bir kurs eklemek için en üste bir satır eklemek yeter. Kurumun adında "i" varsa adın dilini `byLang` ile yaz:
 * ad büyük harfle gösterilir; dil bilinmezse "Cisco" → "CİSCO", İngilizce sayfada "Geleceği" → "GELECEĞI" olurdu.
 */
export const courses: { tr: string; en: string; by: string; byLang?: 'tr' | 'en'; year: number }[] = [
  { tr: 'Angular: Başlangıçtan Uzmanlığa', en: 'Angular: Beginner to Expert', by: 'Udemy', year: 2024 },
  {
    tr: 'React 101, 201 ve 301',
    en: 'React 101, 201 and 301',
    by: 'Turkcell Geleceği Yazanlar',
    byLang: 'tr',
    year: 2023,
  },
  {
    tr: 'Java ile Backend Web Development (başlangıç ve ileri seviye)',
    en: 'Backend Web Development with Java (beginner and advanced)',
    by: 'Patika.dev',
    byLang: 'tr',
    year: 2023,
  },
  { tr: 'CyberOps Associate', en: 'CyberOps Associate', by: 'Cisco Networking Academy', byLang: 'en', year: 2023 },
  {
    tr: 'Siber Güvenlik Analisti Programı (6 ay)',
    en: 'Cybersecurity Analyst Program (6 months)',
    by: 'Akbank',
    year: 2023,
  },
  {
    tr: 'Python for Machine Learning',
    en: 'Python for Machine Learning',
    by: 'Global AI Hub',
    byLang: 'en',
    year: 2023,
  },
];

export const siteTools = [
  'Astro',
  'TypeScript',
  'Svelte',
  'Three.js',
  'Canvas + Web Worker',
  'SVG',
  'View Transitions',
  'Cloudflare Workers',
  'GitHub Pages',
];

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
