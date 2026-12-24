/**
 * Ana sayfanın tarayıcıda çalışan ana betiği. Kütüphane yok; yaptığı işler:
 *  1. Gökyüzü: tuvali Web Worker'a devreder (bkz. sky.worker.ts, sky-core.ts).
 *     Mevsim ve tutulma kararları env.ts dosyasındadır; panelini Svelte çizer (SkySettings.svelte).
 *  2. Takımyıldızlar: başlık ekrana girince çizilmeye başlar (şekil hazır SVG, çizim CSS).
 *  3. Gökyüzünün saati (gece, gün batımı, gündüz): View Transitions ile dairesel geçiş.
 *  4. Menüde bulunduğun bölüm, yukarı dön düğmesi, yazı yıldızları, gözlemevi, teleskoptan galaksiye geçiş.
 *  5. İletişim formu: bkz. form.ts.
 */
import { initForms } from './form';
import type { Air, SkyMsg, SkyTheme } from './sky-core';

const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const dprOf = () => Math.min(2, window.devicePixelRatio || 1);
const vw = () => root.clientWidth;
const vh = () => window.innerHeight;
/** Sayfanın neresindeyiz: 0 en üst, 1 çatı. */
const progress = () => {
  const max = root.scrollHeight - vh();
  return max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
};
/** Mevsimin havada uçuşanı (bkz. sky-core.ts → Air). */
const AIR: Record<string, Air> = { winter: 'snow', spring: 'petals', summer: 'summer', autumn: 'leaves' };
// panelden kapatılabilir (bkz. env.ts → applyAir); seçim sayfa açılırken de okunur
try {
  if (localStorage.getItem('air') === 'off') root.dataset.air = 'off';
} catch {
  /* gizli sekme */
}
const airNow = (): Air => (root.dataset.air === 'off' ? 'none' : (AIR[root.dataset.season ?? ''] ?? 'none'));

/* ---------- 1. gökyüzü ---------- */

let send: (m: SkyMsg, transfer?: Transferable[]) => void = () => {};
const skyCanvas = document.getElementById('sky') as HTMLCanvasElement | null;
let offscreen = !!skyCanvas && 'transferControlToOffscreen' in skyCanvas && typeof Worker !== 'undefined';

/** Açılıştaki yazıların (ve data-quiet taşıyanların) kutusu: gökyüzü çizimi orada sakinleşir (takımyıldız çizgileri yazının üstünden geçmez). */
function sendQuiet() {
  const boxes = [...document.querySelectorAll('.zbc, .hero h1, .hero-role, [data-quiet]')].map((el) => {
    // yazının kendisi ölçülür (kutusu satır boyunca uzanır)
    const range = document.createRange();
    range.selectNodeContents(el);
    const r = range.getBoundingClientRect();
    return [r.left, r.top + window.scrollY, r.right, r.bottom + window.scrollY] as [number, number, number, number];
  });
  send({ type: 'quiet', boxes });
}

async function startSky() {
  if (!skyCanvas) return;
  if (offscreen) {
    try {
      const worker = new Worker(new URL('./sky.worker.ts', import.meta.url), { type: 'module' });
      send = (m, transfer) => worker.postMessage(m, transfer ?? []);
    } catch {
      // worker başlatılamadıysa (ör. kısıtlı bir ortam) yedek yola düşülür
      offscreen = false;
    }
  }
  if (!offscreen) {
    // yedek yol: aynı çizim kodu sayfanın kendi iş parçacığında çalışır
    const { Sky } = await import('./sky-core');
    const sky = new Sky((w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }));
    send = (m) => sky.handle(m);
  }
  const canvas = offscreen ? skyCanvas.transferControlToOffscreen() : skyCanvas;
  send(
    {
      type: 'init',
      canvas,
      w: vw(),
      h: vh(),
      dpr: dprOf(),
      theme: currentTheme(),
      air: airNow(),
      lang: root.lang === 'en' ? 'en' : 'tr',
      reduced: reduced.matches,
    },
    offscreen ? [canvas as OffscreenCanvas] : [],
  );
  send({ type: 'scroll', y: window.scrollY, p: progress() });
  sendQuiet();
  // mevsim değişince (gökyüzü ayarları paneli, bkz. env.ts) tuvale haber verilir
  addEventListener('sky:season', () => send({ type: 'air', air: airNow() }));
  document.addEventListener('visibilitychange', () => send({ type: 'pause', on: document.hidden }));
}

/* ---------- kaydırma: tek dinleyici, kare başına bir kez ---------- */

// gezinme takımyıldızı: bulunduğun bölümün yıldızı parlar, geçtiklerinin çizgisi çekili kalır
const navs = [...document.querySelectorAll<HTMLElement>('.nav-links')].map((n) => [
  ...n.querySelectorAll<HTMLAnchorElement>('a[href^="#"]'),
]);
const sections = [...document.querySelectorAll<HTMLElement>('main > section[id]')];
let marked: string | null | undefined;
function markNav(id: string | null) {
  if (id === marked) return;
  marked = id;
  navs.forEach((links) => {
    const at = links.findIndex((a) => a.getAttribute('href') === `#${id}`);
    links.forEach((a, i) => {
      a.toggleAttribute('data-done', i < at);
      if (i === at) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  });
}
/**
 * Bulunduğun bölüm: üst kenarı ekranın üst üçte birindeki çizgiyi geçmiş son bölüm.
 * (Bölümler arasında boşluk olsa da, hızlı kaydırılsa da tek bir doğru cevap vardır.)
 */
function currentSection(): string | null {
  const line = vh() * 0.34;
  let id: string | null = null;
  for (const s of sections) {
    if (s.getBoundingClientRect().top <= line) id = s.id;
    else break;
  }
  // sayfanın en altında son bölüm, kısa olsa bile, işaretlenir
  if (window.scrollY + vh() >= root.scrollHeight - 2 && sections.length) id = sections[sections.length - 1].id;
  return id === 'top' ? null : id;
}

const toTop = document.querySelector<HTMLElement>('.totop');
// kaydırmaya bağlı CSS animasyonu olmayan tarayıcılarda gökyüzü geçişini betik yapar
const cssScroll = CSS.supports('animation-timeline: scroll()');
let queued = false;
function onScroll() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    const p = progress();
    send({ type: 'scroll', y: window.scrollY, p });
    if (!cssScroll) root.style.setProperty('--sky-p', p.toFixed(3));
    toTop?.classList.toggle('on', window.scrollY > vh() * 0.7);
    markNav(currentSection());
    // açılıştan uzaklaşınca açık kalan yazı kartı kapanır
    if (openStar && window.scrollY > vh() * 0.5) closeStar();
  });
}
addEventListener('scroll', onScroll, { passive: true });

let lastW = vw();
let lastH = vh();
let resizeTimer = 0;
addEventListener('resize', () => {
  clearTimeout(resizeTimer);
  resizeTimer = window.setTimeout(() => {
    onScroll();
    sendQuiet();
    // telefonda adres çubuğu açılıp kapanınca yalnızca yükseklik biraz değişir: tuvali yeniden kurmaya gerek yok
    const w = vw();
    const h = vh();
    if (w === lastW && Math.abs(h - lastH) < 120) return;
    lastW = w;
    lastH = h;
    send({ type: 'resize', w, h, dpr: dprOf() });
  }, 160);
});

// mercek: imlecin yeri gökyüzüne bildirilir, yakınındaki yıldızlar dışarı açılır (yalnızca fare; kare başına en çok bir kez)
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  let px = -1;
  let py = -1;
  let pointerQueued = false;
  const sendPointer = (x: number, y: number) => {
    px = x;
    py = y;
    if (pointerQueued) return;
    pointerQueued = true;
    requestAnimationFrame(() => {
      pointerQueued = false;
      send({ type: 'pointer', x: px, y: py });
    });
  };
  addEventListener(
    'pointermove',
    (e) => (e.pointerType === 'mouse' ? sendPointer(e.clientX, e.clientY) : sendPointer(-1, -1)),
    { passive: true },
  );
  document.documentElement.addEventListener('pointerleave', () => sendPointer(-1, -1));
}

/* ---------- 2. takımyıldızlar ---------- */

// ekrana giren takımyıldız çizilir; tamamen çıkınca sıfırlanır ki geri gelince yeniden çizilsin
const cons = [...document.querySelectorAll<HTMLElement>('[data-con]')];
if ('IntersectionObserver' in window) {
  const draw = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && e.target.classList.add('in')), {
    rootMargin: '0px 0px -12% 0px',
    threshold: 0.35,
  });
  const reset = new IntersectionObserver((es) =>
    es.forEach((e) => !e.isIntersecting && e.target.classList.remove('in')),
  );
  cons.forEach((c) => {
    draw.observe(c);
    reset.observe(c);
  });
} else cons.forEach((c) => c.classList.add('in'));

/* ---------- 3. gökyüzünün saati ---------- */

const THEMES: SkyTheme[] = ['night', 'dusk', 'day'];
function currentTheme(): SkyTheme {
  const t = root.dataset.sky as SkyTheme;
  return THEMES.includes(t) ? t : 'night';
}

/** Gökyüzünü gösterir (kalıcı değildir). */
function showTheme(t: SkyTheme) {
  root.dataset.sky = t;
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = t === 'day' ? '#9fc5e8' : t === 'dusk' ? '#16264a' : '#000000';
  send({ type: 'theme', theme: t });
}

/** Kullanıcının seçimi: gösterilir ve hatırlanır. */
let chosen = currentTheme();
function applyTheme(t: SkyTheme) {
  chosen = t;
  showTheme(t);
  try {
    localStorage.setItem('sky', t);
    // galaksinin iki teması var: gün batımı orada gece sayılır
    localStorage.setItem('theme', t === 'day' ? 'day' : 'night');
  } catch {
    /* gizli sekme */
  }
  document.querySelectorAll<HTMLElement>('[data-sky-set]').forEach((b) => {
    b.setAttribute('aria-checked', String(b.dataset.skySet === t));
  });
}

/*
  Tutulma (bkz. eclipse.ts) gökyüzünün saatini geçici olarak ödünç alır: güneş tutulması gündüz yaşanır,
  tam tutulmada sayfa birkaç saniyeliğine geceye döner. Seçim değişmez; bitince kullanıcının seçtiği saate dönülür.
*/
addEventListener('sky:borrow', (e) => {
  const { sky, total } = (e as CustomEvent<{ sky: SkyTheme | null; total?: boolean }>).detail;
  const t = sky ?? chosen;
  const apply = () => {
    if (total !== undefined) root.toggleAttribute('data-ecl-total', total);
    if (t !== currentTheme()) showTheme(t);
  };
  if (t === currentTheme() || !document.startViewTransition || reduced.matches) return apply();
  root.classList.add('vt-ecl');
  document
    .startViewTransition(apply)
    .finished.catch(() => {})
    .finally(() => root.classList.remove('vt-ecl'));
});

document.querySelectorAll<HTMLElement>('[data-sky-set]').forEach((b) => {
  b.setAttribute('aria-checked', String(b.dataset.skySet === currentTheme()));
  b.addEventListener('click', () => {
    const t = b.dataset.skySet as SkyTheme;
    if (t === currentTheme()) return;
    const r = b.getBoundingClientRect();
    root.style.setProperty('--vt-x', `${r.left + r.width / 2}px`);
    root.style.setProperty('--vt-y', `${r.top + r.height / 2}px`);
    if (!document.startViewTransition || reduced.matches) return applyTheme(t);
    root.classList.add('vt-sky');
    document
      .startViewTransition(() => applyTheme(t))
      .finished.catch(() => {})
      .finally(() => root.classList.remove('vt-sky'));
  });
});

/* ---------- 4. küçük şeyler ---------- */

// telefon menüsü: bir bağlantıya dokununca kapanır (menünün kendisi Popover API ile, betiksiz açılır)
document
  .querySelectorAll<HTMLElement>('#menu a')
  .forEach((a) =>
    a.addEventListener('click', () =>
      (a.closest('[popover]') as HTMLElement & { hidePopover?: () => void })?.hidePopover?.(),
    ),
  );

// yazı bağlantıları: başlık, yazı sayfasındaki başlığa dönüşerek geçer (sayfalar arası View Transition)
document.querySelectorAll<HTMLAnchorElement>('a[data-post]').forEach((a) => {
  const mark = () => {
    document.querySelectorAll<HTMLElement>('[data-post-title]').forEach((el) => (el.style.viewTransitionName = ''));
    const el = a.querySelector<HTMLElement>('[data-post-title]');
    if (el) el.style.viewTransitionName = 'post-title';
  };
  a.addEventListener('pointerdown', mark);
  a.addEventListener('focus', mark);
});

/*
  Yazı yıldızları (açılıştaki ZBÇ): fareyle üzerine gelince kart açılır, tıklayınca yazıya gidilir.
  Dokunmatik ekranda üzerine gelmek yoktur: ilk dokunuş kartı açar (nereye gidileceği görülür),
  ikinci dokunuş (yıldıza ya da karta) yazıyı açar. Başka bir yere dokununca kart kapanır.
*/
let openStar: HTMLAnchorElement | null = null;
function closeStar() {
  openStar?.classList.remove('open');
  openStar = null;
}
const touchOnly = matchMedia('(hover: none)');
document.querySelectorAll<HTMLAnchorElement>('a[data-star]').forEach((a) =>
  a.addEventListener('click', (e) => {
    if (!touchOnly.matches || openStar === a) return;
    e.preventDefault();
    closeStar();
    openStar = a;
    a.classList.add('open');
  }),
);
document.addEventListener('click', (e) => {
  if (openStar && !(e.target as Element).closest?.('a[data-star]')) closeStar();
});
document.addEventListener('keydown', (e) => e.key === 'Escape' && closeStar());

/*
  Bilgi ağı (components/home/Growth.astro): bir konunun üzerine gelince o konu ve bağlı olduğu konular öne çıkar,
  gerisi geri çekilir. Bir basamağın yıldızına ya da alttaki açıklamasına gelince o basamağın bütün konuları öne çıkar.
*/
document.querySelectorAll<HTMLElement>('[data-graph]').forEach((graph) => {
  const nodes = [...graph.querySelectorAll<HTMLElement>('[data-n]')];
  const edges = [...graph.querySelectorAll<SVGElement>('.e')];
  const steps = [...graph.querySelectorAll<HTMLElement>('[data-step]')];
  const mark = (ids: Set<string>, edgeOn: (a: string, b: string) => boolean, hub: number) => {
    // ilk dokunuşta açılış gecikmeleri kapanır (bkz. Growth.astro → .done)
    graph.classList.add('dim', 'done');
    nodes.forEach((n) => n.classList.toggle('hl', ids.has(n.dataset.n ?? '')));
    edges.forEach((e) => e.classList.toggle('hl', edgeOn(e.dataset.a ?? '', e.dataset.b ?? '')));
    steps.forEach((s) => s.classList.toggle('hl', Number(s.dataset.step) === hub));
  };
  const clear = () => {
    graph.classList.remove('dim');
    graph.querySelectorAll('.hl').forEach((el) => el.classList.remove('hl'));
  };
  const focusNode = (id: string, hub: number) => {
    const ids = new Set([id]);
    edges.forEach((e) => {
      if (e.dataset.a === id) ids.add(e.dataset.b ?? '');
      if (e.dataset.b === id) ids.add(e.dataset.a ?? '');
    });
    mark(ids, (a, b) => a === id || b === id, hub);
  };
  const focusHub = (hub: number) => {
    const own = new Set(nodes.filter((n) => Number(n.dataset.hub) === hub).map((n) => n.dataset.n ?? ''));
    const ids = new Set(own);
    edges.forEach((e) => {
      const a = e.dataset.a ?? '';
      const b = e.dataset.b ?? '';
      if (own.has(a)) ids.add(b);
      if (own.has(b)) ids.add(a);
    });
    mark(ids, (a, b) => own.has(a) || own.has(b), hub);
  };
  nodes.forEach((n) => {
    const hub = Number(n.dataset.hub);
    n.addEventListener('pointerenter', () =>
      n.classList.contains('hub') ? focusHub(hub) : focusNode(n.dataset.n ?? '', hub),
    );
    n.addEventListener('pointerleave', clear);
  });
  steps.forEach((s) => {
    const hub = Number(s.dataset.step);
    s.addEventListener('pointerenter', () => focusHub(hub));
    s.addEventListener('pointerleave', clear);
    s.addEventListener('focus', () => focusHub(hub));
    s.addEventListener('blur', clear);
  });
});

/*
  Gözlemevi (components/home/Observatory.astro): halka çevrilir, seçilen konunun gezegeni merceğe gelir.
  Seçim boncuğa basarak, oklarla (düğme ya da klavye) ve halkayı sürükleyerek değişir.
  Gezegenin görüntüsü ancak merceğe geleceği zaman indirilir.
*/
document.querySelectorAll<HTMLElement>('[data-obs]').forEach((obs) => {
  const ring = obs.querySelector<HTMLElement>('[data-obs-ring]');
  const beads = [...obs.querySelectorAll<HTMLElement>('[data-obs-go]')];
  const imgs = [...obs.querySelectorAll<HTMLImageElement>('.glass img')];
  // seçilen konuyla birlikte değişen parçalar: sağdaki klasör, merceğin altındaki ad ve "bu konudaki yazılar" bağlantısı
  const groups = ['.tree > li', '.names b', '.gos .go'].map((q) => [...obs.querySelectorAll<HTMLElement>(q)]);
  const picks = [...obs.querySelectorAll<HTMLElement>('[data-obs-pick]')];
  const bar = obs.querySelector<HTMLElement>('[data-obs-bar]');
  const at = obs.querySelector<HTMLElement>('[data-obs-at]');
  const video = obs.querySelector<HTMLVideoElement>('.glass video');
  const n = beads.length;
  if (!ring || !n) return;
  const STEP = 360 / n;
  let idx = 0;
  // halkanın açısı birikir: son konudan ilkine geçerken geri sarmaz, kısa yoldan döner
  let rot = 0;
  const load = (i: number) => {
    const img = imgs[(i + n) % n];
    if (img?.dataset.src) {
      img.src = img.dataset.src;
      delete img.dataset.src;
    }
  };
  /*
    Dönen görüntü: mercekteki gezegenin kısa videosu, durağan karenin üstünde oynar.
    Yalnızca gözlemevi ekrandayken indirilir ve oynar; "hareketi azalt" ya da veri tasarrufu açıksa hiç indirilmez.
    AV1 (webm) oynatamayan tarayıcı H.264 (mp4) alır.
  */
  const still =
    matchMedia('(prefers-reduced-motion: reduce)').matches ||
    !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  const av1 = !!video?.canPlayType('video/webm; codecs="av01.0.04M.08"');
  let visible = false;
  let playing = -1;
  const play = () => {
    if (!video || still) return;
    if (!visible) return video.pause();
    if (playing === idx) return void video.play().catch(() => {});
    const src = av1 ? imgs[idx]?.dataset.webm : imgs[idx]?.dataset.mp4;
    video.classList.remove('on');
    playing = idx;
    bar?.style.setProperty('--p', '0');
    if (!src) return video.pause();
    video.src = src;
    video.play().catch(() => {});
  };
  /*
    Video bitince sıradaki gezegene geçilir. Ziyaretçi gözlemevinin üzerindeyse ya da içinde klavyeyle geziniyorsa
    beklenir: aynı gezegen baştan oynar (okuduğu şey elinin altından kaymasın).
  */
  let busy = false;
  obs.addEventListener('pointerenter', () => (busy = true));
  obs.addEventListener('pointerleave', () => (busy = false));
  obs.addEventListener('focusin', () => (busy = true));
  obs.addEventListener('focusout', () => (busy = false));
  video?.addEventListener('ended', () => {
    if (busy || !visible) return void video.play().catch(() => {});
    select(idx + 1);
  });
  video?.addEventListener('timeupdate', () => {
    if (video.duration) bar?.style.setProperty('--p', (video.currentTime / video.duration).toFixed(3));
  });
  // video ancak gerçekten oynamaya başlayınca görünür: o ana kadar durağan kare durur, boş kare görünmez
  video?.addEventListener('playing', () => video.classList.add('on'));
  if (video && !still)
    new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        play();
      },
      { threshold: 0.25 },
    ).observe(video);

  const select = (i: number, turn = true) => {
    const next = ((i % n) + n) % n;
    let d = next - idx;
    if (d > n / 2) d -= n;
    if (d < -n / 2) d += n;
    idx = next;
    if (turn) rot -= d * STEP;
    ring.classList.add('snap');
    ring.style.setProperty('--rot', `${rot}deg`);
    load(idx);
    beads.forEach((b, k) => b.classList.toggle('on', k === idx));
    imgs.forEach((im, k) => im.classList.toggle('on', k === idx));
    groups.forEach((g) => g.forEach((el, k) => el.classList.toggle('on', k === idx)));
    picks.forEach((b, k) => b.setAttribute('aria-expanded', String(k === idx)));
    play();
    if (at) at.textContent = String(idx + 1);
    // komşular hazır beklesin
    load(idx + 1);
    load(idx - 1);
  };
  beads.forEach((b, i) => b.addEventListener('click', () => !dragged && select(i)));
  picks.forEach((b, i) => b.addEventListener('click', () => select(i)));
  obs
    .querySelectorAll<HTMLElement>('[data-obs-step]')
    .forEach((b) => b.addEventListener('click', () => select(idx + Number(b.dataset.obsStep))));
  obs.addEventListener('keydown', (e) => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step || (e.target as Element).closest('a')) return;
    e.preventDefault();
    select(idx + step);
  });

  // sürükleme: halka parmağı izler, bırakınca en yakın konuya oturur
  let dragged = false;
  let from: { angle: number; rot: number } | null = null;
  const angleOf = (e: PointerEvent) => {
    const r = ring.getBoundingClientRect();
    return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
  };
  ring.addEventListener('pointerdown', (e) => {
    from = { angle: angleOf(e), rot };
    dragged = false;
  });
  addEventListener('pointermove', (e) => {
    if (!from) return;
    let d = angleOf(e) - from.angle;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    if (!dragged && Math.abs(d) < 3) return;
    dragged = true;
    rot = from.rot + d;
    ring.classList.remove('snap');
    ring.style.setProperty('--rot', `${rot}deg`);
  });
  const drop = () => {
    if (!from) return;
    from = null;
    if (!dragged) return;
    const k = Math.round(-rot / STEP);
    rot = -k * STEP;
    select(k, false);
    // sürüklemenin sonundaki tıklama boncuğu seçmesin
    setTimeout(() => (dragged = false), 0);
  };
  addEventListener('pointerup', drop);
  addEventListener('pointercancel', drop);
});

/*
  Teleskop ve "Galaksi" bağlantıları. Tarayıcı sayfalar arası View Transitions destekliyorsa bağlantı olağan
  biçimde açılır; galaksi sayfası merceğin olduğu yerden daire olarak açılır (yer, galaksi sayfasına sessionStorage
  ile bildirilir; bkz. layouts/Base.astro). Desteklemiyorsa mercek büyüyerek ekranı kaplar, sonra sayfa değişir.
  (SVG içindeki bağlantıda a.href bir nesnedir; adres getAttribute ile okunur.)
*/
document.querySelectorAll<HTMLAnchorElement>('a[data-galaxy]').forEach((a) =>
  a.addEventListener('click', (e) => {
    const newTab = a.getAttribute('target') === '_blank';
    if (newTab || reduced.matches || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    const lens = document.querySelector('#scope-lens')?.getBoundingClientRect();
    const from =
      a.dataset.galaxy === 'scope' && lens && lens.bottom > 0 && lens.top < vh() ? lens : a.getBoundingClientRect();
    const x = Math.round(from.left + from.width / 2);
    const y = Math.round(from.top + from.height / 2);
    if ('onpagereveal' in window) {
      try {
        sessionStorage.setItem('lens', JSON.stringify({ x, y }));
      } catch {
        /* gizli sekme: geçiş olağan biçimde olur */
      }
      return;
    }
    if (!root.animate) return;
    e.preventDefault();
    const veil = document.createElement('div');
    veil.className = 'lens';
    document.body.append(veil);
    const far = Math.hypot(Math.max(x, vw() - x), Math.max(y, vh() - y)) + 20;
    veil
      .animate([{ clipPath: `circle(0px at ${x}px ${y}px)` }, { clipPath: `circle(${far}px at ${x}px ${y}px)` }], {
        duration: 700,
        easing: 'cubic-bezier(0.7, 0, 0.2, 1)',
        fill: 'forwards',
      })
      .finished.then(() => (location.href = a.getAttribute('href') ?? '/galaxy/'));
  }),
);
// geri tuşuyla dönülünce perde kalkmış olsun
addEventListener('pageshow', () => document.querySelectorAll('.lens').forEach((el) => el.remove()));

initForms();
onScroll();
if ('requestIdleCallback' in window) requestIdleCallback(() => startSky(), { timeout: 600 });
else setTimeout(startSky, 60);
