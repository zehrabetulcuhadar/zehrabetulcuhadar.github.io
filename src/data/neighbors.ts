import { neighbors } from './site';

/**
 * Komşu sitelerin güncel hâli, derleme sırasında sitenin kendisinden okunur:
 * - yönlendirme varsa (adres değiştiyse) son adres kullanılır,
 * - sayfa başlığı (<title>) kartta ve Komşularım listesinde görünür.
 * Site o an açılmazsa (ağ yok, site kapalı) derleme bozulmaz: site.ts'teki adres ve isim kullanılır.
 * Site her yazıda ve her gece yeniden derlendiği için bilgi kendiliğinden güncel kalır.
 */
export interface NeighborInfo {
  id: string;
  name: string;
  url: string;
  host: string;
  title: string;
  color: string;
  char: string;
}

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  mdash: '—',
  ndash: '–',
  nbsp: ' ',
};
// tek geçişte çözülür: her varlık bir kez çözülür, "&amp;lt;" metni "&lt;" olarak kalır (iki kez çözülmez)
const decode = (t: string) =>
  t
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
      if (e[0] !== '#') return ENTITIES[e.toLowerCase()] ?? m;
      const cp = e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1));
      return cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : m;
    })
    .replace(/\s+/g, ' ')
    .trim();

let cache: Promise<NeighborInfo[]> | null = null;

export function loadNeighbors(): Promise<NeighborInfo[]> {
  cache ??= Promise.all(
    neighbors.map(async (n) => {
      const base: NeighborInfo = { ...n, host: new URL(n.url).host, title: '' };
      try {
        const res = await fetch(n.url, { redirect: 'follow', signal: AbortSignal.timeout(8000) });
        if (!res.ok) throw new Error(String(res.status));
        const html = await res.text();
        const title = decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '').slice(0, 80);
        const url = res.url || n.url;
        return { ...base, url, host: new URL(url).host, title };
      } catch (e) {
        console.warn(`[komşu] ${n.url} okunamadı, kayıtlı adres kullanılıyor: ${(e as Error).message}`);
        return base;
      }
    }),
  );
  return cache;
}
