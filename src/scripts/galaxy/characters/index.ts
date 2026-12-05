import type { Character } from './kit';
import sun from './sun';
import moon from './moon';

/**
 * Gezegen anahtarı → karakter üreticisi.
 * Güneş ve kedi-ay hemen gerekir, ana pakette durur. Diğer karakterler ayrı küçük dosyalardır:
 * sayfa açılırken hep birlikte, paralel indirilir ve hazır oldukça kurulur (ilk yükleme ~300 KB hafifler).
 */
const LOADERS: Record<string, () => Promise<{ default: () => Character }>> = {
  about: () => import('./about'),
  growth: () => import('./growth'),
  contact: () => import('./contact'),
  basics: () => import('./basics'),
  backend: () => import('./backend'),
  frontend: () => import('./frontend'),
  data: () => import('./data'),
  quality: () => import('./quality'),
  architecture: () => import('./architecture'),
  ai: () => import('./ai'),
  english: () => import('./english'),
  news: () => import('./news'),
  music: () => import('./music'),
  art: () => import('./art'),
  magazine: () => import('./magazine'),
  garage: () => import('./garage'),
  globe: () => import('./globe'),
  office: () => import('./office'),
};

/** Karakteri olan tüm anahtarlar (yüklenmiş olsun olmasın). */
export const CHARACTER_KEYS = new Set<string>(['sun', 'moon', ...Object.keys(LOADERS)]);

/** Yüklenmiş, hemen kurulabilen karakterler. */
export const CHARACTERS: Record<string, () => Character> = { sun, moon };

const pending = new Map<string, Promise<boolean>>();
/** Karakterin dosyasını indirir; hazır olunca true (indirilemezse false: gezegen sade küre kalır). */
export function loadCharacter(key: string): Promise<boolean> {
  if (CHARACTERS[key]) return Promise.resolve(true);
  const load = LOADERS[key];
  if (!load) return Promise.resolve(false);
  let p = pending.get(key);
  if (!p) {
    p = load()
      .then((m) => {
        CHARACTERS[key] = m.default;
        return true;
      })
      .catch((e) => {
        console.error(`karakter yüklenemedi: ${key}`, e);
        pending.delete(key); // bir sonraki istekte yeniden denenir
        return false;
      });
    pending.set(key, p);
  }
  return p;
}
