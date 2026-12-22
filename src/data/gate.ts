/**
 * Yönetim kapısı sayfasının metinleri (/gate/ ve /en/gate/).
 * Sayfa, yönetim paneline (admin alt alanı, Cloudflare Access arkasında) girmeden önceki şakadır:
 * kapıdaki nöbetçiler kimseyi içeri almak istemez, sonunda "dene bakalım" derler.
 * Sahne bir videodur (public/gate/gate-scene.mp4); video oynatılamazsa aynı sahnenin resmi
 * (public/gate/gate-scene.webp) üzerinde konuşmalar balon olarak sırayla görünür.
 */
import type { Lang } from './sky';

/** Kapının açtığı yer: yönetim paneli. Girişi Cloudflare Access ister; bu sayfa yalnızca yolu gösterir. */
export const ADMIN_URL = 'https://admin.zehrabetulcuhadar.com/';

/** Sahnedeki üç kişi: balonun duracağı yer bu adlarla seçilir (bkz. GatePage.astro → .b-*) */
export type Speaker = 'visitor' | 'guard' | 'chief';

export interface GateCopy {
  title: string;
  description: string;
  /** sayfanın adresi ve diğer dildeki eşi */
  path: string;
  other: string;
  heading: string;
  /** sahnenin ekran okuyucuya söylenen adı ve resmin açıklaması */
  scene: string;
  alt: string;
  play: string;
  skip: string;
  replay: string;
  knock: string;
  /**
   * Sahnedeki konuşma, sırasıyla. `at`: videoda söylendiği an (saniye, başı ve sonu; ses dalgasından ölçüldü).
   * Video oynarken sahnenin altında alt yazı olur; resimde balonlar da aynı sırayla ve aynı sürelerle görünür.
   * Son cümle (`last`) sahne bitince sahnenin altında kalır.
   */
  lines: { who: Speaker; text: string; at: [number, number] }[];
  last: string;
}

export const gate: Record<Lang, GateCopy> = {
  tr: {
    title: 'Yönetim kapısı · Learning Galaxy by Zero',
    description: 'Sitenin yönetim paneline giden kapı.',
    path: '/gate/',
    other: '/en/gate/',
    heading: 'Yönetim kapısı',
    scene: 'Kapıdaki sahne',
    alt: 'Yıldızlarla dolu, kemerli bir kapı. Kırmızı giysili bir adam içeri girmek istiyor; uzun saçlı ve kel, gözlüklü iki nöbetçi kapıyı tutuyor.',
    play: 'Sesli izle',
    skip: 'Geç',
    replay: 'Bir daha izle',
    knock: 'Kapıyı çal',
    lines: [
      { who: 'visitor', text: 'Komutan Logar, ben de gelebilir miyim efendim?', at: [0.2, 2.8] },
      { who: 'guard', text: 'Kimsinnn sennn?', at: [3.0, 4.4] },
      { who: 'chief', text: 'Çık dışarı, çıııık çıııık!', at: [4.7, 7.0] },
    ],
    last: 'E peki madem… dene bakalım.',
  },
  en: {
    title: 'Admin gate · Learning Galaxy by Zero',
    description: 'The door to the site’s admin panel.',
    path: '/en/gate/',
    other: '/gate/',
    heading: 'Admin gate',
    scene: 'The scene at the door',
    alt: 'An arched door full of stars. A man in red wants to come in; two guards, one long-haired and one bald with glasses, hold the door.',
    play: 'Watch with sound',
    skip: 'Skip',
    replay: 'Watch again',
    knock: 'Knock on the door',
    lines: [
      { who: 'visitor', text: 'Commander Logar, may I come in too, sir?', at: [0.2, 2.8] },
      { who: 'guard', text: 'Whooo are youuu?', at: [3.0, 4.4] },
      { who: 'chief', text: 'Get out, ouuut, ouuut!', at: [4.7, 7.0] },
    ],
    last: 'Well then… go on, try.',
  },
};
