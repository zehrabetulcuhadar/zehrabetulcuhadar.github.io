/**
 * Atölye sayfasının metinleri (/workshop/ ve /en/workshop/).
 * Atölyenin kendisi (<planedaro-workshop>) kendi metinlerini kendisi getirir; burada yalnızca sayfanın çevresi var.
 */
import type { Lang } from './sky';

export interface WorkshopCopy {
  title: string;
  description: string;
  /** sayfanın adresi ve diğer dildeki eşi */
  path: string;
  other: string;
  hero: { kicker: string; name: string; lead: string; body: string; how: string };
  bench: {
    label: string;
    loading: string;
    noscript: string;
    /** atölye dosyası henüz sitede yokken tezgâhın yerinde duran not */
    soonTitle: string;
    soonBody: string;
    soonBack: string;
  };
  how: {
    title: string;
    steps: { name: string; text: string }[];
    privacy: string;
  };
  behind: {
    kicker: string;
    name: string;
    tag: string;
    body: string;
    /** kaynak koduna giden bağlantının yazısı (adres ana sayfadaki Planedaro kartından gelir) */
    code: string;
    licenses: string;
  };
}

export const workshop: Record<Lang, WorkshopCopy> = {
  tr: {
    title: 'Atölye · Kendi gezegenini yap · Learning Galaxy by Zero',
    description:
      'Kartlardan kendi gezegenini yap: yüzey, renk, bulut, halka ve ay seç, üstündeki her şeyi taşı ve düzenle, doğum kartını al, indir, paylaş ve rafında kendi galaksini kur. Her şey tarayıcında kalır.',
    path: '/workshop/',
    other: '/en/workshop/',
    hero: {
      kicker: 'Atölye',
      name: 'Atölye',
      lead: 'Kendi gezegenini yap.',
      body: 'Her özellik bir kart: yüzey, renk, bulutlar, halka, aylar. Karıştır, beğendiğini kilitle; sonra gezegenin üstündeki her şeyi tek tek taşı, döndür, boya ya da yenisini ekle. Bitince doğum kartını al; resmini, 3B modelini ya da tarifini indir.',
      how: 'Nasıl çalışır',
    },
    bench: {
      label: 'Gezegen tezgâhı',
      loading: 'Tezgâh kuruluyor…',
      noscript: 'Atölye tarayıcında JavaScript ile çalışır. Açınca tezgâh burada belirecek.',
      soonTitle: 'Tezgâh hazırlanıyor.',
      soonBody:
        'Atölyenin arkasındaki kütüphane biraz daha pişiyor. Hazır olduğunda gezegenini burada, bu sayfada yapacaksın.',
      soonBack: 'Ana sayfaya dön',
    },
    how: {
      title: 'Nasıl çalışır',
      steps: [
        {
          name: 'Karıştır',
          text: 'Kartları tek tek seç ya da hepsini birden zar atar gibi karıştır. Beğendiğin kartı kilitle; yeniden karıştırınca o yerinde kalır, gerisi değişir. Her gezegen kendi tohumundan doğar.',
        },
        {
          name: 'Düzenle',
          text: 'Gezegenin üstündeki bir şeye dokun: sürükleyip taşı, halkasıyla döndür ve büyüt, rengini ya da malzemesini değiştir, çoğalt, sil. Listeden yeni eşya ekle, iki eşyanın arasına boru, çit ya da köprü çek. Gezegenin kendisine şapka, kulaklık ya da gözlük tak, halkasını değiştir, kutuplarına ışık koy; dokununca ne olacağını da sen seç: parçalanıp toplanabilir, tohumdan doğabilir. Elinle koyduğun her şey yeniden karıştırınca da yerinde kalır; her adım geri alınır.',
        },
        {
          name: 'Al ve paylaş',
          text: 'Doğum kartını, resmini, 3B modelini ya da tarifini indir. Bağlantıyı paylaş, açan aynı gezegeni görür. Rafına koy; rafın senin galaksin olur, onu da indirebilirsin. Raftaki iki gezegeni birleştirirsen ikisine de benzeyen yeni bir gezegen çıkar.',
        },
      ],
      privacy:
        'Hiçbir şey bir sunucuya gönderilmez. Rafın yalnızca bu tarayıcıda durur (en çok 24 gezegen); paylaşım bağlantısı yalnızca gezegenin tarifini taşır.',
    },
    behind: {
      kicker: 'Atölyenin arkasında',
      name: 'Planedaro',
      tag: 'gelişmekte',
      body: 'Sıfırdan yazdığım gezegen ve galaksi kütüphanesi. Kodla gezegen ve galaksi kurmayı sağlar; bu atölye onun kod yazmadan kullanılan yüzü. Açık kaynak (MIT lisanslı) ve hâlâ gelişiyor: kodu GitHub’da, herkes okuyabilir ve kullanabilir.',
      code: 'Kaynak kodu GitHub’da',
      licenses: 'Atölye dosyasının lisansları',
    },
  },
  en: {
    title: 'Workshop · Make your own planet · Learning Galaxy by Zero',
    description:
      'Make your own planet from cards: pick a surface, colours, clouds, rings and moons, move and edit everything on it, get its birth card, download it, share it and build your own galaxy on your shelf. Everything stays in your browser.',
    path: '/en/workshop/',
    other: '/workshop/',
    hero: {
      kicker: 'Workshop',
      name: 'Workshop',
      lead: 'Make your own planet.',
      body: 'Every feature is a card: surface, colours, clouds, rings, moons. Shuffle, lock the ones you like, then move, turn, paint or add anything on the planet, one piece at a time. When you are done, get its birth card and download its picture, its 3D model or its recipe.',
      how: 'How it works',
    },
    bench: {
      label: 'Planet workbench',
      loading: 'Setting up the workbench…',
      noscript: 'The workshop runs in your browser with JavaScript. Turn it on and the workbench will appear here.',
      soonTitle: 'The workbench is being set up.',
      soonBody:
        'The library behind the workshop needs a little more time. When it is ready, you will make your planet right here, on this page.',
      soonBack: 'Back to home',
    },
    how: {
      title: 'How it works',
      steps: [
        {
          name: 'Shuffle',
          text: 'Pick the cards one by one, or shuffle them all at once like a roll of the dice. Lock a card you like; when you reshuffle it stays and the rest changes. Every planet grows from its own seed.',
        },
        {
          name: 'Edit',
          text: 'Touch anything on the planet: drag it somewhere else, turn and size it with its ring, change its colour or material, duplicate it, delete it. Add new things from the list, or join two of them with a pipe, a fence or a bridge. Give the planet itself a hat, headphones or glasses, change its ring, put polar lights over its poles, and choose what happens when it is tapped: it can break apart and come back together, or grow from a seed. What you place by hand stays when you shuffle again, and every step can be undone.',
        },
        {
          name: 'Keep and share',
          text: 'Download its birth card, picture, 3D model or recipe. Share the link and whoever opens it sees the same planet. Put it on your shelf; your shelf becomes your galaxy, and you can download that too. Cross two planets from the shelf and you get a new one that takes after both.',
        },
      ],
      privacy:
        'Nothing is sent to a server. Your shelf lives only in this browser (up to 24 planets); a share link carries nothing but the planet’s recipe.',
    },
    behind: {
      kicker: 'Behind the workshop',
      name: 'Planedaro',
      tag: 'in development',
      body: 'A planet and galaxy library I am writing from scratch. It lets you build planets and galaxies in code; this workshop is the side of it you use without writing any. It is open source under the MIT licence and still growing: the code is on GitHub for anyone to read and use.',
      code: 'Source code on GitHub',
      licenses: 'Licences of the workshop file',
    },
  },
};
