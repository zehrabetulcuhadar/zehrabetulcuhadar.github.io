/**
 * Açılış: ana sayfadan galaksiye geçiş ekranı (tek açılış; galaksi bu sırada arkada yüklenir).
 * 1) Bir kod düzenleyicisinde "bigbang" düğmesi yazılır; yandaki önizlemede düğme canlı canlı bombaya dönüşür.
 * 2) Terminal derler, sahte bir imleç gelip düğmeye basar, "Zero" şeklindeki fitil yanar (3, 2, 1).
 * 3) Pencere bombanın içine çöker; ışık noktası galaksinin merkezine uçar, tozu içine çeker ve patlar.
 *    Galaksi (3B) o an doğar.
 * "Atla" düğmesi ya da Esc doğrudan patlamaya geçer. Tıklama / Enter / Boşluk yazımı hızlandırır.
 * Ne zaman oynayacağına Intro.astro'daki satır içi betik karar verir. Metinler sitenin dilindedir (TR / EN).
 */
import type Lenis from 'lenis';
import type { Galaxy } from './galaxy/scene';
import { ZERO_D, svgEl } from './zero-path';

const KEY = 'zero-intro';

interface IntroOptions {
  galaxy: Galaxy | null;
  lenis: Lenis | null;
}

/** Intro.astro'daki satır içi betik, açılışın oynayıp oynamayacağına sayfa çizilmeden karar verir. */
export const introWanted = () =>
  document.documentElement.classList.contains('boot') && !!document.getElementById('intro');

class Aborted extends Error {}

type Phase = 'type' | 'ready' | 'burst' | 'bang' | 'done';

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const rand = (a: number, b: number) => a + Math.random() * (b - a);

export function runIntro({ galaxy, lenis }: IntroOptions) {
  const root = document.documentElement;
  const el = document.getElementById('intro') as HTMLElement;
  (window as unknown as { __zeroIntro: boolean }).__zeroIntro = true;
  try {
    sessionStorage.setItem(KEY, '1');
    localStorage.setItem(KEY + '-at', String(Date.now()));
  } catch {
    /* gizli sekme: her seferinde oynar */
  }

  const q = <T extends HTMLElement>(s: string) => el.querySelector(s) as T;
  const spark = q('.zi-spark');
  const flash = q('.zi-flash');
  const skipBtn = q<HTMLButtonElement>('.zi-skip');
  const canvas = q<HTMLCanvasElement>('.zi-fx');
  const ctx = canvas.getContext('2d');

  let phase: Phase = 'type';
  let aborted = false;

  // sayfanın geri kalanı açılış sırasında klavyeyle gezilemesin
  const inertEls = ['main', '.top', '#telescope', '#drawer']
    .map((s) => document.querySelector<HTMLElement>(s))
    .filter((x): x is HTMLElement => !!x);
  inertEls.forEach((x) => (x.inert = true));
  lenis?.stop();

  /* ---------- yardımcılar ---------- */
  const wait = async (ms: number) => {
    await new Promise((r) => setTimeout(r, ms));
    if (aborted) throw new Aborted();
  };
  const span = (cls: string, text = '') => {
    const s = document.createElement('span');
    s.className = cls;
    s.textContent = text;
    return s;
  };
  /* ---------- efekt tuvali ---------- */
  type P = { x: number; y: number; r: number; a: number; c: string; s: number; d: number; v: number };
  let parts: P[] = [];
  let trail: { x: number; y: number; t: number }[] = [];
  let fxRaf = 0;
  const fitCanvas = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = innerWidth * dpr;
    canvas.height = innerHeight * dpr;
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  fitCanvas();
  addEventListener('resize', fitCanvas);
  // ana sayfanın renkleri: beyaz yıldızlar ve tek vurgu rengi
  const COLORS = ['#ffffff', '#eef0f5', '#dfe5ff', '#b9c6ff', '#8ea2ff'];

  // tıklama / Enter / Boşluk: yazım hızlanır, düğme hazırsa basılır (bkz. playIde)
  let ignite: (() => void) | null = null;

  /* ---------- açılış: IDE'de bomba düğmesi yazılır ---------- */
  // Kod hızla yazılır, yandaki önizlemede düğme canlı canlı bombaya dönüşür. Terminal derler,
  // sahte bir imleç gelip tıklar, "Zero" şeklindeki fitil yanar; pencere bombanın içine çöker ve Big Bang.
  const playIde = async () => {
    const en = document.documentElement.lang === 'en';
    const FUSE = `${ZERO_D} C 262 66, 300 64, 306 96 C 311 124, 286 140, 276 166`;
    const ide = document.createElement('div');
    ide.className = 'ide';
    ide.innerHTML = `
      <div class="ide-bar">
        <span class="zi-dots"><i></i><i></i><i></i></span>
        <span class="ide-tab on"><b>TSX</b>Bomb.tsx<i class="ide-dirty"></i></span>
        <span class="ide-tab ide-tab2"><b>TS</b>galaxy.ts</span>
        <span class="ide-run">▶ run</span>
      </div>
      <div class="ide-main">
        <div class="ide-code"><ol></ol></div>
        <div class="ide-view">
          <span class="ide-view-h"><i></i>${en ? 'live preview' : 'canlı önizleme'}</span>
          <div class="ide-stage">
            <svg viewBox="0 0 330 310"><path class="zb-ash" d="${FUSE}"/><path class="zb-rope" d="${FUSE}"/><path class="zb-ember" d="${FUSE}"/></svg>
            <i class="ide-cap"></i>
            <div class="ide-bomb" role="button" tabindex="-1"><span>bigbang</span></div>
            <i class="zb-fire"></i>
          </div>
        </div>
      </div>
      <div class="ide-term"><div class="ide-log"></div></div>
      <div class="ide-status"><span>⎇ main</span><span>TypeScript JSX</span><span>UTF-8</span><span class="ide-st">☕ ${en ? 'writing…' : 'yazılıyor…'}</span></div>`;
    el.append(ide);
    const mouse = document.createElement('i');
    mouse.className = 'zb-mouse ide-mouse';
    mouse.innerHTML =
      '<svg viewBox="0 0 24 24"><path d="M5 2.5 L5 19 L9.4 15 L12.4 21.6 L15.2 20.3 L12.3 13.9 L18.4 13.6 Z" fill="#fff" stroke="#1b1828" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    el.append(mouse);
    const $i = <T extends Element>(q2: string) => ide.querySelector(q2) as T;
    const ol = $i<HTMLOListElement>('ol');
    const view = $i<HTMLElement>('.ide-view');
    const stage = $i<HTMLElement>('.ide-stage');
    const bomb = $i<HTMLElement>('.ide-bomb');
    const cap = $i<HTMLElement>('.ide-cap');
    const fire = $i<HTMLElement>('.zb-fire');
    const rope = $i<SVGPathElement>('.zb-rope');
    const ash = $i<SVGPathElement>('.zb-ash');
    const ember = $i<SVGPathElement>('.zb-ember');
    const tlog = $i<HTMLElement>('.ide-log');
    const status = $i<HTMLElement>('.ide-st');
    let S = 1;
    const fit = () => {
      S = Math.min(1.25, (view.clientWidth - 16) / 330, (view.clientHeight - 30) / 310);
      stage.style.scale = String(S);
    };
    fit();
    addEventListener('resize', fit);
    const LEN = rope.getTotalLength();
    rope.style.strokeDasharray = `${LEN} ${LEN}`;
    rope.style.strokeDashoffset = String(-LEN);
    ash.style.strokeDasharray = `0 ${LEN}`;
    ember.style.strokeDasharray = `0 ${LEN}`;
    ember.style.opacity = '0';
    ash.style.opacity = '0';

    // tıklama / Enter: yazım hızlanır (beklemek istemeyenler için)
    let speed = 1;
    const nap = (ms: number) => wait(ms * speed);
    let lit = false;
    let canPress = false;
    ignite = () => {
      if (canPress) press();
      else speed = 0.12;
    };

    ide.animate(
      [
        { opacity: 0, transform: 'translateY(16px) scale(.96)', filter: 'blur(8px)' },
        { opacity: 1, transform: 'none', filter: 'blur(0)' },
      ],
      { duration: 560, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' },
    );
    await nap(520);

    /* --- kod yazılır --- */
    type Tok = [string, string];
    const CODE: { t: Tok[]; after?: string }[] = [
      {
        t: [
          ['k', 'export function '],
          ['f', 'Bomb'],
          ['p', '() {'],
        ],
      },
      {
        t: [
          ['k', '  return '],
          ['p', '('],
        ],
      },
      {
        t: [
          ['p', '    <'],
          ['t', 'button '],
          ['a', 'onClick'],
          ['p', '={'],
          ['f', 'bigBang'],
          ['p', '}>'],
        ],
      },
      { t: [['x', '      bigbang']] },
      {
        t: [
          ['p', '    </'],
          ['t', 'button'],
          ['p', '>'],
        ],
        after: 'btn',
      },
      { t: [['p', '  );']] },
      { t: [['p', '}']] },
      { t: [] },
      {
        t: [
          ['f', 'Bomb'],
          ['p', '.'],
          ['a', 'style'],
          ['p', ' = {'],
        ],
      },
      {
        t: [
          ['a', '  shape'],
          ['p', ': '],
          ['s', "'round'"],
          ['p', ','],
        ],
        after: 'round',
      },
      {
        t: [
          ['a', '  material'],
          ['p', ': '],
          ['s', "'night'"],
          ['p', ','],
        ],
        after: 'clay',
      },
      {
        t: [
          ['a', '  fuse'],
          ['p', ': '],
          ['s', "'Zero'"],
          ['p', ','],
        ],
        after: 'fuse',
      },
      { t: [['p', '};']] },
    ];
    const caret = span('ide-caret');
    for (const ln of CODE) {
      const li = document.createElement('li');
      ol.append(li);
      li.append(caret);
      fit();
      for (const [cls, text] of ln.t) {
        const sp = span('c-' + cls);
        caret.before(sp);
        // zamana göre yazar: kare hızı düşse de (yavaş telefon) kod aynı sürede biter
        const t0 = performance.now();
        const per = rand(15, 21);
        for (let i = 0; i < text.length;) {
          await wait(14);
          const want = Math.min(text.length, Math.ceil((performance.now() - t0) / (per * speed)));
          if (want > i) {
            sp.append(text.slice(i, want));
            i = want;
          }
        }
      }
      if (ln.after === 'btn') {
        bomb.classList.add('s-btn');
        await nap(380);
      } else if (ln.after === 'round') {
        bomb.classList.add('s-round');
        await nap(420);
      } else if (ln.after === 'clay') {
        bomb.classList.add('s-clay');
        await nap(420);
      } else if (ln.after === 'fuse') {
        cap.classList.add('on');
        rope.animate([{ strokeDashoffset: -LEN }, { strokeDashoffset: 0 }], {
          duration: 900 * Math.max(speed, 0.3),
          easing: 'cubic-bezier(.5,0,.2,1)',
          fill: 'forwards',
        });
        await nap(760);
      } else await nap(ln.t.length ? 45 : 20);
    }
    caret.classList.add('blink');
    $i<HTMLElement>('.ide-dirty').classList.add('saved');
    status.textContent = en ? '✓ saved' : '✓ kaydedildi';

    /* --- terminal derler --- */
    const tline = (...parts: (Node | string)[]) => {
      const d = document.createElement('div');
      d.append(...parts);
      tlog.append(d);
      while (tlog.children.length > 3) tlog.firstElementChild!.remove();
      return d;
    };
    const cmd = span('zi-cmd');
    tline(span('zi-u', 'zero@galaxy'), span('zi-p', ':~$'), ' ', cmd);
    await nap(200);
    {
      const text = 'npm run bigbang';
      const t0 = performance.now();
      for (let i = 0; i < text.length;) {
        await wait(14);
        const want = Math.min(text.length, Math.ceil((performance.now() - t0) / (34 * speed)));
        if (want > i) {
          cmd.append(text.slice(i, want));
          i = want;
        }
      }
    }
    await nap(260);
    tline(
      span('zi-ok', '✓'),
      en ? ' compiled in 0.42s · 0 errors, 1 universe' : ' 0.42 sn’de derlendi · 0 hata, 1 evren',
    );
    bomb.classList.add('ready');
    canPress = true;
    await nap(380);

    /* --- fitil --- */
    type Sp = { x: number; y: number; vx: number; vy: number; t: number; life: number; c: string; s: number };
    let sparks: Sp[] = [];
    const centre = () => {
      const r = bomb.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    };
    const burn = () => {
      rope.getAnimations().forEach((a) => a.cancel());
      bomb.classList.add('lit');
      fire.style.opacity = '1';
      ember.style.opacity = '';
      ash.style.opacity = '';
      status.textContent = en ? '🔥 running' : '🔥 çalışıyor';
      const cd = tline(span('zi-a', '›'), en ? ' ignition ' : ' ateşleme ', span('zi-m', 'T-'));
      const marks = [0.06, 0.36, 0.66, 0.95];
      let shown = 0;
      const dur = 2500;
      const t0 = performance.now();
      let last = t0;
      const step = (now: number) => {
        if (phase !== 'type') {
          ctx?.clearRect(0, 0, innerWidth, innerHeight);
          return;
        }
        const u = Math.min(1, (now - t0) / dur);
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        while (shown < 4 && u >= marks[shown]) {
          const d = span('ide-cd pop', String(3 - shown));
          cd.append(d, ' ');
          shown++;
        }
        const len = LEN * (u * 0.55 + u * u * 0.45);
        const pt = rope.getPointAtLength(len);
        rope.style.strokeDashoffset = String(-len);
        ash.style.strokeDasharray = `${len} ${LEN}`;
        const sg = Math.min(len, 46);
        ember.style.strokeDasharray = `${sg} ${LEN}`;
        ember.style.strokeDashoffset = String(-(len - sg));
        fire.style.transform = `translate(${pt.x}px, ${pt.y}px) scale(${0.85 + Math.random() * 0.5}) rotate(${Math.random() * 90}deg)`;
        const sr = stage.getBoundingClientRect();
        const px = sr.left + pt.x * S,
          py = sr.top + pt.y * S;
        for (let k = 0; k < 2; k++)
          sparks.push({
            x: px,
            y: py,
            vx: rand(-90, 90),
            vy: rand(-170, -20),
            t: 0,
            life: rand(0.3, 0.75),
            c: COLORS[(Math.random() * COLORS.length) | 0],
            s: rand(0.8, 2.2),
          });
        if (ctx) {
          ctx.clearRect(0, 0, innerWidth, innerHeight);
          ctx.globalCompositeOperation = 'lighter';
          sparks = sparks.filter((p) => (p.t += dt) < p.life);
          sparks.forEach((p) => {
            p.vy += 420 * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            ctx.globalAlpha = 1 - p.t / p.life;
            ctx.strokeStyle = p.c;
            ctx.lineWidth = p.s;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
            ctx.stroke();
          });
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = 'source-over';
        }
        if (u < 1) {
          requestAnimationFrame(step);
          return;
        }
        finale();
      };
      requestAnimationFrame(step);
    };
    // fitil bitti: bomba ısınır, pencere bombanın içine çöker, ışık noktası galaksinin merkezine uçup patlar
    const finale = async () => {
      fire.style.opacity = '0';
      ignite = null;
      bomb.classList.add('hot');
      await bomb.animate(
        [
          { transform: 'scale(1)' },
          { transform: 'scale(1.06) rotate(-2deg)' },
          { transform: 'scale(1.03) rotate(2deg)' },
          { transform: 'scale(1.12) rotate(-3deg)' },
          { transform: 'scale(1.2)' },
        ],
        { duration: 420, easing: 'ease-in', fill: 'forwards' },
      ).finished;
      if (phase !== 'type') return;
      phase = 'burst';
      removeEventListener('resize', fit);
      ctx?.clearRect(0, 0, innerWidth, innerHeight);
      const c = centre();
      const ir = ide.getBoundingClientRect();
      ide.style.transformOrigin = `${c.x - ir.left}px ${c.y - ir.top}px`;
      await ide.animate(
        [
          { transform: 'none', filter: 'brightness(1)', borderRadius: '14px' },
          { transform: 'scale(1.02)', filter: 'brightness(1.15)', offset: 0.2 },
          { transform: 'scale(.012)', filter: 'brightness(3)', borderRadius: '50%' },
        ],
        { duration: 400, easing: 'cubic-bezier(.7,0,.84,0)', fill: 'forwards' },
      ).finished;
      if (phase !== 'burst') return;
      ide.remove();
      spark.style.opacity = '1';
      spark.style.borderRadius = '50%';
      placeSpark(c.x, c.y, 5, 5);
      const s = sunPoint();
      await flyTo(c.x, c.y, s.x, s.y, 520);
      if (phase !== 'burst') return;
      await implode(s.x, s.y, 560);
      if (phase !== 'burst') return;
      bang(s.x, s.y);
    };
    const press = () => {
      if (lit || phase !== 'type') return;
      lit = true;
      bomb.animate([{ transform: 'scale(1)' }, { transform: 'scale(.92)' }, { transform: 'scale(1)' }], {
        duration: 260,
        easing: 'cubic-bezier(.3,1.6,.5,1)',
      });
      burn();
    };
    bomb.addEventListener('click', (e) => {
      e.stopPropagation();
      press();
    });

    /* --- sahte imleç gelir, tıklar --- */
    if (lit) return;
    const ir = ide.getBoundingClientRect();
    const c0 = centre();
    const to = { x: c0.x + 14 * S, y: c0.y + 22 * S };
    const from = { x: ir.left + ir.width * 0.3, y: ir.bottom + 30 };
    const mv = mouse.animate(
      [
        { transform: `translate(${from.x}px, ${from.y}px)`, opacity: 0 },
        { opacity: 1, offset: 0.2 },
        { transform: `translate(${to.x - 60}px, ${to.y + 70}px)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${to.x}px, ${to.y}px)`, opacity: 1 },
      ],
      { duration: 1050 * Math.max(speed, 0.4), easing: 'cubic-bezier(.45,0,.2,1)', fill: 'forwards' },
    );
    await mv.finished;
    if (aborted) throw new Aborted();
    bomb.classList.add('hover');
    await nap(330);
    mouse.firstElementChild?.animate(
      [{ transform: 'scale(1)' }, { transform: 'scale(.8)' }, { transform: 'scale(1)' }],
      { duration: 240, easing: 'ease-out' },
    );
    const ring = document.createElement('i');
    ring.className = 'zb-click ide-mouse';
    ring.style.transform = `translate(${to.x}px, ${to.y}px)`;
    el.append(ring);
    await wait(110);
    press();
    await wait(450);
    mouse.animate(
      [
        { transform: `translate(${to.x}px, ${to.y}px)`, opacity: 1 },
        { transform: `translate(${to.x + 80}px, ${to.y + 60}px)`, opacity: 0 },
      ],
      { duration: 600, easing: 'ease-in', fill: 'forwards' },
    );
  };

  /* ---------- 4) çöküş → uçuş → içe çekiş → patlama ---------- */
  const sunPoint = () => {
    const p = galaxy?.sunPoint();
    return p && Number.isFinite(p.x) ? p : { x: innerWidth / 2, y: innerHeight / 2 };
  };
  const placeSpark = (x: number, y: number, w: number, h: number, extra = '') => {
    spark.style.width = `${w}px`;
    spark.style.height = `${h}px`;
    spark.style.transform = `translate(${x - w / 2}px, ${y - h / 2}px) ${extra}`;
  };

  const burst = () => ignite?.();

  const flyTo = (x0: number, y0: number, x1: number, y1: number, ms: number) =>
    new Promise<void>((res) => {
      const dx = x1 - x0,
        dy = y1 - y0;
      const len = Math.hypot(dx, dy) || 1;
      // kontrol noktası: yolun ortasından dik yönde, hafif bir yay
      const bend = Math.min(140, len * 0.45);
      const mx = (x0 + x1) / 2 - (dy / len) * bend,
        my = (y0 + y1) / 2 + (dx / len) * bend * 0.6 - bend * 0.4;
      const t0 = performance.now();
      const step = (now: number) => {
        const u = Math.min(1, (now - t0) / ms);
        const e = easeInOut(u);
        const x = (1 - e) * (1 - e) * x0 + 2 * (1 - e) * e * mx + e * e * x1;
        const y = (1 - e) * (1 - e) * y0 + 2 * (1 - e) * e * my + e * e * y1;
        trail.push({ x, y, t: now });
        placeSpark(x, y, 5, 5, `scale(${1 + Math.sin(u * Math.PI) * 0.6})`);
        drawFx(now);
        if (u < 1 && phase === 'burst') requestAnimationFrame(step);
        else res();
      };
      requestAnimationFrame(step);
    });

  const implode = (x: number, y: number, ms: number) =>
    new Promise<void>((res) => {
      const R = Math.max(innerWidth, innerHeight);
      const N = innerWidth < 600 ? 70 : 120;
      for (let i = 0; i < N; i++)
        parts.push({
          x,
          y,
          a: Math.random() * Math.PI * 2,
          r: rand(R * 0.12, R * 0.55),
          c: COLORS[(Math.random() * COLORS.length) | 0],
          s: rand(0.6, 1.8),
          d: rand(0, 0.35), // gecikme (0-1 arası, süreye göre)
          v: rand(0.8, 1.3),
        });
      const ring = document.createElement('div');
      ring.className = 'zi-shock';
      el.append(ring);
      ring.style.left = `${x}px`;
      ring.style.top = `${y}px`;
      ring.animate(
        [
          { opacity: 0, transform: 'scale(4)', borderColor: 'rgba(185,198,255,.5)' },
          { opacity: 0.55, transform: 'scale(1.2)', offset: 0.6 },
          { opacity: 0, transform: 'scale(.05)' },
        ],
        { duration: ms, easing: 'cubic-bezier(.6,0,.9,.4)', fill: 'forwards' },
      ).onfinish = () => ring.remove();
      const t0 = performance.now();
      const step = (now: number) => {
        const u = Math.min(1, (now - t0) / ms);
        const jx = rand(-1, 1) * (0.6 + u * 2.6),
          jy = rand(-1, 1) * (0.6 + u * 2.6);
        const sz = 5 + u * 7;
        placeSpark(x + jx, y + jy, sz, sz);
        spark.style.boxShadow = `0 0 ${6 + u * 14}px ${2 + u * 5}px #fff, 0 0 ${22 + u * 40}px ${6 + u * 14}px rgba(185,198,255,.85), 0 0 ${60 + u * 80}px ${18 + u * 30}px rgba(142,162,255,.4)`;
        drawFx(now, (p) => {
          const k = Math.max(0, Math.min(1, (u - p.d) / (1 - p.d)));
          const e = Math.pow(k, 2.2 * p.v);
          return { r: p.r * (1 - e), on: k > 0 && k < 1 };
        });
        if (u < 1 && phase === 'burst') requestAnimationFrame(step);
        else res();
      };
      requestAnimationFrame(step);
    });

  /** Tuvale iz ve parçacıkları çizer. `pull` verildiğinde parçacıklar merkeze doğru çekilir. */
  const drawFx = (now: number, pull?: (p: P) => { r: number; on: boolean }) => {
    if (!ctx) return;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    ctx.globalCompositeOperation = 'lighter';
    // iz
    trail = trail.filter((p) => now - p.t < 260);
    for (let i = 1; i < trail.length; i++) {
      const a = trail[i - 1],
        b = trail[i];
      const life = 1 - (now - b.t) / 260;
      ctx.strokeStyle = `rgba(223, 229, 255, ${life * 0.9})`;
      ctx.lineWidth = 1 + life * 3.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }
    if (pull)
      parts.forEach((p) => {
        const { r, on } = pull(p);
        if (!on) return;
        const ca = Math.cos(p.a),
          sa = Math.sin(p.a);
        const tail = Math.min(46, (p.r - r) * 0.22 + 2);
        const x = p.x + ca * r,
          y = p.y + sa * r;
        const g = ctx.createLinearGradient(x, y, x + ca * tail, y + sa * tail);
        g.addColorStop(0, p.c);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = p.s;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + ca * tail, y + sa * tail);
        ctx.stroke();
      });
    ctx.globalCompositeOperation = 'source-over';
  };

  /** Dışa saçılan kıvılcımlar (patlama anı). */
  const scatter = (x: number, y: number) => {
    if (!ctx) return;
    const N = innerWidth < 600 ? 50 : 90;
    const ps = Array.from({ length: N }, () => ({
      a: Math.random() * Math.PI * 2,
      v: rand(250, 1100),
      s: rand(0.8, 2.4),
      c: COLORS[(Math.random() * COLORS.length) | 0],
    }));
    const t0 = performance.now();
    const step = (now: number) => {
      const t = (now - t0) / 1000;
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      if (t > 1.1) return;
      ctx.globalCompositeOperation = 'lighter';
      ps.forEach((p) => {
        const d = p.v * (1 - Math.exp(-t * 3.2)) * 0.32;
        const ca = Math.cos(p.a),
          sa = Math.sin(p.a);
        const life = Math.max(0, 1 - t / 1.1);
        ctx.strokeStyle = p.c;
        ctx.globalAlpha = life;
        ctx.lineWidth = p.s;
        ctx.beginPath();
        ctx.moveTo(x + ca * d, y + sa * d);
        ctx.lineTo(x + ca * (d + 4 + p.v * 0.02 * life), y + sa * (d + 4 + p.v * 0.02 * life));
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      fxRaf = requestAnimationFrame(step);
    };
    fxRaf = requestAnimationFrame(step);
  };

  /* ---------- 5) BANG ---------- */
  const bang = (x: number, y: number) => {
    if (phase === 'bang' || phase === 'done') return;
    phase = 'bang';
    el.classList.add('gone');
    el.style.pointerEvents = 'none';
    galaxy?.bigBang();
    spark.style.opacity = '0';
    parts = [];
    trail = [];
    flash.style.setProperty('--fx', `${x}px`);
    flash.style.setProperty('--fy', `${y}px`);
    flash.animate(
      [{ opacity: 0, offset: 0 }, { opacity: 1, offset: 0.05 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }],
      { duration: 1100, easing: 'cubic-bezier(.2,.6,.3,1)', fill: 'forwards' },
    );
    // siyah perde, flaşın arkasında kalkar
    el.animate([{ backgroundColor: '#000000' }, { backgroundColor: 'rgba(0,0,0,0)' }], {
      duration: 220,
      delay: 40,
      easing: 'ease-out',
      fill: 'forwards',
    });
    el.style.background = 'transparent';
    q('.zi-stage').style.display = 'none';
    el.querySelectorAll('.ide, .ide-mouse').forEach((x) => x.remove());
    // şok halkaları
    const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) / 50;
    [0, 110, 240].forEach((delay, i) => {
      const ring = document.createElement('div');
      ring.className = 'zi-shock';
      ring.style.left = `${x}px`;
      ring.style.top = `${y}px`;
      if (i === 1) ring.style.borderWidth = '1px';
      if (i === 2) ring.style.borderColor = 'rgba(185,198,255,.9)';
      el.append(ring);
      ring.animate(
        [
          { opacity: 1, transform: 'scale(.1)', borderWidth: i ? '1px' : '3px' },
          { opacity: 0, transform: `scale(${R * (1 - i * 0.18)})`, borderWidth: '1px' },
        ],
        { duration: 1100 + i * 150, delay, easing: 'cubic-bezier(.1,.6,.2,1)', fill: 'both' },
      ).onfinish = () => ring.remove();
    });
    scatter(x, y);
    // yazılar belirir (bkz. index.astro .intro)
    setTimeout(() => root.classList.remove('intro'), 650);
    setTimeout(finish, 1500);
  };

  const finish = () => {
    if (phase === 'done') return;
    phase = 'done';
    cancelAnimationFrame(fxRaf);
    removeEventListener('resize', fitCanvas);
    removeEventListener('keydown', onKey, true);
    root.classList.remove('boot', 'intro');
    inertEls.forEach((x) => (x.inert = false));
    if (el.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
    el.remove();
    lenis?.start();
  };

  /** Atla: terminal sönümlenir, nokta doğrudan merkezde belirir ve kısa bir içe çekişten sonra patlar. */
  const skip = async () => {
    if (phase === 'bang' || phase === 'done') return;
    if (phase === 'burst') {
      aborted = true;
      bang(sunPoint().x, sunPoint().y);
      return;
    }
    aborted = true;
    phase = 'burst';
    el.classList.remove('ready');
    el.classList.add('gone');
    el.querySelectorAll('.ide, .ide-mouse').forEach((x) =>
      x.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: 'forwards' }),
    );
    q('.zi-stage').animate(
      [
        { opacity: 1, transform: 'none', filter: 'blur(0)' },
        { opacity: 0, transform: 'scale(.94)', filter: 'blur(6px)' },
      ],
      { duration: 240, easing: 'ease-in', fill: 'forwards' },
    );
    const s = sunPoint();
    spark.style.borderRadius = '50%';
    placeSpark(s.x, s.y, 5, 5);
    spark.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, fill: 'forwards' });
    await implode(s.x, s.y, 340);
    bang(s.x, s.y);
  };

  /* ---------- girdiler ---------- */
  const onKey = (e: KeyboardEvent) => {
    if (phase === 'bang' || phase === 'done') return;
    if (e.key === 'Escape') {
      e.preventDefault();
      skip();
      return;
    }
    if (e.target === skipBtn && (e.key === 'Enter' || e.key === ' ')) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      burst();
      return;
    }
    if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(e.key)) e.preventDefault();
  };
  addEventListener('keydown', onKey, true);
  skipBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    skip();
  });
  el.addEventListener('click', (e) => {
    e.stopPropagation(); // galaksinin tıklama dinleyicisine (güneş = tema) ulaşmasın
    burst();
  });
  el.addEventListener('wheel', (e) => e.preventDefault(), { passive: false });
  el.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

  // sayfa geri yüklenen bir kaydırma konumuyla açıldıysa açılışı hemen bırak
  const scrolled = () => scrollY > innerHeight * 0.5;
  const abortIfScrolled = () => {
    if (!scrolled() || phase !== 'type') return;
    aborted = true;
    galaxy?.endIntro();
    finish();
  };
  addEventListener('scroll', abortIfScrolled, { passive: true, once: true });
  setTimeout(() => removeEventListener('scroll', abortIfScrolled), 1200);

  if (scrolled()) {
    galaxy?.endIntro();
    finish();
    return;
  }
  playIde().catch((e) => {
    if (!(e instanceof Aborted)) {
      console.error(e);
      skip();
    }
  });
}
