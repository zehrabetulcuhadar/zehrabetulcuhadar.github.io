/**
 * Takımyıldız yazısı: harfler, yıldızdan yıldıza çekilen çizgilerle yazılır.
 *
 * Her harf birkaç "kalem darbesi"dir; her darbe köşe noktalarından oluşur (0..genişlik, 0 üst, 1 taban).
 * Köşeler yıldız olur, aralarına çizgi çekilir; uzun çizgilerin ortasına ara yıldız eklenir ve
 * her yıldız yerinden çok az oynatılır: harf cetvelle çizilmiş gibi değil, gökyüzünde bulunmuş gibi durur.
 * Hesap derlemede yapılır (components/home/Constellation.astro SVG'ye çevirir); tarayıcıya kod gitmez.
 */

type P = [number, number];
interface Glyph {
  w: number;
  strokes: P[][];
}

const CEDILLA = (x: number): P[] => [
  [x, 1.02],
  [x + 0.07, 1.15],
  [x - 0.07, 1.26],
];
const C_ARC: P[] = [
  [0.72, 0.2],
  [0.5, 0.02],
  [0.22, 0.07],
  [0.03, 0.36],
  [0.03, 0.64],
  [0.22, 0.93],
  [0.5, 0.98],
  [0.72, 0.8],
];
const S_ARC: P[] = [
  [0.6, 0.17],
  [0.4, 0.01],
  [0.15, 0.06],
  [0.03, 0.26],
  [0.17, 0.45],
  [0.46, 0.56],
  [0.61, 0.76],
  [0.47, 0.95],
  [0.2, 0.99],
  [0, 0.83],
];
const G_ARC: P[] = [...C_ARC.slice(0, 7), [0.75, 0.82], [0.75, 0.55], [0.45, 0.55]];
const O_RING: P[] = [
  [0.41, 0],
  [0.68, 0.1],
  [0.82, 0.38],
  [0.82, 0.62],
  [0.68, 0.9],
  [0.41, 1],
  [0.14, 0.9],
  [0, 0.62],
  [0, 0.38],
  [0.14, 0.1],
  [0.41, 0],
];
const U_CUP: P[] = [
  [0, 0],
  [0, 0.66],
  [0.14, 0.91],
  [0.36, 1],
  [0.58, 0.91],
  [0.72, 0.66],
  [0.72, 0],
];

const G: Record<string, Glyph> = {
  A: {
    w: 0.8,
    strokes: [
      [
        [0, 1],
        [0.4, 0],
        [0.8, 1],
      ],
      [
        [0.16, 0.62],
        [0.64, 0.62],
      ],
    ],
  },
  B: {
    w: 0.68,
    strokes: [
      [
        [0, 1],
        [0, 0],
        [0.42, 0],
        [0.6, 0.22],
        [0.42, 0.47],
        [0, 0.47],
      ],
      [
        [0.42, 0.47],
        [0.68, 0.72],
        [0.48, 1],
        [0, 1],
      ],
    ],
  },
  C: { w: 0.74, strokes: [C_ARC] },
  Ç: { w: 0.74, strokes: [C_ARC, CEDILLA(0.4)] },
  D: {
    w: 0.74,
    strokes: [
      [
        [0, 0],
        [0, 1],
        [0.38, 1],
        [0.66, 0.78],
        [0.74, 0.5],
        [0.66, 0.22],
        [0.38, 0],
        [0, 0],
      ],
    ],
  },
  E: {
    w: 0.58,
    strokes: [
      [
        [0.58, 0],
        [0, 0],
        [0, 0.5],
        [0, 1],
        [0.58, 1],
      ],
      [
        [0, 0.5],
        [0.46, 0.5],
      ],
    ],
  },
  F: {
    w: 0.56,
    strokes: [
      [
        [0.56, 0],
        [0, 0],
        [0, 0.5],
        [0, 1],
      ],
      [
        [0, 0.5],
        [0.44, 0.5],
      ],
    ],
  },
  G: { w: 0.78, strokes: [G_ARC] },
  Ğ: {
    w: 0.78,
    strokes: [
      G_ARC,
      [
        [0.24, -0.26],
        [0.4, -0.15],
        [0.56, -0.26],
      ],
    ],
  },
  H: {
    w: 0.72,
    strokes: [
      [
        [0, 0],
        [0, 0.5],
        [0, 1],
      ],
      [
        [0.72, 0],
        [0.72, 0.5],
        [0.72, 1],
      ],
      [
        [0, 0.5],
        [0.72, 0.5],
      ],
    ],
  },
  I: {
    w: 0.06,
    strokes: [
      [
        [0.03, 0],
        [0.03, 1],
      ],
    ],
  },
  İ: {
    w: 0.06,
    strokes: [
      [
        [0.03, 0],
        [0.03, 1],
      ],
      [[0.03, -0.22]],
    ],
  },
  J: {
    w: 0.5,
    strokes: [
      [
        [0.5, 0],
        [0.5, 0.72],
        [0.38, 0.94],
        [0.18, 1],
        [0, 0.86],
      ],
    ],
  },
  K: {
    w: 0.68,
    strokes: [
      [
        [0, 0],
        [0, 0.58],
        [0, 1],
      ],
      [
        [0.64, 0],
        [0, 0.58],
      ],
      [
        [0.24, 0.38],
        [0.68, 1],
      ],
    ],
  },
  L: {
    w: 0.54,
    strokes: [
      [
        [0, 0],
        [0, 1],
        [0.54, 1],
      ],
    ],
  },
  M: {
    w: 0.9,
    strokes: [
      [
        [0, 1],
        [0, 0],
        [0.45, 0.64],
        [0.9, 0],
        [0.9, 1],
      ],
    ],
  },
  N: {
    w: 0.74,
    strokes: [
      [
        [0, 1],
        [0, 0],
        [0.74, 1],
        [0.74, 0],
      ],
    ],
  },
  O: { w: 0.82, strokes: [O_RING] },
  Ö: { w: 0.82, strokes: [O_RING, [[0.27, -0.22]], [[0.55, -0.22]]] },
  P: {
    w: 0.64,
    strokes: [
      [
        [0, 1],
        [0, 0],
        [0.44, 0],
        [0.64, 0.26],
        [0.44, 0.53],
        [0, 0.53],
      ],
    ],
  },
  R: {
    w: 0.68,
    strokes: [
      [
        [0, 1],
        [0, 0],
        [0.44, 0],
        [0.64, 0.26],
        [0.44, 0.53],
        [0, 0.53],
      ],
      [
        [0.32, 0.53],
        [0.68, 1],
      ],
    ],
  },
  S: { w: 0.62, strokes: [S_ARC] },
  Ş: { w: 0.62, strokes: [S_ARC, CEDILLA(0.32)] },
  T: {
    w: 0.7,
    strokes: [
      [
        [0, 0],
        [0.35, 0],
        [0.7, 0],
      ],
      [
        [0.35, 0],
        [0.35, 1],
      ],
    ],
  },
  U: { w: 0.72, strokes: [U_CUP] },
  Ü: { w: 0.72, strokes: [U_CUP, [[0.22, -0.22]], [[0.5, -0.22]]] },
  V: {
    w: 0.76,
    strokes: [
      [
        [0, 0],
        [0.38, 1],
        [0.76, 0],
      ],
    ],
  },
  W: {
    w: 1.04,
    strokes: [
      [
        [0, 0],
        [0.26, 1],
        [0.52, 0.3],
        [0.78, 1],
        [1.04, 0],
      ],
    ],
  },
  X: {
    w: 0.7,
    strokes: [
      [
        [0, 0],
        [0.35, 0.5],
        [0.7, 1],
      ],
      [
        [0.7, 0],
        [0.35, 0.5],
        [0, 1],
      ],
    ],
  },
  Y: {
    w: 0.72,
    strokes: [
      [
        [0, 0],
        [0.36, 0.52],
        [0.72, 0],
      ],
      [
        [0.36, 0.52],
        [0.36, 1],
      ],
    ],
  },
  Z: {
    w: 0.7,
    strokes: [
      [
        [0, 0],
        [0.7, 0],
        [0, 1],
        [0.7, 1],
      ],
    ],
  },
};

export interface ConStar {
  x: number;
  y: number;
  /** yıldızın boyutu (1 = olağan) */
  r: number;
  /** çizim sırası: bu yıldızın parlayacağı an (ms) */
  at: number;
}
export interface ConLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  at: number;
  dur: number;
}
export interface ConWord {
  /** harf yüksekliği 100 birim olan çizim alanı */
  w: number;
  stars: ConStar[];
  lines: ConLine[];
  /** çizimin bittiği an (ms) */
  end: number;
}

function seeded(str: string) {
  let h = 2166136261;
  for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

interface Opts {
  /** harfler arası boşluk (harf yüksekliğine oranla) */
  gap?: number;
  /** bundan uzun çizgilerin arasına yıldız eklenir */
  split?: number;
  /** yıldızların yerinden oynama payı */
  jitter?: number;
  /** bir çizginin çizilme süresi (ms, birim uzunluk başına) ve harfler arası gecikme */
  speed?: number;
  stagger?: number;
}

/** Açılıştaki büyük ZBÇ'nin ayarları: daha çok ara yıldız, daha yavaş çizim. */
export const HERO_OPTS: Opts = { gap: 0.4, split: 0.3, jitter: 0.02, speed: 520, stagger: 520 };
/** Takımyıldız SVG'sinin kenar payları (components/home/Constellation.astro ile ortak). */
export const CON_BOX = { padX: 14, top: 34, height: 168 };

/** Tek kelimeyi takımyıldıza çevirir. Bilinmeyen karakterler atlanır. */
export function constellation(word: string, opts: Opts = {}): ConWord {
  const { gap = 0.3, split = 0.62, jitter = 0.022, speed = 300, stagger = 130 } = opts;
  const rnd = seeded(word + split);
  const stars: ConStar[] = [];
  const lines: ConLine[] = [];
  let x0 = 0;
  let end = 0;
  let letter = 0;
  for (const ch of word) {
    const g = G[ch];
    if (!g) continue;
    let at = letter * stagger;
    // aynı noktadan geçen darbeler aynı yıldızı paylaşır
    const seen = new Map<string, ConStar>();
    const star = (p: P, r: number, when: number): ConStar => {
      const key = `${p[0]},${p[1]}`;
      const had = seen.get(key);
      if (had) {
        had.r = Math.max(had.r, r);
        return had;
      }
      const s: ConStar = {
        x: (x0 + p[0] + (rnd() - 0.5) * 2 * jitter) * 100,
        y: (p[1] + (rnd() - 0.5) * 2 * jitter) * 100,
        r,
        at: when,
      };
      seen.set(key, s);
      stars.push(s);
      return s;
    };
    for (const stroke of g.strokes) {
      // uzun çizgileri böl
      const pts: { p: P; corner: boolean }[] = [];
      stroke.forEach((p, i) => {
        if (i > 0) {
          const q = stroke[i - 1];
          const len = Math.hypot(p[0] - q[0], p[1] - q[1]);
          const parts = Math.max(1, Math.round(len / split));
          for (let k = 1; k < parts; k++) {
            const u = k / parts + (rnd() - 0.5) * 0.12;
            // ara yıldız çizginin biraz dışına düşer: çizgi hafifçe kırılır
            const nx = -(p[1] - q[1]) / len;
            const ny = (p[0] - q[0]) / len;
            const off = (rnd() - 0.5) * 0.05;
            pts.push({ p: [q[0] + (p[0] - q[0]) * u + nx * off, q[1] + (p[1] - q[1]) * u + ny * off], corner: false });
          }
        }
        pts.push({ p, corner: true });
      });
      let prev: ConStar | null = null;
      pts.forEach(({ p, corner }, i) => {
        const tip = i === 0 || i === pts.length - 1;
        const r = tip ? 1.25 + rnd() * 0.35 : corner ? 0.95 + rnd() * 0.3 : 0.7 + rnd() * 0.2;
        if (!prev) {
          prev = star(p, r, at);
          return;
        }
        // çizginin varacağı yer önce hesaplanır, yıldız çizgi varınca parlar
        const tmp: ConStar = seen.get(`${p[0]},${p[1]}`) ?? star(p, r, -1);
        const len = Math.hypot(tmp.x - prev.x, tmp.y - prev.y) / 100;
        const dur = Math.max(110, len * speed);
        lines.push({ x1: prev.x, y1: prev.y, x2: tmp.x, y2: tmp.y, at, dur });
        at += dur * 0.82;
        if (tmp.at < 0) tmp.at = at;
        tmp.r = Math.max(tmp.r, r);
        prev = tmp;
      });
      end = Math.max(end, at);
      at += 60;
    }
    x0 += g.w + gap;
    letter++;
  }
  return { w: Math.max(0, x0 - gap) * 100, stars, lines, end };
}

/** Başlığı kelimelere ayırır ve her kelimeyi büyük harfle (Türkçe kurallarıyla: i → İ, ı → I) takımyıldıza çevirir. */
export function constellationWords(text: string, lang: 'tr' | 'en', opts: Opts = {}): ConWord[] {
  let delay = 0;
  return text
    .toLocaleUpperCase(lang)
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => {
      const c = constellation(w, opts);
      c.stars.forEach((s) => (s.at += delay));
      c.lines.forEach((l) => (l.at += delay));
      c.end += delay;
      delay = c.end * 0.55;
      return c;
    });
}
