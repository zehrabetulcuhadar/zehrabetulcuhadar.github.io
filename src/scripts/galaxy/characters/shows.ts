import * as THREE from 'three';
import { DOT } from '../sky';
import type { CharacterState } from './kit';
import { roundRect } from './forge';

/**
 * "Canlandır" gösterileri: her gezegenin tıklanınca oynayan, konusuna özel büyük sahnesi.
 * Parçalar gezegenin DIŞINDA, çevresinde oynar ki her ekran boyutunda net görünsün.
 * İlk tıklamada kurulur (açılışa yük bindirmez), oynamadığı sürece gizlidir (çizim maliyeti sıfır).
 * İki katman var: F = her zaman kameraya dönük düzlem (yazılar, dizilimler), W = gezegenle dönen 3B uzay.
 * Ölçüler gezegen yarıçapı 0.95 kabulüyle; yatayda ±1.55'i, dikeyde ±1.75'i geçmemeye çalışır (telefon ekranı).
 */

export type ShowFn = (tau: number, s: CharacterState) => void;
const pendingFx: ((tau: number, t: number, night: number) => void)[] = [];
type Play = (tau: number, t: number, night: number) => void;

const R = 0.95;
const TAU = Math.PI * 2;
const YA = new THREE.Vector3(0, 1, 0);
const c01 = (x: number) => Math.min(1, Math.max(0, x));
const seg = (a: number, b: number, x: number) => c01((x - a) / (b - a));
const sm = (a: number, b: number, x: number) => {
  const u = seg(a, b, x);
  return u * u * (3 - 2 * u);
};
/** 0→1, hafif taşarak oturur. */
const back = (u: number) => {
  const v = c01(u) - 1;
  return 1 + 2.7 * v * v * v + 1.7 * v * v;
};
const elastic = (x: number) =>
  x <= 0 ? 0 : x >= 1 ? 1 : Math.pow(2, -9 * x) * Math.sin(((x * 10 - 0.75) * TAU) / 3) + 1;
/** a..b arasında açılır, c..d arasında kapanır. */
const bell = (a: number, b: number, c: number, d: number, x: number) => sm(a, b, x) * (1 - sm(c, d, x));
const isEN = () => document.documentElement.lang === 'en';

const INK = '#2A1B33';
const SANS = '"Winky Sans", system-ui, sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, Menlo, Consolas, monospace';
const SERIF = 'Georgia, "Times New Roman", serif';

/** Gösteriyi tembel kurar; kameraya dönük katmanı her karede çevirir. */
export function lazyShow(root: THREE.Object3D, build: (F: THREE.Group, W: THREE.Group, m: boolean) => Play): ShowFn {
  let play: Play | null = null;
  let F: THREE.Group, W: THREE.Group;
  let on = false;
  let narrow = false;
  const v = new THREE.Vector3();
  return (tau, s) => {
    if (tau < 0 || s.reduce) {
      if (on) {
        F.visible = W.visible = false;
        on = false;
      }
      return;
    }
    // telefonda (dar ekran) bilgi kartı gezegenin altını örter: alt yazılar yukarı alınır
    const cam = s.camera as THREE.PerspectiveCamera;
    const nw = (cam.aspect ?? 1.5) < 0.85;
    if (play && nw !== narrow && tau < 0.1) {
      root.remove(F, W);
      play = null;
      on = false;
    }
    if (!play) {
      narrow = nw;
      F = new THREE.Group();
      W = new THREE.Group();
      root.add(F, W);
      pendingFx.length = 0;
      const base = build(F, W, narrow);
      const fx = pendingFx.splice(0);
      play = fx.length ? (a, b, c) => (base(a, b, c), fx.forEach((f) => f(a, b, c))) : base;
    }
    if (!on) {
      on = true;
      F.visible = W.visible = true;
    }
    root.worldToLocal(cam.getWorldPosition(v));
    F.rotation.y = Math.atan2(v.x, v.z);
    play(tau, s.t, s.night);
  };
}
/** Alt yazı satırının yüksekliği: masaüstünde gezegenin altı, telefonda (kart altı örttüğü için) gezegenin üstü. */
const capY = (m: boolean) => (m ? 1.88 : -1.4);

/* ------------------------------------------------------------------ yazı / simge sprite'ları */

interface GOpt {
  color?: string;
  stroke?: string | null;
  bg?: string;
  border?: string;
  font?: string;
  weight?: string;
  /** dünya biriminde yükseklik */
  h?: number;
}
const texCache = new Map<string, { tex: THREE.Texture; a: number }>();
function textTex(text: string, o: GOpt) {
  const key = [text, o.color, o.stroke, o.bg, o.border, o.font, o.weight].join('|');
  let e = texCache.get(key);
  if (e) return e;
  const px = 88;
  const font = `${o.weight ?? '700'} ${px}px ${o.font ?? SANS}`;
  const c = document.createElement('canvas');
  let x = c.getContext('2d')!;
  x.font = font;
  const tw = Math.max(px * 0.3, x.measureText(text).width);
  const pad = o.bg ? px * 0.42 : px * 0.2;
  c.width = Math.ceil(tw + pad * 2);
  c.height = Math.ceil(px * (o.bg ? 1.55 : 1.4));
  x = c.getContext('2d')!;
  x.font = font;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.lineJoin = 'round';
  if (o.bg) {
    const b = o.border ? px * 0.07 : 0;
    const r = c.height * 0.36;
    x.beginPath();
    x.roundRect(b, b, c.width - b * 2, c.height - b * 2, r);
    x.fillStyle = o.bg;
    x.fill();
    if (o.border) {
      x.lineWidth = b * 1.6;
      x.strokeStyle = o.border;
      x.stroke();
    }
  }
  const stroke = o.stroke === undefined ? (o.bg ? null : INK) : o.stroke;
  if (stroke) {
    x.save();
    x.shadowColor = 'rgba(20,10,30,0.35)';
    x.shadowBlur = px * 0.07;
    x.shadowOffsetY = px * 0.045;
    x.lineWidth = px * 0.11;
    x.strokeStyle = stroke;
    x.strokeText(text, c.width / 2, c.height / 2 + px * 0.04);
    x.restore();
  }
  x.fillStyle = o.color ?? '#fff';
  x.fillText(text, c.width / 2, c.height / 2 + px * 0.04);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  e = { tex, a: c.width / c.height };
  texCache.set(key, e);
  return e;
}
/** Elle çizilen simge dokusu (yazı tipine bağlı kalmasın diye). */
function drawTex(key: string, w: number, h: number, draw: (x: CanvasRenderingContext2D, w: number, h: number) => void) {
  let e = texCache.get('draw|' + key);
  if (e) return e;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  e = { tex, a: w / h };
  texCache.set('draw|' + key, e);
  return e;
}
type Spr = THREE.Sprite & { userData: { w: number; h: number } };
function sprite(e: { tex: THREE.Texture; a: number }, h: number, parent?: THREE.Object3D): Spr {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: e.tex, transparent: true, depthWrite: false })) as Spr;
  s.userData.h = h;
  s.userData.w = h * e.a;
  s.scale.set(s.userData.w, h, 1);
  s.renderOrder = 4;
  s.visible = false;
  parent?.add(s);
  return s;
}
const glyph = (text: string, o: GOpt, parent?: THREE.Object3D) => sprite(textTex(text, o), o.h ?? 0.2, parent);
/** Sprite'ı ölçekle göster/gizle (kx, ky ayrı verilebilir). */
function sp(s: Spr, k: number, ky = k) {
  s.visible = k > 0.01 && ky > 0.01;
  if (s.visible) s.scale.set(s.userData.w * k, s.userData.h * ky, 1);
}
function swap(s: Spr, e: { tex: THREE.Texture; a: number }) {
  if (s.material.map === e.tex) return;
  s.material.map = e.tex;
  s.userData.w = s.userData.h * e.a;
}
/** Nesneyi ölçekle göster/gizle. */
function sh(o: THREE.Object3D, k: number) {
  o.visible = k > 0.01;
  if (o.visible) o.scale.setScalar(k);
}
/** a'dan b'ye uzayan ince çubuk (çizgi niyetine; her ekranda kalınlığı belli). */
function rule(parent: THREE.Object3D, mat: THREE.Material, a: THREE.Vector3, b: THREE.Vector3, th = 0.012) {
  const g = new THREE.BoxGeometry(1, th, th).translate(0.5, 0, 0);
  const m = new THREE.Mesh(g, mat);
  const d = b.clone().sub(a);
  const len = d.length();
  m.position.copy(a);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize());
  m.visible = false;
  parent.add(m);
  return {
    m,
    a,
    b,
    len,
    set(k: number) {
      m.visible = k > 0.005;
      if (m.visible) m.scale.set(len * k, 1, 1);
    },
  };
}
const flat = (color: THREE.ColorRepresentation, o: THREE.MeshBasicMaterialParameters = {}) =>
  new THREE.MeshBasicMaterial({ color, ...o });
const lit = (color: THREE.ColorRepresentation, o: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...o });
function canvasTex(w: number, h: number, draw: (x: CanvasRenderingContext2D, w: number, h: number) => void) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d')!, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function prng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Genişleyip sönen halka. */
function pulseRing(parent: THREE.Object3D, color: THREE.ColorRepresentation, th = 0.014) {
  const mat = flat(color, { transparent: true, depthWrite: false });
  const m = new THREE.Mesh(new THREE.TorusGeometry(1, th, 6, 72), mat);
  m.visible = false;
  parent.add(m);
  return {
    m,
    mat,
    /** u 0..1 */
    set(u: number, r0: number, r1: number, op = 0.9) {
      m.visible = u > 0 && u < 1;
      if (!m.visible) return;
      m.scale.setScalar(r0 + (r1 - r0) * (1 - Math.pow(1 - u, 2)));
      mat.opacity = op * (1 - u) * Math.min(1, u * 8);
    },
  };
}

/* ------------------------------------------------------------------ ışıltı patlaması + malzemeli levhalar */

function glintTex() {
  return drawTex('glint', 96, 96, (x) => {
    const g = x.createRadialGradient(48, 48, 0, 48, 48, 46);
    g.addColorStop(0, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 96, 96);
    x.fillStyle = '#fff';
    x.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU - Math.PI / 2;
      const r = i % 2 ? 7 : 44;
      x[i ? 'lineTo' : 'moveTo'](48 + Math.cos(a) * r, 48 + Math.sin(a) * r);
    }
    x.closePath();
    x.fill();
  });
}
/**
 * Sahnenin doruk anında merkezden saçılan ışıltılar (gezegenin kendi renklerinde).
 * Gösterinin kurulumunda çağrılır; oynatmayı lazyShow üstlenir.
 */
function sparkle(
  parent: THREE.Object3D,
  cols: string[],
  at: THREE.Vector3,
  rad: number,
  t0: number,
  n = 14,
  size = 0.17,
) {
  const e = glintTex();
  const rnd = prng(Math.round(t0 * 100) + n);
  const items = Array.from({ length: n }, (_, i) => {
    const s = sprite(e, size * (0.55 + rnd() * 0.9), parent);
    s.material.color.set(cols[i % cols.length]);
    s.renderOrder = 5;
    const a = (i / n) * TAU + rnd() * 0.5;
    return {
      s,
      dx: Math.cos(a) * (0.55 + rnd() * 0.45),
      dy: Math.sin(a) * (0.55 + rnd() * 0.45),
      d: rnd() * 0.25,
      sp: 1 + rnd() * 2,
    };
  });
  pendingFx.push((tau, t) => {
    items.forEach(({ s, dx, dy, d, sp: spin }, i) => {
      const u = seg(t0 + d, t0 + d + 0.95, tau);
      const k = 1 - Math.pow(1 - u, 3);
      s.position.set(at.x + dx * rad * k, at.y + dy * rad * k - u * u * 0.12, at.z + 0.05);
      s.material.rotation = t * spin + i;
      sp(s, Math.sin(u * Math.PI) * (0.8 + Math.sin(t * 14 + i * 2) * 0.2));
    });
  });
}

type Plate = 'keycap' | 'sign' | 'sign2' | 'brass' | 'ok' | 'err' | 'ceramic' | 'post' | 'console' | 'consoleOk';
/** Gezegenin malzemesine uyan kabartmalı levha/tuş dokusu (yazı gömme, kenar pahlı, üstten ışık). */
function plateTex(text: string, kind: Plate, font = MONO) {
  const P = {
    keycap: {
      top: '#F4EDDC',
      bot: '#D8CDB4',
      side: '#A99C82',
      edge: '#6F6552',
      ink: '#2B2A26',
      hi: 'rgba(255,255,255,0.9)',
    },
    sign: {
      top: '#1F5A45',
      bot: '#12382B',
      side: '#0B241B',
      edge: '#D9B45A',
      ink: '#F1D48A',
      hi: 'rgba(255,255,255,0.18)',
    },
    sign2: {
      top: '#8E2A2A',
      bot: '#5F1717',
      side: '#3A0D0D',
      edge: '#D9B45A',
      ink: '#FBE7B0',
      hi: 'rgba(255,255,255,0.18)',
    },
    brass: {
      top: '#E3BE6C',
      bot: '#B08232',
      side: '#6E4D1A',
      edge: '#5A3E14',
      ink: '#3A2710',
      hi: 'rgba(255,255,255,0.55)',
    },
    ok: {
      top: '#3E9B6C',
      bot: '#1F6B46',
      side: '#12402B',
      edge: '#C9973F',
      ink: '#EFFFF5',
      hi: 'rgba(255,255,255,0.3)',
    },
    ceramic: {
      top: '#FFFFFF',
      bot: '#ECE6F7',
      side: '#B9A8E6',
      edge: '#8E6FE0',
      ink: '#43288F',
      hi: 'rgba(255,255,255,0.95)',
    },
    post: {
      top: '#FBF4E2',
      bot: '#EFE3C6',
      side: '#B9A988',
      edge: '#C8372F',
      ink: '#24356B',
      hi: 'rgba(255,255,255,0.8)',
    },
    console: {
      top: '#1B2A4D',
      bot: '#0E1730',
      side: '#060B18',
      edge: '#38D6E8',
      ink: '#BFF3FA',
      hi: 'rgba(120,230,255,0.35)',
    },
    consoleOk: {
      top: '#174634',
      bot: '#0C2A1E',
      side: '#05140E',
      edge: '#5BE39A',
      ink: '#D2FBE3',
      hi: 'rgba(140,255,190,0.35)',
    },
    err: {
      top: '#C4473F',
      bot: '#8A2420',
      side: '#541210',
      edge: '#C9973F',
      ink: '#FFF0EC',
      hi: 'rgba(255,255,255,0.3)',
    },
  }[kind];
  const px = 84;
  const f = `700 ${px}px ${font}`;
  const m = document.createElement('canvas').getContext('2d')!;
  m.font = f;
  const tw = m.measureText(text).width;
  const H = Math.round(px * 1.7);
  const W = Math.round(Math.max(H * (kind === 'keycap' ? 0.96 : 0.9), tw + px * 0.9));
  return drawTex(`plate|${kind}|${font}|${text}`, W, H, (x) => {
    const d = px * 0.16; // kalınlık (alt kenar)
    const r = kind === 'keycap' ? px * 0.26 : px * 0.2;
    x.shadowColor = 'rgba(20,10,30,0.35)';
    x.shadowBlur = px * 0.08;
    x.shadowOffsetY = px * 0.04;
    x.fillStyle = P.side;
    x.beginPath();
    x.roundRect(6, 6 + d, W - 12, H - 12 - d, r);
    x.fill();
    x.shadowColor = 'transparent';
    const g = x.createLinearGradient(0, 6, 0, H - d);
    g.addColorStop(0, P.top);
    g.addColorStop(1, P.bot);
    x.fillStyle = g;
    x.beginPath();
    x.roundRect(6, 6, W - 12, H - 12 - d, r);
    x.fill();
    x.lineWidth = px * 0.05;
    x.strokeStyle = P.edge;
    x.stroke();
    if (kind !== 'keycap') {
      // iç çerçeve + köşe perçinleri
      x.lineWidth = px * 0.03;
      x.beginPath();
      x.roundRect(6 + px * 0.13, 6 + px * 0.13, W - 12 - px * 0.26, H - 12 - d - px * 0.26, r * 0.6);
      x.stroke();
    }
    if (kind === 'brass' || kind === 'ok' || kind === 'err') {
      x.fillStyle = P.edge;
      for (const [cx, cy] of [
        [0.2, 0.2],
        [W / px - 0.2, 0.2],
        [0.2, (H - d) / px - 0.2],
        [W / px - 0.2, (H - d) / px - 0.2],
      ]) {
        x.beginPath();
        x.arc(cx * px + (cx < 1 ? 6 : -6), cy * px + (cy < 1 ? 6 : -6), px * 0.045, 0, TAU);
        x.fill();
      }
    }
    // üst parlama
    x.fillStyle = P.hi;
    x.beginPath();
    x.roundRect(6 + r * 0.6, 6 + px * 0.07, W - 12 - r * 1.2, px * 0.07, px * 0.035);
    x.fill();
    x.font = f;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    const cy = (H - d) / 2 + px * 0.06;
    x.fillStyle = kind === 'keycap' || kind === 'brass' ? 'rgba(255,255,255,0.55)' : 'rgba(0,0,0,0.4)';
    x.fillText(text, W / 2, cy + px * 0.035);
    x.fillStyle = P.ink;
    x.fillText(text, W / 2, cy);
  });
}
const plate = (text: string, kind: Plate, h: number, parent?: THREE.Object3D, font = MONO) =>
  sprite(plateTex(text, kind, font), h, parent);

/* ================================================================== BASICS */
/** İkili sayılar gezegenden sarmal çizerek çıkar, tepede dizilir ve "Hello, world!" olur. */
export const basicsShow = (root: THREE.Object3D) =>
  lazyShow(root, (F) => {
    const TEXT = 'Hello, world!';
    const n = TEXT.length;
    const bitT = [0, 1].map((b) => textTex(String(b), { font: MONO, color: '#7DF59B', stroke: '#0C2416' }));
    const act = [...TEXT].map((ch, i) => {
      const bit = sprite(bitT[i % 2], 0.24, F);
      const let_ = ch === ' ' ? null : plate(ch, 'keycap', 0.3, F);
      const row = i < 6 ? 0 : 1;
      const j = row ? i - 7 : i;
      const slot = new THREE.Vector3((j - 2.5) * 0.275 + (row ? 0.07 : -0.07), row ? 1.3 : 1.62, 0.5);
      return { bit, let_, slot, a0: i * 2.4 };
    });
    const cursor = glyph('▮', { font: MONO, color: '#7DF59B', stroke: '#0C2416', h: 0.3 }, F);
    const extra = Array.from({ length: 16 }, (_, i) => ({ s: sprite(bitT[i % 2], 0.17, F), a0: i * 1.7 + 0.5 }));
    sparkle(F, ['#7DF59B', '#FFF4CF', '#E9C46A'], new THREE.Vector3(0, 1.46, 0.5), 1.1, 2.35);
    const p = new THREE.Vector3();
    const helix = (u: number, a0: number, out: THREE.Vector3) => {
      const a = a0 + u * TAU * 1.2;
      const rr = 0.3 + 1.05 * Math.sin(u * Math.PI * 0.5);
      return out.set(Math.sin(a) * rr, -0.75 + u * 1.7, Math.cos(a) * rr);
    };
    return (tau, t) => {
      const flick = Math.floor(t * 9);
      act.forEach(({ bit, let_, slot, a0 }, i) => {
        const u = sm(0.15 + i * 0.05, 1.5 + i * 0.03, tau);
        const v = sm(1.35 + i * 0.03, 1.95 + i * 0.03, tau);
        helix(u, a0, p).lerp(slot, v);
        const out = sm(3.2 + i * 0.03, 3.55 + i * 0.03, tau);
        p.y += Math.sin(t * 5 + i * 0.6) * 0.022 * v - out * 0.25;
        const k = seg(2.05 + i * 0.045, 2.3 + i * 0.045, tau);
        swap(bit, bitT[(flick + i) % 2]);
        bit.position.copy(p);
        sp(bit, Math.min(1, u * 6) * (1 - c01(k * 2)), Math.min(1, u * 6));
        if (let_) {
          let_.position.copy(p);
          sp(let_, back(c01(k * 2 - 1)) * (1 - out), 1 - out);
        }
      });
      const cu = tau > 2.75 && tau < 3.3 && Math.floor(t * 3.2) % 2 === 0 ? 1 : 0;
      cursor.position.copy(act[n - 1].slot).add(p.set(0.26, 0, 0));
      sp(cursor, cu);
      extra.forEach(({ s, a0 }, i) => {
        const u = seg(0.1 + i * 0.07, 1.5 + i * 0.07, tau);
        helix(u, a0, s.position).multiplyScalar(1.12);
        swap(s, bitT[(flick + i * 3) % 2]);
        sp(s, Math.sin(u * Math.PI));
      });
    };
  });

/* ================================================================== AI */
/** Gövdedeki sinir ağı yüzeyden kalkar, sinyal katman katman yukarı koşar, robot yanıtını söyler. */
export const aiShow = (root: THREE.Object3D) =>
  lazyShow(root, (F) => {
    const LAYERS = [3, 4, 4, 3];
    const YS = [-0.78, -0.26, 0.28, 0.8];
    const RS = 1.3;
    const nodes: { m: THREE.Mesh; h: THREE.Sprite; p: THREE.Vector3; L: number; mat: THREE.MeshStandardMaterial }[] =
      [];
    const ng = new THREE.SphereGeometry(0.06, 14, 10);
    LAYERS.forEach((cnt, L) => {
      for (let k = 0; k < cnt; k++) {
        const phi = (k - (cnt - 1) / 2) * (1.5 / cnt);
        const rho = Math.sqrt(RS * RS - YS[L] * YS[L]);
        const p = new THREE.Vector3(Math.sin(phi) * rho, YS[L], Math.cos(phi) * rho);
        const mat = lit('#B79BF5', { roughness: 0.25, metalness: 0.1 });
        const m = new THREE.Mesh(ng, mat);
        m.position.copy(p);
        const h = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: DOT,
            color: '#C9A8FF',
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          }),
        );
        h.position.copy(p);
        F.add(m, h);
        nodes.push({ m, h, p, L, mat });
      }
    });
    const OUT = new THREE.Vector3(0.35, 1.36, 0.5);
    const outMat = lit('#FFD45E', { roughness: 0.25, metalness: 0.2 });
    const outN = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 10), outMat);
    outN.position.copy(OUT);
    F.add(outN);
    const edges: { a: THREE.Vector3; b: THREE.Vector3; L: number; q: THREE.Quaternion; len: number }[] = [];
    const addE = (a: THREE.Vector3, b: THREE.Vector3, L: number) => {
      const d = b.clone().sub(a);
      edges.push({ a, b, L, len: d.length(), q: new THREE.Quaternion().setFromUnitVectors(YA, d.normalize()) });
    };
    for (let L = 0; L < 3; L++)
      nodes
        .filter((x) => x.L === L)
        .forEach((a) => nodes.filter((x) => x.L === L + 1).forEach((b) => addE(a.p, b.p, L)));
    nodes.filter((x) => x.L === 3).forEach((a) => addE(a.p, OUT, 3));
    const eMesh = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.007, 0.007, 1, 5).translate(0, 0.5, 0),
      flat('#8E6FE0', { transparent: true, opacity: 0.5, depthWrite: false }),
      edges.length,
    );
    const pMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 8, 6), flat('#FFF1B8'), edges.length);
    eMesh.frustumCulled = pMesh.frustumCulled = false;
    F.add(eMesh, pMesh);
    const en = isEN();
    const dots = plate('· · ·', 'ceramic', 0.26, F, SANS);
    const say = plate(en ? 'Hello, Zero!' : 'Merhaba, Zero!', 'ceramic', 0.3, F, SANS);
    const BUB = new THREE.Vector3(0.62, 1.58, 0.6);
    dots.position.copy(BUB);
    say.position.copy(BUB);
    sparkle(F, ['#C9A8FF', '#FFD45E', '#FFFFFF'], new THREE.Vector3(0.62, 1.58, 0.6), 0.75, 2.72);
    const d = new THREE.Object3D();
    const one = new THREE.Vector3(1, 1, 1);
    const cA = new THREE.Color('#8E6FE0');
    const cB = new THREE.Color('#FFF6D8');
    const WAVES = [0.95, 1.45, 1.95];
    const STEP = 0.24;
    return (tau, t, night) => {
      const gone = sm(3.45, 3.9, tau);
      let outFlash = 0;
      nodes.forEach(({ m, h, L, mat }, i) => {
        const k = back(seg(0.1 + L * 0.14 + (i % 4) * 0.03, 0.5 + L * 0.14 + (i % 4) * 0.03, tau)) * (1 - gone);
        let fl = 0;
        for (const w of WAVES)
          fl = Math.max(fl, bell(w + L * STEP - 0.06, w + L * STEP, w + L * STEP + 0.05, w + L * STEP + 0.3, tau));
        mat.color.copy(cA).lerp(cB, fl);
        mat.emissive.copy(mat.color).multiplyScalar(0.45 + fl * 0.5);
        sh(m, k * (1 + fl * 0.5));
        h.visible = k > 0.01;
        h.scale.setScalar(0.22 + fl * 0.3);
        h.material.opacity = (0.15 + night * 0.5) * k * (0.5 + fl);
      });
      for (const w of WAVES)
        outFlash = Math.max(
          outFlash,
          bell(w + 4 * STEP - 0.06, w + 4 * STEP, w + 4 * STEP + 0.1, w + 4 * STEP + 0.4, tau),
        );
      sh(outN, back(seg(0.6, 0.95, tau)) * (1 - gone) * (1 + outFlash * 0.6));
      outMat.color.set('#E9A63A').lerp(cB, outFlash);
      outMat.emissive.copy(outMat.color).multiplyScalar(0.4 + outFlash * 0.5);
      edges.forEach((e, i) => {
        const g = sm(0.35 + e.L * 0.14, 0.8 + e.L * 0.14, tau) * (1 - gone);
        d.position.copy(e.a);
        d.quaternion.copy(e.q);
        d.scale.set(1, Math.max(0.0001, e.len * g), 1);
        d.updateMatrix();
        eMesh.setMatrixAt(i, d.matrix);
        let u = -1;
        for (const w of WAVES) {
          const x = (tau - (w + e.L * STEP)) / STEP;
          if (x > 0 && x < 1) u = x;
        }
        d.position.copy(e.a).lerp(e.b, Math.max(0, u));
        d.quaternion.identity();
        d.scale.copy(one).multiplyScalar(u < 0 ? 0.0001 : 1);
        d.updateMatrix();
        pMesh.setMatrixAt(i, d.matrix);
      });
      eMesh.instanceMatrix.needsUpdate = pMesh.instanceMatrix.needsUpdate = true;
      const kd = bell(2.05, 2.25, 2.6, 2.7, tau);
      sp(dots, back(kd) * (0.94 + Math.sin(t * 12) * 0.06));
      sp(say, back(seg(2.7, 2.95, tau)) * (1 - sm(3.6, 3.9, tau)));
    };
  });

/* ================================================================== ENGLISH */
/** H-E-L-L-O harfleri vitrinden fırlayıp gezegenin üstünde kemer olur, sonra S-E-L-A-M'a çevrilir. */
export const englishShow = (root: THREE.Object3D) =>
  lazyShow(root, (F, _W, m) => {
    const A = 'HELLO';
    const B = isEN() ? 'HELLO' : 'SELAM';
    const act = [...A].map((ch, i) => {
      const th = ((126 - i * 18) * Math.PI) / 180;
      const slot = new THREE.Vector3(Math.cos(th) * 1.5, Math.sin(th) * 1.5 - 0.02, 0.5);
      const a = plate(ch, 'sign', 0.4, F, SERIF);
      const b = plate(B[i], 'sign2', 0.4, F, SERIF);
      a.material.rotation = b.material.rotation = th - Math.PI / 2;
      return { a, b, slot };
    });
    const hint = glyph(
      isEN() ? '/həˈləʊ/' : 'hello = selam',
      { font: SERIF, weight: 'italic 700', bg: '#12382B', color: '#FFF3D6', h: 0.17 },
      F,
    );
    hint.position.set(0, m ? 1.95 : -1.32, 0.6);
    sparkle(F, ['#F1D48A', '#FFF3D6', '#D9B45A'], new THREE.Vector3(0, 1.4, 0.55), 1.2, 2.15);
    const src = new THREE.Vector3(0, 0.05, 0.9);
    const p = new THREE.Vector3();
    return (tau, t) => {
      act.forEach(({ a, b, slot }, i) => {
        const t0 = 0.2 + i * 0.15;
        const u = seg(t0, t0 + 0.55, tau);
        const out = sm(3.3 + i * 0.06, 3.7 + i * 0.06, tau);
        p.copy(src).lerp(slot, u * (1 - out));
        p.addScaledVector(slot, Math.sin(u * Math.PI) * 0.22 * (1 - out));
        const land = c01((tau - t0 - 0.55) / 0.5);
        const sq = u >= 1 ? Math.sin(land * TAU * 1.5) * Math.exp(-4 * land) * 0.3 : 0;
        p.y += Math.sin(t * 4 + i * 0.9) * 0.02;
        const f = seg(1.95 + i * 0.1, 2.25 + i * 0.1, tau);
        const base = Math.min(1, u * 4) * (1 - out);
        a.position.copy(p);
        b.position.copy(p);
        sp(a, base * (1 - c01(f * 2)) * (1 + sq), base * (1 - sq));
        const pop = back(c01(f * 2 - 1));
        sp(b, base * pop, base * (0.6 + 0.4 * pop));
      });
      sp(hint, back(seg(2.5, 2.8, tau)) * (1 - sm(3.3, 3.6, tau)));
    };
  });

/* ================================================================== CONTACT */
function envelopeTex() {
  return canvasTex(128, 88, (x, w, h) => {
    x.fillStyle = '#F7F0DD';
    x.fillRect(0, 0, w, h);
    const cols = ['#D8433B', '#F7F0DD', '#2F4C8F', '#F7F0DD'];
    for (let i = -2; i < 26; i++) {
      x.fillStyle = cols[(i + 4) % 4];
      x.beginPath();
      x.moveTo(i * 8, 0);
      x.lineTo(i * 8 + 8, 0);
      x.lineTo(i * 8 + 2, 7);
      x.lineTo(i * 8 - 6, 7);
      x.fill();
      x.beginPath();
      x.moveTo(i * 8, h - 7);
      x.lineTo(i * 8 + 8, h - 7);
      x.lineTo(i * 8 + 2, h);
      x.lineTo(i * 8 - 6, h);
      x.fill();
    }
    x.strokeStyle = 'rgba(110,90,60,0.7)';
    x.lineWidth = 2.5;
    x.beginPath();
    x.moveTo(2, 8);
    x.lineTo(w / 2, h * 0.58);
    x.lineTo(w - 2, 8);
    x.stroke();
    x.fillStyle = '#C8372F';
    x.beginPath();
    x.arc(w / 2, h * 0.58, 9, 0, TAU);
    x.fill();
  });
}
/** Posta kutusundan zarf sürüsü fırlar, gezegenin çevresinde tam bir tur atıp kutuya geri dalar. */
export const contactShow = (root: THREE.Object3D, box: THREE.Vector3) =>
  lazyShow(root, (_F, W) => {
    const N = 14;
    const emap = envelopeTex();
    const mat = new THREE.MeshStandardMaterial({
      map: emap,
      emissiveMap: emap,
      emissive: '#ffffff',
      emissiveIntensity: 0.4,
      roughness: 0.9,
      side: THREE.DoubleSide,
    });
    const geo = new THREE.PlaneGeometry(0.25, 0.17);
    const env = Array.from({ length: N }, (_, i) => {
      const m = new THREE.Mesh(geo, mat);
      m.visible = false;
      W.add(m);
      return { m, lane: ((i * 5) % 7) / 6 - 0.5 };
    });
    const a0 = Math.atan2(box.z, box.x);
    const r0 = Math.hypot(box.x, box.z);
    const badge = plate(isEN() ? '1 new message' : '1 yeni mesaj', 'post', 0.27, W, SERIF);
    badge.position
      .copy(box)
      .multiplyScalar(1.12)
      .add(new THREE.Vector3(0, 0.5, 0));
    sparkle(W, ['#D8433B', '#2F4C8F', '#F7C548'], badge.position, 0.6, 2.8, 12);
    const p = new THREE.Vector3();
    const q = new THREE.Vector3();
    const at = (u: number, lane: number, i: number, t: number, out: THREE.Vector3) => {
      const e = u * u * (3 - 2 * u);
      const a = a0 - e * TAU;
      const b = Math.pow(Math.sin(Math.PI * u), 0.6);
      const rr = r0 + b * (0.5 + lane * 0.14);
      return out.set(
        Math.cos(a) * rr,
        box.y + b * (0.2 + lane * 1.5) + Math.sin(t * 6 + i) * 0.03 * b,
        Math.sin(a) * rr,
      );
    };
    return (tau, t) => {
      env.forEach(({ m, lane }, i) => {
        const d = i * 0.07;
        const u = seg(0.25 + d, 2.85 + d * 0.5, tau);
        at(u, lane, i, t, p);
        at(Math.min(1, u + 0.02), lane, i, t, q);
        m.position.copy(p);
        m.lookAt(q);
        m.rotateZ(Math.sin(t * 5 + i * 1.3) * 0.5);
        m.rotateX(Math.sin(t * 3.4 + i) * 0.4);
        sh(m, Math.min(1, u * 9, (1 - u) * 9));
      });
      sp(badge, back(seg(2.75, 3.0, tau)) * (1 - sm(3.6, 3.9, tau)) * (1 + Math.sin(t * 7) * 0.03));
    };
  });

/* ================================================================== GROWTH */
/** Gezegeni saran bir sarmaşık büyür: yapraklar sırayla açar, çiçekler patlar, taç yapraklar süzülür. */
export const growthShow = (root: THREE.Object3D) =>
  lazyShow(root, (_F, W) => {
    const at = (s: number, out: THREE.Vector3, lift = 0.035) => {
      const y = -0.8 + 1.6 * s;
      const rr = Math.sqrt(Math.max(0.04, R * R - y * y)) + lift;
      const a = 0.9 + s * TAU * 2.6;
      return out.set(Math.sin(a) * rr, y, Math.cos(a) * rr);
    };
    const SEG = 220;
    const pts = Array.from({ length: 130 }, (_, i) => at(i / 129, new THREE.Vector3()));
    const vine = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), SEG, 0.022, 6),
      lit('#3F7D3C', { roughness: 0.8 }),
    );
    W.add(vine);
    const ls = new THREE.Shape();
    ls.moveTo(0, 0);
    ls.quadraticCurveTo(0.065, 0.06, 0, 0.19);
    ls.quadraticCurveTo(-0.065, 0.06, 0, 0);
    const NL = 64;
    const leaves = new THREE.InstancedMesh(
      new THREE.ShapeGeometry(ls, 6),
      lit('#62B05A', { side: THREE.DoubleSide }),
      NL,
    );
    leaves.frustumCulled = false;
    W.add(leaves);
    const rnd = prng(7);
    const L = Array.from({ length: NL }, (_, k) => {
      const s = (k + 0.6) / NL;
      const p = at(s, new THREE.Vector3());
      const tg = at(s + 0.01, new THREE.Vector3())
        .sub(p)
        .normalize();
      const n = new THREE.Vector3(p.x, p.y * 0.6, p.z).normalize();
      const side = new THREE.Vector3().crossVectors(n, tg).normalize();
      const dir = side
        .multiplyScalar(k % 2 ? 1 : -1)
        .addScaledVector(tg, 0.35)
        .addScaledVector(n, 0.7)
        .normalize();
      const z = new THREE.Vector3().crossVectors(tg, dir).normalize();
      const xx = new THREE.Vector3().crossVectors(dir, z);
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xx, dir, z));
      return { s, p, q, sc: 1.15 + rnd() * 0.8 };
    });
    const flowerT = (c: string) =>
      drawTex('flower' + c, 128, 128, (x) => {
        x.translate(64, 64);
        x.lineWidth = 3.5;
        x.strokeStyle = 'rgba(90,40,70,0.75)';
        x.fillStyle = c;
        for (let i = 0; i < 5; i++) {
          x.rotate(TAU / 5);
          x.beginPath();
          x.ellipse(0, -30, 19, 27, 0, 0, TAU);
          x.stroke();
        }
        for (let i = 0; i < 5; i++) {
          x.rotate(TAU / 5);
          x.beginPath();
          x.ellipse(0, -30, 19, 27, 0, 0, TAU);
          x.fill();
        }
        x.fillStyle = '#F7C548';
        x.beginPath();
        x.arc(0, 0, 15, 0, TAU);
        x.fill();
        x.stroke();
      });
    const FC = ['#F6A6C8', '#FFFFFF', '#F7B37A', '#F6A6C8', '#D9B8FF'];
    const NF = 17;
    const flowers = Array.from({ length: NF }, (_, k) => {
      const s = 0.1 + (k / (NF - 1)) * 0.88;
      const f = sprite(flowerT(FC[k % FC.length]), 0.26 + (k % 3) * 0.05, W);
      at(s, f.position, 0.13);
      return { f, s };
    });
    const petalT = drawTex('petal', 48, 48, (x) => {
      x.fillStyle = '#F6A6C8';
      x.strokeStyle = INK;
      x.lineWidth = 1.6;
      x.beginPath();
      x.ellipse(24, 24, 11, 18, 0.5, 0, TAU);
      x.fill();
      x.stroke();
    });
    const petals = Array.from({ length: 26 }, (_, k) => {
      const s = sprite(petalT, 0.1, W);
      return { s, o: at(0.15 + rnd() * 0.8, new THREE.Vector3(), 0.2), ph: rnd() * 6, d: rnd() * 0.7 };
    });
    sparkle(W, ['#F6A6C8', '#FFFFFF', '#F7C548', '#B9E3A5'], new THREE.Vector3(0, 0, 0.9), 1.5, 1.85, 20, 0.15);
    const d = new THREE.Object3D();
    const idx = vine.geometry.index!.count;
    return (tau, t) => {
      const g = Math.min(sm(0.15, 1.75, tau), 1 - sm(3.3, 3.95, tau));
      vine.geometry.setDrawRange(0, Math.floor((g * SEG * 36) / 36) * 36 > idx ? idx : Math.floor(g * SEG) * 36);
      L.forEach((l, k) => {
        const kk = back(c01((g - l.s) * 9)) * l.sc;
        d.position.copy(l.p);
        d.quaternion.copy(l.q);
        d.scale.setScalar(Math.max(0.0001, kk));
        d.rotateX(Math.sin(t * 3 + k) * 0.12);
        d.updateMatrix();
        leaves.setMatrixAt(k, d.matrix);
      });
      leaves.instanceMatrix.needsUpdate = true;
      flowers.forEach(({ f, s }, k) => {
        const bloom = back(seg(1.45 + k * 0.06, 1.8 + k * 0.06, tau)) * c01((g - s) * 9 + 0.2);
        f.material.rotation = k + Math.sin(t * 1.5 + k) * 0.25;
        sp(f, g < s ? 0 : bloom);
      });
      petals.forEach(({ s, o, ph, d: dl }) => {
        const u = seg(2.2 + dl, 3.5 + dl * 0.6, tau);
        s.position.set(o.x + Math.sin(u * 5 + ph) * 0.1, o.y - u * 0.55, o.z + Math.cos(u * 4 + ph) * 0.08);
        s.material.rotation = ph + u * 5;
        sp(s, Math.sin(u * Math.PI));
      });
    };
  });

/* ================================================================== FRONTEND */
function uiTex(kind: string, accent: string) {
  const W: Record<string, [number, number]> = {
    nav: [256, 60],
    hero: [256, 150],
    card: [128, 150],
    button: [160, 60],
    toggle: [110, 60],
    row: [180, 70],
    slider: [180, 54],
  };
  const [w, h] = W[kind];
  return canvasTex(w, h, (x) => {
    const rr = (a: number, b: number, c: number, d: number, r: number, f: string) => {
      x.fillStyle = f;
      x.beginPath();
      x.roundRect(a, b, c, d, r);
      x.fill();
    };
    x.clearRect(0, 0, w, h);
    rr(0, 0, w, h, 14, '#241B38');
    rr(4, 4, w - 8, h - 8, 11, kind === 'button' ? accent : '#FFFFFF');
    const line = (a: number, b: number, c: number, f = '#D8D2E6') => rr(a, b, c, 8, 4, f);
    if (kind === 'nav') {
      x.fillStyle = accent;
      x.beginPath();
      x.arc(30, 30, 11, 0, TAU);
      x.fill();
      line(120, 26, 34);
      line(162, 26, 34);
      line(204, 26, 34, accent);
    } else if (kind === 'hero') {
      const g = x.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, accent);
      g.addColorStop(1, '#F7C548');
      rr(14, 14, w - 28, 76, 8, g as unknown as string);
      x.fillStyle = 'rgba(255,255,255,0.85)';
      x.beginPath();
      x.arc(200, 40, 13, 0, TAU);
      x.fill();
      line(14, 102, 150, '#3E3357');
      line(14, 120, 100);
    } else if (kind === 'card') {
      rr(14, 14, w - 28, 62, 8, accent);
      line(14, 88, 84, '#3E3357');
      line(14, 104, 60);
      line(14, 120, 72);
    } else if (kind === 'button') {
      line(w / 2 - 38, h / 2 - 4, 76, '#FFFFFF');
    } else if (kind === 'toggle') {
      rr(22, 16, 66, 28, 14, accent);
      x.fillStyle = '#fff';
      x.beginPath();
      x.arc(72, 30, 10, 0, TAU);
      x.fill();
    } else if (kind === 'row') {
      x.fillStyle = accent;
      x.beginPath();
      x.arc(36, 35, 16, 0, TAU);
      x.fill();
      line(64, 22, 90, '#3E3357');
      line(64, 40, 60);
    } else {
      line(18, 23, w - 36);
      line(18, 23, 90, accent);
      x.fillStyle = accent;
      x.beginPath();
      x.arc(108, 27, 11, 0, TAU);
      x.fill();
    }
  });
}
/** Bileşenler tarayıcıdan fırlayıp geniş düzende dizilir, sonra telefon çerçevesine tek sütun olarak akar. */
export const frontendShow = (root: THREE.Object3D) =>
  lazyShow(root, (F, _W, m) => {
    const S = 0.0021;
    const DEF: [string, string, number, number][] = [
      ['nav', '#7C8CF2', 256, 60],
      ['hero', '#F28AC0', 256, 150],
      ['card', '#4FC7B8', 128, 150],
      ['card', '#F9A65A', 128, 150],
      ['card', '#B79BF5', 128, 150],
      ['button', '#F2766B', 160, 60],
      ['row', '#6CC5EE', 180, 70],
      ['toggle', '#4FC7B8', 110, 60],
      ['slider', '#F28AC0', 180, 54],
    ];
    const n = DEF.length;
    const COLX = 1.26;
    const COLW = 0.4;
    const TOP = m ? 1.42 : 0.93;
    const ZC = m ? 0.45 : 0.75;
    let yy = TOP;
    const cards = DEF.map(([k, c, w, h], i) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w * S, h * S),
        new THREE.MeshBasicMaterial({ map: uiTex(k, c), transparent: true, side: THREE.DoubleSide }),
      );
      m.visible = false;
      F.add(m);
      const th = Math.PI / 2 - (i / n) * TAU;
      const A = new THREE.Vector3(Math.cos(th) * 1.42, Math.sin(th) * 1.42, 0.45);
      const sB = Math.min(1.25, COLW / (w * S));
      const hh = h * S * sB;
      const B = new THREE.Vector3(COLX, yy - hh / 2, ZC);
      yy -= hh + 0.028;
      return { m, A, B, sB };
    });
    const top = TOP + 0.07;
    const bot = yy - 0.03;
    const fs = new THREE.Shape();
    const fw = COLW + 0.12;
    roundRect(fs, -fw / 2, bot, fw, top - bot, 0.07);
    const hole = new THREE.Path();
    roundRect(hole, -fw / 2 + 0.025, bot + 0.025, fw - 0.05, top - bot - 0.05, 0.05);
    fs.holes.push(hole);
    const phone = new THREE.Mesh(new THREE.ShapeGeometry(fs, 8), flat('#241B38', { side: THREE.DoubleSide }));
    phone.position.set(COLX, 0, ZC - 0.01);
    F.add(phone);
    const pillA = glyph('1440px', { font: MONO, bg: '#241B38', color: '#9FE8DC', h: 0.15 }, F);
    const pillB = glyph('390px', { font: MONO, bg: '#241B38', color: '#F7C548', h: 0.15 }, F);
    pillA.position.set(0, m ? 1.8 : -1.62, 0.5);
    pillB.position.set(COLX, top + 0.14, ZC + 0.01);
    sparkle(
      F,
      ['#7C8CF2', '#F28AC0', '#4FC7B8', '#F7C548'],
      new THREE.Vector3(COLX, (top + bot) / 2, ZC + 0.05),
      0.8,
      2.1,
    );
    const p = new THREE.Vector3();
    const O = new THREE.Vector3(0, 0, 0.9);
    return (tau, t) => {
      cards.forEach(({ m, A, B, sB }, i) => {
        const a = back(seg(0.15 + i * 0.05, 0.6 + i * 0.05, tau));
        const b = sm(1.5 + i * 0.07, 2.0 + i * 0.07, tau);
        const out = sm(3.2 + (n - i) * 0.03, 3.6 + (n - i) * 0.03, tau);
        const spin = (1 - sm(0.15, 1.0, tau)) * 2.5 + Math.sin(t * 1.6 + i) * 0.08 * (1 - b);
        p.copy(O).lerp(A, a).lerp(B, b).lerp(O, out);
        p.y += Math.sin(t * 2.4 + i * 1.1) * 0.03 * (1 - b);
        m.position.copy(p);
        m.rotation.set(0, spin, Math.sin(t * 1.3 + i * 2) * 0.1 * (1 - b));
        sh(m, Math.min(1, a) * (1.3 + (sB - 1.3) * b) * (1 - out));
      });
      const ph = back(seg(1.45, 1.8, tau)) * (1 - sm(3.2, 3.5, tau));
      phone.visible = ph > 0.01;
      phone.scale.setScalar(ph);
      sp(pillA, back(seg(0.7, 0.95, tau)) * (1 - sm(1.45, 1.65, tau)));
      sp(pillB, back(seg(2.1, 2.35, tau)) * (1 - sm(3.2, 3.45, tau)));
    };
  });

/* ================================================================== DATA */
/** Çubuklar gezegenin üstünde yelpaze gibi açılır, sonra küçükten büyüğe SIRALANIR. */
export const dataShow = (root: THREE.Object3D) =>
  lazyShow(root, (F, _W, m) => {
    const N = 13;
    const rnd = prng(42);
    const hs = Array.from({ length: N }, (_, i) => 0.13 + (i / (N - 1)) * 0.42);
    const order = hs.map((_, i) => i);
    for (let i = N - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    const geo = new THREE.BoxGeometry(0.09, 1, 0.09).translate(0, 0.5, 0);
    const cLo = new THREE.Color('#38D6E8');
    const cMid = new THREE.Color('#7C8CF2');
    const cHi = new THREE.Color('#F28AC0');
    const bars = order.map((rank, slot0) => {
      const u = rank / (N - 1);
      const c = u < 0.5 ? cLo.clone().lerp(cMid, u * 2) : cMid.clone().lerp(cHi, u * 2 - 1);
      const m = new THREE.Mesh(geo, lit(c, { roughness: 0.35, emissive: c, emissiveIntensity: 0.45 }));
      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.02, 0.09),
        flat(c.clone().lerp(new THREE.Color('#fff'), 0.6)),
      );
      cap.position.y = 1;
      m.add(cap);
      m.visible = false;
      F.add(m);
      return { m, cap, rank, slot0, h: hs[rank] };
    });
    const ang = (slot: number) => ((152 - (slot / (N - 1)) * 124) * Math.PI) / 180;
    const q1 = plate('ORDER BY value ASC', 'console', 0.2, F);
    const q2 = plate(`QUERY OK · ${N} rows`, 'consoleOk', 0.2, F);
    q1.position.set(0, capY(m), 0.5);
    sparkle(F, ['#38D6E8', '#7C8CF2', '#F28AC0', '#FFFFFF'], new THREE.Vector3(0, 1.3, 0.4), 1.15, 2.55, 16);
    q2.position.copy(q1.position);
    return (tau, t) => {
      bars.forEach(({ m, cap, rank, slot0, h }) => {
        const grow = back(seg(0.15 + slot0 * 0.04, 0.55 + slot0 * 0.04, tau));
        const mv = sm(1.15 + rank * 0.085, 1.65 + rank * 0.085, tau);
        const out = sm(3.3 + rank * 0.03, 3.65 + rank * 0.03, tau);
        const a = ang(slot0) + (ang(rank) - ang(slot0)) * mv;
        const hop = Math.sin(mv * Math.PI) * 0.3 * Math.min(1, Math.abs(rank - slot0) / 3);
        const r = 1.1 + hop;
        m.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.35);
        m.rotation.z = a - Math.PI / 2;
        const beat =
          1 +
          Math.sin(t * 6 + rank) * 0.04 * (1 - mv) +
          bell(2.5 + rank * 0.04, 2.6 + rank * 0.04, 2.6 + rank * 0.04, 2.9 + rank * 0.04, tau) * 0.25;
        const hh = Math.max(0.001, h * grow * (1 - out) * beat);
        m.visible = hh > 0.004;
        m.scale.set(1, hh, 1);
        cap.scale.y = 1 / hh;
      });
      sp(q1, back(seg(0.75, 1.0, tau)) * (1 - sm(2.4, 2.55, tau)));
      sp(q2, back(seg(2.55, 2.8, tau)) * (1 - sm(3.4, 3.7, tau)));
    };
  });

/* ================================================================== NEWS */
function paperTex() {
  return canvasTex(128, 88, (x, w, h) => {
    x.fillStyle = '#F2ECDD';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#1E1B22';
    x.fillRect(8, 8, w - 16, 14);
    x.fillStyle = '#C8372F';
    x.fillRect(8, 28, 46, 30);
    x.fillStyle = '#6E6A72';
    for (let i = 0; i < 6; i++) x.fillRect(60, 28 + i * 6, 60 - (i % 3) * 8, 3);
    for (let i = 0; i < 3; i++) x.fillRect(8, 64 + i * 7, w - 16 - (i % 2) * 20, 3);
  });
}
/** Yayın: çanaktan büyük sinyal halkaları yayılır, gazeteler dört bir yana uçar, altta "SON DAKİKA" bandı geçer. */
export const newsShow = (root: THREE.Object3D, dish: THREE.Vector3) =>
  lazyShow(root, (F, W, m) => {
    const BY = m ? 1.78 : -1.38;
    const rings = [0, 1, 2, 3].map(() => pulseRing(W, '#E5484D', 0.013));
    const axis = dish.clone().normalize();
    rings.forEach((r) => r.m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), axis));
    const NP = 9;
    const mat = new THREE.MeshStandardMaterial({ map: paperTex(), roughness: 0.95, side: THREE.DoubleSide });
    const geo = new THREE.PlaneGeometry(0.25, 0.172);
    const papers = Array.from({ length: NP }, (_, i) => {
      const m = new THREE.Mesh(geo, mat);
      m.visible = false;
      W.add(m);
      const y = 0.75 - (i / (NP - 1)) * 1.3;
      const a = i * 2.4;
      const rr = Math.sqrt(1 - y * y * 0.6);
      return { m, dir: new THREE.Vector3(Math.sin(a) * rr, y, Math.cos(a) * rr).normalize() };
    });
    const en = isEN();
    const banner = glyph(
      en ? 'BREAKING NEWS' : 'SON DAKİKA',
      { bg: '#D92D2D', border: '#FFFFFF', color: '#FFFFFF', h: 0.3 },
      F,
    );
    const live = glyph(en ? '● LIVE' : '● CANLI', { bg: '#FFFFFF', border: '#D92D2D', color: '#D92D2D', h: 0.15 }, F);
    sparkle(F, ['#E5484D', '#FFFFFF', '#F7C548'], new THREE.Vector3(0, BY, 0.7), 1.0, 0.7, 12);
    const p = new THREE.Vector3();
    return (tau, t) => {
      rings.forEach((r, k) => {
        const u = tau > 0.15 && tau < 3.0 ? (tau * 0.9 + k / 4) % 1 : 0;
        r.m.position.copy(axis).multiplyScalar(1.2 + u * 0.35);
        r.set(u, 0.12, 1.25, 0.95);
      });
      papers.forEach(({ m, dir }, i) => {
        const a = back(seg(0.2 + i * 0.05, 0.75 + i * 0.05, tau));
        const ret = sm(3.0 + i * 0.03, 3.6 + i * 0.03, tau);
        const sw = sm(1.2, 3.3, tau) * 2.4;
        p.copy(dir)
          .applyAxisAngle(YA, sw)
          .multiplyScalar(0.8 + (0.62 + (i % 3) * 0.07) * a * (1 - ret));
        p.y += Math.sin(t * 3 + i * 1.7) * 0.04;
        m.position.copy(p);
        const tum = (1 - sm(0.2, 1.3, tau)) * 9 + ret * 6;
        m.rotation.set(0.5 + Math.sin(t * 2.2 + i) * 0.35 + tum, sw + i + tum * 0.7, Math.sin(t * 1.7 + i * 2) * 0.3);
        sh(m, Math.min(1, a * 1.2) * (1 - ret));
      });
      const inn = back(seg(0.3, 0.75, tau));
      const out = sm(3.25, 3.7, tau);
      const blink = 1 + Math.max(0, Math.sin(t * 9)) * 0.05 * (1 - out);
      banner.position.set(-2.6 * (1 - inn) + 2.6 * out, BY, 0.65);
      sp(banner, (tau > 0.3 ? 1 : 0) * blink);
      live.position.set(banner.position.x - 0.5, BY + 0.25, 0.66);
      sp(live, back(seg(0.9, 1.15, tau)) * (1 - out) * (Math.sin(t * 6) > -0.4 ? 1 : 0.85));
    };
  });

/* ================================================================== ART */
/** Dev fırçalar gezegenin çevresine iki büyük renkli darbe çizer; darbeler kesişince boya sıçrar. */
export const artShow = (root: THREE.Object3D) =>
  lazyShow(root, (_F, W) => {
    const N = 140;
    const ARC = TAU * 0.9;
    const mkStroke = (tilt: THREE.Euler, cols: string[], a0: number, dirSign: number) => {
      const g = new THREE.Group();
      g.rotation.copy(tilt);
      W.add(g);
      const pos: number[] = [];
      const col: number[] = [];
      const idx: number[] = [];
      const C = cols.map((c) => new THREE.Color(c));
      const c = new THREE.Color();
      const head: THREE.Vector3[] = [];
      for (let i = 0; i <= N; i++) {
        const s = i / N;
        const a = a0 + dirSign * s * ARC;
        const rr = 1.36 + Math.sin(a * 3) * 0.04;
        const hw =
          0.085 *
          (0.25 + 0.75 * Math.pow(Math.sin(Math.PI * Math.min(1, s * 1.15 + 0.03)), 0.5)) *
          (1 + Math.sin(a * 23) * 0.18);
        const y0 = Math.sin(a * 2) * 0.05;
        const x = Math.cos(a),
          z = Math.sin(a);
        pos.push(x * (rr - 0.015), y0 - hw, z * (rr - 0.015), x * (rr + 0.015), y0 + hw, z * (rr + 0.015));
        head.push(new THREE.Vector3(x * rr, y0, z * rr));
        const f = s * (C.length - 1);
        const k = Math.min(C.length - 2, Math.floor(f));
        c.copy(C[k]).lerp(C[k + 1], f - k);
        col.push(c.r, c.g, c.b, c.r, c.g, c.b);
        if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
      mesh.frustumCulled = false;
      g.add(mesh);
      // fırça
      const brush = new THREE.Group();
      const handle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.03, 0.42, 10).translate(0, 0.36, 0),
        lit('#B9793F'),
      );
      const fer = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.034, 0.09, 10).translate(0, 0.11, 0),
        lit('#C9CED8', { metalness: 0.6, roughness: 0.35 }),
      );
      const tipMat = lit(cols[0]);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 10).rotateX(Math.PI).translate(0, 0.01, 0), tipMat);
      brush.add(handle, fer, tip);
      g.add(brush);
      return { mesh, brush, head, tipMat, C };
    };
    const A = mkStroke(new THREE.Euler(0.42, 0, 0.3), ['#F2766B', '#F9A65A', '#F7C548', '#8FD694', '#4FC7B8'], 2.2, -1);
    const B = mkStroke(
      new THREE.Euler(-0.5, 0, -0.38),
      ['#7C8CF2', '#B79BF5', '#F28AC0', '#F2766B', '#F7C548'],
      0.9,
      1,
    );
    const ND = 26;
    const drops = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.04, 10, 8),
      lit('#ffffff', { roughness: 0.4 }),
      ND,
    );
    drops.frustumCulled = false;
    W.add(drops);
    const rnd = prng(11);
    const PALD = ['#F2766B', '#F7C548', '#4FC7B8', '#7C8CF2', '#F28AC0', '#F9A65A', '#8FD694'];
    const D = Array.from({ length: ND }, (_, i) => {
      drops.setColorAt(i, new THREE.Color(PALD[i % PALD.length]));
      const y = rnd() * 1.6 - 0.6;
      const a = rnd() * TAU;
      const rr = Math.sqrt(Math.max(0.05, 1 - y * y * 0.5));
      return {
        dir: new THREE.Vector3(Math.sin(a) * rr, y, Math.cos(a) * rr).normalize(),
        v: 0.5 + rnd() * 0.55,
        s: 0.6 + rnd() * 1.1,
        d: rnd() * 0.25,
      };
    });
    sparkle(W, PALD, new THREE.Vector3(0, 0, 0.9), 1.6, 2.15, 20, 0.16);
    const d = new THREE.Object3D();
    const c = new THREE.Color();
    const run = (S: ReturnType<typeof mkStroke>, tau: number, t0: number) => {
      const g = sm(t0, t0 + 1.25, tau);
      const e = sm(3.0, 3.75, tau);
      const i1 = Math.floor(g * N);
      const i0 = Math.floor(e * N);
      S.mesh.geometry.setDrawRange(i0 * 6, Math.max(0, i1 - i0) * 6);
      const k = bell(t0 - 0.2, t0, t0 + 1.3, t0 + 1.6, tau);
      sh(S.brush, k);
      const h = S.head[Math.min(N, i1)];
      const h2 = S.head[Math.min(N, i1 + 2)];
      S.brush.position.copy(h);
      // sap dışa ve geriye yatık, uç darbenin üstünde
      const up = h
        .clone()
        .normalize()
        .multiplyScalar(0.8)
        .add(h.clone().sub(h2).normalize().multiplyScalar(0.7))
        .add(YA.clone().multiplyScalar(0.5))
        .normalize();
      S.brush.quaternion.setFromUnitVectors(YA, up);
      const f = g * (S.C.length - 1);
      const kk = Math.min(S.C.length - 2, Math.floor(f));
      S.tipMat.color.copy(c.copy(S.C[kk]).lerp(S.C[kk + 1], f - kk));
    };
    return (tau) => {
      run(A, tau, 0.25);
      run(B, tau, 0.95);
      D.forEach((o, i) => {
        const u = seg(2.15 + o.d, 3.5 + o.d, tau);
        const e = 1 - Math.pow(1 - u, 3);
        d.position.copy(o.dir).multiplyScalar(0.95 + e * o.v);
        d.position.y -= u * u * 0.45;
        d.scale.setScalar(Math.max(0.0001, Math.sin(Math.min(1, u * 1.15) * Math.PI) ** 0.5 * o.s * (u > 0 ? 1 : 0)));
        d.updateMatrix();
        drops.setMatrixAt(i, d.matrix);
      });
      drops.instanceMatrix.needsUpdate = true;
    };
  });

/* ================================================================== MAGAZINE */
function coverTex(i: number) {
  const P = [
    ['#F2766B', '#FFF4E6', '#2A1B33'],
    ['#2F4C8F', '#F7C548', '#FFFFFF'],
    ['#4FC7B8', '#2A1B33', '#FFF4E6'],
    ['#F7C548', '#D8433B', '#2A1B33'],
    ['#B79BF5', '#FFFFFF', '#2A1B33'],
  ][i % 5];
  return canvasTex(96, 128, (x, w, h) => {
    x.fillStyle = P[0];
    x.fillRect(0, 0, w, h);
    x.fillStyle = P[1];
    if (i % 2) x.fillRect(10, 44, w - 20, 54);
    else {
      x.beginPath();
      x.arc(w / 2, 76, 30, 0, TAU);
      x.fill();
    }
    x.fillStyle = P[2];
    x.fillRect(10, 10, w - 20, 16);
    x.fillRect(10, 108, 40, 6);
    x.fillRect(10, 118, 26, 4);
  });
}
/** Dergiler kuş sürüsü gibi kanat çırparak tepeden havalanır, gezegeni dolanıp geri konar. */
export const magazineShow = (root: THREE.Object3D, top: THREE.Vector3) =>
  lazyShow(root, (F, W, m) => {
    const N = 9;
    const pgR = new THREE.PlaneGeometry(0.15, 0.2).translate(0.075, 0, 0);
    const pgL = new THREE.PlaneGeometry(0.15, 0.2).translate(-0.075, 0, 0);
    const inner = lit('#FBF7EF', { side: THREE.BackSide });
    const birds = Array.from({ length: N }, (_, i) => {
      const g = new THREE.Group();
      const map = coverTex(i);
      const cov = new THREE.MeshStandardMaterial({
        map,
        emissiveMap: map,
        emissive: '#ffffff',
        emissiveIntensity: 0.35,
        roughness: 0.8,
      });
      // sırt dikey, kapaklar dışa bakar; sayfalar geriye doğru kanat gibi çırpar
      const l = new THREE.Group();
      const r = new THREE.Group();
      l.add(new THREE.Mesh(pgL, cov), new THREE.Mesh(pgL, inner));
      r.add(new THREE.Mesh(pgR, cov), new THREE.Mesh(pgR, inner));
      g.add(l, r);
      g.visible = false;
      W.add(g);
      return { g, l, r, lane: i / (N - 1) };
    });
    const a0 = Math.atan2(top.z, top.x);
    const at = (u: number, lane: number, out: THREE.Vector3) => {
      const e = u * u * (3 - 2 * u);
      const b = Math.pow(Math.sin(Math.PI * u), 0.55);
      const a = a0 + e * TAU * 1.25 + lane * 0.5 * b;
      const rr = 0.12 + b * (1.3 + (lane - 0.5) * 0.2);
      return out.set(Math.cos(a) * rr, 1.22 - b * (0.25 + lane * 1.25), Math.sin(a) * rr);
    };
    const tag = glyph(
      isEN() ? 'NEW ISSUE' : 'YENİ SAYI',
      { bg: '#F7C548', border: '#2A1B33', color: '#2A1B33', h: 0.22 },
      F,
    );
    tag.position.set(0, capY(m), 0.5);
    tag.material.rotation = -0.06;
    sparkle(F, ['#F7C548', '#F2766B', '#4FC7B8', '#B79BF5'], tag.position, 0.75, 2.3, 12);
    const p = new THREE.Vector3();
    const q = new THREE.Vector3();
    return (tau, t) => {
      birds.forEach(({ g, l, r, lane }, i) => {
        const dl = i * 0.15;
        const u = seg(0.2 + dl, 2.75 + dl, tau);
        at(u, lane, p);
        at(Math.min(1, u + 0.015), lane, q);
        p.y += Math.sin(t * 7 + i * 1.9) * 0.025;
        g.position.copy(p);
        g.lookAt(p.x * 2, p.y * 1.4, p.z * 2);
        g.rotateZ(Math.sin(t * 2.3 + i * 1.7) * 0.35 + (q.y - p.y) * 6);
        const flap = 0.35 + Math.sin(t * 13 + i * 2.1) * 0.5;
        l.rotation.y = -flap;
        r.rotation.y = flap;
        sh(g, Math.min(1, u * 8, (1 - u) * 8) * 1.7);
      });
      sp(tag, back(seg(2.2, 2.5, tau)) * (1 - sm(3.4, 3.7, tau)) * (1 + Math.sin(t * 8) * 0.03));
    };
  });

/* ================================================================== QUALITY */
function stateTex(kind: 'wait' | 'run' | 'pass' | 'fail') {
  const C = { wait: '#B8BEC9', run: '#F5B83D', pass: '#2FBF71', fail: '#E5484D' }[kind];
  return drawTex('st' + kind, 96, 96, (x) => {
    x.fillStyle = '#1D2430';
    x.beginPath();
    x.roundRect(4, 4, 88, 88, 22);
    x.fill();
    x.fillStyle = C;
    x.beginPath();
    x.roundRect(11, 11, 74, 74, 16);
    x.fill();
    x.strokeStyle = '#fff';
    x.lineWidth = 11;
    x.lineCap = 'round';
    x.lineJoin = 'round';
    x.beginPath();
    if (kind === 'pass') {
      x.moveTo(29, 50);
      x.lineTo(43, 63);
      x.lineTo(68, 34);
    } else if (kind === 'fail') {
      x.moveTo(32, 32);
      x.lineTo(64, 64);
      x.moveTo(64, 32);
      x.lineTo(32, 64);
    } else if (kind === 'run') {
      x.arc(48, 48, 19, -1.2, 2.6);
    } else {
      x.moveTo(34, 48);
      x.lineTo(62, 48);
    }
    x.stroke();
  });
}
/** Testler gezegenin çevresinde sırayla koşar: biri kırmızı yanar, yeniden denenir, hepsi yeşil olunca PASS damgası iner. */
export const qualityShow = (root: THREE.Object3D) =>
  lazyShow(root, (F, _W, m) => {
    const N = 16;
    const RQ = m ? 1.27 : 1.4;
    const T = { wait: stateTex('wait'), run: stateTex('run'), pass: stateTex('pass'), fail: stateTex('fail') };
    const FAIL = 10;
    const tests = Array.from({ length: N }, (_, i) => {
      const a = Math.PI / 2 - (i / N) * TAU;
      const s = sprite(T.wait, 0.2, F);
      s.position.set(Math.cos(a) * RQ, Math.sin(a) * RQ, 0.4);
      return { s, t1: 0.75 + i * 0.095 };
    });
    const stampT = drawTex('pass-stamp', 420, 190, (x, w, h) => {
      x.fillStyle = 'rgba(255,255,255,0.94)';
      x.beginPath();
      x.roundRect(8, 8, w - 16, h - 16, 26);
      x.fill();
      x.strokeStyle = '#1FA35C';
      x.lineWidth = 14;
      x.stroke();
      x.lineWidth = 4;
      x.beginPath();
      x.roundRect(28, 28, w - 56, h - 56, 14);
      x.stroke();
      x.fillStyle = '#1FA35C';
      x.font = `800 112px ${SANS}`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText('PASS', w / 2, h / 2 + 8);
    });
    const stamp = sprite(stampT, 0.5, F);
    stamp.position.set(0.42, -0.42, 1.15);
    stamp.material.rotation = -0.2;
    stamp.renderOrder = 6;
    sparkle(F, ['#2FBF71', '#7BE8A8', '#FFFFFF'], new THREE.Vector3(0.42, -0.42, 1.2), 0.95, 2.92, 16);
    const ring = pulseRing(F, '#2FBF71', 0.018);
    ring.m.position.z = 0.4;
    const count = [0, 1].map((k) =>
      glyph(
        k ? `${N}/${N} ✓` : `${N - 1}/${N}`,
        { font: MONO, bg: '#1D2430', color: k ? '#7BE8A8' : '#F5B83D', h: 0.16 },
        F,
      ),
    );
    count.forEach((c) => c.position.set(0, m ? 1.62 : -1.7, 0.5));
    return (tau, t) => {
      const gone = sm(3.55, 3.95, tau);
      tests.forEach(({ s, t1 }, i) => {
        const a = back(seg(0.12 + i * 0.03, 0.4 + i * 0.03, tau));
        let st: keyof typeof T = tau < t1 ? 'wait' : tau < t1 + 0.12 ? 'run' : 'pass';
        let pop = bell(t1 + 0.1, t1 + 0.16, t1 + 0.16, t1 + 0.4, tau) * 0.35;
        let shake = 0;
        if (i === FAIL && tau >= t1 + 0.12) {
          if (tau < 2.45) {
            st = 'fail';
            shake = Math.sin(t * 40) * 0.03 * (1 - sm(t1 + 0.12, t1 + 0.6, tau));
          } else if (tau < 2.62) st = 'run';
          else pop = bell(2.6, 2.66, 2.66, 2.95, tau) * 0.5;
        }
        swap(s, T[st]);
        s.material.rotation = st === 'run' ? -t * 9 : shake * 6;
        const wave = bell(2.85 + i * 0.03, 2.95 + i * 0.03, 2.95 + i * 0.03, 3.2 + i * 0.03, tau) * 0.3;
        sp(s, a * (1 + pop + wave) * (1 - gone));
      });
      const k = seg(2.7, 2.95, tau);
      sp(stamp, (k > 0 ? 2.3 - 1.3 * back(k) : 0) * (1 - gone));
      stamp.material.opacity = Math.min(1, k * 3);
      ring.set(seg(2.9, 3.5, tau), 1.0, 1.95);
      sp(count[0], back(seg(2.3, 2.45, tau)) * (tau < 2.64 ? 1 : 0));
      sp(count[1], (tau >= 2.64 ? 1 : 0) * (1 + bell(2.64, 2.7, 2.7, 2.9, tau) * 0.25) * (1 - gone));
    };
  });

/* ================================================================== ARCHITECTURE */
/** Gezegenin kendi teknik çizimi: çerçeve, eksenler, ölçü çizgileri çizilir; bloklar dağılıp esneyerek yerine oturur. */
export const architectureShow = (root: THREE.Object3D, site: THREE.Vector3) =>
  lazyShow(root, (F, W, m) => {
    const DY = m ? -1.3 : -1.42;
    const lm = flat('#1F5FBF');
    const Z = 0.3;
    const H = 1.2;
    const v = (x: number, y: number) => new THREE.Vector3(x, y, Z);
    const seq: { r: ReturnType<typeof rule>; t0: number; d: number }[] = [];
    let tt = 0.15;
    const add = (a: THREE.Vector3, b: THREE.Vector3, d = 0.16, th = 0.016) => {
      seq.push({ r: rule(F, lm, a, b, th), t0: tt, d });
      tt += d * 0.8;
    };
    // çerçeve
    add(v(-H, H), v(H, H));
    add(v(H, H), v(H, -H));
    add(v(H, -H), v(-H, -H));
    add(v(-H, -H), v(-H, H));
    // eksenler (kesik çizgi)
    for (const x of [-1.5, -1.24, 1.02, 1.28]) add(v(x, 0), v(x + 0.2, 0), 0.07, 0.011);
    for (const y of [1.5, 1.24, -1.02, -1.28]) add(v(0, y), v(0, y - 0.2), 0.07, 0.011);
    // alt ölçü çizgisi
    add(v(-R, DY + 0.1), v(-R, DY - 0.07), 0.06, 0.012);
    add(v(-R, DY), v(R, DY), 0.22, 0.012);
    add(v(R, DY + 0.1), v(R, DY - 0.07), 0.06, 0.012);
    // sağ ölçü çizgisi
    add(v(1.26, -R), v(1.5, -R), 0.06, 0.012);
    add(v(1.42, -R), v(1.42, R), 0.22, 0.012);
    add(v(1.26, R), v(1.5, R), 0.06, 0.012);
    const circle = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.01, 5, 120), lm);
    circle.position.z = Z;
    circle.rotation.z = Math.PI / 2;
    F.add(circle);
    const cIdx = circle.geometry.index!.count;
    const LAB = { font: MONO, bg: '#1F5FBF', color: '#FFFFFF', h: 0.14 };
    const l1 = glyph('Ø 1900', LAB, F);
    l1.position.set(0, DY, Z + 0.02);
    const l2 = glyph('1900', LAB, F);
    l2.position.set(1.42, 0, Z + 0.02);
    l2.material.rotation = Math.PI / 2;
    const l3 = glyph('A', { font: MONO, bg: '#FFFFFF', border: '#1F5FBF', color: '#1F5FBF', h: 0.2 }, F);
    l3.position.set(-H, H, Z + 0.02);
    const l4 = glyph('1:100', LAB, F);
    l4.position.set(-H + 0.22, -H - 0.01, Z + 0.02);
    // bloklar
    const rnd = prng(5);
    const BC = ['#D5D8DD', '#6E7C8C', '#F08A3C', '#D5D8DD', '#F2C14E'];
    const blocks = Array.from({ length: 11 }, (_, i) => {
      const beam = i % 3 === 0;
      const m = new THREE.Mesh(
        beam ? new THREE.BoxGeometry(0.3, 0.05, 0.05) : new THREE.BoxGeometry(0.13, 0.1, 0.13),
        lit(BC[i % BC.length], { roughness: 0.85 }),
      );
      m.visible = false;
      W.add(m);
      const y = 0.25 + rnd() * 0.75;
      const a = (i / 11) * TAU + rnd() * 0.4;
      const rr = Math.sqrt(1 - y * y * 0.7);
      return {
        m,
        to: new THREE.Vector3(Math.sin(a) * rr, y, Math.cos(a) * rr).multiplyScalar(1.35 + rnd() * 0.3),
        ax: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(),
        home: site.clone().add(new THREE.Vector3((rnd() - 0.5) * 0.12, 0.05 + i * 0.035, (rnd() - 0.5) * 0.12)),
      };
    });
    sparkle(F, ['#5B9BFF', '#FFFFFF', '#F08A3C'], new THREE.Vector3(0, 0, 0.9), 1.55, 2.6, 14, 0.14);
    const cDay = new THREE.Color('#1F5FBF');
    const cNight = new THREE.Color('#BFE0FF');
    return (tau, t, night) => {
      lm.color.copy(cDay).lerp(cNight, night);
      const gone = sm(3.5, 3.95, tau);
      seq.forEach(({ r, t0, d }) => r.set(sm(t0, t0 + d, tau) * (1 - gone)));
      const cg = sm(1.3, 2.1, tau) * (1 - gone);
      circle.geometry.setDrawRange(0, Math.floor((cg * cIdx) / 30) * 30);
      sp(l1, back(seg(2.1, 2.3, tau)) * (1 - gone));
      sp(l2, back(seg(2.4, 2.6, tau)) * (1 - gone));
      sp(l3, back(seg(0.75, 0.95, tau)) * (1 - gone));
      sp(l4, back(seg(1.0, 1.2, tau)) * (1 - gone));
      blocks.forEach(({ m, to, ax, home }, i) => {
        const a = back(seg(0.2 + i * 0.03, 0.75 + i * 0.03, tau));
        const b = elastic(seg(2.3 + i * 0.05, 3.2 + i * 0.05, tau));
        m.position.copy(home).lerp(to, a * (1 - b));
        m.position.y += Math.sin(t * 2 + i) * 0.03 * (1 - b);
        m.quaternion.setFromAxisAngle(ax, (t * 1.5 + i) * (1 - b));
        sh(m, Math.min(1, a * 2) * (1 - sm(3.3, 3.6, tau)));
      });
    };
  });

/* ================================================================== MUSIC */
function noteTex(color: string, dbl: boolean) {
  return drawTex('note' + color + dbl, 128, 128, (x) => {
    const draw = (stroke: boolean) => {
      x.lineJoin = 'round';
      x.lineCap = 'round';
      const head = (cx: number, cy: number) => {
        x.beginPath();
        x.ellipse(cx, cy, 19, 14, -0.45, 0, TAU);
        stroke ? x.stroke() : x.fill();
      };
      const stem = (x0: number, y0: number, y1: number) => {
        x.beginPath();
        x.roundRect(x0, y1, 8, y0 - y1, 3);
        stroke ? x.stroke() : x.fill();
      };
      if (dbl) {
        head(34, 96);
        head(88, 86);
        stem(45, 96, 30);
        stem(99, 86, 20);
        x.beginPath();
        x.moveTo(45, 28);
        x.lineTo(107, 18);
        x.lineTo(107, 38);
        x.lineTo(45, 48);
        x.closePath();
        stroke ? x.stroke() : x.fill();
      } else {
        head(48, 96);
        stem(59, 96, 22);
        x.beginPath();
        x.moveTo(63, 22);
        x.quadraticCurveTo(100, 34, 92, 68);
        x.quadraticCurveTo(88, 46, 63, 44);
        x.closePath();
        stroke ? x.stroke() : x.fill();
      }
    };
    x.strokeStyle = INK;
    x.lineWidth = 6.5;
    x.shadowColor = 'rgba(20,10,30,0.35)';
    x.shadowBlur = 5;
    x.shadowOffsetY = 3;
    draw(true);
    x.shadowColor = 'transparent';
    x.fillStyle = color;
    draw(false);
  });
}
/** Gezegenin çevresine dalgalanan bir porte çizilir; notalar üstüne konup ritimle zıplar, "drop"ta dışarı fırlar. */
export const musicShow = (root: THREE.Object3D) =>
  lazyShow(root, (_F, W) => {
    const G = new THREE.Group();
    G.rotation.set(0.32, 0, 0.16);
    W.add(G);
    const SP = 0.05;
    const RR = 1.45;
    const wave = (a: number) => Math.sin(a * 3) * 0.085;
    const lm = flat(INK);
    const SEG = 180;
    const lines = [-2, -1, 0, 1, 2].map((k) => {
      const pts = Array.from({ length: 72 }, (_, i) => {
        const a = (i / 72) * TAU;
        return new THREE.Vector3(Math.cos(a) * RR, k * SP + wave(a), Math.sin(a) * RR);
      });
      const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), SEG, 0.0075, 5, true), lm);
      m.frustumCulled = false;
      G.add(m);
      return m;
    });
    const PALN = ['#F2766B', '#F7C548', '#4FC7B8', '#B79BF5', '#F28AC0', '#6CC5EE'];
    const NN = 13;
    const notes = Array.from({ length: NN }, (_, i) => {
      const s = sprite(noteTex(PALN[i % PALN.length], i % 3 === 1), 0.32, G);
      const a = (i / NN) * TAU + 0.2;
      const k = [0, 2, -1, 1, -2, 0.5, -0.5][i % 7];
      return { s, a, y: k * SP + wave(a) + 0.07 };
    });
    const rings = [0, 1, 2].map(() => {
      const r = pulseRing(G, '#F28AC0', 0.016);
      r.m.rotation.x = Math.PI / 2;
      return r;
    });
    sparkle(W, PALN, new THREE.Vector3(0, 0.1, 0.9), 1.7, 2.02, 18, 0.16);
    const cDay = new THREE.Color(INK);
    const cNight = new THREE.Color('#FFF1D6');
    return (tau, t, night) => {
      lm.color.copy(cDay).lerp(cNight, night);
      G.rotation.y = -tau * 0.55;
      const g = sm(0.15, 1.05, tau);
      const e = sm(3.4, 3.95, tau);
      lines.forEach((m) =>
        m.geometry.setDrawRange(Math.floor(e * SEG) * 30, Math.max(0, Math.floor(g * SEG) - Math.floor(e * SEG)) * 30),
      );
      const beat = Math.pow(Math.abs(Math.sin(t * Math.PI * 2.1)), 3);
      const drop = bell(2.0, 2.15, 2.25, 2.9, tau);
      notes.forEach(({ s, a, y }, i) => {
        const u = a / TAU;
        const on = back(seg(0.3 + u * 0.9, 0.55 + u * 0.9, tau)) * (1 - sm(3.3 + u * 0.4, 3.5 + u * 0.4, tau));
        const rr = RR + drop * (0.22 + (i % 3) * 0.07);
        s.position.set(
          Math.cos(a) * rr,
          y + beat * 0.05 * (i % 2 ? 1 : 0.5) + drop * Math.sin(i * 2.4) * 0.2,
          Math.sin(a) * rr,
        );
        s.material.rotation = Math.sin(t * 4 + i) * 0.15 + drop * Math.sin(i) * 0.8;
        sp(s, on * (1 + beat * 0.14 + drop * 0.35));
      });
      rings.forEach((r, k) => r.set(seg(2.0 + k * 0.22, 2.75 + k * 0.22, tau), 1.0, 1.85, 0.8));
    };
  });

/* ================================================================== ABOUT */
function starTex() {
  return drawTex('star4', 128, 128, (x) => {
    const path = () => {
      x.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU - Math.PI / 2;
        const r = i % 2 ? 15 : 54;
        x[i ? 'lineTo' : 'moveTo'](64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
      }
      x.closePath();
    };
    x.lineJoin = 'round';
    x.strokeStyle = '#8A5A12';
    x.lineWidth = 5;
    path();
    x.stroke();
    const sg = x.createRadialGradient(64, 64, 4, 64, 64, 54);
    sg.addColorStop(0, '#FFF3B8');
    sg.addColorStop(1, '#F6B93B');
    x.fillStyle = sg;
    path();
    x.fill();
    x.fillStyle = '#FFF6D0';
    x.beginPath();
    x.arc(64, 64, 9, 0, TAU);
    x.fill();
  });
}
/** Dev bir kalem gezegenin üstüne Yay takımyıldızını çizer; yıldızlar tek tek yanar, bir yıldız kayar. */
export const aboutShow = (root: THREE.Object3D) =>
  lazyShow(root, (F) => {
    const SX = 0.82,
      SY = 0.5;
    const C = new THREE.Vector3(0, 1.36, 0.55);
    const P: [number, number, number][] = [
      [-1.0, -0.05, 1], // 0 Alnasl (emzik ucu)
      [-0.52, 0.18, 1.1], // 1 Kaus Media
      [-0.48, -0.5, 1.25], // 2 Kaus Australis
      [-0.22, 0.62, 1], // 3 Kaus Borealis (kapak)
      [0.22, 0.2, 0.95], // 4 Phi
      [0.56, 0.3, 1.2], // 5 Nunki
      [0.5, -0.42, 1.05], // 6 Ascella
      [0.95, -0.12, 0.95], // 7 Tau (kulp)
    ];
    const pos = P.map(([x, y]) => new THREE.Vector3(C.x + x * SX, C.y + y * SY, C.z));
    // tek çizgide dolaşan yol (kalem hiç kalkmaz gibi)
    const PATH: [number, number][] = [
      [0, 1],
      [1, 3],
      [3, 4],
      [4, 5],
      [5, 7],
      [7, 6],
      [6, 4],
      [4, 1],
      [1, 2],
      [2, 6],
      [2, 0],
    ];
    const lm = flat(INK);
    const T0 = 0.35;
    const STEP = 0.2;
    const lines = PATH.map(([a, b], j) => ({ r: rule(F, lm, pos[a], pos[b], 0.012), t0: T0 + j * STEP }));
    const first = pos.map((_, i) => {
      const j = PATH.findIndex(([a, b]) => a === i || b === i);
      return T0 + j * STEP + (PATH[j][0] === i ? 0 : STEP);
    });
    const stT = starTex();
    const stars = P.map(([, , mag], i) => {
      const s = sprite(stT, 0.2 * mag, F);
      s.position.copy(pos[i]).z += 0.02;
      return s;
    });
    // kalem
    const pencil = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.36, 6).translate(0, 0.27, 0),
      lit('#F7C548'),
    );
    const wood = new THREE.Mesh(
      new THREE.ConeGeometry(0.032, 0.09, 6).rotateX(Math.PI).translate(0, 0.045, 0),
      lit('#E8C9A0'),
    );
    const lead = new THREE.Mesh(
      new THREE.ConeGeometry(0.012, 0.034, 6).rotateX(Math.PI).translate(0, 0.017, 0),
      lit('#2A1B33'),
    );
    const band = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034, 0.034, 0.04, 8).translate(0, 0.47, 0),
      lit('#C9CED8', { metalness: 0.5, roughness: 0.4 }),
    );
    const rub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.05, 8).translate(0, 0.515, 0),
      lit('#F28AC0'),
    );
    pencil.add(body, wood, lead, band, rub);
    pencil.rotation.set(0.5, 0, -0.55);
    F.add(pencil);
    const trail = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: DOT, color: '#FFE9A8', transparent: true, depthWrite: false }),
    );
    trail.renderOrder = 5;
    F.add(trail);
    const sign = glyph('Zero', { font: SERIF, weight: 'italic 700', color: '#FFD45E', h: 0.2 }, F);
    sign.position.set(C.x + 0.98, C.y - 0.42, C.z);
    sign.material.rotation = 0.1;
    const cDay = new THREE.Color(INK);
    const cNight = new THREE.Color('#FFF1D6');
    sparkle(F, ['#FFD45E', '#FFF6D0', '#F2A65A'], C, 1.15, T0 + PATH.length * STEP, 16);
    const tip = new THREE.Vector3();
    const END = T0 + PATH.length * STEP;
    return (tau, t, night) => {
      lm.color.copy(cDay).lerp(cNight, night);
      const gone = sm(3.5, 3.95, tau);
      tip.copy(pos[0]);
      lines.forEach(({ r, t0 }) => {
        const k = seg(t0, t0 + STEP, tau);
        r.set(k * (1 - gone));
        if (k > 0) tip.copy(r.a).lerp(r.b, k);
      });
      stars.forEach((s, i) => {
        const k = back(seg(first[i], first[i] + 0.22, tau));
        const fin = bell(END + i * 0.04, END + 0.1 + i * 0.04, END + 0.1 + i * 0.04, END + 0.5 + i * 0.04, tau);
        s.material.rotation = Math.sin(t * 1.3 + i) * 0.25;
        sp(s, k * (1 + Math.sin(t * 6 + i * 2) * 0.08 + fin * 0.45) * (1 - gone));
      });
      const pk = bell(0.1, 0.35, END, END + 0.3, tau);
      pencil.position.copy(tip);
      pencil.position.y += Math.abs(Math.sin(t * 22)) * 0.012;
      sh(pencil, back(pk));
      const u = seg(END + 0.05, END + 0.65, tau);
      trail.visible = u > 0 && u < 1;
      trail.position.set(C.x - 1.3 + u * 2.4, C.y + 0.42 - u * 0.5, C.z + 0.05);
      trail.scale.set(0.5 * Math.sin(u * Math.PI) + 0.05, 0.09, 1);
      trail.material.rotation = -0.21;
      trail.material.opacity = Math.sin(u * Math.PI);
      sp(sign, back(seg(END + 0.1, END + 0.35, tau)) * (1 - gone));
    };
  });

/* ================================================================== BACKEND */
/** İstekler gezegene uçar, makine çalışır, yanıtlar sağda üst üste dizilir; 500 dönen yeniden denenip 200 olur. */
export const backendShow = (root: THREE.Object3D) =>
  lazyShow(root, (F) => {
    const REQ = ['GET /posts', 'POST /login', 'GET /stars', 'PUT /me', 'GET /health'];
    const req = REQ.map((txt) => plate(txt, 'brass', 0.2, F));
    const okT = plateTex('200 OK', 'ok');
    const errT = plateTex('500', 'err');
    const BAD = 2;
    const res = REQ.map((_, i) => sprite(i === BAD ? errT : okT, 0.2, F));
    sparkle(F, ['#E3BE6C', '#7BE8A8', '#FFF1C9'], new THREE.Vector3(1.16, 0.35, 0.65), 0.9, 3.02);
    const p = new THREE.Vector3();
    const from = new THREE.Vector3();
    const IN = new THREE.Vector3(-0.35, 0.3, 0.92);
    const OUT = new THREE.Vector3(0.4, 0.2, 0.92);
    const tick = glyph('5/5 ✓', { font: MONO, bg: '#12402B', color: '#7BE8A8', h: 0.15 }, F);
    tick.position.set(1.16, -0.62, 0.6);
    return (tau, t) => {
      req.forEach((s, i) => {
        const t0 = 0.15 + i * 0.34;
        const u = seg(t0, t0 + 0.5, tau);
        const e = u * u;
        from.set(-1.3 + (i % 2) * 0.3, 1.6 - i * 0.2, 0.5);
        p.copy(from).lerp(IN, e);
        p.y += Math.sin(u * Math.PI) * 0.12;
        s.position.copy(p);
        sp(s, back(c01(u * 5)) * (1 - sm(0.7, 1, u)));
      });
      res.forEach((s, i) => {
        const t0 = 1.0 + i * 0.33;
        const u = seg(t0, t0 + 0.45, tau);
        const gone = sm(3.45 + i * 0.04, 3.8 + i * 0.04, tau);
        p.set(1.16, 0.95 - i * 0.3, 0.6);
        from.copy(OUT).lerp(p, back(u));
        let k = Math.min(1, u * 3);
        if (i === BAD) {
          const f = seg(2.75, 3.0, tau);
          from.x += Math.sin(t * 38) * 0.02 * (1 - sm(t0 + 0.45, t0 + 1.0, tau)) * (tau < 2.75 ? 1 : 0);
          swap(s, f < 0.5 ? errT : okT);
          k *= Math.abs(1 - f * 2) < 0.02 ? 0.02 : 1;
          s.position.copy(from).x += gone * 0.6;
          sp(
            s,
            k * (1 - gone) * (f > 0 && f < 1 ? Math.abs(1 - f * 2) : 1) * (1 + bell(3.0, 3.06, 3.06, 3.3, tau) * 0.3),
            k * (1 - gone),
          );
          return;
        }
        s.position.copy(from).x += gone * 0.6;
        sp(s, k * (1 - gone) * (1 + bell(t0 + 0.4, t0 + 0.46, t0 + 0.46, t0 + 0.7, tau) * 0.2));
      });
      sp(tick, back(seg(3.0, 3.2, tau)) * (1 - sm(3.5, 3.8, tau)));
    };
  });
