/**
 * Commit gezegeni sayfasının (/planet/ ve /en/planet/) verisi ve metinleri.
 *
 * Veri: profil deposundaki "Commit planet" işi her gece GitHub katkılarını planet.json dosyasına yazar.
 * Site o dosyayı iki kez okur: derlemede (sayfa hazır sayılarla gelsin) ve ziyaretçinin tarayıcısında
 * (site geceki dosyadan önce yayınlanmışsa sayılar bir gün geride kalmasın). İkisi de okunamazsa sayfa yine açılır:
 * gezegenin resmi ve açıklaması görünür, sayılar gizlenir.
 */
import { isPlanet, type Day, type Planet } from '../scripts/planet/types';
import type { Lang } from './sky';

const REPO = 'zehrabetulcuhadar/zehrabetulcuhadar';
export const PLANET_URL = `https://raw.githubusercontent.com/${REPO}/main/planet/data/planet.json`;
/** Gezegenin kodu: herkesin kendi profiline ekleyebileceği GitHub Action */
export const PLANET_CODE = 'https://github.com/planedaro/commit-planet';
/** Üç boyutlu modelin dosyaları: public/planet/ */
export const PLANET_FILES = '/planet/';

/** planet.json'u okur; ulaşılamazsa ya da biçimi tanınmazsa null (sayfa bu yüzden bozulmaz, yayın durmaz). */
export async function loadPlanet(timeout = 8000): Promise<Planet | null> {
  try {
    const res = await fetch(PLANET_URL, { signal: AbortSignal.timeout(timeout) });
    if (!res.ok) return null;
    const planet: unknown = await res.json();
    return isPlanet(planet) ? planet : null;
  } catch {
    return null;
  }
}

export interface PlanetCopy {
  title: string;
  description: string;
  /** sayfanın adresi ve diğer dildeki eşi */
  path: string;
  other: string;
  heading: string;
  /** başlığın yıldızlarla yazılan hâli: "commit" İngilizce sözcük, büyük harfte noktasız I ile yazılır (COMMİT değil) */
  headingStars: string;
  lead: string;
  /** resmin ve tuvalin ekran okuyucuya söylenen açıklaması */
  alt: string;
  loading: string;
  /** nasıl çevrileceği: fare ve dokunmatik ekran için ayrı */
  hint: { mouse: string; touch: string };
  /** üç boyutlu çizim açılamadığında resmin altındaki cümle */
  failed: string;
  controls: { label: string; left: string; right: string; closer: string; farther: string };
  statsLabel: string;
  /** "Veri" + tarih: sayıların ait olduğu son gün */
  updated: string;
  legendTitle: string;
  legend: { name: string; text: string }[];
  code: string;
  /** adı gizli (özel) depo */
  privateRepo: string;
  /** ana sayfadaki resimli satır (Yakında'nın hazır olan işi) */
  teaser: { tag: string; text: string; link: string; code: string };
}

export const planetCopy: Record<Lang, PlanetCopy> = {
  tr: {
    title: 'Commit gezegeni · Learning Galaxy by Zero',
    description:
      "GitHub'daki katkılarımdan büyüyen, kedi başlı üç boyutlu bir gezegen: tasmasında son bir yılın günleri, tepesinde bu yılın ağacı.",
    path: '/planet/',
    other: '/en/planet/',
    heading: 'Commit gezegeni',
    headingStars: 'COMMIT gezegeni',
    lead: "GitHub'daki her katkım bu gezegeni büyütüyor.",
    alt: 'Uzayda duran, kedi başı biçiminde tüylü bir gezegen. Boynunda küplerden bir tasma, iki kulağının arasında bir ağaç, çevresinde halkalar ve uydular var.',
    loading: 'Gezegen hazırlanıyor…',
    hint: {
      mouse: 'Sürükleyerek çevir. Tasmadaki bir küpün üzerine gelince o günü görürsün.',
      touch: 'Yana kaydırarak çevir. Tasmadaki bir küpe dokununca o günü görürsün.',
    },
    failed: 'Üç boyutlu gezegen açılamadı. Bu, onun bir resmi.',
    controls: {
      label: 'Gezegenin görünümü',
      left: 'Sola çevir',
      right: 'Sağa çevir',
      closer: 'Yakınlaştır',
      farther: 'Uzaklaştır',
    },
    statsLabel: 'Sayılarla',
    updated: 'Son veri:',
    legendTitle: 'Ne neyi gösteriyor?',
    legend: [
      {
        name: 'Tasma',
        text: 'Son 53 hafta. Her küp bir gün; katkı arttıkça küp yükselir ve parlar. Beyaz küp verinin son günü.',
      },
      { name: 'Ağaç', text: 'Bu yıl. Katkı yaptığım her gün ağaca yapraklı bir dal ekler, ocakta yeniden fidan olur.' },
      { name: 'Uydular', text: 'Bu yıl en çok commit attığım üç depo:' },
      { name: 'Kelebekler', text: 'Bu yılın en az beş gün süren her serisi için bir kelebek.' },
      { name: 'Ateş böcekleri', text: 'Son yedi gün. Katkı arttıkça çoğalırlar.' },
      { name: 'Uyku', text: 'Üç gün hiç katkı yoksa kedi uyur. Dokununca birkaç saniye uyanır.' },
    ],
    code: "Nasıl yapıldığına GitHub'da bak",
    privateRepo: 'özel bir depo',
    teaser: {
      tag: 'yeni',
      text: "GitHub'a her commit attığımda bu gezegen biraz daha büyüyor. Birkaç gün ara verirsem kedi uyuyor. Sen de kendi profiline ekleyebilirsin.",
      link: 'Üç boyutlu gör',
      code: 'GitHub',
    },
  },
  en: {
    title: 'Commit planet · Learning Galaxy by Zero',
    description:
      'A cat-headed 3D planet that grows with my GitHub contributions: the days of the last year on its collar, this year’s tree on top.',
    path: '/en/planet/',
    other: '/planet/',
    heading: 'Commit planet',
    headingStars: 'Commit planet',
    lead: 'Every contribution I make on GitHub grows this planet.',
    alt: 'A furry planet in space, shaped like a cat’s head. It wears a collar of cubes, a tree grows between its ears, and rings and satellites circle it.',
    loading: 'Getting the planet ready…',
    hint: {
      mouse: 'Drag to turn it. Hover over a cube on the collar to see that day.',
      touch: 'Swipe sideways to turn it. Tap a cube on the collar to see that day.',
    },
    failed: 'The 3D view could not open. This is a picture of the planet.',
    controls: {
      label: 'View of the planet',
      left: 'Turn left',
      right: 'Turn right',
      closer: 'Zoom in',
      farther: 'Zoom out',
    },
    statsLabel: 'In numbers',
    updated: 'Latest data:',
    legendTitle: 'What shows what?',
    legend: [
      {
        name: 'Collar',
        text: 'The last 53 weeks. Each cube is a day; more contributions make it taller and brighter. The white cube is the latest day of the data.',
      },
      {
        name: 'Tree',
        text: 'This year. Every day with a contribution adds a leafy branch; in January it starts again as a sapling.',
      },
      { name: 'Satellites', text: 'The three repositories I committed to most this year:' },
      { name: 'Butterflies', text: 'One for every streak of at least five days this year.' },
      { name: 'Fireflies', text: 'The last seven days. More contributions, more fireflies.' },
      {
        name: 'Sleep',
        text: 'After three days without a contribution the cat falls asleep. A tap wakes it for a few seconds.',
      },
    ],
    code: 'See how it is made on GitHub',
    privateRepo: 'a private repository',
    teaser: {
      tag: 'new',
      text: 'This planet grows a little every time I commit on GitHub. If I take a few days off, the cat falls asleep. You can add one to your own profile too.',
      link: 'See it in 3D',
      code: 'GitHub',
    },
  },
};

const number = (n: number, lang: Lang) => n.toLocaleString(lang === 'tr' ? 'tr-TR' : 'en-US');
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

/** 2026-12-23 → 23 Aralık 2026 / December 23, 2026 */
export const longDate = (iso: string, lang: Lang) =>
  new Intl.DateTimeFormat(lang === 'tr' ? 'tr-TR' : 'en-US', { dateStyle: 'long', timeZone: 'UTC' }).format(
    new Date(`${iso}T00:00:00Z`),
  );

/** Sayfadaki dört sayı. Sıra sabittir: tarayıcıdaki betik yalnızca değerleri tazeler. Veri yoksa değerler boş gelir. */
export function facts(planet: Planet | null, lang: Lang): { label: string; value: string }[] {
  const list = rows(planet?.stats ?? { total: 0, activeDays: 0, longestStreak: 0, currentStreak: 0 }, lang);
  return planet ? list : list.map(({ label }) => ({ label, value: '' }));
}

function rows(
  stats: Pick<Planet['stats'], 'total' | 'activeDays' | 'longestStreak' | 'currentStreak'>,
  lang: Lang,
): { label: string; value: string }[] {
  const n = (v: number) => number(v, lang);
  const days = (v: number) => (lang === 'tr' ? `${n(v)} gün` : `${n(v)} ${plural(v, 'day', 'days')}`);
  return lang === 'tr'
    ? [
        { label: 'Bu yıl', value: `${n(stats.total)} katkı` },
        { label: 'Katkı yaptığım', value: days(stats.activeDays) },
        { label: 'En uzun seri', value: days(stats.longestStreak) },
        { label: 'Şu anki seri', value: days(stats.currentStreak) },
      ]
    : [
        { label: 'This year', value: `${n(stats.total)} ${plural(stats.total, 'contribution', 'contributions')}` },
        { label: 'Active days', value: days(stats.activeDays) },
        { label: 'Longest streak', value: days(stats.longestStreak) },
        { label: 'Current streak', value: days(stats.currentStreak) },
      ];
}

/** Tasmadaki bir günün ipucu: "13 Aralık 2026: 24 katkı" */
export function dayText(day: Day, lang: Lang): string {
  const count = number(day.count, lang);
  const what =
    lang === 'tr'
      ? day.count
        ? `${count} katkı`
        : 'katkı yok'
      : day.count
        ? `${count} ${plural(day.count, 'contribution', 'contributions')}`
        : 'no contributions';
  return `${longDate(day.date, lang)}: ${what}`;
}

/** Bir uydunun (deponun) ipucu ve listedeki yazısı: "planedaro: 41 commit" (sahibinin adı yazılmaz, satır uzamasın) */
export function repoText(repo: Planet['repos'][number], lang: Lang): string {
  const commits = `${number(repo.count, lang)} ${lang === 'tr' ? 'commit' : plural(repo.count, 'commit', 'commits')}`;
  return `${repo.name?.split('/').pop() ?? planetCopy[lang].privateRepo}: ${commits}`;
}
