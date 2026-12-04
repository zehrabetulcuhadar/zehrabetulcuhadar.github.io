/*
  Dil düğmesi: tema düğmesiyle aynı kil çerçeveli küçük bir pencere (SVG, şehir başına 150×88).
  Pencerede o anki dilin şehri görünür: Türkçe = İstanbul (Galata Kulesi, cami, Boğaz),
  İngilizce = Londra (Big Ben, London Eye, Thames). Tıklayınca kâğıt uçak geçer, manzara kayar
  ve diğer şehir gelir. Gece temasında gökyüzü kararır, pencereler yanar, yıldızlar çıkar.
*/
type Lang = 'tr' | 'en';
let uid = 0;

const W = 150;
const H = 88;

/** Boğaz / Thames: alt şeritte su ve küçük dalgalar. */
const water = (x: number) => `
  <rect x="${x}" y="68" width="${W}" height="20" fill="#9ccfe8"/>
  <rect x="${x}" y="68" width="${W}" height="20" class="lg-n" fill="#2d2c63"/>
  <path d="M${x + 10},76 q4,-2.4 8,0 t8,0 M${x + 58},81 q4,-2.4 8,0 t8,0 M${x + 104},75 q4,-2.4 8,0 t8,0" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".75"/>`;

/** Yanan pencere: gündüz görünmez, gece sarı yanar. */
const lit = (x: number, y: number, w = 2.4, h = 3.2) =>
  `<rect class="lg-n" x="${x}" y="${y}" width="${w}" height="${h}" rx=".6" fill="#ffd86b"/>`;

function istanbul(x: number) {
  return `<g>
    <!-- uzakta tepeler -->
    <path d="M${x},66 Q${x + 30},52 ${x + 62},60 T${x + 150},56 V68 H${x} Z" fill="#cfe3c4"/>
    <path d="M${x},66 Q${x + 30},52 ${x + 62},60 T${x + 150},56 V68 H${x} Z" class="lg-n" fill="#3b3466"/>
    <!-- Galata Kulesi -->
    <g transform="translate(${x + 34},0)">
      <rect x="-8" y="30" width="16" height="38" rx="2" fill="#f1d2b6"/>
      <rect x="-8" y="30" width="5" height="38" fill="#e3bb9a"/>
      <rect x="-10" y="27" width="20" height="4" rx="1.5" fill="#d9a888"/>
      <path d="M-10,27 L0,9 L10,27 Z" fill="#6f8fb8"/>
      <path d="M-10,27 L0,9 L-3,27 Z" fill="#5a789f"/>
      <circle cx="0" cy="8" r="1.4" fill="#e3a93b"/>
      <rect x="-1.4" y="36" width="2.8" height="4.2" rx="1.4" fill="#b98a6e"/>
      <rect x="-1.4" y="46" width="2.8" height="4.2" rx="1.4" fill="#b98a6e"/>
      <rect x="-1.4" y="56" width="2.8" height="4.2" rx="1.4" fill="#b98a6e"/>
      ${lit(-1.4, 36, 2.8, 4.2)}${lit(-1.4, 56, 2.8, 4.2)}
    </g>
    <!-- cami: büyük kubbe, iki yarım kubbe, iki minare -->
    <g transform="translate(${x + 100},0)">
      <rect x="-31" y="26" width="3.4" height="42" fill="#f4e3d3"/>
      <path d="M-31,26 L-29.3,15 L-27.6,26 Z" fill="#6f8fb8"/>
      <rect x="-32" y="38" width="5.4" height="1.6" rx=".8" fill="#e0c6b0"/>
      <rect x="27.6" y="26" width="3.4" height="42" fill="#f4e3d3"/>
      <path d="M27.6,26 L29.3,15 L31,26 Z" fill="#6f8fb8"/>
      <rect x="26.6" y="38" width="5.4" height="1.6" rx=".8" fill="#e0c6b0"/>
      <rect x="-24" y="52" width="48" height="16" rx="1.5" fill="#f4e3d3"/>
      <path d="M-22,52 a8,7 0 0 1 16,0 Z" fill="#a9bcd6"/>
      <path d="M6,52 a8,7 0 0 1 16,0 Z" fill="#a9bcd6"/>
      <path d="M-14,52 a14,14 0 0 1 28,0 Z" fill="#b7c8df"/>
      <path d="M-14,52 a14,14 0 0 1 9,-13 a16,16 0 0 0 -3,13 Z" fill="#93a8c6"/>
      <rect x="-.6" y="34" width="1.2" height="5" fill="#e3a93b"/>
      <rect x="-15" y="57" width="2.6" height="5" rx="1.3" fill="#c9ab92"/>
      <rect x="-7" y="57" width="2.6" height="5" rx="1.3" fill="#c9ab92"/>
      <rect x="4.4" y="57" width="2.6" height="5" rx="1.3" fill="#c9ab92"/>
      <rect x="12.4" y="57" width="2.6" height="5" rx="1.3" fill="#c9ab92"/>
      ${lit(-15, 57, 2.6, 5)}${lit(4.4, 57, 2.6, 5)}${lit(12.4, 57, 2.6, 5)}
    </g>
    <!-- martı -->
    <path class="lg-d" d="M${x + 62},22 q3,-3 6,0 q3,-3 6,0" fill="none" stroke="#6b5a74" stroke-width="1.2" stroke-linecap="round"/>
    ${water(x)}
  </g>`;
}

function london(x: number) {
  const spokes = Array.from({ length: 8 }, (_, i) => {
    const a = (i * Math.PI) / 4;
    const cx = Math.cos(a) * 19,
      cy = Math.sin(a) * 19;
    return `<line x1="0" y1="0" x2="${cx.toFixed(1)}" y2="${cy.toFixed(1)}"/><circle cx="${(cx * 1.08).toFixed(1)}" cy="${(cy * 1.08).toFixed(1)}" r="1.9" fill="#f7b6d2" stroke="none"/>`;
  }).join('');
  return `<g>
    <path d="M${x},64 Q${x + 40},56 ${x + 80},61 T${x + 150},58 V68 H${x} Z" fill="#cfe3c4"/>
    <path d="M${x},64 Q${x + 40},56 ${x + 80},61 T${x + 150},58 V68 H${x} Z" class="lg-n" fill="#3b3466"/>
    <!-- London Eye -->
    <g transform="translate(${x + 104},40)" stroke="#8e9fbd" stroke-width="1.1" fill="none">
      <circle r="19"/>${spokes}
      <circle r="2.2" fill="#8e9fbd"/>
      <path d="M0,0 L-9,28 M0,0 L9,28" stroke="#7c8cab" stroke-width="2"/>
    </g>
    <!-- Big Ben -->
    <g transform="translate(${x + 40},0)">
      <rect x="-7" y="26" width="14" height="42" rx="1.5" fill="#efd3a8"/>
      <rect x="-7" y="26" width="4.4" height="42" fill="#ddb987"/>
      <rect x="-9" y="22" width="18" height="15" rx="2" fill="#e6c08e"/>
      <circle cx="0" cy="29.5" r="5.2" fill="#fff8ec" stroke="#b98f5f" stroke-width="1"/>
      <path d="M0,29.5 V26.4 M0,29.5 H2.6" stroke="#5b4636" stroke-width=".9" stroke-linecap="round"/>
      <path d="M-9,22 L0,6 L9,22 Z" fill="#6f8fb8"/>
      <path d="M-9,22 L0,6 L-3,22 Z" fill="#5a789f"/>
      <circle cx="0" cy="5" r="1.3" fill="#e3a93b"/>
      <rect x="-1.4" y="42" width="2.8" height="4" rx="1.2" fill="#b9935f"/>
      <rect x="-1.4" y="52" width="2.8" height="4" rx="1.2" fill="#b9935f"/>
      ${lit(-1.4, 42, 2.8, 4)}${lit(-1.4, 52, 2.8, 4)}
      <!-- parlamento binası -->
      <rect x="7" y="50" width="34" height="18" fill="#f2dbb6"/>
      <path d="M7,50 l3,-4 l3,4 l3,-4 l3,4 l3,-4 l3,4 l3,-4 l3,4 l3,-4 l3,4 l2,-3 v3 Z" fill="#e6c08e"/>
      <rect x="11" y="55" width="2.4" height="4.4" rx="1.2" fill="#c7a476"/>
      <rect x="19" y="55" width="2.4" height="4.4" rx="1.2" fill="#c7a476"/>
      <rect x="27" y="55" width="2.4" height="4.4" rx="1.2" fill="#c7a476"/>
      <rect x="35" y="55" width="2.4" height="4.4" rx="1.2" fill="#c7a476"/>
      ${lit(19, 55, 2.4, 4.4)}${lit(35, 55, 2.4, 4.4)}
    </g>
    ${water(x)}
  </g>`;
}

const city = (l: Lang, x: number) => (l === 'tr' ? istanbul(x) : london(x));

export function langScene(host: HTMLElement, cur: Lang) {
  const id = ++uid;
  const other: Lang = cur === 'tr' ? 'en' : 'tr';
  host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">
    <defs>
      <clipPath id="lc${id}"><rect width="${W}" height="${H}"/></clipPath>
      <linearGradient id="ld${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9dcf5"/><stop offset="1" stop-color="#fde6d2"/></linearGradient>
      <linearGradient id="ln${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#17133a"/><stop offset="1" stop-color="#4a2f6b"/></linearGradient>
    </defs>
    <g clip-path="url(#lc${id})">
      <rect width="${W}" height="${H}" fill="url(#ld${id})"/>
      <rect width="${W}" height="${H}" class="lg-n" fill="url(#ln${id})"/>
      <circle class="lg-d" cx="126" cy="18" r="7" fill="#f7c548"/>
      <g class="lg-n">
        <circle cx="126" cy="17" r="6" fill="#efeaff"/><circle cx="128.8" cy="15.4" r="5" fill="#241c4c"/>
        <circle class="lg-tw" cx="16" cy="14" r="1" fill="#fff"/><circle class="lg-tw" cx="70" cy="9" r=".9" fill="#fff"/>
        <circle class="lg-tw" cx="98" cy="24" r="1" fill="#f7c548"/>
      </g>
      <g class="lg-strip">${city(cur, 0)}${city(other, W)}</g>
      <!-- kâğıt uçak: tıklayınca bir uçtan öbürüne geçer -->
      <g class="lg-plane"><path d="M0,0 L14,-5 L5,2 Z" fill="#fff"/><path d="M5,2 L14,-5 L6,5 Z" fill="#dfe6f5"/><path d="M5,2 L6,5 L7.4,2.6 Z" fill="#c4cde3"/></g>
    </g>
  </svg>`;
}
