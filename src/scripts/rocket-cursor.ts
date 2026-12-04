/*
  Roket imleç (yalnızca fareli ekranlarda): galaksinin üstünde ok yerine ince, dönen bir halka ve
  halkanın üstünde tur atan küçük bir roket görünür.
  Bir gezegenin üstüne gelince halka mıknatıs gibi gezegeni sarar, altın kilit çizgisi dolar;
  dolunca roket kavis çizerek gezegenin tepesine gelir, motoru aşağı vererek alçalır, toz kaldırır,
  ayaklarını açar ve konar (yaylanma, yüzey dalgası, kıvılcımlar, pist ışıkları).
  Fare gezegenden çekilince toz kaldırarak kalkar ve imleci kendi hızında kovalar; asla ışınlanmaz.
  Düğme, kart, yazı gibi arayüz öğelerinin üstünde roket kaybolur, normal imleç geri gelir.
  Hareket azaltma tercihinde ve dokunmatik ekranda hiç çalışmaz.
*/
type Target = { x: number; y: number; r: number; id: unknown } | null;
type Pl = { x: number; y: number; r: number };
interface Source {
  cursorTarget(): Target;
}

const UI =
  'button, a, input, textarea, select, label, .panel, .drawer, .skyhead, .reader, .top, .hud, .scope, .pagebar, .rail, .telescope, [role="dialog"]';
const MAX_R = 170; // bundan büyük görünen gezegene (yakın çekim) iniş yapılmaz, halka sadece takip eder
const S = 1.15; // roket ölçeği
const FOOT = 17; // ayak ucu, gövde merkezinin bu kadar altında (roket biriminde)

/** Gündüz açık zeminde ışık toplama (lighter) görünmez: koyu tonlar ve normal karışım kullanılır. */
const PAL = {
  night: {
    ring: '255,190,220',
    dot: '200,185,255',
    gold: '255,214,140',
    sweep: '255,170,205',
    dust: ['236,214,232', '214,196,232', '255,226,208'],
    mix: 'lighter' as GlobalCompositeOperation,
  },
  day: {
    ring: '196,84,134',
    dot: '120,98,190',
    gold: '214,146,34',
    sweep: '214,96,150',
    dust: ['205,170,196', '186,166,214', '226,186,160'],
    mix: 'source-over' as GlobalCompositeOperation,
  },
};
let C = PAL.night;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const angTo = (a: number, b: number) => ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
const bez = (a: number, b: number, c: number, t: number) => (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c;

export function startRocketCursor(src: Source) {
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  if (!fine.matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const root = document.documentElement;
  const cv = document.createElement('canvas');
  cv.className = 'rocket-cursor';
  cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d')!;
  let W = 0,
    H = 0;
  const size = () => {
    const d = Math.min(1.5, devicePixelRatio || 1);
    W = innerWidth;
    H = innerHeight;
    cv.width = Math.round(W * d);
    cv.height = Math.round(H * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
  };
  size();
  addEventListener('resize', size);

  /* ---------- durum ---------- */
  let mx = -100,
    my = -100,
    pmx = 0,
    pmy = 0,
    csp = 0,
    want = false, // fare galaksinin üstünde mi (arayüz öğesinde değil)
    vis = 0, // görünürlük (yumuşak geçiş)
    running = false,
    last = 0,
    t = 0;
  const rk = { x: -100, y: -100, a: 0, flame: 0, legs: 0 };
  let hover: Pl | null = null,
    hoverId: unknown = null,
    lockT = 0,
    L = 0,
    landed = false,
    landAt = 0,
    lift = 0,
    liftFrom: { x: number; y: number; pl: Pl } | null = null,
    from: { x: number; y: number } | null = null,
    flash: { pl: Pl; a: number } | null = null;
  type Dust = {
    pl: Pl;
    ang: number;
    rad: number;
    vang: number;
    vrad: number;
    r: number;
    life: number;
    dec: number;
    c: string;
  };
  let dust: Dust[] = [],
    sparks: { x: number; y: number; vx: number; vy: number; life: number }[] = [],
    waves: { pl: Pl; x: number; y: number; r: number; v: number; a: number }[] = [];

  const blocked = () =>
    root.classList.contains('intro') || root.classList.contains('reading') || root.classList.contains('scoping');
  addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType !== 'mouse') return;
      if (!want && vis < 0.05) {
        rk.x = e.clientX;
        rk.y = e.clientY;
      }
      mx = e.clientX;
      my = e.clientY;
      want = !blocked() && !(e.target as Element)?.closest?.(UI);
      root.classList.toggle('rk-on', want);
      wake();
    },
    { passive: true },
  );
  root.addEventListener('mouseleave', () => {
    want = false;
    root.classList.remove('rk-on');
  });
  addEventListener('blur', () => {
    want = false;
    root.classList.remove('rk-on');
  });

  function wake() {
    if (running) return;
    running = true;
    last = 0;
    requestAnimationFrame(frame);
  }

  function glow(x: number, y: number, r: number, col: string, a: number) {
    if (a <= 0.003) return;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${col},${a})`);
    g.addColorStop(1, `rgba(${col},0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fill();
  }

  /* ---------- roket: metal gövde, gül rengi burun, lombar, üç kanat, motor çanı ---------- */
  function rocket(
    x: number,
    y: number,
    a: number,
    flame: number,
    legs: number,
    beacon: number,
    squash: number,
    alpha: number,
  ) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.scale(S, S * (1 - squash));
    if (flame > 0.02) {
      ctx.globalCompositeOperation = C.mix;
      const fl = (14 + Math.sin(t * 47) * 2 + Math.random() * 2.5) * flame;
      let g = ctx.createLinearGradient(0, 14, 0, 14 + fl * 1.5);
      g.addColorStop(0, 'rgba(255,200,140,.95)');
      g.addColorStop(0.5, 'rgba(255,120,150,.6)');
      g.addColorStop(1, 'rgba(180,90,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-4.6, 14);
      ctx.bezierCurveTo(-5.5, 14 + fl * 0.6, -1, 14 + fl * 1.3, 0, 14 + fl * 1.5);
      ctx.bezierCurveTo(1, 14 + fl * 1.3, 5.5, 14 + fl * 0.6, 4.6, 14);
      ctx.fill();
      g = ctx.createLinearGradient(0, 14, 0, 14 + fl * 0.8);
      g.addColorStop(0, 'rgba(255,255,255,1)');
      g.addColorStop(0.6, 'rgba(255,236,170,.8)');
      g.addColorStop(1, 'rgba(255,200,120,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-2.6, 14);
      ctx.quadraticCurveTo(0, 14 + fl * 1.05, 2.6, 14);
      ctx.fill();
      glow(0, 16, 9 * flame + 3, '255,190,150', 0.5 * flame);
      ctx.globalCompositeOperation = 'source-over';
    }
    if (legs > 0.01) {
      const lx = 6 + 5.5 * legs,
        ly = 6 + 11 * legs;
      ctx.strokeStyle = '#8d8aa6';
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-5.5, 3);
      ctx.lineTo(-lx, ly);
      ctx.moveTo(5.5, 3);
      ctx.lineTo(lx, ly);
      ctx.stroke();
      ctx.strokeStyle = '#6d6a86';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-6, 9);
      ctx.lineTo(-lx + 1.5 * legs, ly - 3 * legs);
      ctx.moveTo(6, 9);
      ctx.lineTo(lx - 1.5 * legs, ly - 3 * legs);
      ctx.stroke();
      ctx.fillStyle = '#b9b6cf';
      ctx.beginPath();
      ctx.ellipse(-lx, ly, 2.4 * legs, 0.9, 0, 0, 7);
      ctx.ellipse(lx, ly, 2.4 * legs, 0.9, 0, 0, 7);
      ctx.fill();
    }
    // motor çanı
    let g = ctx.createLinearGradient(-5, 0, 5, 0);
    g.addColorStop(0, '#2e2c40');
    g.addColorStop(0.4, '#8f8ba8');
    g.addColorStop(1, '#2a283a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-3.4, 10);
    ctx.lineTo(3.4, 10);
    ctx.lineTo(5, 14.5);
    ctx.lineTo(-5, 14.5);
    ctx.closePath();
    ctx.fill();
    // yan kanatlar
    g = ctx.createLinearGradient(-12, 0, 12, 0);
    g.addColorStop(0, '#7a2f55');
    g.addColorStop(0.3, '#d9709f');
    g.addColorStop(0.7, '#c75b8a');
    g.addColorStop(1, '#6a2649');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-6.6, -1);
    ctx.bezierCurveTo(-10, 2, -12.5, 8, -12.6, 13);
    ctx.lineTo(-6.8, 10);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(6.6, -1);
    ctx.bezierCurveTo(10, 2, 12.5, 8, 12.6, 13);
    ctx.lineTo(6.8, 10);
    ctx.closePath();
    ctx.fill();
    // gövde: metal silindir
    g = ctx.createLinearGradient(-8, 0, 8, 0);
    g.addColorStop(0, '#4a4862');
    g.addColorStop(0.18, '#a9a6c2');
    g.addColorStop(0.38, '#ffffff');
    g.addColorStop(0.62, '#d9d6e8');
    g.addColorStop(0.85, '#8a87a6');
    g.addColorStop(1, '#3c3a52');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, -25);
    ctx.bezierCurveTo(6, -20, 8, -12, 7.6, -4);
    ctx.lineTo(7, 10.5);
    ctx.lineTo(-7, 10.5);
    ctx.lineTo(-7.6, -4);
    ctx.bezierCurveTo(-8, -12, -6, -20, 0, -25);
    ctx.fill();
    // burun konisi, kuşak, panel çizgileri ve perçinler (gövdenin içine kırpılır)
    ctx.save();
    ctx.clip();
    g = ctx.createLinearGradient(-8, 0, 8, 0);
    g.addColorStop(0, '#6e2a4d');
    g.addColorStop(0.35, '#f4a6c8');
    g.addColorStop(0.6, '#d76d9c');
    g.addColorStop(1, '#5e2241');
    ctx.fillStyle = g;
    ctx.fillRect(-9, -26, 18, 12.5);
    ctx.fillRect(-9, 4, 18, 2.6);
    ctx.fillStyle = 'rgba(40,20,50,.35)';
    ctx.fillRect(-9, -13.6, 18, 0.8);
    ctx.fillStyle = 'rgba(40,30,60,.28)';
    ctx.fillRect(-9, -0.4, 18, 0.5);
    ctx.fillRect(-9, 8.6, 18, 0.5);
    ctx.fillStyle = 'rgba(40,30,60,.35)';
    for (let i = -5; i <= 5; i += 2.5) {
      ctx.beginPath();
      ctx.arc(i, 1.6, 0.38, 0, 7);
      ctx.fill();
    }
    ctx.restore();
    // lombar
    g = ctx.createLinearGradient(-4, -9, 4, -1);
    g.addColorStop(0, '#f2f0fa');
    g.addColorStop(1, '#6f6c8a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, -6.5, 4.1, 0, 7);
    ctx.fill();
    const gr = ctx.createRadialGradient(-1, -7.6, 0.3, 0, -6.5, 3.2);
    gr.addColorStop(0, '#bff0ff');
    gr.addColorStop(0.5, '#3f8fc0');
    gr.addColorStop(1, '#15294a');
    ctx.fillStyle = gr;
    ctx.beginPath();
    ctx.arc(0, -6.5, 3.1, 0, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.85)';
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    ctx.arc(0, -6.5, 2.2, 3.6, 4.6);
    ctx.stroke();
    // orta kanat (önden ince görünür)
    g = ctx.createLinearGradient(-1.4, 0, 1.4, 0);
    g.addColorStop(0, '#8d3562');
    g.addColorStop(0.5, '#e58ab2');
    g.addColorStop(1, '#7a2c54');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-1.3, 3);
    ctx.lineTo(1.3, 3);
    ctx.lineTo(1, 14);
    ctx.lineTo(-1, 14);
    ctx.closePath();
    ctx.fill();
    if (beacon > 0) {
      ctx.globalCompositeOperation = C.mix;
      glow(0, -25, 5, '255,120,150', beacon);
    }
    ctx.restore();
  }

  /* motorun savurduğu toz: gezegen yüzeyinin kıvrımı boyunca iki yana kayar */
  function kick(pl: Pl, dir: number, power: number) {
    dust.push({
      pl,
      ang: -Math.PI / 2 + dir * (0.04 + Math.random() * 0.08),
      rad: pl.r * 1.12 + 1 + Math.random() * 3,
      vang: dir * (0.9 + Math.random() * 1.1) * power,
      vrad: 8 + Math.random() * 18 * power,
      r: 5 + Math.random() * 7,
      life: 1,
      dec: 0.8 + Math.random() * 0.6,
      c: C.dust[(Math.random() * 3) | 0],
    });
    if (dust.length > 140) dust.shift();
  }
  function touchdown(pl: Pl) {
    const x = pl.x,
      y = pl.y - pl.r * 1.12 + 2;
    waves.push({ pl, x, y, r: 3, v: 95, a: 1 }, { pl, x, y, r: 1, v: 55, a: 0.8 });
    for (let i = 0; i < 18; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2,
        v = 40 + Math.random() * 90;
      sparks.push({
        x,
        y: y - 2,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        life: 1,
      });
    }
    for (let i = 0; i < 16; i++) kick(pl, i % 2 ? 1 : -1, 1.5);
    flash = { pl, a: 1 };
  }
  function pad(pl: Pl, s: number, dt: number) {
    const x = pl.x,
      y = pl.y - pl.r * 1.12 + 3,
      sc = clamp(pl.r / 60, 0.6, 1.4);
    ctx.globalCompositeOperation = C.mix;
    if (flash) {
      glow(x, y, 46 * sc, '255,220,190', flash.a * 0.55);
      flash.a -= dt * 1.8;
      if (flash.a <= 0) flash = null;
    }
    ctx.save();
    ctx.beginPath();
    ctx.arc(pl.x, pl.y, pl.r * 1.16, 0, 7);
    ctx.clip();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.283,
        on = clamp((s - 0.35 - i * 0.07) / 0.15, 0, 1);
      const lx = x + Math.cos(a) * 30 * sc,
        ly = y + 7 * sc + Math.sin(a) * 8 * sc;
      glow(lx, ly, 7, i % 2 ? C.gold : C.ring, on * (0.55 + 0.45 * Math.sin(t * 4 - i * 0.8)));
      ctx.fillStyle = `rgba(255,250,240,${on})`;
      ctx.beginPath();
      ctx.arc(lx, ly, 1, 0, 7);
      ctx.fill();
    }
    ctx.strokeStyle = `rgba(${C.gold},${clamp((s - 0.9) / 0.4, 0, 0.45)})`;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.ellipse(x, y + 7 * sc, 30 * sc, 8 * sc, 0, 0, 7);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over';
  }

  function frame(now: number) {
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    t += dt;
    C = root.getAttribute('data-theme') === 'night' ? PAL.night : PAL.day;
    ctx.clearRect(0, 0, W, H);
    csp = lerp(csp, Math.hypot(mx - pmx, my - pmy) / dt, 0.25);
    pmx = mx;
    pmy = my;
    if (blocked() && want) {
      want = false;
      root.classList.remove('rk-on');
    }
    vis = lerp(vis, want ? 1 : 0, 1 - Math.pow(0.0004, dt));

    // farenin altındaki gezegen
    const tg = want ? src.cursorTarget() : null;
    const ok = tg && tg.r > 6 && tg.r < MAX_R ? tg : null;
    if ((ok ? ok.id : null) !== hoverId) {
      if (landed && hover) {
        lift = 0.4;
        liftFrom = { x: rk.x, y: rk.y, pl: hover };
        for (let i = 0; i < 26; i++) kick(hover, i % 2 ? 1 : -1, 1.3);
      }
      hoverId = ok ? ok.id : null;
      lockT = 0;
      landed = false;
      from = null;
    }
    if (ok) {
      hover = { x: ok.x, y: ok.y, r: ok.r };
      lockT += dt;
    } else if (!lift) hover = null;
    L = lerp(L, ok ? 1 : 0, 1 - Math.pow(0.0005, dt));

    // ---- yörünge kilidi halkası ----
    ctx.globalCompositeOperation = C.mix;
    const e = ease(L),
      cx = ok ? lerp(mx, ok.x, e) : mx,
      cy = ok ? lerp(my, ok.y, e) : my;
    const R = ok ? lerp(16, ok.r + 22, e) : 16,
      rot = t * 0.9;
    const fade = (ok && lockT > 1.8 ? clamp(1 - (lockT - 1.8) / 0.8, 0.25, 1) : 1) * vis;
    ctx.lineCap = 'round';
    ctx.strokeStyle = `rgba(${C.ring},${0.85 * fade})`;
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(cx, cy, R, rot + i * 2.094, rot + i * 2.094 + 1.4);
      ctx.stroke();
    }
    if (L > 0.05) {
      ctx.strokeStyle = `rgba(${C.dot},${0.6 * L * fade})`;
      ctx.setLineDash([2, 6]);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, R + 9, -rot * 1.4, -rot * 1.4 + 6.28);
      ctx.stroke();
      ctx.setLineDash([]);
      for (let i = 0; i < 4; i++) {
        const a = i * 1.5708 + rot * 0.3;
        ctx.strokeStyle = `rgba(${C.gold},${L * fade})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (R + 14), cy + Math.sin(a) * (R + 14));
        ctx.lineTo(cx + Math.cos(a) * (R + 22), cy + Math.sin(a) * (R + 22));
        ctx.stroke();
      }
      if (ctx.createConicGradient && lockT < 1.8) {
        const sw = ctx.createConicGradient(t * 2.4, cx, cy);
        sw.addColorStop(0, `rgba(${C.sweep},${0.2 * L * vis})`);
        sw.addColorStop(0.12, `rgba(${C.sweep},0)`);
        sw.addColorStop(1, `rgba(${C.sweep},0)`);
        ctx.fillStyle = sw;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, 7);
        ctx.fill();
      }
      ctx.strokeStyle = `rgba(${C.gold},${0.95 * fade})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(cx, cy, R + 4, -1.5708, -1.5708 + clamp(lockT / 0.9, 0, 1) * 6.283);
      ctx.stroke();
    } else glow(cx, cy, 4, C.ring, 0.9 * vis);
    ctx.globalCompositeOperation = 'source-over';

    // ---- roketin hedefi ----
    const oa = t * 2.2;
    let tx = cx + Math.cos(oa) * R,
      ty = cy + Math.sin(oa) * R,
      ta = oa + Math.PI,
      flame = 0.55,
      legs = 0,
      k = ok ? 0.5 : 1,
      beacon = 0,
      squash = 0,
      chase = false;
    if (lift > 0 && liftFrom) {
      // kalkış: dik yükselir, yükselirken burnunu imlece çevirir
      lift = Math.max(0, lift - dt);
      const p = 1 - lift / 0.4;
      const upx = liftFrom.x,
        upy = liftFrom.y - easeOut(p) * 46;
      tx = lerp(upx, tx, p * p * 0.35);
      ty = lerp(upy, ty, p * p * 0.35);
      ta = lerp(0, Math.atan2(cy - upy, cx - upx) + Math.PI / 2, p * p);
      flame = 1.2;
      legs = 1 - p * 2;
      k = 1;
      if (Math.random() < 0.5) kick(liftFrom.pl, Math.random() < 0.5 ? 1 : -1, 0.8);
    } else if (ok && lockT > 0.9) {
      const surf = ok.y - ok.r * 1.12,
        topX = ok.x,
        topY = surf - FOOT * S;
      const T1 = 0.9,
        T2 = 1.75,
        T3 = 2.75;
      if (lockT < T2) {
        // yaklaşma: kavis çizerek pistin üstüne
        const p = ease((lockT - T1) / (T2 - T1));
        if (!from) from = { x: rk.x, y: rk.y };
        const bx = ok.x + ok.r * 1.1,
          by = surf - 95,
          ex = topX,
          ey = topY - 62;
        tx = bez(from.x, bx, ex, p);
        ty = bez(from.y, by, ey, p);
        const q = Math.min(1, p + 0.04);
        ta = lerp(
          Math.atan2(bez(from.y, by, ey, q) - ty, bez(from.x, bx, ex, q) - tx) + Math.PI / 2,
          0,
          clamp((p - 0.55) / 0.45, 0, 1),
        );
        flame = 1;
        k = 0.5;
      } else if (lockT < T3) {
        // alçalma: motor aşağı, yavaşlayarak; yere yaklaşınca toz kalkar, ayaklar açılır
        const p = (lockT - T2) / (T3 - T2);
        tx = topX + Math.sin(t * 9) * (1 - p) * 0.8;
        ty = lerp(topY - 62, topY, easeOut(p));
        ta = 0;
        k = 1;
        flame = lerp(1.1, 0.55, p);
        legs = clamp((p - 0.45) / 0.4, 0, 1);
        const alt = topY - ty;
        if (alt < 42) {
          kick(ok, 1, 1 - alt / 42);
          kick(ok, -1, 1 - alt / 42);
        }
      } else {
        if (!landed) {
          landed = true;
          landAt = t;
          touchdown(ok);
        }
        const s = t - landAt;
        tx = topX;
        ty = topY;
        ta = 0;
        k = 1;
        legs = 1;
        flame = Math.max(0, 0.5 - s * 2.5);
        squash = s < 0.32 ? Math.sin((s / 0.32) * Math.PI) * 0.09 : 0;
        beacon = s > 0.4 ? (Math.sin(t * 5) > 0.3 ? 0.9 : 0.15) : 0;
        pad(ok, s, dt);
      }
    } else chase = true;

    // ---- toz, dalga, kıvılcım ----
    dust = dust.filter((d) => (d.life -= dt * d.dec) > 0);
    for (const d of dust) {
      d.ang += d.vang * dt;
      d.vang *= Math.pow(0.25, dt);
      d.rad += d.vrad * dt;
      d.vrad *= Math.pow(0.3, dt);
      const x = d.pl.x + Math.cos(d.ang) * d.rad,
        y = d.pl.y + Math.sin(d.ang) * d.rad,
        r = d.r * (1.6 - d.life);
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${d.c},${0.42 * d.life})`);
      g.addColorStop(1, `rgba(${d.c},0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 7);
      ctx.fill();
    }
    ctx.globalCompositeOperation = C.mix;
    waves = waves.filter((w) => (w.a -= dt * 1.1) > 0);
    for (const w of waves) {
      w.r += dt * w.v;
      ctx.save();
      ctx.beginPath();
      ctx.arc(w.pl.x, w.pl.y, w.pl.r * 1.16, 0, 7);
      ctx.clip();
      ctx.strokeStyle = C === PAL.night ? `rgba(255,225,240,${w.a * 0.9})` : `rgba(255,255,255,${w.a})`;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(w.x, w.y, w.r, w.r * 0.3, 0, 0, 7);
      ctx.stroke();
      ctx.restore();
    }
    sparks = sparks.filter((s) => (s.life -= dt * 1.6) > 0);
    for (const s of sparks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 160 * dt;
      glow(s.x, s.y, 3.2, C.gold, s.life);
    }
    ctx.globalCompositeOperation = 'source-over';

    // ---- roket: uzaktaysa ışınlanmaz, imlecin hızına yakın bir hızla uçar ----
    const ddx = tx - rk.x,
      ddy = ty - rk.y,
      dd = Math.hypot(ddx, ddy);
    if (chase && dd > 26) {
      const v = Math.min(dd * 7, Math.max(380, csp * 1.15));
      rk.x += (ddx / dd) * v * dt;
      rk.y += (ddy / dd) * v * dt;
      ta = Math.atan2(ddy, ddx) + Math.PI / 2;
      flame = 1;
    } else {
      const kk = k >= 1 ? 1 : 1 - Math.pow(1 - k, dt * 60);
      rk.x = lerp(rk.x, tx, kk);
      rk.y = lerp(rk.y, ty, kk);
    }
    rk.a += angTo(rk.a, ta) * Math.min(1, 10 * dt);
    rk.flame = lerp(rk.flame, flame, 0.25);
    rk.legs = lerp(rk.legs, Math.max(0, legs), 0.22);
    if (vis > 0.01) rocket(rk.x, rk.y, rk.a, rk.flame, rk.legs, beacon, squash, vis);

    // ekranda hiçbir şey kalmadıysa döngüyü durdur (boşta işlemci harcamasın)
    if (!want && vis < 0.01 && !dust.length && !waves.length && !sparks.length && !lift) {
      ctx.clearRect(0, 0, W, H);
      running = false;
      return;
    }
    requestAnimationFrame(frame);
  }
}
