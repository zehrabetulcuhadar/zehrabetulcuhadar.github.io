/**
 * İmlecin çevresindeki mercek: arkadaki görüntüyü hafifçe büyüten ve kenarlara doğru dağıtan küçük bir halka.
 * Görünüşü ve imlecin kendisi: styles/cursor.css
 *
 * Nasıl çalışır: halka `backdrop-filter` ile arkasındaki pikselleri bir SVG yer değiştirme filtresinden geçirir.
 * Filtrenin haritası (her pikselin ne kadar kayacağı) burada bir kez, küçük bir tuvalde üretilir.
 * `backdrop-filter: url()` şimdilik yalnızca Chromium tabanlı tarayıcılarda (Chrome, Edge, Opera, Brave) çalışır;
 * diğerlerinde mercek hiç oluşturulmaz, imleç ve sayfa aynı kalır. Ana sayfada ayrıca gökteki yıldızlar imleçten
 * dışarı doğru açılır (scripts/home/main.ts → sky-core.ts); o her tarayıcıda çalışır.
 */

const SIZE = 132;
/** en büyük kayma (piksel) */
const SCALE = 14;
/** büyütmenin gücü: 0.16 ≈ ortada yüzde 20 büyütme; daha fazlası yazıyı bozuyor */
const POWER = 0.16;
const CLICKABLE = 'a[href], button, summary, label[for], select, [role="button"], [role="radio"], [role="tab"]';
const TYPING = 'input, textarea, [contenteditable="true"]';

/** Yer değiştirme haritası: kırmızı kanal yatay, yeşil kanal dikey kayma (128 = kayma yok). */
function lensMap(): string {
  const c = document.createElement('canvas');
  c.width = c.height = SIZE;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(SIZE, SIZE);
  const half = SIZE / 2;
  for (let y = 0; y < SIZE; y++)
    for (let x = 0; x < SIZE; x++) {
      const nx = (x + 0.5 - half) / half;
      const ny = (y + 0.5 - half) / half;
      const r2 = Math.min(1, nx * nx + ny * ny);
      // ortada en güçlü, kenarda sıfır: halkanın sınırında görüntü kopmaz
      const fall = (1 - r2) * (1 - r2);
      const dx = -POWER * nx * half * fall;
      const dy = -POWER * ny * half * fall;
      const i = (y * SIZE + x) * 4;
      img.data[i] = 128 + (dx / SCALE) * 255;
      img.data[i + 1] = 128 + (dy / SCALE) * 255;
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL('image/png');
}

function start() {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  // yalnızca Chromium: diğer tarayıcılar backdrop-filter içinde SVG filtresi çizmez
  if (!/\bChrom(e|ium)\//.test(navigator.userAgent) || !CSS.supports('backdrop-filter', 'blur(1px)')) return;

  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.position = 'absolute';
  svg.innerHTML =
    `<filter id="cursor-lens-map" x="0" y="0" width="${SIZE}" height="${SIZE}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">` +
    `<feImage href="${lensMap()}" x="0" y="0" width="${SIZE}" height="${SIZE}" result="map"/>` +
    `<feDisplacementMap in="SourceGraphic" in2="map" scale="${SCALE}" xChannelSelector="R" yChannelSelector="G"/>` +
    `</filter>`;
  const lens = document.createElement('div');
  lens.className = 'cursor-lens';
  lens.setAttribute('aria-hidden', 'true');
  lens.style.setProperty('--lens', `${SIZE}px`);
  document.body.append(svg, lens);

  const hide = () => lens.classList.remove('show');
  addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return hide();
      lens.style.translate = `${e.clientX}px ${e.clientY}px`;
      const t = e.target instanceof Element ? e.target : null;
      // yazı yazılan alanlarda mercek kapanır: yazdığın metin bükülmesin
      lens.classList.toggle('show', !t?.closest(TYPING));
      lens.classList.toggle('on', !!t?.closest(CLICKABLE));
    },
    { passive: true },
  );
  document.documentElement.addEventListener('pointerleave', hide);
  addEventListener('pointerdown', (e) => e.pointerType !== 'mouse' && hide(), { passive: true });
  addEventListener('blur', hide);
}

start();
