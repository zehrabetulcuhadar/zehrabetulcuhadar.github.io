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

const decode = (t: string) =>
  t
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&mdash;/g, '—')
    .replace(/&ndash;/g, '–')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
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
