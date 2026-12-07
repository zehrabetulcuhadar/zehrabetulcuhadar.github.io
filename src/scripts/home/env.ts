/**
 * Gökyüzünün "ortamı": mevsim ve tutulmalar. Burada çizim yoktur; yalnızca karar verilir,
 * sonuç <html> etiketine yazılır (data-season, data-eclipse) ve stiller ona göre değişir.
 * Paneli çizen bileşen: components/home/SkySettings.svelte.
 *
 * Kurallar:
 *  - Mevsim Türkiye'nin mevsimidir (Türkiye saatine göre ay). Panelden elle de seçilebilir.
 *  - Mevsim sayfanın tamamına yansır: gökyüzü, havada uçuşanlar, çatıdaki eşyalar ve Zehra'nın kıyafeti.
 *  - Bir tutulma günündeyse gökyüzündeki güneş (ya da ay) da o an olduğu kadar tutulmuş görünür.
 */
import { eclipses, type Eclipse } from '../../data/eclipses';

export type Season = 'winter' | 'spring' | 'summer' | 'autumn';
export type SeasonMode = 'auto' | Season;

export const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter'];

/**
 * Şu an. Denemek için adrese ?zaman=2027-08-02T10:07Z eklenebilir: sayfa o anda açılmış gibi davranır
 * (mevsim ve tutulma). Böylece tutulma gününü beklemeden görülebilir.
 */
export function now(): Date {
  try {
    const q = new URLSearchParams(location.search).get('zaman');
    if (q) {
      const d = new Date(q);
      if (!Number.isNaN(d.getTime())) return d;
    }
  } catch {
    /* adres okunamadıysa gerçek saat */
  }
  return new Date();
}

/** Türkiye'nin mevsimi. Türkiye saati yıl boyunca UTC+3'tür. (Aynı hesap layouts/Home.astro içinde de var.) */
export function seasonOf(d: Date): Season {
  const m = new Date(d.getTime() + 3 * 3600 * 1000).getUTCMonth();
  return m < 2 || m > 10 ? 'winter' : m < 5 ? 'spring' : m < 8 ? 'summer' : 'autumn';
}

/** Seçimi <html> etiketine yazar, hatırlar ve tuvale haber verir (main.ts dinler). */
export function applySeason(season: Season, mode: SeasonMode) {
  document.documentElement.dataset.season = season;
  try {
    if (mode === 'auto') localStorage.removeItem('season');
    else localStorage.setItem('season', mode);
  } catch {
    /* gizli sekme */
  }
  dispatchEvent(new CustomEvent('sky:season', { detail: season }));
}

/**
 * Havada uçuşanlar (kar, yaprak, çiçek, ateş böceği) açık mı? Panelden kapatılabilir; mevsimin geri kalanı
 * (gökyüzü, çatıdaki eşyalar) yerinde durur. Seçim hatırlanır.
 */
export function airOn(): boolean {
  try {
    return localStorage.getItem('air') !== 'off';
  } catch {
    return true;
  }
}
export function applyAir(on: boolean) {
  document.documentElement.dataset.air = on ? 'on' : 'off';
  try {
    if (on) localStorage.removeItem('air');
    else localStorage.setItem('air', 'off');
  } catch {
    /* gizli sekme */
  }
  dispatchEvent(new CustomEvent('sky:season'));
}

/* ---------- tutulmalar ---------- */

/** Tutulmanın gökyüzünde gösterildiği süre: en büyük andan önce ve sonra (saat). */
const SPAN: Record<Eclipse['body'], number> = { solar: 2, lunar: 1.7 };
const HOUR = 3600 * 1000;

/** Şu an süren tutulma ve neresinde olduğumuz: -1 başlıyor, 0 en büyük an, 1 bitiyor. */
export function eclipseNow(d: Date): { eclipse: Eclipse; phase: number } | null {
  for (const e of eclipses) {
    const phase = (d.getTime() - Date.parse(e.at)) / (SPAN[e.body] * HOUR);
    if (Math.abs(phase) <= 1) return { eclipse: e, phase };
  }
  return null;
}

export function nextEclipse(d: Date): Eclipse | null {
  return eclipses.find((e) => Date.parse(e.at) + SPAN[e.body] * HOUR > d.getTime()) ?? null;
}

/** Süren tutulmayı gökyüzüne yazar: ayın (ya da gölgenin) yeri --ecl değişkeninden okunur. */
export function applyEclipse(e: Eclipse | null, phase = 0) {
  const el = document.documentElement;
  if (!e) {
    delete el.dataset.eclipse;
    delete el.dataset.eclipseKind;
    el.style.removeProperty('--ecl');
    return;
  }
  el.dataset.eclipse = e.body;
  el.dataset.eclipseKind = e.kind;
  el.style.setProperty('--ecl', phase.toFixed(3));
}
