import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp01, damp, ease, OneShot, rbox, smooth, type Character, type CharacterState } from './kit';
import { DOT } from '../sky';

/**
 * Karalama Ofisi (komşu galaksi): komşu sitenin konsepti olan elle çizilmiş, mürekkep çizgili ofis.
 * Pastel kil değil, onun sitesindeki gibi beyaz kâğıt, kalın siyah kontur, sert gölge ve tek vurgu rengi (fıstık yeşili).
 * Gezegenin yüzeyi karalamalarla dolu bir kâğıttır. Önünde kat kat inip çıkan bir asansör vardır
 * (sitesinde bölümler bir binanın katlarıdır): kabin katlarda durur, kapıları açılır, içinden yeşil ışık sızar.
 * Tepede küçük bir çalışma masası: "Hello, World!" yazan ekran ve üstünde lastik ördek.
 * Solda bir çanak anten "200 OK" ve "404" yayınlar, sağda iki afiş durur, bir drone "deploy" kolisi taşıyarak
 * gezegenin çevresinde döner. Çevredeki rozet halkası "kilidi açılan başarımlar"dır: bir kısmı kilitlidir.
 * Üzerine gelince her şey hızlanır. Tıklanınca asansör en üst kata fırlar, kapılar açılır, "200 OK" damgası
 * basılır, sıradaki rozetin kilidi dönerek açılır ve konfeti saçılır.
 */

const LIME = '#D9F462';
const INK = '#141414';
const PAPER = '#FBFBF7';
const ORANGE = '#FF6638';
const BLUE = '#038FEE';
const YELLOW = '#EBD22F';
const R = 0.86;
const TAU = Math.PI * 2;
const D2R = Math.PI / 180;
const FONT = '"Arial Black", "Helvetica Neue", system-ui, sans-serif';
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
/** Asansör katlarının enlemleri (derece). */
const FLOORS = [-44, -22, 0, 22, 44];
const DUR = 3.4;

/** Tohumlu rastgele: karalamalar her açılışta aynı çıkar. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* =====================================================================================
 * Birleştirilmiş parçalar: renkli gövde + her parçanın biraz büyütülmüş siyah kopyası (arka yüzü çizilen kontur).
 * ===================================================================================== */
const tmpC = new THREE.Color();
const tmpO = new THREE.Object3D();
function T(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s: number | [number, number, number] = 1) {
  tmpO.position.set(x, y, z);
  tmpO.rotation.set(rx, ry, rz);
  if (typeof s === 'number') tmpO.scale.setScalar(s);
  else tmpO.scale.set(s[0], s[1], s[2]);
  tmpO.updateMatrix();
  return tmpO.matrix.clone();
}

class Kit {
  paint: THREE.BufferGeometry[] = [];
  ink: THREE.BufferGeometry[] = [];
  /** Parça ekler. `ol`: kontur kalınlığı (0 ise kontursuz). `m`: parçanın yeri. */
  add(g0: THREE.BufferGeometry, color: string, m?: THREE.Matrix4, ol = 0.016) {
    const g = g0.index ? g0.toNonIndexed() : g0.clone();
    g.deleteAttribute('uv');
    if (!g.getAttribute('normal')) g.computeVertexNormals();
    if (ol > 0) {
      const o = g.clone();
      o.computeBoundingBox();
      const bb = o.boundingBox!;
      const c = bb.getCenter(new THREE.Vector3());
      const sz = bb.getSize(new THREE.Vector3());
      const sc = (v: number) => (v > 1e-5 ? (v + ol * 2) / v : 1);
      o.translate(-c.x, -c.y, -c.z);
      o.scale(sc(sz.x), sc(sz.y), sc(sz.z));
      o.translate(c.x, c.y, c.z);
      if (m) o.applyMatrix4(m);
      this.ink.push(o);
    }
    if (m) g.applyMatrix4(m);
    tmpC.set(color);
    const n = g.getAttribute('position').count;
    const col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      col[i * 3] = tmpC.r;
      col[i * 3 + 1] = tmpC.g;
      col[i * 3 + 2] = tmpC.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.paint.push(g);
  }
  /** Renkli gövdeyi ve konturu iki ağ olarak üretir. */
  build(paintMat: THREE.Material, inkMat: THREE.Material) {
    const grp = new THREE.Group();
    if (this.paint.length) grp.add(new THREE.Mesh(mergeGeometries(this.paint)!, paintMat));
    if (this.ink.length) grp.add(new THREE.Mesh(mergeGeometries(this.ink)!, inkMat));
    return grp;
  }
}

/** Üçgenlerin yönünü çevirir (çanağın iç yüzü için). */
function flipped(g0: THREE.BufferGeometry) {
  const g = g0.index ? g0.toNonIndexed() : g0.clone();
  for (const name of ['position', 'normal', 'uv']) {
    const a = g.getAttribute(name) as THREE.BufferAttribute | undefined;
    if (!a) continue;
    const s = a.itemSize;
    const arr = a.array as Float32Array;
    for (let i = 0; i < a.count; i += 3)
      for (let k = 0; k < s; k++) {
        const t = arr[(i + 1) * s + k];
        arr[(i + 1) * s + k] = arr[(i + 2) * s + k];
        arr[(i + 2) * s + k] = t;
      }
    if (name === 'normal') for (let i = 0; i < arr.length; i++) arr[i] = -arr[i];
  }
  return g;
}

/** Enlem/boylam (derece; boylam 0 = ön yüz, artı = sağ) yönü. */
function dirOf(lat: number, lon: number, out = new THREE.Vector3()) {
  const la = lat * D2R,
    lo = lon * D2R;
  return out.set(Math.sin(lo) * Math.cos(la), Math.sin(la), Math.cos(lo) * Math.cos(la));
}
/** Yüzeyde duran nesne için yerleşim: yerel +y dışarı bakar, yerel +z olabildiğince öne (izleyiciye). */
function onSurface(lat: number, lon: number, lift = 0, lean = 0) {
  const up = dirOf(lat, lon);
  const front = new THREE.Vector3(0, 0, 1).addScaledVector(up, -up.z);
  if (front.lengthSq() < 1e-4) front.set(0, -1, 0);
  front.normalize();
  const right = new THREE.Vector3().crossVectors(up, front);
  const m = new THREE.Matrix4().makeBasis(right, up, front);
  if (lean) m.multiply(new THREE.Matrix4().makeRotationX(lean));
  m.setPosition(up.multiplyScalar(R + lift));
  return m;
}

/** Yüzeye yapıştırılmış afiş için yerleşim: yerel +z dışarı bakar, yerel +y olabildiğince yukarı. */
function sticker(lat: number, lon: number, lift = 0, roll = 0) {
  const n = dirOf(lat, lon);
  const up = new THREE.Vector3(0, 1, 0).addScaledVector(n, -n.y).normalize();
  const right = new THREE.Vector3().crossVectors(up, n);
  const m = new THREE.Matrix4().makeBasis(right, up, n);
  if (roll) m.multiply(new THREE.Matrix4().makeRotationZ(roll));
  m.setPosition(n.multiplyScalar(R + lift));
  return m;
}

/* =====================================================================================
 * Yüzey: karalamalarla dolu kâğıt (eş dikdörtgen doku). Asansör boşluğu ve kat numaraları da buraya çizilir.
 * ===================================================================================== */
function paintPaper() {
  const W = 1024,
    H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const x = c.getContext('2d')!;
  x.fillStyle = PAPER;
  x.fillRect(0, 0, W, H);
  const rnd = rng(41);
  x.lineCap = 'round';
  x.lineJoin = 'round';
  const yOf = (lat: number) => ((90 - lat) / 180) * H;

  type Draw = (s: number) => void;
  const ink = (w = 3.2) => {
    x.strokeStyle = INK;
    x.lineWidth = w;
  };
  const cloud: Draw = (s) => {
    ink();
    x.fillStyle = '#FFFFFF';
    x.beginPath();
    x.moveTo(-22 * s, 8 * s);
    x.bezierCurveTo(-34 * s, 6 * s, -32 * s, -10 * s, -18 * s, -8 * s);
    x.bezierCurveTo(-16 * s, -22 * s, 4 * s, -22 * s, 6 * s, -10 * s);
    x.bezierCurveTo(18 * s, -18 * s, 32 * s, -6 * s, 24 * s, 8 * s);
    x.closePath();
    x.fill();
    x.stroke();
  };
  const sparkle: Draw = (s) => {
    ink(2.6);
    x.fillStyle = rnd() < 0.6 ? LIME : '#FFFFFF';
    x.beginPath();
    const a = 13 * s,
      b = 3.2 * s;
    x.moveTo(0, -a);
    x.quadraticCurveTo(b, -b, a, 0);
    x.quadraticCurveTo(b, b, 0, a);
    x.quadraticCurveTo(-b, b, -a, 0);
    x.quadraticCurveTo(-b, -b, 0, -a);
    x.closePath();
    x.fill();
    x.stroke();
  };
  const word =
    (t: string, fill = INK, font = FONT): Draw =>
    (s) => {
      x.font = `900 ${Math.round(20 * s)}px ${font}`;
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.rotate((rnd() - 0.5) * 0.3);
      if (fill !== INK) {
        x.lineWidth = 5;
        x.strokeStyle = INK;
        x.strokeText(t, 0, 0);
      }
      x.fillStyle = fill;
      x.fillText(t, 0, 0);
    };
  const zigzag: Draw = (s) => {
    ink();
    x.beginPath();
    for (let i = 0; i <= 6; i++) x.lineTo((i - 3) * 9 * s, (i % 2 ? -6 : 6) * s);
    x.stroke();
  };
  const arrow: Draw = (s) => {
    ink();
    x.rotate((rnd() - 0.5) * 1.6);
    x.beginPath();
    x.moveTo(-22 * s, 6 * s);
    x.bezierCurveTo(-10 * s, -14 * s, 6 * s, 12 * s, 20 * s, -6 * s);
    x.moveTo(20 * s, -6 * s);
    x.lineTo(9 * s, -8 * s);
    x.moveTo(20 * s, -6 * s);
    x.lineTo(17 * s, 5 * s);
    x.stroke();
  };
  const blob: Draw = (s) => {
    // sert gölgeli yeşil hap: sitedeki düğmeler gibi
    const w = 46 * s,
      h = 18 * s;
    x.fillStyle = INK;
    x.beginPath();
    x.roundRect(-w / 2 + 4, -h / 2 + 4, w, h, h / 2);
    x.fill();
    x.fillStyle = rnd() < 0.7 ? LIME : '#FFFFFF';
    ink(2.6);
    x.beginPath();
    x.roundRect(-w / 2, -h / 2, w, h, h / 2);
    x.fill();
    x.stroke();
  };
  const dots: Draw = (s) => {
    x.fillStyle = INK;
    for (let i = 0; i < 5; i++) {
      x.beginPath();
      x.arc((i - 2) * 10 * s, Math.sin(i * 1.3) * 4 * s, 2.2, 0, TAU);
      x.fill();
    }
  };
  const bug: Draw = (s) => {
    ink(2.6);
    x.fillStyle = ORANGE;
    x.beginPath();
    x.ellipse(0, 0, 9 * s, 12 * s, 0, 0, TAU);
    x.fill();
    x.stroke();
    x.beginPath();
    x.moveTo(0, -12 * s);
    x.lineTo(0, 12 * s);
    for (const k of [-1, 1])
      for (const yy of [-6, 0, 6]) {
        x.moveTo(9 * s * k, yy * s);
        x.lineTo(16 * s * k, (yy + (yy < 0 ? -4 : yy > 0 ? 4 : 0)) * s);
      }
    x.stroke();
  };
  const kinds: Draw[] = [
    cloud,
    cloud,
    sparkle,
    sparkle,
    sparkle,
    word('</>'),
    word('{ }'),
    word('200 OK', LIME),
    word('404', ORANGE),
    word('git push', INK, MONO),
    word('// TODO', INK, MONO),
    word('=>'),
    zigzag,
    arrow,
    arrow,
    blob,
    blob,
    dots,
    bug,
  ];

  // karalamalar: birbirine değmeyecek şekilde serpiştirilir (asansör boşluğu boş bırakılır)
  const placed: [number, number][] = [];
  let k = 0;
  for (let tries = 0; tries < 900 && placed.length < 78; tries++) {
    const u = rnd(),
      lat = (rnd() - 0.5) * 124;
    const px = u * W,
      py = yOf(lat);
    const st = 1 / Math.cos(lat * D2R);
    if (Math.abs(u - 0.25) < 0.075 * st && Math.abs(lat) < 66) continue;
    if (
      placed.some(([qx, qy]) => {
        let dx = Math.abs(px - qx);
        dx = Math.min(dx, W - dx) / st;
        return dx * dx + (py - qy) * (py - qy) < 58 * 58;
      })
    )
      continue;
    placed.push([px, py]);
    const draw = kinds[k++ % kinds.length];
    const s = 0.85 + rnd() * 0.5;
    for (const off of [-W, 0, W]) {
      if (px + off < -90 || px + off > W + 90) continue;
      x.save();
      x.translate(px + off, py);
      x.scale(st, 1);
      draw(s);
      x.restore();
    }
  }

  // asansör boşluğu: ön yüzde (u = 0.25), kutuptan kutba inen bant
  const half = (w: number, lat: number) =>
    ((Math.asin(Math.min(0.99, w / (R * Math.cos(lat * D2R)))) / TAU) * W) as number;
  const cx = W * 0.25;
  x.beginPath();
  for (let la = -58; la <= 58; la += 2) x.lineTo(cx - half(0.13, la), yOf(la));
  for (let la = 58; la >= -58; la -= 2) x.lineTo(cx + half(0.13, la), yOf(la));
  x.closePath();
  x.fillStyle = '#ECECE4';
  x.fill();
  ink(3.4);
  x.stroke();
  ink(1.6);
  for (let la = -54; la <= 54; la += 4) {
    x.beginPath();
    x.moveTo(cx - half(0.13, la), yOf(la));
    x.lineTo(cx + half(0.13, la), yOf(la));
    x.globalAlpha = 0.28;
    x.stroke();
    x.globalAlpha = 1;
  }
  // kat numaraları: boşluğun sağında siyah kutu içinde yeşil rakam
  FLOORS.forEach((la, i) => {
    x.save();
    x.translate(cx + half(0.27, la), yOf(la) - 4);
    x.scale(1 / Math.cos(la * D2R), 1);
    x.fillStyle = INK;
    x.beginPath();
    x.roundRect(-13, -14, 26, 28, 6);
    x.fill();
    x.fillStyle = LIME;
    x.font = `900 20px ${FONT}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(String(i + 1), 0, 1);
    x.restore();
  });

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

/* =====================================================================================
 * Ortak doku: afişler, ekran, koli etiketi ve rozetler tek bir dokuda durur (tek malzeme).
 * Hücreler [x, y, w, h] piksel cinsindendir.
 * ===================================================================================== */
const AT = 512;
const CELL = {
  clean: [0, 0, 208, 264],
  friday: [208, 0, 304, 200],
  screen: [208, 200, 304, 176],
  box: [0, 264, 128, 128],
  locked: [0, 392, 120, 120],
  star: [120, 392, 120, 120],
  code: [240, 392, 120, 120],
  check: [360, 392, 120, 120],
} as const;
type CellName = keyof typeof CELL;

function paintAtlas() {
  const c = document.createElement('canvas');
  c.width = c.height = AT;
  const x = c.getContext('2d')!;
  x.lineJoin = 'round';
  x.lineCap = 'round';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  const cell = (n: CellName, bg: string, draw: (w: number, h: number) => void) => {
    const [cx, cy, w, h] = CELL[n];
    x.save();
    x.beginPath();
    x.rect(cx, cy, w, h);
    x.clip();
    x.translate(cx, cy);
    x.fillStyle = bg;
    x.fillRect(0, 0, w, h);
    draw(w, h);
    x.restore();
  };
  cell('clean', LIME, (w, h) => {
    x.strokeStyle = INK;
    x.lineWidth = 10;
    x.strokeRect(5, 5, w - 10, h - 10);
    x.fillStyle = INK;
    x.font = `900 46px ${FONT}`;
    x.fillText('TEMİZ', w / 2, 62);
    x.fillText('KOD', w / 2, 112);
    x.font = `900 74px ${FONT}`;
    x.fillText('{ }', w / 2, 186);
    x.fillRect(34, 232, w - 68, 6);
  });
  cell('friday', YELLOW, (w, h) => {
    x.strokeStyle = INK;
    x.lineWidth = 10;
    x.strokeRect(5, 5, w - 10, h - 10);
    x.fillStyle = INK;
    x.font = `900 40px ${FONT}`;
    x.fillText('CUMA GÜNÜ', w / 2, 52);
    x.fillText('DEPLOY', w / 2, 100);
    x.fillStyle = ORANGE;
    x.font = `900 48px ${FONT}`;
    x.lineWidth = 8;
    x.strokeText('YASAK!', w / 2, 152);
    x.fillText('YASAK!', w / 2, 152);
  });
  cell('screen', '#12161C', (w, h) => {
    x.fillStyle = '#8A93A0';
    x.font = `bold 22px ${MONO}`;
    x.textAlign = 'left';
    x.fillText('> node hello.js', 18, 44);
    x.fillStyle = LIME;
    x.font = `bold 34px ${MONO}`;
    x.fillText('Hello, World!', 18, 100);
    x.fillRect(18, 132, 18, 6);
    x.textAlign = 'center';
    void w;
    void h;
  });
  cell('box', '#E3B778', (w, h) => {
    x.strokeStyle = INK;
    x.lineWidth = 8;
    x.strokeRect(4, 4, w - 8, h - 8);
    x.fillStyle = '#C99A5B';
    x.fillRect(w / 2 - 12, 8, 24, h - 16);
    x.fillStyle = INK;
    x.font = `900 26px ${FONT}`;
    x.fillText('deploy', w / 2, h / 2 + 22);
    x.lineWidth = 7;
    x.beginPath();
    x.moveTo(w / 2, 54);
    x.lineTo(w / 2, 22);
    x.moveTo(w / 2 - 12, 34);
    x.lineTo(w / 2, 22);
    x.lineTo(w / 2 + 12, 34);
    x.stroke();
  });
  const badge = (n: CellName, bg: string, draw: (w: number) => void) =>
    cell(n, INK, (w) => {
      x.fillStyle = bg;
      x.beginPath();
      x.arc(w / 2, w / 2, w / 2 - 9, 0, TAU);
      x.fill();
      x.strokeStyle = INK;
      x.fillStyle = INK;
      x.lineWidth = 7;
      draw(w);
    });
  badge('locked', '#C9C9C2', (w) => {
    x.beginPath();
    x.arc(w / 2, w / 2 - 10, 14, Math.PI, 0);
    x.stroke();
    x.beginPath();
    x.roundRect(w / 2 - 22, w / 2 - 10, 44, 34, 6);
    x.fill();
    x.fillStyle = '#C9C9C2';
    x.beginPath();
    x.arc(w / 2, w / 2 + 6, 5, 0, TAU);
    x.fill();
  });
  badge('star', LIME, (w) => {
    x.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5,
        r = i % 2 ? 13 : 30;
      x.lineTo(w / 2 + Math.cos(a) * r, w / 2 + 2 + Math.sin(a) * r);
    }
    x.closePath();
    x.fill();
  });
  badge('code', '#FFFFFF', (w) => {
    x.beginPath();
    x.moveTo(w / 2 - 12, w / 2 - 16);
    x.lineTo(w / 2 - 28, w / 2);
    x.lineTo(w / 2 - 12, w / 2 + 16);
    x.moveTo(w / 2 + 12, w / 2 - 16);
    x.lineTo(w / 2 + 28, w / 2);
    x.lineTo(w / 2 + 12, w / 2 + 16);
    x.stroke();
  });
  badge('check', BLUE, (w) => {
    x.strokeStyle = '#FFFFFF';
    x.lineWidth = 10;
    x.beginPath();
    x.moveTo(w / 2 - 22, w / 2 + 2);
    x.lineTo(w / 2 - 6, w / 2 + 18);
    x.lineTo(w / 2 + 24, w / 2 - 16);
    x.stroke();
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Ortak dokudan bir hücreyi gösteren düzlem (ya da daire). */
function cellGeo(n: CellName, w: number, h: number, m?: THREE.Matrix4, circle = false) {
  const [cx, cy, cw, ch] = CELL[n];
  const g: THREE.BufferGeometry = circle ? new THREE.CircleGeometry(w / 2, 24) : new THREE.PlaneGeometry(w, h);
  const uv = g.getAttribute('uv') as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (cx + uv.getX(i) * cw) / AT, 1 - (cy + (1 - uv.getY(i)) * ch) / AT);
  const out = g.toNonIndexed();
  if (m) out.applyMatrix4(m);
  return out;
}

/** Kısa yazılı etiket (kameraya dönük). */
function chip(text: string, fill: string) {
  const c = document.createElement('canvas');
  c.width = 320;
  c.height = 112;
  const x = c.getContext('2d')!;
  x.font = `italic 900 72px ${FONT}`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.lineJoin = 'round';
  x.fillStyle = INK;
  x.fillText(text, 166, 64);
  x.lineWidth = 14;
  x.strokeStyle = INK;
  x.strokeText(text, 160, 58);
  x.fillStyle = fill;
  x.fillText(text, 160, 58);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 });
  const sprite = new THREE.Sprite(mat);
  sprite.visible = false;
  return { sprite, mat, ax: 320 / 112 };
}

export default function create(): Character {
  const group = new THREE.Group();
  const bob = new THREE.Group();
  group.add(bob);
  const world = new THREE.Group(); // gezegen ve üstündeki her şey: sağa sola hafifçe salınır
  world.rotation.z = -0.1;
  bob.add(world);

  const paintMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0 });
  const inkMat = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  const atlas = paintAtlas();
  const atlasMat = new THREE.MeshStandardMaterial({
    map: atlas,
    roughness: 0.8,
    emissive: '#FFFFFF',
    emissiveMap: atlas,
    emissiveIntensity: 0.12,
    side: THREE.DoubleSide,
  });

  /* ---------- kâğıt gezegen + kontur + sert yeşil gölge ---------- */
  const paper = paintPaper();
  const hullMat = new THREE.MeshStandardMaterial({
    map: paper,
    roughness: 0.92,
    emissive: '#FFFFFF',
    emissiveMap: paper,
    emissiveIntensity: 0.1,
  });
  world.add(new THREE.Mesh(new THREE.SphereGeometry(R, 64, 40), hullMat));
  world.add(new THREE.Mesh(new THREE.SphereGeometry(R + 0.028, 48, 32), inkMat));
  const shadow = new THREE.Mesh(
    new THREE.SphereGeometry(R + 0.028, 40, 28),
    new THREE.MeshBasicMaterial({ color: LIME, side: THREE.BackSide }),
  );
  shadow.position.set(0.085, -0.085, -0.06);
  bob.add(shadow);

  const K = new Kit();
  const planes: THREE.BufferGeometry[] = [];

  /* ---------- asansör: ön yüzde iki ray ve kat sahanlıkları ---------- */
  const A0 = -58 * D2R,
    A1 = 58 * D2R;
  const RAIL = R + 0.05;
  for (const sx of [-0.085, 0.085]) {
    const rail = new THREE.TorusGeometry(RAIL, 0.014, 6, 44, A1 - A0);
    rail.applyMatrix4(new THREE.Matrix4().makeRotationZ(A0));
    rail.applyMatrix4(new THREE.Matrix4().makeRotationY(-Math.PI / 2));
    K.add(rail, INK, T(sx), 0);
  }
  FLOORS.forEach((la) => {
    const a = la * D2R;
    K.add(
      rbox(0.36, 0.05, 0.1, 0.02, 2),
      LIME,
      T(0, Math.sin(a) * (R + 0.03), Math.cos(a) * (R + 0.03), -a, 0, 0),
      0.012,
    );
  });
  // boşluğun iki ucundaki tamponlar
  for (const a of [A0, A1])
    K.add(rbox(0.3, 0.06, 0.1, 0.02, 2), INK, T(0, Math.sin(a) * (R + 0.03), Math.cos(a) * (R + 0.03), -a, 0, 0), 0);

  /* ---------- tepe: çalışma masası, ekran, lastik ördek, kupa ---------- */
  {
    const top = new THREE.Matrix4().makeTranslation(0, R - 0.015, 0);
    const P = (g: THREE.BufferGeometry, col: string, m: THREE.Matrix4, ol?: number) =>
      K.add(g, col, top.clone().multiply(m), ol);
    P(new THREE.CylinderGeometry(0.36, 0.42, 0.06, 28), LIME, T(0, 0.02, 0));
    P(rbox(0.52, 0.04, 0.26, 0.015, 2), '#FFFFFF', T(0, 0.2, 0.02));
    for (const sx of [-0.21, 0.21])
      for (const sz of [-0.07, 0.11]) P(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 6), INK, T(sx, 0.12, sz), 0);
    // ekran
    P(rbox(0.1, 0.03, 0.08, 0.01, 2), INK, T(-0.06, 0.235, 0), 0);
    P(new THREE.CylinderGeometry(0.014, 0.014, 0.06, 6), INK, T(-0.06, 0.27, 0), 0);
    P(rbox(0.34, 0.22, 0.035, 0.02, 2), '#2A2E35', T(-0.06, 0.4, 0));
    planes.push(cellGeo('screen', 0.3, 0.174, top.clone().multiply(T(-0.06, 0.4, 0.0195))));
    // ördek
    P(new THREE.SphereGeometry(0.05, 14, 10), '#FFD23F', T(0.04, 0.55, 0, 0, 0, 0, [1.15, 0.85, 0.95]), 0.012);
    P(new THREE.SphereGeometry(0.034, 12, 8), '#FFD23F', T(0.075, 0.6, 0), 0.012);
    P(new THREE.ConeGeometry(0.014, 0.036, 8), ORANGE, T(0.115, 0.598, 0, 0, 0, -Math.PI / 2), 0);
    P(new THREE.SphereGeometry(0.007, 6, 4), INK, T(0.088, 0.612, 0.03), 0);
    // kupa
    P(new THREE.CylinderGeometry(0.034, 0.03, 0.07, 14), '#FFFFFF', T(0.2, 0.255, 0.05), 0.011);
    P(new THREE.TorusGeometry(0.02, 0.007, 6, 12), INK, T(0.237, 0.255, 0.05), 0);
    P(new THREE.CylinderGeometry(0.027, 0.027, 0.004, 14), '#6B4226', T(0.2, 0.291, 0.05), 0);
    // klavye
    P(rbox(0.2, 0.014, 0.07, 0.006, 1), '#3A3F47', T(-0.06, 0.228, 0.1), 0.008);
  }

  /* ---------- duvara asılı gibi yüzeye yapıştırılmış iki afiş ---------- */
  {
    const poster = (n: CellName, col: string, w: number, h: number, m: THREE.Matrix4) => {
      K.add(rbox(w, h, 0.03, 0.012, 1), col, m.clone().multiply(T(0, 0, 0.03)), 0.014);
      planes.push(cellGeo(n, w, h, m.clone().multiply(T(0, 0, 0.0465))));
      // köşelerdeki bant parçaları
      for (const sx of [-1, 1])
        K.add(
          rbox(0.07, 0.03, 0.008, 0.003, 1),
          '#FFFFFF',
          m.clone().multiply(T(sx * (w / 2 - 0.01), h / 2 - 0.005, 0.05, 0, 0, sx * -0.7)),
          0.006,
        );
    };
    poster('clean', LIME, 0.3, 0.38, sticker(4, 47, 0, -0.1));
    poster('friday', YELLOW, 0.4, 0.264, sticker(-22, -44, 0, 0.09));
  }

  /* ---------- solda çanak anten ---------- */
  const dish = new THREE.Group();
  dish.applyMatrix4(onSurface(34, -58, 0, 0));
  dish.rotateZ(0.5);
  world.add(dish);
  {
    const DK = new Kit();
    DK.add(new THREE.CylinderGeometry(0.02, 0.03, 0.2, 8), INK, T(0, 0.08, 0), 0);
    const cap = new THREE.SphereGeometry(0.26, 24, 8, 0, TAU, 0, 0.82);
    const place = T(0, 0.42, 0, Math.PI, 0, 0);
    DK.add(cap, '#FFFFFF', place, 0.016);
    DK.add(flipped(cap), '#EEF7C4', place, 0);
    DK.add(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 6), INK, T(0, 0.26, 0), 0);
    DK.add(new THREE.SphereGeometry(0.03, 10, 8), ORANGE, T(0, 0.37, 0), 0.01);
    dish.add(DK.build(paintMat, inkMat));
  }
  // yayılan dalgalar: ))) biçiminde üç yay
  const waves = [0.34, 0.46, 0.58].map((r) => {
    const mat = new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0, depthWrite: false });
    const g = new THREE.TorusGeometry(r, 0.012, 5, 22, 1.1);
    g.rotateZ(Math.PI / 2 - 0.55);
    const m = new THREE.Mesh(g, mat);
    m.position.y = 0.3;
    dish.add(m);
    return mat;
  });
  const ok = chip('200 OK', LIME);
  const nf = chip('404', ORANGE);
  dish.add(ok.sprite, nf.sprite);

  world.add(K.build(paintMat, inkMat));
  world.add(new THREE.Mesh(mergeGeometries(planes)!, atlasMat));

  /* ---------- asansör kabini ---------- */
  const cabin = new THREE.Group();
  world.add(cabin);
  const glowMat = new THREE.MeshBasicMaterial({ color: LIME });
  const doorMat = new THREE.MeshStandardMaterial({ color: '#23262B', roughness: 0.6 });
  const doors: THREE.Mesh[] = [];
  {
    const CK = new Kit();
    CK.add(rbox(0.24, 0.28, 0.13, 0.025, 2), '#FFFFFF', T(0, 0, 0.065));
    CK.add(rbox(0.26, 0.035, 0.15, 0.012, 1), LIME, T(0, 0.15, 0.065), 0.01);
    CK.add(new THREE.SphereGeometry(0.014, 8, 6), ORANGE, T(0, 0.185, 0.1), 0);
    cabin.add(CK.build(paintMat, inkMat));
    const glowP = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.2), glowMat);
    glowP.position.set(0, -0.012, 0.1312);
    cabin.add(glowP);
    for (const k of [-1, 1]) {
      const d = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.2, 0.008), doorMat);
      d.position.set(k * 0.043, -0.012, 0.136);
      d.userData.k = k;
      cabin.add(d);
      doors.push(d);
    }
  }
  const flash = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: DOT,
      color: LIME,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  flash.position.set(0, 0, 0.2);
  flash.visible = false;
  cabin.add(flash);
  /** Kabini ray üzerindeki açıya (radyan, 0 = ekvator) yerleştirir. */
  const setCabin = (a: number) => {
    cabin.position.set(0, Math.sin(a) * (R + 0.02), Math.cos(a) * (R + 0.02));
    cabin.rotation.x = -a;
  };

  /* ---------- drone: "deploy" kolisi taşır ---------- */
  const drone = new THREE.Group();
  world.add(drone);
  {
    const DK = new Kit();
    DK.add(rbox(0.2, 0.06, 0.13, 0.025, 2), '#FFFFFF', T(0, 0, 0));
    DK.add(new THREE.SphereGeometry(0.022, 8, 6), BLUE, T(0.09, -0.005, 0), 0.008);
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        DK.add(
          new THREE.CylinderGeometry(0.008, 0.008, 0.16, 5),
          INK,
          T(sx * 0.12, 0.01, sz * 0.1, Math.PI / 2, sx * sz * 0.9, 0),
          0,
        );
        DK.add(new THREE.CylinderGeometry(0.012, 0.012, 0.04, 6), INK, T(sx * 0.17, 0.03, sz * 0.14), 0);
      }
    for (const sx of [-0.05, 0.05]) DK.add(new THREE.CylinderGeometry(0.004, 0.004, 0.12, 4), INK, T(sx, -0.09, 0), 0);
    DK.add(rbox(0.15, 0.13, 0.15, 0.012, 1), '#E3B778', T(0, -0.21, 0), 0.012);
    drone.add(DK.build(paintMat, inkMat));
    const lab = [
      cellGeo('box', 0.15, 0.13, T(0, -0.21, 0.0765)),
      cellGeo('box', 0.15, 0.13, T(0, -0.21, -0.0765, 0, Math.PI, 0)),
    ];
    drone.add(new THREE.Mesh(mergeGeometries(lab)!, atlasMat));
    // dönen pervaneler: bulanık diskler
    const rot: THREE.BufferGeometry[] = [];
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        const g = new THREE.CircleGeometry(0.075, 16).toNonIndexed();
        g.applyMatrix4(T(sx * 0.17, 0.052, sz * 0.14, -Math.PI / 2));
        rot.push(g);
      }
    drone.add(
      new THREE.Mesh(
        mergeGeometries(rot)!,
        new THREE.MeshBasicMaterial({
          color: '#5A5F66',
          transparent: true,
          opacity: 0.38,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      ),
    );
  }

  /* ---------- rozet halkası: kilidi açılan başarımlar ---------- */
  const ring = new THREE.Group();
  ring.rotation.set(0.42, 0, 0.16);
  bob.add(ring);
  const NB = 8;
  const UNLOCKED: CellName[] = ['star', 'code', 'check'];
  const geoOf = new Map<CellName, THREE.BufferGeometry>();
  const badgeGeo = (n: CellName) => {
    let g = geoOf.get(n);
    if (!g) geoOf.set(n, (g = cellGeo(n, 0.2, 0.2, undefined, true)));
    return g;
  };
  const badges = Array.from({ length: NB }, (_, i) => {
    const m = new THREE.Mesh(badgeGeo('locked'), atlasMat);
    ring.add(m);
    return { m, a: (i / NB) * TAU, pop: 0 };
  });
  let unlocked = 5;
  const paintBadges = () =>
    badges.forEach((b, i) => (b.m.geometry = badgeGeo(i < unlocked ? UNLOCKED[i % UNLOCKED.length] : 'locked')));
  paintBadges();

  /* ---------- tıklama gösterisi: damga ve konfeti ---------- */
  const stamp = chip('200 OK', LIME);
  bob.add(stamp.sprite);
  const NC = 46;
  const cPos = new Float32Array(NC * 3);
  const cVel = new Float32Array(NC * 3);
  const cCol = new Float32Array(NC * 3);
  {
    const pal = [LIME, LIME, '#FFFFFF', ORANGE, BLUE, YELLOW];
    for (let i = 0; i < NC; i++) {
      tmpC.set(pal[i % pal.length]);
      cCol.set([tmpC.r, tmpC.g, tmpC.b], i * 3);
    }
  }
  const cGeo = new THREE.BufferGeometry();
  cGeo.setAttribute('position', new THREE.BufferAttribute(cPos, 3));
  cGeo.setAttribute('color', new THREE.BufferAttribute(cCol, 3));
  cGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3);
  const cMat = new THREE.PointsMaterial({
    size: 0.1,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    sizeAttenuation: true,
  });
  const confetti = new THREE.Points(cGeo, cMat);
  confetti.visible = false;
  confetti.frustumCulled = false;
  bob.add(confetti);
  const rc = rng(7);
  const burst = () => {
    for (let i = 0; i < NC; i++) {
      const a = rc() * TAU,
        up = 1.2 + rc() * 1.5,
        out = 0.4 + rc() * 1.2;
      cPos.set([0, R + 0.35, 0.2], i * 3);
      cVel.set([Math.cos(a) * out, up, Math.sin(a) * out * 0.7 + 0.2], i * 3);
    }
  };

  const qRing = new THREE.Quaternion(),
    qCam = new THREE.Quaternion();

  /* ---------- durum ---------- */
  const shot = new OneShot(DUR);
  // asansör: katlar arasında gezer; her katta durur, kapı açılıp kapanır
  let from = 2,
    to = 4,
    legT = 0,
    ang = FLOORS[2] * D2R,
    rideFrom = 0;
  let door = 0,
    glowK = 0,
    droneA = 0.6,
    ringA = 0,
    sway = 0,
    sig = 0,
    popIdx = -1,
    dinged = false;
  const MOVE = 1.7,
    WAIT = 1.9;
  const nextFloor = (cur: number) => {
    let n = (cur + 2 + Math.floor(Math.abs(Math.sin(cur * 12.9898 + legT * 3.7)) * 3)) % FLOORS.length;
    if (n === cur) n = (n + 1) % FLOORS.length;
    return n;
  };
  setCabin(ang);

  return {
    group,
    poke() {
      shot.start();
      rideFrom = ang;
      dinged = false;
      if (unlocked >= NB) {
        unlocked = 5;
        paintBadges();
      }
      popIdx = unlocked;
    },
    update(s: CharacterState) {
      const { dt, t, hover, night, reduce } = s;
      const p = shot.tick(dt);
      const poking = p >= 0;
      const lively = poking && !reduce;
      const rm = reduce ? 0.15 : 1;
      glowK = damp(glowK, Math.max(hover, poking ? 1 : 0), 6, dt);

      /* ---- gövde: hafif salınım; tıklayınca asansörü öne getirir ve bir kez zıplar ---- */
      const swayTo = poking ? 0 : Math.sin(t * 0.22) * 0.36 * rm;
      sway = damp(sway, swayTo, poking ? 5 : 1.2, dt);
      world.rotation.y = sway;
      const hop = lively ? Math.sin(Math.PI * smooth(0.3, 0.52, p)) : 0;
      bob.position.y = Math.sin(t * 0.8 + 2.1) * 0.025 * rm + hop * 0.07;
      const sq = lively ? Math.sin(Math.PI * smooth(0.0, 0.1, p)) * 0.05 - hop * 0.03 : 0;
      world.scale.set(1 + sq * 0.6, 1 - sq, 1 + sq * 0.6);
      shadow.scale.copy(world.scale);
      hullMat.emissiveIntensity = 0.1 + night * 0.16 + glowK * 0.05;
      atlasMat.emissiveIntensity = 0.12 + night * 0.4;

      /* ---- asansör ---- */
      const TOP = FLOORS[FLOORS.length - 1] * D2R;
      let doorTo = 0;
      if (poking) {
        // ekspres: en üst kata fırlar, "ding", kapılar açılır
        const RIDE = 0.3;
        ang = lively ? rideFrom + (TOP - rideFrom) * ease.inOut(clamp01(p / RIDE)) : TOP;
        if (p >= RIDE || !lively) {
          doorTo = p < 0.9 ? 1 : 0;
          if (!dinged) {
            dinged = true;
            if (lively) burst();
            unlocked = Math.min(NB, unlocked + 1);
            if (!lively) paintBadges();
          }
        }
        from = to = FLOORS.length - 1;
        legT = MOVE; // gösteriden sonra üst katta bir süre bekler
      } else {
        legT += dt * (reduce ? 0.4 : 1 + hover * 0.6);
        if (from !== to && legT < MOVE) {
          const a0 = FLOORS[from] * D2R,
            a1 = FLOORS[to] * D2R;
          ang = a0 + (a1 - a0) * ease.inOut(legT / MOVE);
        } else {
          ang = FLOORS[to] * D2R;
          const w = legT - MOVE;
          doorTo = w > 0.25 && w < WAIT - 0.45 ? 1 : 0;
          if (w >= WAIT) {
            from = to;
            to = nextFloor(from);
            legT = 0;
          }
        }
      }
      setCabin(ang);
      door = damp(door, doorTo, 9, dt);
      for (const d of doors) d.position.x = (d.userData.k as number) * (0.043 + door * 0.07);
      doors[0].scale.x = doors[1].scale.x = 1 - door * 0.55;
      glowMat.color.set(LIME).multiplyScalar(0.55 + door * 0.45 + night * 0.25);
      const fl = lively && dinged ? Math.max(0, 1 - (p - 0.3) / 0.22) : 0;
      const fm = flash.material as THREE.SpriteMaterial;
      fm.opacity = fl * 0.85;
      flash.visible = fl > 0.01;
      flash.scale.setScalar(0.3 + (1 - fl) * 1.5);

      /* ---- çanak: dalgalar ve durum kodları ---- */
      sig += dt * (0.5 + hover * 0.5 + (poking ? 1.4 : 0)) * (reduce ? 0.3 : 1);
      const wc = sig % 1;
      waves.forEach((m, i) => {
        const q = clamp01(wc * 2.2 - i * 0.28);
        m.opacity = q > 0 && q < 1 ? Math.sin(q * Math.PI) * 0.9 : 0;
        m.color.set(night > 0.5 ? LIME : INK);
      });
      const cyc = (sig / 2.4) % 2; // 0..1 "200 OK", 1..2 "404"
      for (const [c, k] of [
        [ok, cyc],
        [nf, cyc - 1],
      ] as const) {
        const on = k >= 0 && k < 1 && !reduce;
        c.sprite.visible = on;
        if (!on) {
          c.mat.opacity = 0;
          continue;
        }
        const e = ease.out(k);
        c.sprite.position.set(0.02, 0.5 + e * 0.5, 0.08);
        const sc = 0.2 * (0.6 + 0.4 * smooth(0, 0.25, k));
        c.sprite.scale.set(sc * c.ax, sc, 1);
        c.mat.opacity = smooth(0, 0.15, k) * (1 - smooth(0.7, 1, k));
      }

      /* ---- drone: gezegenin çevresinde süzülür ---- */
      droneA += dt * (0.34 + hover * 0.3 + (lively ? 2.2 * Math.sin(Math.PI * clamp01(p / 0.6)) : 0)) * rm;
      const dr = 1.36;
      drone.position.set(Math.cos(droneA) * dr, 0.5 + Math.sin(droneA * 2 + 1) * 0.12, Math.sin(droneA) * dr);
      drone.rotation.set(Math.sin(t * 2.3) * 0.05 * rm, -droneA - Math.PI / 2, Math.sin(t * 1.7) * 0.07 * rm - 0.08);

      /* ---- rozetler ---- */
      ringA += dt * (0.2 + glowK * 0.25) * rm;
      const rr = 1.26 + glowK * 0.07;
      ring.getWorldQuaternion(qRing).invert().multiply(s.camera.getWorldQuaternion(qCam));
      badges.forEach((b, i) => {
        const a = b.a + ringA;
        b.m.position.set(Math.cos(a) * rr, Math.sin(a * 3 + t * 0.9) * 0.02 * rm, Math.sin(a) * rr);
        let spin = 0,
          sc = 1;
        if (lively && i === popIdx && p > 0.34) {
          const q = clamp01((p - 0.34) / 0.36);
          spin = ease.out(q) * Math.PI * 4;
          sc = 1 + Math.sin(q * Math.PI) * 1.1;
          if (q > 0.35 && b.m.geometry === geoOf.get('locked')) paintBadges();
        }
        b.m.quaternion.copy(qRing);
        if (spin) b.m.rotateY(spin);
        b.m.scale.setScalar(sc);
      });
      if (!poking && popIdx >= 0) {
        popIdx = -1;
        paintBadges();
      }

      /* ---- damga ve konfeti ---- */
      const st = lively && p > 0.32 && p < 0.92;
      stamp.sprite.visible = st;
      if (st) {
        const q = (p - 0.32) / 0.6;
        const k = ease.outBack(clamp01(q / 0.22));
        const sc = 0.52 * k;
        stamp.sprite.scale.set(sc * stamp.ax, sc, 1);
        stamp.sprite.position.set(0, R + 0.95 + q * 0.08, 0.3);
        stamp.mat.rotation = -0.12;
        stamp.mat.opacity = 1 - smooth(0.8, 1, q);
      } else stamp.mat.opacity = 0;
      const cf = lively && dinged && p < 0.98;
      confetti.visible = cf;
      if (cf) {
        for (let i = 0; i < NC; i++) {
          cVel[i * 3 + 1] -= 2.6 * dt;
          cPos[i * 3] += cVel[i * 3] * dt;
          cPos[i * 3 + 1] += cVel[i * 3 + 1] * dt;
          cPos[i * 3 + 2] += cVel[i * 3 + 2] * dt;
        }
        (cGeo.getAttribute('position') as THREE.BufferAttribute).needsUpdate = true;
        cMat.opacity = 1 - smooth(0.75, 0.98, p);
      } else cMat.opacity = 0;
    },
  };
}
