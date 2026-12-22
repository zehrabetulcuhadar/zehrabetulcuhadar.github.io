/**
 * İpucu balonu: tarayıcının kendi (gecikmeli, stilsiz) `title` balonu yerine sitenin diliyle çizilen küçük bir etiket.
 * - `data-tip="..."` taşıyan her öğede çalışır; sayfada kalmış `title` nitelikleri de ilk dokunuşta buna çevrilir
 *   (erişilebilir ad kaybolmasın diye, adı olmayan öğeye `aria-label` olarak da yazılır).
 * - Fareyle üzerine gelince kısa bir beklemeden sonra, klavyeyle odaklanınca hemen görünür.
 * - Dokunmatik ekranda görünmez (orada düğmelerin kendi yazısı ya da simgesi yeter).
 * Tek bir balon öğesi vardır; sayfaya ilk gerektiğinde eklenir. Stil: src/styles/tooltip.css
 */
const SHOW_AFTER = 320;
const GAP = 10;

let tip: HTMLElement | null = null;
let owner: Element | null = null;
let timer = 0;

/** Öğenin (ya da en yakın atasının) ipucu metni; `title` varsa `data-tip`e taşınır. */
function tipHost(target: EventTarget | null): HTMLElement | null {
  const el = (target as Element | null)?.closest?.<HTMLElement>('[data-tip], [title]');
  if (!el || el.closest('svg title, iframe')) return null;
  const title = el.getAttribute('title');
  if (title) {
    el.dataset.tip = title;
    el.removeAttribute('title');
    if (!el.getAttribute('aria-label') && !el.textContent?.trim()) el.setAttribute('aria-label', title);
  }
  return el.dataset.tip ? el : null;
}

function place(el: HTMLElement) {
  if (!tip) return;
  const r = el.getBoundingClientRect();
  const t = tip.getBoundingClientRect();
  // yer varsa üstte, yoksa altta; yatayda öğenin ortasında, ekran kenarına taşmadan
  const above = r.top - t.height - GAP >= 6;
  const x = Math.max(8, Math.min(innerWidth - t.width - 8, r.left + r.width / 2 - t.width / 2));
  const y = above ? r.top - t.height - GAP : Math.min(innerHeight - t.height - 6, r.bottom + GAP);
  tip.style.translate = `${Math.round(x)}px ${Math.round(y)}px`;
  tip.dataset.side = above ? 'top' : 'bottom';
  // küçük işaret öğenin ortasını göstersin
  tip.style.setProperty('--tip-x', `${Math.round(r.left + r.width / 2 - x)}px`);
}

function show(el: HTMLElement) {
  if (!tip) {
    tip = document.createElement('div');
    tip.className = 'ztip';
    tip.setAttribute('role', 'tooltip');
    tip.id = 'site-tip';
    document.body.append(tip);
  }
  owner = el;
  tip.textContent = el.dataset.tip ?? '';
  // yazı başlıkları yazıldığı gibi kalır: iki dil karışıktır, büyük harfte "review" → "REVİEW" olurdu
  tip.classList.toggle('keep', 'tipKeep' in el.dataset);
  // popover içindeki öğelerde balon da en üst katmanda kalsın
  const top = el.closest<HTMLElement>(':popover-open, dialog[open]');
  (top ?? document.body).append(tip);
  tip.classList.remove('on');
  place(el);
  void tip.offsetWidth;
  tip.classList.add('on');
}

function hide() {
  clearTimeout(timer);
  owner = null;
  tip?.classList.remove('on');
}

addEventListener(
  'pointerover',
  (e) => {
    if (e.pointerType === 'touch') return;
    const el = tipHost(e.target);
    if (el === owner) return;
    hide();
    if (!el) return;
    owner = el;
    timer = window.setTimeout(() => owner === el && el.isConnected && show(el), SHOW_AFTER);
  },
  { passive: true },
);
addEventListener(
  'pointerout',
  (e) => {
    if (!owner) return;
    const to = e.relatedTarget as Node | null;
    if (!to || !owner.contains(to)) hide();
  },
  { passive: true },
);
addEventListener('focusin', (e) => {
  const el = tipHost(e.target);
  // yalnızca klavyeyle gelindiyse (fare tıklaması balonu açmasın)
  if (el && el.matches(':focus-visible')) show(el);
});
addEventListener('focusout', hide);
addEventListener('pointerdown', hide, { passive: true });
addEventListener('scroll', hide, { passive: true, capture: true });
addEventListener('keydown', (e) => e.key === 'Escape' && hide());
