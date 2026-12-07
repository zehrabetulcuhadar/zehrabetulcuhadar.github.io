/**
 * Tutulma sayfanın kendisinde yaşanır: ayrı bir ekran açılmaz.
 *
 * Güneş tutulması: gündüz göğündeki güneşin önüne ay girer, sayfa adım adım kararır. Tam tutulmada sayfa
 * birkaç saniyeliğine geceye döner (yıldızlar çıkar, yazılar yeniden yıldız olur, Zehra teleskobun başına geçer),
 * güneşin yerinde taç kalır; sonra gün geri gelir.
 * Ay tutulması: gece göğünde dolunay belirir, Dünya'nın gölgesi üstünden geçer; tam tutulmada ay bakıra döner
 * ve sayfanın vurgu rengi de onunla birlikte bakıra çalar.
 *
 * İki kullanım:
 *  - showLive: gerçek bir tutulma sürüyorsa o anki hâli gösterir (dakikada bir güncellenir; SkySettings çağırır).
 *  - playEclipse: beklemeden izlemek için aynı olayı yarım dakikada baştan sona oynatır. Altta, olanları
 *    anlatan küçük bir satır belirir; sayfa bu sırada olağan biçimde gezilebilir.
 * Çizim CSS'tedir (components/home/SkyBackdrop.astro, styles/home.css); burada yalnızca <html> üzerindeki
 * değerler değişir: data-eclipse, data-eclipse-kind, data-ecl-total, data-ecl-bead ve --ecl.
 * Gökyüzünün saatini geçici olarak değiştirmek için main.ts'e haber verilir (sky:borrow); seçim kalıcı olmaz.
 */
import type { Eclipse } from '../../data/eclipses';
import { applyEclipse } from './env';

type Body = Eclipse['body'];
type Sky = 'night' | 'dusk' | 'day';
export interface EclipseCopy {
  title: string;
  stages: string[];
  close: string;
}

// (bu dosya derleme sırasında da okunur: `document`e yalnızca işlevlerin içinde dokunulur)
const html = () => document.documentElement;
/**
 * Gökyüzünün saatini ödünç alır; `null` kullanıcının kendi seçimine döner. `total` verilirse tam tutulma işareti
 * de aynı anda değişir (ikisi tek geçişte olur: arada yarım bir kare görünmez).
 */
const borrow = (sky: Sky | null, total?: boolean) =>
  dispatchEvent(new CustomEvent('sky:borrow', { detail: { sky, total } }));
const flag = (name: string, on: boolean) => html().toggleAttribute(name, on);

let playing = false;
export const isPlaying = () => playing;

/** Gerçek tutulma: tam tutulmanın birkaç dakikasında sayfa geceye döner. */
let liveTotal = false;
export function showLive(e: Eclipse | null, phase = 0) {
  if (playing) return;
  applyEclipse(e, phase);
  const total = !!e && e.kind === 'total' && Math.abs(phase) < 0.035;
  if (total !== liveTotal) {
    if (e?.body === 'solar') borrow(total ? 'night' : null, total);
    else flag('data-ecl-total', total);
  }
  liveTotal = total;
}

/* ---------- canlandırma ---------- */

const DURATION = 34_000;
/** Zaman (0..1) → tutulmanın evresi (-1..1). Ortada tam tutulma bir süre bekler. */
const IN = 0.4;
const TOTAL_FROM = 0.46;
const TOTAL_TO = 0.63;
const OUT = 0.69;
function phaseAt(t: number): number {
  if (t < IN) return -1 + (t / IN) * 0.86;
  if (t < TOTAL_FROM) return -0.14 + ((t - IN) / (TOTAL_FROM - IN)) * 0.14;
  if (t < TOTAL_TO) return 0;
  if (t < OUT) return ((t - TOTAL_TO) / (OUT - TOTAL_TO)) * 0.14;
  return 0.14 + ((t - OUT) / (1 - OUT)) * 0.86;
}
/** Anlatımın altı aşaması: başlangıç, yarı, son ışık, tam tutulma, dönüş, bitiş. */
const stageAt = (t: number) => (t < 0.2 ? 0 : t < IN ? 1 : t < TOTAL_FROM ? 2 : t < TOTAL_TO ? 3 : t < 0.8 ? 4 : 5);

/**
 * Tutulmayı sayfanın gökyüzünde baştan sona oynatır. Bittiğinde (ya da kapatıldığında) her şey eski hâline döner.
 * `after`: bitince çağrılır (süren gerçek bir tutulma varsa yeniden gösterilsin diye).
 */
export function playEclipse(body: Body, copy: EclipseCopy, after?: () => void): void {
  if (playing) return;
  playing = true;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // güneş gündüz, ay gece tutulur
  const base: Sky = body === 'solar' ? 'day' : html().dataset.sky === 'dusk' ? 'dusk' : 'night';
  borrow(base);

  const cap = document.createElement('div');
  cap.className = `ecl-cap ecl-${body}`;
  cap.setAttribute('role', 'status');
  cap.innerHTML = '<i aria-hidden="true"></i><p><small></small><span></span></p><button type="button">×</button>';
  const text = cap.querySelector('span')!;
  const close = cap.querySelector('button')!;
  cap.querySelector('small')!.textContent = copy.title;
  close.setAttribute('aria-label', copy.close);
  close.title = copy.close;
  document.body.append(cap);

  const eclipse: Eclipse = { at: '', body, kind: 'total' };
  let stage = -1;
  let total = false;
  let raf = 0;
  let timer = 0;
  const frame = (t: number) => {
    applyEclipse(eclipse, phaseAt(t));
    const s = stageAt(t);
    if (s !== stage) {
      stage = s;
      text.textContent = copy.stages[s] ?? '';
      // son ışık ve ilk ışık: ayın kenarında tek bir parlak nokta kalır (elmas yüzük)
      const bead = body === 'solar' && (s === 2 || (s === 4 && t < OUT));
      if (bead) html().setAttribute('data-ecl-bead', s === 2 ? 'in' : 'out');
      else html().removeAttribute('data-ecl-bead');
    }
    const now = t >= TOTAL_FROM && t < TOTAL_TO;
    if (now !== total) {
      total = now;
      if (body === 'solar') borrow(total ? 'night' : 'day', total);
      else flag('data-ecl-total', total);
    }
  };
  const end = () => {
    cancelAnimationFrame(raf);
    clearInterval(timer);
    cap.remove();
    flag('data-ecl-total', false);
    flag('data-ecl-bead', false);
    applyEclipse(null);
    borrow(null);
    playing = false;
    after?.();
  };
  close.addEventListener('click', end);

  if (reduced) {
    // hareket azaltılmışsa akış yerine altı durağan kare gösterilir
    const stops = [0.1, 0.3, 0.44, 0.55, 0.72, 0.92];
    let i = 0;
    frame(stops[0]);
    timer = window.setInterval(() => (++i < stops.length ? frame(stops[i]) : end()), 4200);
    return;
  }
  const start = performance.now();
  const step = (now: number) => {
    const t = (now - start) / DURATION;
    if (t >= 1) return end();
    frame(t);
    raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
}
