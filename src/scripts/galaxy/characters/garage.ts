import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTexture, clay, damp, ease, glow, OneShot, rbox, smooth, tube, type Character } from './kit';
import { DOT } from '../sky';

/**
 * Garaj (komşu galaksi): komşu sitenin konsepti olan gece atölyesi.
 * Pastel kil değil; onun sitesi gibi koyu, sanayi havasında: perçinli çelik levhalı bir gezegen, ön yüzünde
 * ikaz şeritli bir yaka ve gezegenin içine oyulmuş bir atölye. Çıtaları gerçekten tambura sarılan sarmal kapı,
 * kafesli amber lambalar, içeride tezgâh (terminal akan tüplü monitör, taş motoru), delikli pano ve aletler,
 * ölçüm ekranı, LED'leri yanıp sönen sunucu kabini, tekerlekli alet arabası. Dışarıda çatı tabelası, çanak anten,
 * dönen havalandırma, egzoz borusu, zincirinde dişli sallanan vinç, yörüngede anahtar-tornavida-somun.
 * Boşta: lambalar vızıldar, ara sıra titrer; LED'ler kırpışır, terminal akar, kapının altından ışık sızar.
 * Üzerine gelince: kapı yarıya sarılır, içerisi ısınır.
 * Tıklayınca: ışıklar söner, kapı tamamen açılır, lambalar sırayla "çat" diye yanar, taş motoru kıvılcım saçar,
 * alet arabası kapının önüne yuvarlanır, vinç sallanır, sonra her şey yerine döner.
 * Gece: lambalar, tabela ve lombozlar daha parlak yanar.
 */

const AMBER = '#FFB547';
const HOT = '#FFD48A';

/** Zaten indekssiz olan geometride three.js uyarı verir: yalnızca gerekirse çevir. */
const flat = (g: THREE.BufferGeometry) => (g.index ? g.toNonIndexed() : g);
const join = (gs: THREE.BufferGeometry[]) => mergeGeometries(gs.map(flat), false)!;

type Part = { g: THREE.BufferGeometry; m: THREE.Matrix4 };

/** Aynı malzemeli statik parçaları tek çizim çağrısında birleştirir; frame ile yerel koordinatlarda yerleştirir. */
class Baker {
  bins = new Map<THREE.Material, Part[]>();
  frame = new THREE.Matrix4();
  private tmp = new THREE.Object3D();
  put(
    mat: THREE.Material,
    g: THREE.BufferGeometry,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
    s: number | [number, number, number] = 1,
  ) {
    const o = this.tmp;
    o.position.set(x, y, z);
    o.rotation.set(rx, ry, rz);
    if (typeof s === 'number') o.scale.setScalar(s);
    else o.scale.set(s[0], s[1], s[2]);
    o.updateMatrix();
    this.putM(mat, g, this.frame.clone().multiply(o.matrix));
  }
  putM(mat: THREE.Material, g: THREE.BufferGeometry, m: THREE.Matrix4) {
    let arr = this.bins.get(mat);
    if (!arr) this.bins.set(mat, (arr = []));
    arr.push({ g, m });
  }
  build(parent: THREE.Object3D) {
    for (const [mat, parts] of this.bins) {
      const gs = parts.map(({ g, m }) => {
        const x = g.index ? g.toNonIndexed() : g.clone();
        x.applyMatrix4(m);
        for (const k of Object.keys(x.attributes))
          if (k !== 'position' && k !== 'normal' && k !== 'uv') x.deleteAttribute(k);
        if (!x.attributes.uv)
          x.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(x.attributes.position.count * 2), 2));
        return x;
      });
      const merged = mergeGeometries(gs, false);
      if (merged) parent.add(new THREE.Mesh(merged, mat));
    }
    this.bins.clear();
  }
}

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).normalize();

/** Yüzey çerçevesi: z = dışa doğru normal, y = "yukarı" ipucuna yakın. */
function frame(dir: THREE.Vector3, r: number, up = new THREE.Vector3(0, 1, 0)) {
  const z = dir.clone().normalize();
  let x = new THREE.Vector3().crossVectors(up, z);
  if (x.lengthSq() < 1e-4) x = new THREE.Vector3(1, 0, 0);
  x.normalize();
  const y = new THREE.Vector3().crossVectors(z, x);
  const m = new THREE.Matrix4().makeBasis(x, y, z);
  m.setPosition(z.clone().multiplyScalar(r));
  return m;
}

/** Yerel alt çerçeve: konum + (x, y) dönüşü. */
function subM(x: number, y: number, z: number, rx = 0, ry = 0) {
  return new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, 0)).setPosition(x, y, z);
}

/** Tekrarlanabilir rastgele (dokular her açılışta aynı çıksın). */
function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ------------------------------------------------------------------ dokular */

/** Sarı-siyah ikaz şeridi çizer. */
function hazard(x: CanvasRenderingContext2D, x0: number, y0: number, w: number, h: number, step: number) {
  x.save();
  x.beginPath();
  x.rect(x0, y0, w, h);
  x.clip();
  x.fillStyle = '#F2B233';
  x.fillRect(x0, y0, w, h);
  x.fillStyle = '#1B1C1F';
  for (let i = -h; i < w + h; i += step) {
    x.beginPath();
    x.moveTo(x0 + i, y0);
    x.lineTo(x0 + i + step / 2, y0);
    x.lineTo(x0 + i + step / 2 + h, y0 + h);
    x.lineTo(x0 + i + h, y0 + h);
    x.fill();
  }
  x.restore();
}

/**
 * Gövde: tuğla gibi kaydırılmış çelik levhalar, perçinler, yağ sızıntıları; ön yakada ikaz şeridi.
 * Kürenin kutbu ön yüze baktığı için dokunun üstü (v=1) atölyenin çevresindeki yakadır.
 * Aynı yerleşimden hem renk hem kabartma dokusu çıkar.
 */
const ROWS = [74, 150, 226, 302, 378, 446, 512];
const COLS = [14, 14, 12, 10, 8, 6];
function hullTexture(bumpMode: boolean) {
  return canvasTexture(1024, 512, (x, w, h) => {
    const rnd = rng(7);
    x.fillStyle = bumpMode ? '#808080' : '#2A2E35';
    x.fillRect(0, 0, w, h);
    const plate = (px: number, py: number, pw: number, ph: number) => {
      const k = rnd();
      if (bumpMode) {
        const v = 122 + Math.round(k * 12);
        x.fillStyle = `rgb(${v},${v},${v})`;
        x.fillRect(px + 2, py + 2, pw - 4, ph - 4);
        x.fillStyle = '#FFFFFF';
      } else {
        const v = 58 + k * 22;
        // çoğu levha soğuk çelik; arada boyalı (amber) ve astarlı (kiremit) levhalar
        const tint = k > 0.955 ? [150, 108, 40] : k < 0.04 ? [112, 62, 48] : [v, v + 5, v + 13];
        x.fillStyle = `rgb(${tint[0]},${tint[1]},${tint[2]})`;
        x.fillRect(px + 2, py + 2, pw - 4, ph - 4);
        x.fillStyle = 'rgba(255,255,255,0.07)';
        x.fillRect(px + 2, py + 2, pw - 4, 3);
        x.fillStyle = 'rgba(0,0,0,0.16)';
        x.fillRect(px + 2, py + ph - 6, pw - 4, 4);
        x.fillStyle = 'rgba(176,186,202,0.8)';
      }
      // perçinler: köşeler + uzun kenar ortaları
      const pts = [
        [9, 9],
        [pw - 9, 9],
        [9, ph - 9],
        [pw - 9, ph - 9],
        [pw / 2, 9],
        [pw / 2, ph - 9],
      ];
      for (const [dx, dy] of pts) {
        x.beginPath();
        x.arc(px + dx, py + dy, bumpMode ? 3.6 : 2.8, 0, Math.PI * 2);
        x.fill();
      }
    };
    // yaka levhası (kapının çevresi)
    for (let c = 0; c < 20; c++) plate((c * w) / 20, 0, w / 20, 36);
    for (let r = 0; r < COLS.length; r++) {
      const y0 = ROWS[r];
      const ph = ROWS[r + 1] - y0;
      const pw = w / COLS[r];
      const off = r % 2 ? pw / 2 : 0;
      for (let c = -1; c < COLS[r]; c++) {
        const px = c * pw + off;
        plate(px, y0, pw, ph);
        if (px < 0) plate(px + w, y0, pw, ph);
      }
    }
    if (bumpMode) {
      x.fillStyle = '#868686';
      x.fillRect(0, 36, w, 38);
      return;
    }
    hazard(x, 0, 36, w, 38, 46);
    // şeridin aşınması
    x.fillStyle = 'rgba(30,32,36,0.35)';
    for (let i = 0; i < 60; i++) x.fillRect(rnd() * w, 36 + rnd() * 38, 3 + rnd() * 14, 1 + rnd() * 2);
    // yağ ve pas sızıntıları (derzlerden aşağı)
    for (let i = 0; i < 46; i++) {
      const sx = rnd() * w;
      const sy = ROWS[Math.floor(rnd() * 5)];
      const len = 18 + rnd() * 52;
      const g = x.createLinearGradient(0, sy, 0, sy + len);
      const rust = rnd() > 0.7;
      g.addColorStop(0, rust ? 'rgba(168,92,44,0.42)' : 'rgba(14,16,20,0.42)');
      g.addColorStop(1, 'rgba(14,16,20,0)');
      x.fillStyle = g;
      x.fillRect(sx, sy, 3 + rnd() * 7, len);
    }
    // ince çizikler
    x.strokeStyle = 'rgba(255,255,255,0.07)';
    x.lineWidth = 1;
    for (let i = 0; i < 160; i++) {
      const sx = rnd() * w;
      const sy = 74 + rnd() * (h - 74);
      x.beginPath();
      x.moveTo(sx, sy);
      x.lineTo(sx + 6 + rnd() * 20, sy + (rnd() - 0.5) * 5);
      x.stroke();
    }
  });
}

/** Atölye zemini: beton, sarı park çizgileri, yağ lekesi, lastik izi. Dokunun üstü arka duvar tarafıdır. */
function floorTexture() {
  return canvasTexture(256, 144, (x, w, h) => {
    const rnd = rng(3);
    x.fillStyle = '#5B616B';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) {
      const v = 70 + rnd() * 50;
      x.fillStyle = `rgba(${v},${v + 4},${v + 10},0.35)`;
      x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
    }
    // döşeme derzleri
    x.strokeStyle = 'rgba(20,22,26,0.35)';
    x.lineWidth = 1.5;
    for (let i = 1; i < 4; i++) {
      x.beginPath();
      x.moveTo((i * w) / 4, 0);
      x.lineTo((i * w) / 4, h);
      x.stroke();
    }
    x.beginPath();
    x.moveTo(0, h / 2);
    x.lineTo(w, h / 2);
    x.stroke();
    // lastik izleri
    x.strokeStyle = 'rgba(18,19,22,0.28)';
    x.lineWidth = 7;
    for (const tx of [118, 168]) {
      x.beginPath();
      x.moveTo(tx, h);
      x.bezierCurveTo(tx, h * 0.6, tx + 6, h * 0.4, tx + 3, 18);
      x.stroke();
    }
    // yağ lekesi
    const g = x.createRadialGradient(92, 96, 2, 92, 96, 24);
    g.addColorStop(0, 'rgba(12,13,16,0.75)');
    g.addColorStop(1, 'rgba(12,13,16,0)');
    x.fillStyle = g;
    x.fillRect(60, 66, 64, 60);
    // sarı park çerçevesi
    x.strokeStyle = '#E9A92E';
    x.lineWidth = 5;
    x.setLineDash([16, 7]);
    x.strokeRect(100, 34, 126, h + 20);
    x.setLineDash([]);
    hazard(x, 0, h - 9, w, 9, 18);
  });
}

/** Arka duvar: sac paneller, solda delikli pano, sağda mavi proje paftası ve yapışkan notlar. */
function wallTexture() {
  return canvasTexture(512, 384, (x, w, h) => {
    const rnd = rng(11);
    x.fillStyle = '#353B44';
    x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(15,17,20,0.5)';
    x.lineWidth = 2;
    for (let i = 1; i < 6; i++) {
      x.beginPath();
      x.moveTo(0, (i * h) / 6);
      x.lineTo(w, (i * h) / 6);
      x.stroke();
    }
    for (let i = 0; i < 9; i++) {
      x.fillStyle = 'rgba(12,13,16,0.25)';
      x.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 5, 20 + rnd() * 60);
    }
    // delikli pano
    x.fillStyle = '#8C6A46';
    x.beginPath();
    x.roundRect(14, 10, 262, 172, 8);
    x.fill();
    x.strokeStyle = '#5E452C';
    x.lineWidth = 5;
    x.stroke();
    x.fillStyle = 'rgba(48,33,20,0.75)';
    for (let py = 24; py < 176; py += 12)
      for (let px = 28; px < 268; px += 12) {
        x.beginPath();
        x.arc(px, py, 1.7, 0, Math.PI * 2);
        x.fill();
      }
    // proje paftası
    x.fillStyle = '#2E5E86';
    x.fillRect(432, 22, 66, 84);
    x.strokeStyle = 'rgba(220,235,250,0.75)';
    x.lineWidth = 1.5;
    x.strokeRect(438, 28, 54, 72);
    x.beginPath();
    x.arc(465, 58, 16, 0, Math.PI * 2);
    x.moveTo(444, 86);
    x.lineTo(486, 86);
    x.moveTo(465, 36);
    x.lineTo(465, 80);
    x.stroke();
    // yapışkan notlar
    const notes = ['#FFC857', '#F28A5B', '#FFE39A'];
    notes.forEach((c, i) => {
      x.fillStyle = c;
      x.fillRect(290 + i * 20, 150 + (i % 2) * 9, 16, 16);
    });
  });
}

/** Çatı tabelası: koyu sac üstünde amber neon harfler. Harfler eşit hücrelerde durur (biri ayrıca titreyebilsin diye). */
const SIGN_CELL = 70;
const SIGN_X0 = (512 - 6 * SIGN_CELL) / 2;
function signTexture() {
  return canvasTexture(512, 128, (x, w, h) => {
    x.fillStyle = '#15171B';
    x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(255,181,71,0.5)';
    x.lineWidth = 3;
    x.beginPath();
    x.roundRect(10, 10, w - 20, h - 20, 14);
    x.stroke();
    x.font = '900 82px "Arial Black", "Helvetica Neue", system-ui, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    'GARAGE'.split('').forEach((ch, i) => {
      const cx = SIGN_X0 + SIGN_CELL * (i + 0.5);
      x.shadowColor = '#FF9A1F';
      x.shadowBlur = 22;
      x.fillStyle = '#FFB547';
      x.fillText(ch, cx, h / 2 + 5);
      x.shadowBlur = 0;
      x.fillStyle = '#FFE9BE';
      x.font = '900 82px "Arial Black", "Helvetica Neue", system-ui, sans-serif';
      x.save();
      x.globalAlpha = 0.55;
      x.fillText(ch, cx, h / 2 + 5);
      x.restore();
    });
  });
}

/** Küçük etiket (kapı plakası, varil yazısı). */
function label(text: string, bg: string, fg: string, w = 160, h = 56, stripes = false) {
  return canvasTexture(w, h, (x) => {
    x.fillStyle = bg;
    x.fillRect(0, 0, w, h);
    if (stripes) {
      hazard(x, 0, 0, w, 9, 18);
      hazard(x, 0, h - 9, w, 9, 18);
    }
    x.fillStyle = fg;
    x.font = `900 ${Math.round(h * 0.5)}px ui-monospace, Menlo, Consolas, monospace`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(text, w / 2, h / 2 + 2);
  });
}

/** Yukarıdan aşağı sönen ışık (lamba konileri için). */
function fadeTexture() {
  return canvasTexture(8, 64, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
  });
}

/** Kapıdan sahanlığa dökülen ışık: kapı tarafı parlak, kenarlara doğru söner. */
function spillTexture() {
  return canvasTexture(128, 64, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(w * 0.1, 0);
    x.lineTo(w * 0.9, 0);
    x.lineTo(w, h);
    x.lineTo(0, h);
    x.fill();
    // yanlara doğru yumuşat
    x.globalCompositeOperation = 'destination-in';
    const s = x.createLinearGradient(0, 0, w, 0);
    s.addColorStop(0, 'rgba(0,0,0,0)');
    s.addColorStop(0.18, 'rgba(0,0,0,1)');
    s.addColorStop(0.82, 'rgba(0,0,0,1)');
    s.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = s;
    x.fillRect(0, 0, w, h);
  });
}

/* ------------------------------------------------------------------ ekranlar */

const LINES = [
  '$ dotnet run',
  'info: listening :5000',
  'GET /health 200 3ms',
  '$ redis-cli PING',
  'PONG',
  '$ sqlcmd -Q "SELECT 1"',
  '(1 row affected)',
  'p99 42ms  ok',
  '$ git log --oneline',
  'a1f3 fix: retry',
  '$ dotnet test',
  'Passed! 128/128',
  'POST /orders 201',
  'cache hit 97%',
];
const SW = 144;
const SH = 108;
/** Tek dokuda iki ekran: solda terminal (tüplü monitör), sağda ölçüm panosu. */
function drawScreens(x: CanvasRenderingContext2D, step: number, hist: number[], hot: boolean) {
  // --- terminal ---
  x.fillStyle = '#150F06';
  x.fillRect(0, 0, SW, SH);
  x.fillStyle = hot ? '#FFD48A' : '#F0A53A';
  x.font = 'bold 12px ui-monospace, Menlo, Consolas, monospace';
  x.textBaseline = 'top';
  x.textAlign = 'left';
  x.fillText('~/garage', 8, 6);
  x.fillStyle = 'rgba(255,181,71,0.35)';
  x.fillRect(8, 21, SW - 16, 2);
  x.font = 'bold 11px ui-monospace, Menlo, Consolas, monospace';
  for (let i = 0; i < 6; i++) {
    const line = LINES[(step + i) % LINES.length];
    const cmd = line.startsWith('$');
    x.fillStyle = i === 5 ? '#FFE2A8' : cmd ? '#FFB547' : 'rgba(255,181,71,0.62)';
    x.fillText(line, 8, 27 + i * 13);
    if (i === 5 && step % 2 === 0) x.fillRect(10 + x.measureText(line).width, 27 + i * 13, 7, 10);
  }
  // --- ölçüm panosu ---
  const ox = SW;
  x.fillStyle = '#0F1216';
  x.fillRect(ox, 0, SW, SH);
  x.fillStyle = '#FFB547';
  x.fillText('req/s', ox + 8, 6);
  x.fillStyle = '#7CF5A0';
  x.textAlign = 'right';
  x.fillText(`${Math.round(180 + hist[hist.length - 1] * 240)}`, ox + SW - 8, 6);
  x.textAlign = 'left';
  // çizgi grafik
  const gx = ox + 8;
  const gy = 24;
  const gw = SW - 16;
  const gh = 42;
  x.strokeStyle = 'rgba(255,255,255,0.08)';
  x.lineWidth = 1;
  for (let i = 0; i <= 3; i++) {
    x.beginPath();
    x.moveTo(gx, gy + (i * gh) / 3);
    x.lineTo(gx + gw, gy + (i * gh) / 3);
    x.stroke();
  }
  x.beginPath();
  hist.forEach((v, i) => {
    const px = gx + (i / (hist.length - 1)) * gw;
    const py = gy + gh - v * gh;
    if (i) x.lineTo(px, py);
    else x.moveTo(px, py);
  });
  x.strokeStyle = '#FFB547';
  x.lineWidth = 2.5;
  x.stroke();
  x.lineTo(gx + gw, gy + gh);
  x.lineTo(gx, gy + gh);
  x.fillStyle = 'rgba(255,181,71,0.22)';
  x.fill();
  // çubuklar
  const cols = ['#7CF5A0', '#7CF5A0', '#FFC857', '#7CF5A0', '#6FE3FF', '#7CF5A0', '#FF8A7A', '#7CF5A0'];
  for (let i = 0; i < 8; i++) {
    const v = 0.3 + 0.7 * Math.abs(Math.sin(step * 0.7 + i * 1.9));
    x.fillStyle = cols[i];
    x.fillRect(ox + 8 + i * 16.5, SH - 8 - v * 26, 11, v * 26);
  }
  // tarama çizgileri
  x.fillStyle = 'rgba(0,0,0,0.16)';
  for (let y = 0; y < SH; y += 3) x.fillRect(0, y, SW * 2, 1);
}

/* ------------------------------------------------------------------ parçalar */

const extrude = (s: THREE.Shape, depth: number, bevel = 0.006, curve = 10) =>
  new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: curve,
  }).translate(0, 0, -depth / 2);

/** Kombine anahtar: bir ucu açık ağız, öbür ucu yıldız. Boyu ~0.64, y ekseninde. */
function wrenchGeo() {
  const d = 0.024;
  const a = 0.43;
  const jaw = new THREE.Shape();
  jaw.absarc(0, 0, 0.082, a, Math.PI * 2 - a, false);
  jaw.lineTo(-0.014, -0.034);
  jaw.lineTo(-0.014, 0.034);
  jaw.closePath();
  const ring = new THREE.Shape();
  ring.absarc(0, 0, 0.066, 0, Math.PI * 2, false);
  const hex = new THREE.Path();
  for (let i = 0; i < 6; i++) {
    const t = -(i / 6) * Math.PI * 2;
    if (i) hex.lineTo(Math.cos(t) * 0.036, Math.sin(t) * 0.036);
    else hex.moveTo(Math.cos(t) * 0.036, Math.sin(t) * 0.036);
  }
  hex.closePath();
  ring.holes.push(hex);
  return join([
    rbox(0.052, 0.4, d, 0.011, 2),
    extrude(jaw, d)
      .rotateZ(Math.PI / 2 - 0.26)
      .translate(0, 0.25, 0),
    extrude(ring, d).translate(0, -0.245, 0),
  ]);
}

/** Altıgen somun. */
function nutGeo() {
  const s = new THREE.Shape();
  for (let i = 0; i < 6; i++) {
    const t = (i / 6) * Math.PI * 2;
    if (i) s.lineTo(Math.cos(t) * 0.085, Math.sin(t) * 0.085);
    else s.moveTo(Math.cos(t) * 0.085, Math.sin(t) * 0.085);
  }
  s.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, 0.042, 0, Math.PI * 2, true);
  s.holes.push(hole);
  return extrude(s, 0.05, 0.01, 14);
}

/** Dişli (vincin ucundaki yük). */
function gearGeo(N: number, m: number, depth: number, holes: number) {
  const r = (m * N) / 2;
  const ra = r + m * 0.95;
  const rf = r - m * 1.15;
  const p = (Math.PI * 2) / N;
  const s = new THREE.Shape();
  for (let k = 0; k < N; k++) {
    const a = k * p;
    const pts: [number, number][] = [
      [rf, a - p * 0.32],
      [ra, a - p * 0.17],
      [ra, a + p * 0.17],
      [rf, a + p * 0.32],
    ];
    pts.forEach(([rr, aa], i) => {
      if (k === 0 && i === 0) s.moveTo(Math.cos(aa) * rr, Math.sin(aa) * rr);
      else s.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr);
    });
  }
  s.closePath();
  const hole = new THREE.Path();
  hole.absarc(0, 0, r * 0.2, 0, Math.PI * 2, true);
  s.holes.push(hole);
  for (let i = 0; i < holes; i++) {
    const a = (i / holes) * Math.PI * 2 + Math.PI / holes;
    const h = new THREE.Path();
    h.absarc(Math.cos(a) * r * 0.56, Math.sin(a) * r * 0.56, r * 0.19, 0, Math.PI * 2, true);
    s.holes.push(h);
  }
  return extrude(s, depth, 0.01, 6);
}

export default function create(): Character {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);

  /* ---------- malzemeler: koyu çelik + amber ---------- */
  const mFacade = clay('#2C3139');
  const mDark = clay('#1D2025');
  const mGun = clay('#3B414B');
  const mPlate = clay('#4C535E');
  const mSteel = clay('#7E8693', { rough: 0.55 });
  const mSteelLt = clay('#B7BEC9', { rough: 0.5 });
  const mAmber = clay('#F2B233');
  const mRed = clay('#C8452F');
  const mRedDk = clay('#9C3222');
  const mCopper = clay('#B5673A');
  const mWood = clay('#8E6240');
  const mRubber = clay('#15171A');
  const mCream = clay('#CFC7B4');
  const mOrange = clay('#F27B35');
  const mTeal = clay('#2F7F86');
  const mWhite = clay('#ECE8DF');
  const mWall = clay('#353B44');
  const mStone = clay('#A9A39A');
  const mShade = clay('#22262C', { side: THREE.DoubleSide });
  const mSmoke = clay('#B4BAC4', { emissive: 0.22 });
  const tex = (map: THREE.Texture, rough = 0.8) =>
    new THREE.MeshStandardMaterial({ map, roughness: rough, metalness: 0 });

  /* ---------- ölçüler ---------- */
  const R = 0.95;
  const PR = 0.7; // ön yüzün (atölye cephesi) yarıçapı
  const PZ = 0.64; // cephenin merkezden uzaklığı
  const F = -0.4; // zemin
  const DTOP = 0.3; // kapı boşluğunun üstü
  const DW = 0.84; // kapı genişliği
  const YC = 0.345; // tamburun ekseni
  const ZD = PZ + 0.03; // kapı çıtalarının durduğu düzlem
  const RD0 = 0.045; // tambur yarıçapı
  const NS = 13; // çıta sayısı (0: alt ray)
  const HS = (YC - F) / NS;
  const MAXLIFT = 0.635;
  const ZB = PZ - 0.5; // arka duvar
  const TOP = -0.1675; // tezgâh üstü

  const bake = new Baker();
  const rivetG = new THREE.IcosahedronGeometry(0.016, 0);

  /* ---------- gövde: ön kapağı kesik, levhalı küre ---------- */
  const PDIR = V(0, 0.12, 1);
  const PF = frame(PDIR, 0);
  const panel = new THREE.Group();
  panel.quaternion.setFromRotationMatrix(PF);
  root.add(panel);
  const TH0 = Math.asin(PR / R) - 0.02;
  const bodyGeo = new THREE.SphereGeometry(R, 56, 32, 0, Math.PI * 2, TH0, Math.PI);
  bodyGeo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), PDIR));
  const hullBump = hullTexture(true);
  hullBump.colorSpace = THREE.NoColorSpace;
  const hullMat = new THREE.MeshStandardMaterial({
    map: hullTexture(false),
    bumpMap: hullBump,
    bumpScale: 1.6,
    roughness: 0.6,
    metalness: 0.12,
    emissive: '#20242B',
    emissiveIntensity: 0.35,
  });
  root.add(new THREE.Mesh(bodyGeo, hullMat));

  // ikaz şeridinin kabarık kenarları + arkada perçinli kaynak halkası
  bake.frame.copy(PF);
  const SPAN = Math.PI - TH0;
  for (const cy of [36, 74]) {
    const th = TH0 + (cy / 512) * SPAN;
    bake.put(mSteel, new THREE.TorusGeometry(R * Math.sin(th) + 0.004, 0.014, 6, 72), 0, 0, R * Math.cos(th));
  }
  {
    const th = TH0 + (302 / 512) * SPAN;
    const rr = R * Math.sin(th);
    bake.put(mGun, new THREE.TorusGeometry(rr + 0.004, 0.017, 6, 64), 0, 0, R * Math.cos(th));
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2;
      bake.put(mSteelLt, rivetG, Math.cos(a) * (rr + 0.02), Math.sin(a) * (rr + 0.02), R * Math.cos(th), 0, 0, 0, 0.9);
    }
  }

  /* ---------- cephe: kapı boşluklu disk, çerçeve, perçinler ---------- */
  const fs = new THREE.Shape();
  fs.absarc(0, 0, PR - 0.015, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.moveTo(-DW / 2, F - 0.012);
  hole.lineTo(-DW / 2, DTOP);
  hole.lineTo(DW / 2, DTOP);
  hole.lineTo(DW / 2, F - 0.012);
  hole.closePath();
  fs.holes.push(hole);
  bake.put(mFacade, extrude(fs, 0.05, 0.008, 48), 0, 0, PZ - 0.025);
  bake.put(mGun, new THREE.CylinderGeometry(PR, PR, 0.09, 56, 1, true), 0, 0, PZ - 0.04, Math.PI / 2);
  bake.put(mSteel, new THREE.TorusGeometry(PR - 0.005, 0.042, 10, 64), 0, 0, PZ - 0.004);
  for (let i = 0; i < 26; i++) {
    const a = ((i + 0.5) / 26) * Math.PI * 2;
    bake.put(mSteelLt, rivetG, Math.cos(a) * (PR - 0.012), Math.sin(a) * (PR - 0.012), PZ + 0.036);
  }

  /* ---------- oda: zemin, duvarlar ---------- */
  const mFloor = tex(floorTexture(), 0.85);
  const mBack = tex(wallTexture(), 0.85);
  bake.put(mFloor, new THREE.PlaneGeometry(0.9, 0.5), 0, F, PZ - 0.25, -Math.PI / 2);
  bake.put(mBack, new THREE.PlaneGeometry(0.9, 0.72), 0, F + 0.36, ZB);
  bake.put(mWall, new THREE.PlaneGeometry(0.5, 0.72), -0.45, F + 0.36, PZ - 0.25, 0, Math.PI / 2);
  bake.put(mWall, new THREE.PlaneGeometry(0.5, 0.72), 0.45, F + 0.36, PZ - 0.25, 0, -Math.PI / 2);
  bake.put(mDark, new THREE.PlaneGeometry(0.9, 0.5), 0, F + 0.72, PZ - 0.25, Math.PI / 2);
  // duvar dibinde süpürgelik gibi amber şerit
  bake.put(mAmber, new THREE.BoxGeometry(0.9, 0.012, 0.006), 0, F + 0.05, ZB + 0.004);

  /* ---------- tezgâh ---------- */
  const BX = -0.23;
  const BZ = PZ - 0.4;
  bake.put(mWood, rbox(0.4, 0.035, 0.2, 0.012, 2), BX, TOP - 0.0175, BZ);
  bake.put(mSteel, rbox(0.4, 0.012, 0.012, 0.004, 1), BX, TOP - 0.03, BZ + 0.1); // ön kenar sacı
  for (const dx of [-0.18, 0.18])
    for (const dz of [-0.08, 0.08]) bake.put(mDark, rbox(0.024, 0.2, 0.024, 0.006, 1), BX + dx, F + 0.1, BZ + dz);
  bake.put(mGun, rbox(0.37, 0.014, 0.16, 0.005, 1), BX, F + 0.085, BZ);
  bake.put(mAmber, rbox(0.12, 0.075, 0.1, 0.012, 2), BX - 0.1, F + 0.13, BZ + 0.01); // kasa
  bake.put(mDark, rbox(0.06, 0.012, 0.004, 0.002, 1), BX - 0.1, F + 0.14, BZ + 0.062);
  bake.put(mRed, new THREE.CylinderGeometry(0.03, 0.03, 0.07, 14), BX + 0.05, F + 0.127, BZ + 0.02); // boya kutuları
  bake.put(mSteelLt, new THREE.CylinderGeometry(0.031, 0.031, 0.008, 14), BX + 0.05, F + 0.165, BZ + 0.02);
  bake.put(mTeal, new THREE.CylinderGeometry(0.026, 0.026, 0.055, 14), BX + 0.12, F + 0.12, BZ + 0.04);
  bake.put(mSteelLt, new THREE.CylinderGeometry(0.027, 0.027, 0.008, 14), BX + 0.12, F + 0.15, BZ + 0.04);

  // tüplü monitör (terminal) + klavye + kupa
  const CRT = subM(-0.31, TOP + 0.012, PZ - 0.425, 0, 0.24);
  bake.frame.copy(PF).multiply(CRT);
  bake.put(mCream, rbox(0.19, 0.16, 0.12, 0.035, 3), 0, 0.08, 0);
  bake.put(mCream, rbox(0.13, 0.12, 0.05, 0.02, 2), 0, 0.08, -0.07); // tüpün arkası
  bake.put(mDark, rbox(0.16, 0.128, 0.012, 0.02, 2), 0, 0.086, 0.057);
  bake.put(mCream, rbox(0.11, 0.014, 0.09, 0.006, 1), 0, -0.005, 0.0);
  bake.put(mDark, new THREE.BoxGeometry(0.05, 0.004, 0.004), -0.04, 0.012, 0.061); // havalandırma çizgisi
  bake.frame.copy(PF);
  bake.put(mDark, rbox(0.14, 0.012, 0.045, 0.005, 1), -0.28, TOP + 0.006, BZ + 0.07, 0, 0.18);
  bake.put(mCream, rbox(0.125, 0.006, 0.032, 0.003, 1), -0.28, TOP + 0.013, BZ + 0.07, 0, 0.18);
  bake.put(mAmber, new THREE.CylinderGeometry(0.017, 0.015, 0.042, 12), -0.165, TOP + 0.021, BZ + 0.06);
  bake.put(mAmber, new THREE.TorusGeometry(0.012, 0.004, 5, 10), -0.146, TOP + 0.021, BZ + 0.06);
  bake.put(mDark, new THREE.CylinderGeometry(0.0135, 0.0135, 0.002, 12), -0.165, TOP + 0.0425, BZ + 0.06);

  // taş motoru: gövdesi sabit, taşları döner
  const GX = -0.085;
  const GZ = PZ - 0.39;
  const GYc = TOP + 0.06;
  bake.put(mDark, rbox(0.085, 0.016, 0.07, 0.006, 1), GX, TOP + 0.008, GZ);
  bake.put(mRed, rbox(0.036, 0.04, 0.045, 0.01, 2), GX, TOP + 0.03, GZ);
  bake.put(mRed, new THREE.CylinderGeometry(0.03, 0.03, 0.062, 14), GX, GYc, GZ, 0, 0, Math.PI / 2);
  for (const sx of [-1, 1]) {
    // taş siperi: üst yarım kapak
    bake.put(
      mDark,
      new THREE.CylinderGeometry(0.044, 0.044, 0.02, 14, 1, false, -Math.PI / 2, Math.PI * 1.1),
      GX + sx * 0.044,
      GYc,
      GZ,
      0,
      0,
      Math.PI / 2,
    );
  }
  const wheels = new THREE.Mesh(
    join([
      new THREE.CylinderGeometry(0.037, 0.037, 0.014, 16).rotateZ(Math.PI / 2).translate(-0.044, 0, 0),
      new THREE.CylinderGeometry(0.037, 0.037, 0.014, 16).rotateZ(Math.PI / 2).translate(0.044, 0, 0),
      new THREE.BoxGeometry(0.11, 0.02, 0.02),
    ]),
    mStone,
  );
  wheels.position.set(GX, GYc, GZ);
  panel.add(wheels);
  const SPARK0 = new THREE.Vector3(GX + 0.044, GYc - 0.01, GZ + 0.038);

  /* ---------- delikli panodaki aletler ---------- */
  const WG = wrenchGeo();
  const WZ = ZB + 0.012;
  bake.put(mSteelLt, WG, -0.385, 0.11, WZ, 0, 0, 0, 0.42);
  bake.put(mSteelLt, WG, -0.33, 0.13, WZ, 0, 0, Math.PI, 0.3);
  // çekiç
  bake.put(mWood, rbox(0.022, 0.2, 0.016, 0.006, 1), -0.255, 0.1, WZ);
  bake.put(mSteel, rbox(0.085, 0.04, 0.03, 0.01, 2), -0.255, 0.195, WZ + 0.004);
  // testere
  const saw = new THREE.Shape();
  saw.moveTo(0, 0);
  saw.lineTo(0.2, 0.012);
  saw.lineTo(0.2, 0.04);
  saw.lineTo(0, 0.07);
  saw.closePath();
  bake.put(mSteelLt, extrude(saw, 0.006, 0.002, 2), -0.17, 0.125, WZ, 0, 0, -0.12);
  bake.put(mRed, rbox(0.06, 0.085, 0.016, 0.015, 2), -0.185, 0.16, WZ + 0.002, 0, 0, -0.12);
  // tornavidalar
  for (const [sx, c] of [
    [0.055, mAmber],
    [0.085, mRed],
  ] as [number, THREE.Material][]) {
    bake.put(c, new THREE.CylinderGeometry(0.012, 0.01, 0.065, 8), sx - 0.06, 0.18, WZ + 0.004);
    bake.put(mSteelLt, new THREE.CylinderGeometry(0.004, 0.004, 0.09, 6), sx - 0.06, 0.105, WZ + 0.004);
  }

  /* ---------- ölçüm panosu (duvarda) ---------- */
  bake.put(mDark, rbox(0.25, 0.175, 0.022, 0.016, 2), 0.155, 0.035, ZB + 0.012);
  bake.put(mSteel, rbox(0.03, 0.03, 0.02, 0.006, 1), 0.155, -0.065, ZB + 0.01);

  /* ---------- sunucu kabini ---------- */
  const RACK = subM(0.34, F, PZ - 0.37, 0, -0.38);
  bake.frame.copy(PF).multiply(RACK);
  bake.put(mDark, rbox(0.15, 0.46, 0.18, 0.02, 2), 0, 0.23, 0);
  bake.put(mAmber, rbox(0.152, 0.014, 0.182, 0.006, 1), 0, 0.455, 0);
  for (let k = 0; k < 6; k++) {
    const y = 0.055 + k * 0.066;
    bake.put(mGun, rbox(0.128, 0.054, 0.012, 0.008, 1), 0, y, 0.088);
    bake.put(mDark, new THREE.BoxGeometry(0.05, 0.005, 0.004), -0.025, y - 0.012, 0.095);
    bake.put(mDark, new THREE.BoxGeometry(0.05, 0.005, 0.004), -0.025, y, 0.095);
    bake.put(mSteel, new THREE.BoxGeometry(0.008, 0.03, 0.006), -0.058, y, 0.095); // kulp
  }
  bake.frame.copy(PF);
  // kabinden panoya giden kablolar
  bake.put(
    mAmber,
    tube(
      [
        new THREE.Vector3(0.33, F + 0.46, PZ - 0.42),
        new THREE.Vector3(0.31, 0.2, ZB + 0.03),
        new THREE.Vector3(0.3, 0.06, ZB + 0.015),
        new THREE.Vector3(0.275, 0.03, ZB + 0.012),
      ],
      0.006,
      18,
      5,
    ),
  );
  bake.put(
    mRed,
    tube(
      [
        new THREE.Vector3(0.36, F + 0.46, PZ - 0.44),
        new THREE.Vector3(0.38, 0.24, ZB + 0.03),
        new THREE.Vector3(0.2, 0.27, ZB + 0.014),
        new THREE.Vector3(0.155, 0.123, ZB + 0.014),
      ],
      0.005,
      18,
      5,
    ),
  );

  /* ---------- sahanlık: kapının önündeki çelik platform ---------- */
  bake.put(mGun, rbox(1.06, 0.05, 0.31, 0.02, 2), 0, F - 0.027, PZ + 0.135);
  bake.put(mPlate, rbox(0.98, 0.012, 0.25, 0.005, 1), 0, F - 0.004, PZ + 0.14);
  const hazTex = canvasTexture(256, 16, (x, w, h) => hazard(x, 0, 0, w, h, 32));
  const mHaz = tex(hazTex, 0.7);
  bake.put(mHaz, new THREE.PlaneGeometry(1.0, 0.036), 0, F - 0.027, PZ + 0.2905);
  for (const sx of [-1, 1]) {
    bake.put(mGun, rbox(0.03, 0.05, 0.26, 0.01, 1), sx * 0.38, F - 0.12, PZ + 0.09, 0.62); // payanda
    // köşe babaları
    bake.put(mAmber, new THREE.CylinderGeometry(0.017, 0.019, 0.085, 12), sx * 0.5, F + 0.04, PZ + 0.26);
    bake.put(mDark, new THREE.SphereGeometry(0.02, 10, 8), sx * 0.5, F + 0.085, PZ + 0.26);
    bake.put(mDark, new THREE.CylinderGeometry(0.0185, 0.0185, 0.014, 12), sx * 0.5, F + 0.045, PZ + 0.26);
  }
  // lastik yığını (sol)
  const tireG = new THREE.TorusGeometry(0.058, 0.034, 8, 20).rotateX(Math.PI / 2);
  const capG = new THREE.CylinderGeometry(0.036, 0.036, 0.03, 14);
  const tires: [number, number, number, number][] = [
    [-0.415, F + 0.032, PZ + 0.13, 0],
    [-0.405, F + 0.098, PZ + 0.125, 0.07],
  ];
  for (const [tx, ty, tz, tilt] of tires) {
    bake.put(mRubber, tireG, tx, ty, tz, tilt, 0, tilt, [1, 0.95, 1]);
    bake.put(mSteelLt, capG, tx, ty, tz, tilt, 0, tilt);
    bake.put(mAmber, new THREE.CylinderGeometry(0.012, 0.012, 0.036, 8), tx, ty, tz, tilt, 0, tilt);
  }
  // varil (sağ) + trafik konisi
  const BRX = 0.455;
  const BRZ = PZ + 0.12;
  bake.put(mTeal, new THREE.CylinderGeometry(0.06, 0.06, 0.19, 18), BRX, F + 0.095, BRZ);
  for (const dy of [0.012, 0.095, 0.178])
    bake.put(mTeal, new THREE.TorusGeometry(0.061, 0.007, 5, 18), BRX, F + dy, BRZ, Math.PI / 2);
  bake.put(mDark, new THREE.CylinderGeometry(0.052, 0.052, 0.006, 18), BRX, F + 0.19, BRZ);
  bake.put(mSteelLt, new THREE.CylinderGeometry(0.01, 0.01, 0.012, 8), BRX + 0.025, F + 0.195, BRZ);
  const sqlLabel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0612, 0.0612, 0.05, 14, 1, true, -0.7, 1.4),
    tex(label('SQL', '#E9E3D3', '#1D2025', 128, 48), 0.8),
  );
  sqlLabel.position.set(BRX, F + 0.125, BRZ);
  panel.add(sqlLabel);
  const CNX = 0.3;
  const CNZ = PZ + 0.225;
  bake.put(mOrange, rbox(0.08, 0.012, 0.08, 0.005, 1), CNX, F + 0.006, CNZ);
  bake.put(mOrange, new THREE.CylinderGeometry(0.008, 0.033, 0.115, 14), CNX, F + 0.068, CNZ);
  bake.put(mWhite, new THREE.CylinderGeometry(0.0172, 0.0247, 0.033, 14), CNX, F + 0.068, CNZ);

  /* ---------- kapı: kılavuz raylar, tambur muhafazası ---------- */
  for (const sx of [-1, 1]) {
    bake.put(mSteel, rbox(0.045, 0.73, 0.055, 0.012, 2), sx * 0.442, (F + YC) / 2, ZD);
    for (let k = 0; k < 4; k++) bake.put(mSteelLt, rivetG, sx * 0.452, F + 0.08 + k * 0.17, ZD + 0.03, 0, 0, 0, 0.8);
  }
  const HZ = ZD - RD0;
  bake.put(mGun, new THREE.CylinderGeometry(0.094, 0.094, 0.9, 22), 0, YC, HZ, 0, 0, Math.PI / 2);
  for (const sx of [-0.3, 0, 0.3])
    bake.put(mSteel, new THREE.CylinderGeometry(0.0975, 0.0975, 0.026, 22), sx, YC, HZ, 0, 0, Math.PI / 2);
  // tamburun uç kapakları: kapı sarıldıkça döner
  const capGeo = join([
    new THREE.CylinderGeometry(0.102, 0.102, 0.034, 20).rotateZ(Math.PI / 2),
    ...[0, 1, 2, 3].map((k) =>
      new THREE.BoxGeometry(0.044, 0.022, 0.022).translate(
        0,
        Math.cos((k * Math.PI) / 2) * 0.066,
        Math.sin((k * Math.PI) / 2) * 0.066,
      ),
    ),
    new THREE.BoxGeometry(0.05, 0.05, 0.05),
  ]);
  const drumCaps = [-1, 1].map((sx) => {
    const m = new THREE.Mesh(capGeo, sx > 0 ? mAmber : mSteel);
    m.position.set(sx * 0.462, YC, HZ);
    panel.add(m);
    return m;
  });

  // kapı plakası + cephedeki küçük şeyler
  bake.put(mDark, rbox(0.25, 0.095, 0.016, 0.014, 2), 0, 0.55, PZ + 0.006);
  const bayPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.225, 0.074),
    tex(label('BAY 01', '#1B1D21', '#FFB547', 192, 64, true), 0.7),
  );
  bayPlate.position.set(0, 0.55, PZ + 0.0155);
  panel.add(bayPlate);
  // yangın tüpü (sol)
  const EX = -0.562;
  bake.put(mSteel, rbox(0.085, 0.022, 0.012, 0.005, 1), EX, 0.0, PZ + 0.008);
  bake.put(mRed, new THREE.CylinderGeometry(0.031, 0.031, 0.125, 14), EX, -0.03, PZ + 0.04);
  bake.put(mRed, new THREE.SphereGeometry(0.031, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), EX, 0.0325, PZ + 0.04);
  bake.put(mDark, new THREE.CylinderGeometry(0.012, 0.012, 0.03, 8), EX, 0.07, PZ + 0.04);
  bake.put(mDark, rbox(0.05, 0.012, 0.014, 0.004, 1), EX + 0.012, 0.088, PZ + 0.04);
  bake.put(
    mRubber,
    tube(
      [
        new THREE.Vector3(EX - 0.012, 0.075, PZ + 0.04),
        new THREE.Vector3(EX - 0.05, 0.05, PZ + 0.045),
        new THREE.Vector3(EX - 0.045, -0.04, PZ + 0.05),
      ],
      0.006,
      12,
      5,
    ),
  );
  bake.put(mWhite, new THREE.CylinderGeometry(0.0315, 0.0315, 0.035, 14, 1, true), EX, -0.03, PZ + 0.04);
  // kapı kumanda kutusu (sağ) + tambura çıkan kablo borusu
  const CBX = 0.562;
  bake.put(mAmber, rbox(0.1, 0.17, 0.05, 0.016, 2), CBX, -0.01, PZ + 0.022);
  bake.put(mDark, rbox(0.074, 0.14, 0.01, 0.01, 1), CBX, -0.01, PZ + 0.046);
  bake.put(mSteelLt, new THREE.CylinderGeometry(0.011, 0.011, 0.016, 8), CBX, -0.062, PZ + 0.054, Math.PI / 2);
  bake.put(
    mSteel,
    tube(
      [
        new THREE.Vector3(CBX, 0.07, PZ + 0.02),
        new THREE.Vector3(CBX + 0.005, 0.2, PZ + 0.02),
        new THREE.Vector3(0.52, 0.3, PZ + 0.02),
        new THREE.Vector3(0.48, YC, PZ + 0.01),
      ],
      0.009,
      16,
      6,
    ),
  );

  /* ---------- kapının üstündeki kaz boynu lambalar ---------- */
  const LAMPX = 0.33;
  const lampTip = (sx: number) => new THREE.Vector3(sx * LAMPX, 0.535, PZ + 0.25);
  for (const sx of [-1, 1]) {
    const x = sx * LAMPX;
    bake.put(mSteel, new THREE.CylinderGeometry(0.034, 0.038, 0.022, 14), x, 0.5, PZ + 0.008, Math.PI / 2);
    bake.put(
      mDark,
      tube(
        [
          new THREE.Vector3(x, 0.5, PZ),
          new THREE.Vector3(x, 0.59, PZ + 0.09),
          new THREE.Vector3(x, 0.63, PZ + 0.19),
          new THREE.Vector3(x, 0.585, PZ + 0.25),
        ],
        0.012,
        20,
        7,
      ),
    );
    const tp = lampTip(sx);
    bake.put(mShade, new THREE.CylinderGeometry(0.024, 0.082, 0.07, 18, 1, true), tp.x, tp.y, tp.z);
    bake.put(mShade, new THREE.SphereGeometry(0.026, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), tp.x, tp.y + 0.034, tp.z);
    bake.put(mAmber, new THREE.TorusGeometry(0.082, 0.006, 5, 20), tp.x, tp.y - 0.035, tp.z, Math.PI / 2);
    // tel kafes
    bake.put(mSteel, new THREE.TorusGeometry(0.042, 0.004, 4, 14, Math.PI), tp.x, tp.y - 0.035, tp.z, 0, 0, Math.PI);
    bake.put(
      mSteel,
      new THREE.TorusGeometry(0.042, 0.004, 4, 14, Math.PI),
      tp.x,
      tp.y - 0.035,
      tp.z,
      0,
      Math.PI / 2,
      Math.PI,
    );
  }

  /* ---------- çatı tabelası ---------- */
  const SIGN = subM(0, 1.01, 0.3, -0.1, 0);
  bake.frame.copy(PF).multiply(SIGN);
  bake.put(mDark, rbox(0.86, 0.25, 0.05, 0.03, 2), 0, 0, 0);
  bake.put(mSteel, rbox(0.9, 0.024, 0.07, 0.01, 1), 0, 0.13, 0);
  bake.put(mSteel, rbox(0.9, 0.024, 0.07, 0.01, 1), 0, -0.13, 0);
  for (const sx of [-1, 1]) {
    bake.put(mSteel, rbox(0.024, 0.28, 0.07, 0.01, 1), sx * 0.44, 0, 0);
    bake.put(mGun, rbox(0.034, 0.2, 0.034, 0.01, 1), sx * 0.27, -0.21, -0.005);
    bake.put(mGun, rbox(0.022, 0.34, 0.022, 0.008, 1), sx * 0.27, -0.1, -0.13, 0.75); // arka payanda
  }
  bake.frame.copy(PF);
  const signMat = new THREE.MeshBasicMaterial({ map: signTexture() });
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.2), signMat);
  signFace.applyMatrix4(SIGN.clone().multiply(subM(0, 0, 0.0265)));
  panel.add(signFace);
  // tek harfi karartan örtü (titreyen neon harf)
  const deadMat = new THREE.MeshBasicMaterial({ color: '#15171B', transparent: true, opacity: 0, depthWrite: false });
  const dead = new THREE.Mesh(new THREE.PlaneGeometry((SIGN_CELL / 512) * 0.8, 0.15), deadMat);
  dead.applyMatrix4(SIGN.clone().multiply(subM(((SIGN_X0 + SIGN_CELL * 3.5) / 512 - 0.5) * 0.8, 0.005, 0.0275)));
  panel.add(dead);
  const signGlowMat = glow(AMBER, 0.2);
  signGlowMat.map = DOT;
  const signGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.62), signGlowMat);
  signGlow.applyMatrix4(SIGN.clone().multiply(subM(0, 0, 0.04)));
  panel.add(signGlow);

  /* ================= gövde üstündekiler (dünya yönleriyle) ================= */

  // arka kapak: çarklı basınç kapağı
  const HD = PDIR.clone().negate();
  const HF = frame(HD, 0);
  bake.frame.copy(HF);
  bake.put(mGun, new THREE.CylinderGeometry(0.24, 0.27, 0.07, 28), 0, 0, R - 0.01, Math.PI / 2);
  bake.put(mPlate, new THREE.CylinderGeometry(0.2, 0.2, 0.03, 28), 0, 0, R + 0.03, Math.PI / 2);
  bake.put(mSteel, new THREE.TorusGeometry(0.21, 0.02, 6, 28), 0, 0, R + 0.035);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    bake.put(mSteelLt, rivetG, Math.cos(a) * 0.245, Math.sin(a) * 0.245, R + 0.02);
  }
  bake.put(mDark, new THREE.CylinderGeometry(0.02, 0.02, 0.09, 8), 0, 0, R + 0.08, Math.PI / 2);
  const wheelGeo = join([
    new THREE.TorusGeometry(0.1, 0.018, 8, 22),
    new THREE.BoxGeometry(0.2, 0.022, 0.02),
    new THREE.BoxGeometry(0.022, 0.2, 0.02),
    new THREE.CylinderGeometry(0.03, 0.03, 0.035, 10).rotateX(Math.PI / 2),
  ]);
  const hatchWheel = new THREE.Mesh(wheelGeo, mAmber);
  hatchWheel.applyMatrix4(HF);
  hatchWheel.position.copy(HD).multiplyScalar(R + 0.125);
  root.add(hatchWheel);

  // çanak anten (sol üst-arka)
  const DD = V(-0.52, 0.8, -0.22);
  const DFm = frame(DD, 0);
  bake.frame.copy(DFm);
  bake.put(mGun, new THREE.CylinderGeometry(0.075, 0.09, 0.05, 16), 0, 0, R, Math.PI / 2);
  bake.put(mSteel, new THREE.CylinderGeometry(0.02, 0.024, 0.16, 10), 0, 0, R + 0.09, Math.PI / 2);
  bake.put(mAmber, new THREE.SphereGeometry(0.034, 12, 8), 0, 0, R + 0.17);
  const dish = new THREE.Group();
  dish.applyMatrix4(DFm);
  dish.position.copy(DD).multiplyScalar(R + 0.17);
  root.add(dish);
  {
    const prof: THREE.Vector2[] = [];
    for (let i = 0; i <= 8; i++) {
      const r = (i / 8) * 0.19;
      prof.push(new THREE.Vector2(r, r * r * 2.0));
    }
    const head = new THREE.Group();
    head.rotation.x = -1.0; // çanak ufka doğru eğik
    head.position.set(0, 0, 0.02);
    const dishMat = clay('#B7BEC9', { rough: 0.5, side: THREE.DoubleSide });
    const bowl = new THREE.Mesh(new THREE.LatheGeometry(prof, 24).rotateX(Math.PI / 2), dishMat);
    bowl.position.z = 0.03;
    head.add(bowl);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.011, 6, 28), mAmber);
    rim.position.z = 0.03 + 0.19 * 0.19 * 2.0;
    head.add(rim);
    const feed = new THREE.Mesh(
      join([
        new THREE.CylinderGeometry(0.006, 0.006, 0.2, 5).rotateX(Math.PI / 2).translate(0, 0, 0.13),
        new THREE.CylinderGeometry(0.005, 0.005, 0.22, 5).rotateX(Math.PI / 2 - 0.62).translate(0, 0.065, 0.13),
        new THREE.CylinderGeometry(0.005, 0.005, 0.22, 5).rotateX(Math.PI / 2 + 0.62).translate(0, -0.065, 0.13),
        new THREE.SphereGeometry(0.024, 10, 8).translate(0, 0, 0.235),
      ]),
      mDark,
    );
    head.add(feed);
    dish.add(head);
  }

  // döner havalandırma (sağ üst-arka)
  const TD = V(0.5, 0.82, -0.2);
  const TFm = frame(TD, 0);
  bake.frame.copy(TFm);
  bake.put(mGun, new THREE.CylinderGeometry(0.085, 0.1, 0.05, 16), 0, 0, R, Math.PI / 2);
  bake.put(mSteel, new THREE.CylinderGeometry(0.05, 0.055, 0.1, 14), 0, 0, R + 0.06, Math.PI / 2);
  const turbGeo = join([
    new THREE.SphereGeometry(0.07, 12, 8).scale(1, 1, 0.8),
    new THREE.CylinderGeometry(0.03, 0.095, 0.02, 14).rotateX(Math.PI / 2).translate(0, 0, 0.07),
    new THREE.CylinderGeometry(0.095, 0.095, 0.012, 14).rotateX(Math.PI / 2).translate(0, 0, -0.06),
    ...Array.from({ length: 12 }, (_, k) =>
      rbox(0.012, 0.03, 0.125, 0.004, 1)
        .rotateZ(0.5)
        .translate(0.088, 0, 0)
        .rotateZ((k / 12) * Math.PI * 2),
    ),
  ]);
  const turbine = new THREE.Mesh(turbGeo, mSteelLt);
  turbine.applyMatrix4(TFm);
  turbine.position.copy(TD).multiplyScalar(R + 0.17);
  root.add(turbine);

  // anten direği + kırmızı ikaz lambası (tabelanın arkasında, tepede)
  const AD = V(0.06, 0.95, -0.3);
  bake.frame.copy(frame(AD, 0));
  bake.put(mGun, new THREE.CylinderGeometry(0.04, 0.05, 0.04, 12), 0, 0, R, Math.PI / 2);
  bake.put(mSteel, new THREE.CylinderGeometry(0.009, 0.013, 0.44, 8), 0, 0, R + 0.22, Math.PI / 2);
  bake.put(mSteel, new THREE.BoxGeometry(0.16, 0.008, 0.008), 0, 0, R + 0.3);
  bake.put(mSteel, new THREE.BoxGeometry(0.1, 0.008, 0.008), 0, 0, R + 0.36);
  bake.put(mAmber, new THREE.CylinderGeometry(0.016, 0.016, 0.03, 8), 0, 0, R + 0.14, Math.PI / 2);
  const beaconMat = new THREE.MeshBasicMaterial({ color: '#FF5A4A' });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), beaconMat);
  beacon.position.copy(AD).multiplyScalar(R + 0.455);
  root.add(beacon);

  // egzoz: yandan çıkıp yukarı dönen bakır boru + şapka
  const ED = V(0.87, 0.4, 0.2);
  const e0 = ED.clone().multiplyScalar(R - 0.04);
  const e1 = ED.clone().multiplyScalar(R + 0.13);
  const e2 = e1.clone().add(new THREE.Vector3(0.05, 0.1, 0));
  const e3 = e2.clone().add(new THREE.Vector3(0, 0.17, 0));
  bake.frame.identity();
  bake.put(mCopper, tube([e0, e1, e2, e3], 0.045, 28, 12));
  bake.put(mDark, new THREE.TorusGeometry(0.05, 0.014, 6, 16), e3.x, e3.y, e3.z, Math.PI / 2);
  bake.put(mSteel, new THREE.TorusGeometry(0.047, 0.012, 6, 16), e3.x, e3.y - 0.09, e3.z, Math.PI / 2);
  bake.put(mDark, new THREE.ConeGeometry(0.075, 0.045, 14), e3.x, e3.y + 0.075, e3.z);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    bake.put(
      mDark,
      new THREE.CylinderGeometry(0.004, 0.004, 0.06, 4),
      e3.x + Math.cos(a) * 0.045,
      e3.y + 0.03,
      e3.z + Math.sin(a) * 0.045,
    );
  }
  bake.frame.copy(frame(ED, 0));
  bake.put(mGun, new THREE.CylinderGeometry(0.075, 0.09, 0.05, 16), 0, 0, R, Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    bake.put(mSteelLt, rivetG, Math.cos(a) * 0.078, Math.sin(a) * 0.078, R + 0.022, 0, 0, 0, 0.8);
  }
  const smokeTip = e3.clone().add(new THREE.Vector3(0, 0.1, 0));

  // vinç: sol üstten uzanan sarı kiriş, ucunda zincirle sallanan dişli
  const CD = V(-0.84, 0.5, 0.22);
  const CFm = frame(CD, 0);
  bake.frame.copy(CFm);
  bake.put(mGun, new THREE.CylinderGeometry(0.085, 0.1, 0.05, 16), 0, 0, R, Math.PI / 2);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    bake.put(mSteelLt, rivetG, Math.cos(a) * 0.085, Math.sin(a) * 0.085, R + 0.022, 0, 0, 0, 0.8);
  }
  bake.put(mAmber, rbox(0.03, 0.05, 0.46, 0.008, 1), 0, 0, R + 0.2); // gövde
  bake.put(mAmber, rbox(0.07, 0.014, 0.46, 0.005, 1), 0, 0.03, R + 0.2); // üst flanş
  bake.put(mAmber, rbox(0.07, 0.014, 0.46, 0.005, 1), 0, -0.03, R + 0.2); // alt flanş
  bake.put(mDark, rbox(0.08, 0.08, 0.02, 0.008, 1), 0, 0, R + 0.435);
  bake.put(mGun, rbox(0.02, 0.02, 0.26, 0.006, 1), 0, -0.1, R + 0.12, -0.75); // payanda
  bake.put(mDark, rbox(0.06, 0.05, 0.06, 0.012, 1), 0, -0.05, R + 0.38); // araba
  const hookTop = new THREE.Vector3(0, -0.075, R + 0.38).applyMatrix4(CFm);
  const pend = new THREE.Group();
  pend.position.copy(hookTop);
  root.add(pend);
  {
    const links: THREE.BufferGeometry[] = [];
    for (let k = 0; k < 7; k++)
      links.push(
        new THREE.TorusGeometry(0.013, 0.0045, 4, 8)
          .scale(0.75, 1.25, 1)
          .rotateY(k % 2 ? Math.PI / 2 : 0)
          .translate(0, -0.012 - k * 0.026, 0),
      );
    links.push(new THREE.TorusGeometry(0.022, 0.007, 5, 12, Math.PI * 1.4).rotateZ(-2.6).translate(0, -0.205, 0));
    pend.add(new THREE.Mesh(join(links), mSteelLt));
  }
  const loadGear = new THREE.Mesh(gearGeo(10, 0.024, 0.03, 5), mAmber);
  loadGear.position.set(0, -0.225 - 0.107, 0);
  loadGear.rotation.y = 0.5;
  pend.add(loadGear);

  // yüzeyi saran borular + flanşlar
  bake.frame.identity();
  const arcPts = (ds: THREE.Vector3[], r: number) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < ds.length - 1; i++)
      for (let k = 0; k < 8; k++)
        pts.push(
          new THREE.Vector3()
            .copy(ds[i])
            .lerp(ds[i + 1], k / 8)
            .normalize()
            .multiplyScalar(r),
        );
    pts.push(ds[ds.length - 1].clone().normalize().multiplyScalar(r));
    return pts;
  };
  const flange = new THREE.TorusGeometry(0.045, 0.014, 6, 12);
  const pipe = (ds: THREE.Vector3[], mat: THREE.Material, rad: number) => {
    const curve = new THREE.CatmullRomCurve3(arcPts(ds, R + rad * 0.6));
    bake.put(mat, new THREE.TubeGeometry(curve, 44, rad, 8));
    const q = new THREE.Quaternion();
    for (const u of [0.03, 0.5, 0.97]) {
      q.setFromUnitVectors(new THREE.Vector3(0, 0, 1), curve.getTangentAt(u));
      bake.putM(
        mSteel,
        flange,
        new THREE.Matrix4().compose(curve.getPointAt(u), q, new THREE.Vector3(rad / 0.03, rad / 0.03, 1)),
      );
    }
    return curve;
  };
  pipe([V(0.8, -0.3, 0.5), V(0.97, -0.2, 0.0), V(0.75, -0.15, -0.62), V(0.3, -0.1, -0.93)], mCopper, 0.032);
  const lowPipe = pipe([V(-0.72, -0.55, 0.42), V(-0.86, -0.5, -0.05), V(-0.55, -0.5, -0.66)], mSteelLt, 0.028);
  pipe([V(0.5, 0.82, -0.3), V(0.36, 0.5, -0.78), V(0.2, 0.1, -0.96)], mAmber, 0.02);
  pipe([V(0.42, -0.86, 0.25), V(0.0, -0.99, 0.0), V(-0.42, -0.86, -0.25)], mCopper, 0.03);
  // vana çarkı (döner)
  const vd = lowPipe.getPointAt(0.5).clone().normalize();
  const VFm = frame(vd, 0);
  bake.frame.copy(VFm);
  bake.put(mDark, new THREE.CylinderGeometry(0.014, 0.014, 0.12, 8), 0, 0, R + 0.06, Math.PI / 2);
  const valve = new THREE.Mesh(wheelGeo, mRed);
  valve.applyMatrix4(VFm);
  valve.scale.setScalar(0.7);
  valve.position.copy(vd).multiplyScalar(R + 0.125);
  root.add(valve);

  // lombozlar: sıcak ışıklı yuvarlak pencereler
  const winDirs = [
    V(-0.95, -0.12, 0.02),
    V(0.9, -0.5, -0.05),
    V(0.55, -0.42, -0.72),
    V(-0.58, -0.05, -0.8),
    V(-0.35, 0.55, -0.75),
  ];
  const winGlowMat = glow(AMBER, 1, false);
  const winGlow = new THREE.InstancedMesh(new THREE.CircleGeometry(0.085, 20), winGlowMat, winDirs.length);
  const winHaloMat = glow(AMBER, 0.3);
  const winHalo = new THREE.InstancedMesh(new THREE.RingGeometry(0.115, 0.185, 24), winHaloMat, winDirs.length);
  const wm = new THREE.Matrix4();
  winDirs.forEach((d, i) => {
    const f = frame(d, 0);
    bake.frame.copy(f);
    bake.put(mSteel, new THREE.TorusGeometry(0.095, 0.024, 6, 20), 0, 0, R + 0.004);
    bake.put(mDark, new THREE.BoxGeometry(0.17, 0.012, 0.01), 0, 0, R + 0.011);
    bake.put(mDark, new THREE.BoxGeometry(0.012, 0.17, 0.01), 0, 0, R + 0.011);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + 0.3;
      bake.put(mSteelLt, rivetG, Math.cos(a) * 0.14, Math.sin(a) * 0.14, R - 0.002, 0, 0, 0, 0.8);
    }
    wm.copy(f).multiply(new THREE.Matrix4().makeTranslation(0, 0, R + 0.003));
    winGlow.setMatrixAt(i, wm);
    wm.copy(f).multiply(new THREE.Matrix4().makeTranslation(0, 0, R + 0.028));
    winHalo.setMatrixAt(i, wm);
  });
  root.add(winGlow, winHalo);

  // kaynaklı yama levhaları
  const patches: [THREE.Vector3, THREE.Material, number][] = [
    [V(-0.5, -0.8, 0.25), mPlate, 0.15],
    [V(0.6, 0.55, -0.58), mPlate, 0.13],
    [V(-0.8, 0.1, -0.58), mAmber, 0.1],
    [V(0.25, -0.75, -0.6), mRedDk, 0.11],
  ];
  for (const [d, m, s] of patches) {
    bake.frame.copy(frame(d, 0));
    bake.put(m, rbox(s * 2, s * 1.5, 0.03, 0.012, 1), 0, 0, R - 0.006);
    for (const [px, py] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ])
      bake.put(mSteelLt, rivetG, px * s * 0.82, py * s * 0.58, R + 0.008, 0, 0, 0, 0.75);
  }
  bake.build(root);

  /* ================= hareketli parçalar ================= */

  // ---------- sarmal kapı ----------
  const slatGeo = join([
    rbox(DW - 0.012, HS * 0.975, 0.014, 0.005, 1),
    new THREE.CylinderGeometry(0.0065, 0.0065, DW - 0.03, 6).rotateZ(Math.PI / 2).translate(0, 0, 0.007),
  ]);
  const slats = new THREE.InstancedMesh(slatGeo, clay('#C9CED8', { rough: 0.55 }), NS - 1);
  const sc = new THREE.Color();
  for (let i = 0; i < NS - 1; i++) slats.setColorAt(i, sc.setScalar(i % 2 ? 0.78 : 0.9));
  slats.frustumCulled = false;
  panel.add(slats);
  // alt ray: ikaz şeritli, lastik fitilli, tutamaklı
  const rail = new THREE.Group();
  panel.add(rail);
  rail.add(new THREE.Mesh(rbox(DW - 0.006, HS, 0.026, 0.008, 2), mAmber));
  const railHaz = new THREE.Mesh(new THREE.PlaneGeometry(DW - 0.03, HS * 0.72), mHaz);
  railHaz.position.z = 0.0135;
  rail.add(railHaz);
  const seal = new THREE.Mesh(rbox(DW - 0.012, 0.014, 0.02, 0.005, 1), mRubber);
  seal.position.y = -HS / 2;
  rail.add(seal);
  const handle = new THREE.Mesh(rbox(0.11, 0.014, 0.022, 0.006, 1), mSteelLt);
  handle.position.z = 0.022;
  rail.add(handle);
  // pencereli çıta: içerinin ışığı buradan görünür
  const WIN_SLAT = 9;
  const paneMat = new THREE.MeshBasicMaterial({ color: AMBER });
  const panes = new THREE.Mesh(
    join([-2, -1, 0, 1, 2].map((k) => rbox(0.125, HS * 0.66, 0.012, 0.012, 2).translate(k * 0.158, 0, 0.0095))),
    paneMat,
  );
  panel.add(panes);
  const dummy = new THREE.Object3D();
  /** Kapı yolundaki s konumuna yerleştirir: tambur eksenine kadar düz çıkar, sonra tambura sarılır. */
  const onPath = (s: number, o: THREE.Object3D) => {
    if (s <= YC) {
      o.position.set(0, s, ZD);
      o.rotation.x = 0;
    } else {
      const a = (s - YC) / (RD0 + 0.012);
      const r = RD0 + a * 0.002;
      o.position.set(0, YC + r * Math.sin(a), HZ + r * Math.cos(a));
      o.rotation.x = -a;
    }
  };
  const setDoor = (lift: number) => {
    for (let i = 1; i < NS; i++) {
      onPath(F + HS * (i + 0.5) + lift, dummy);
      dummy.updateMatrix();
      slats.setMatrixAt(i - 1, dummy.matrix);
    }
    slats.instanceMatrix.needsUpdate = true;
    onPath(F + HS * 0.5 + lift, rail);
    onPath(F + HS * (WIN_SLAT + 0.5) + lift, panes);
    for (const c of drumCaps) c.rotation.x = -lift / RD0;
  };

  // ---------- içerinin karanlığı ve amber ışığı ----------
  const curtainMat = new THREE.MeshBasicMaterial({
    color: '#07080A',
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });
  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(DW, DTOP - F), curtainMat);
  curtain.position.set(0, (F + DTOP) / 2, PZ - 0.045);
  curtain.renderOrder = 1;
  panel.add(curtain);
  const washMat = glow(AMBER, 0.1);
  washMat.map = DOT;
  const wash = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.3), washMat);
  wash.position.set(0, 0.08, ZB + 0.05);
  wash.renderOrder = 2;
  panel.add(wash);
  const spillMat = glow(AMBER, 0.3);
  spillMat.map = spillTexture();
  const spill = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 0.27).rotateX(-Math.PI / 2), spillMat);
  spill.position.set(0, F + 0.004, PZ + 0.15);
  panel.add(spill);
  const leakMat = glow(HOT, 0.6);
  const leak = new THREE.Mesh(new THREE.PlaneGeometry(DW - 0.04, 0.02), leakMat);
  leak.position.set(0, F + 0.008, ZD + 0.016);
  panel.add(leak);

  // ---------- ekranlar ----------
  const scv = document.createElement('canvas');
  scv.width = SW * 2;
  scv.height = SH;
  const sctx = scv.getContext('2d')!;
  const hist = Array.from({ length: 22 }, (_, i) => 0.45 + 0.25 * Math.sin(i * 0.7));
  drawScreens(sctx, 0, hist, false);
  const screenTex = new THREE.CanvasTexture(scv);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex, transparent: true });
  const half = (g: THREE.PlaneGeometry, right: boolean) => {
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 0.5 + (right ? 0.5 : 0));
    return g;
  };
  const crtScreen = new THREE.Mesh(half(new THREE.PlaneGeometry(0.138, 0.104), false), screenMat);
  crtScreen.applyMatrix4(CRT.clone().multiply(subM(0, 0.086, 0.0635)));
  crtScreen.renderOrder = 2;
  const dashScreen = new THREE.Mesh(half(new THREE.PlaneGeometry(0.222, 0.148), true), screenMat);
  dashScreen.position.set(0.155, 0.035, ZB + 0.0235);
  dashScreen.renderOrder = 2;
  panel.add(crtScreen, dashScreen);

  // ---------- sarkıt lambalar (içeride) ----------
  const pendLamps = [
    { x: -0.2, z: PZ - 0.23 },
    { x: 0.2, z: PZ - 0.19 },
  ].map(({ x, z }) => {
    bake.frame.copy(PF);
    bake.put(mDark, new THREE.CylinderGeometry(0.004, 0.004, 0.16, 5), x, 0.24, z);
    bake.put(mShade, new THREE.CylinderGeometry(0.014, 0.062, 0.05, 16, 1, true), x, 0.14, z);
    bake.put(mAmber, new THREE.TorusGeometry(0.062, 0.005, 5, 18), x, 0.115, z, Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({ color: HOT, transparent: true });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 8), mat);
    bulb.position.set(x, 0.118, z);
    bulb.renderOrder = 2;
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: DOT,
        color: AMBER,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    halo.position.set(x, 0.1, z + 0.02);
    halo.renderOrder = 3;
    panel.add(bulb, halo);
    return { mat, halo };
  });
  bake.build(root);

  // ---------- dış lambalar: ampul, hale, ışık konisi ----------
  const fade = fadeTexture();
  const outLamps = [-1, 1].map((sx) => {
    const tp = lampTip(sx);
    const mat = new THREE.MeshBasicMaterial({ color: HOT });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.034, 12, 8), mat);
    bulb.position.set(tp.x, tp.y - 0.03, tp.z);
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: DOT,
        color: AMBER,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    halo.position.set(tp.x, tp.y - 0.04, tp.z + 0.02);
    const coneMat = glow(AMBER, 0.2);
    coneMat.map = fade;
    coneMat.side = THREE.DoubleSide;
    const CH = 0.9;
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.3, CH, 24, 1, true), coneMat);
    cone.position.set(tp.x, tp.y - 0.035 - CH / 2, tp.z);
    panel.add(bulb, halo, cone);
    return { mat, halo, coneMat };
  });
  const beaconHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: DOT,
      color: '#FF5A4A',
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  beaconHalo.position.copy(beacon.position);
  beaconHalo.scale.setScalar(0.22);
  root.add(beaconHalo);

  // ---------- küçük ışıklar: tabela ampulleri, sunucu LED'leri, düğmeler (tek çizim çağrısı) ----------
  type Dot = { kind: number; i: number; c: THREE.Color; ph: number };
  const dots: Dot[] = [];
  const dotPos: [THREE.Vector3, number][] = [];
  const addDot = (p: THREE.Vector3, size: number, kind: number, i: number, color: string) => {
    dotPos.push([p, size]);
    dots.push({ kind, i, c: new THREE.Color(color), ph: Math.random() * 10 });
  };
  // 0: tabela çevresindeki ampuller (kovalamaca)
  {
    let n = 0;
    for (let k = 0; k < 10; k++)
      addDot(new THREE.Vector3(-0.405 + k * 0.09, 0.13, 0.04).applyMatrix4(SIGN), 0.014, 0, n++, HOT);
    for (let k = 0; k < 3; k++)
      addDot(new THREE.Vector3(0.44, 0.075 - k * 0.075, 0.04).applyMatrix4(SIGN), 0.014, 0, n++, HOT);
    for (let k = 0; k < 10; k++)
      addDot(new THREE.Vector3(0.405 - k * 0.09, -0.13, 0.04).applyMatrix4(SIGN), 0.014, 0, n++, HOT);
    for (let k = 0; k < 3; k++)
      addDot(new THREE.Vector3(-0.44, -0.075 + k * 0.075, 0.04).applyMatrix4(SIGN), 0.014, 0, n++, HOT);
  }
  const MARQ = 26;
  // 1: sunucu LED'leri
  const ledPal = ['#7CF5A0', '#7CF5A0', '#FFC857', '#6FE3FF', '#7CF5A0', '#FF8A7A'];
  for (let k = 0; k < 6; k++)
    for (let c = 0; c < 2; c++)
      addDot(
        new THREE.Vector3(0.022 + c * 0.026, 0.055 + k * 0.066 - 0.006, 0.097).applyMatrix4(RACK),
        0.0075,
        1,
        k * 2 + c,
        ledPal[(k * 3 + c) % ledPal.length],
      );
  // 2-3: kumanda düğmeleri, 4: tambur motoru ikaz ışığı, 5: monitörün güç ışığı
  addDot(new THREE.Vector3(CBX, 0.03, PZ + 0.054), 0.016, 2, 0, '#6DF59A');
  addDot(new THREE.Vector3(CBX, -0.02, PZ + 0.054), 0.016, 3, 0, '#FF5A4A');
  addDot(new THREE.Vector3(0.462, YC + 0.105, HZ + 0.01), 0.018, 4, 0, AMBER);
  addDot(new THREE.Vector3(0.06, 0.012, 0.061).applyMatrix4(CRT), 0.005, 5, 0, '#7CF5A0');
  const dotMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 8, 6),
    new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true }),
    dots.length,
  );
  dotPos.forEach(([p, size], i) => {
    dummy.position.copy(p);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(size);
    dummy.updateMatrix();
    dotMesh.setMatrixAt(i, dummy.matrix);
  });
  dummy.scale.setScalar(1);
  dotMesh.renderOrder = 2;
  dotMesh.frustumCulled = false;
  panel.add(dotMesh);
  bake.frame.copy(PF);
  bake.put(mDark, new THREE.CylinderGeometry(0.014, 0.018, 0.02, 8), 0.462, YC + 0.094, HZ + 0.01);

  // ---------- alet arabası (tıklayınca kapının önüne yuvarlanır) ----------
  const cart = new THREE.Group();
  const CART_Z0 = PZ - 0.24;
  cart.position.set(0.1, F, CART_Z0);
  panel.add(cart);
  {
    const cb = new Baker();
    cb.put(mRed, rbox(0.2, 0.15, 0.13, 0.02, 2), 0, 0.118, 0);
    for (const dy of [0.072, 0.118, 0.164]) {
      cb.put(mRedDk, rbox(0.172, 0.037, 0.01, 0.005, 1), 0, dy, 0.063);
      cb.put(mSteelLt, rbox(0.09, 0.008, 0.01, 0.003, 1), 0, dy + 0.004, 0.072);
    }
    cb.put(mDark, rbox(0.21, 0.014, 0.14, 0.006, 1), 0, 0.198, 0);
    for (const dx of [-0.08, 0.08])
      for (const dz of [-0.045, 0.045]) {
        cb.put(mRubber, new THREE.CylinderGeometry(0.021, 0.021, 0.016, 12), dx, 0.021, dz, 0, 0, Math.PI / 2);
        cb.put(mSteelLt, new THREE.CylinderGeometry(0.009, 0.009, 0.018, 8), dx, 0.021, dz, 0, 0, Math.PI / 2);
      }
    // itme kolu
    cb.put(
      mSteelLt,
      tube(
        [
          new THREE.Vector3(0.1, 0.17, -0.05),
          new THREE.Vector3(0.135, 0.23, -0.05),
          new THREE.Vector3(0.135, 0.23, 0.05),
          new THREE.Vector3(0.1, 0.17, 0.05),
        ],
        0.006,
        20,
        5,
      ),
    );
    // üstünde yağdanlık + anahtar
    cb.put(mCopper, new THREE.CylinderGeometry(0.024, 0.026, 0.034, 12), -0.05, 0.222, -0.01);
    cb.put(mCopper, new THREE.ConeGeometry(0.024, 0.026, 12), -0.05, 0.252, -0.01);
    cb.put(
      mCopper,
      tube(
        [
          new THREE.Vector3(-0.05, 0.255, -0.01),
          new THREE.Vector3(-0.02, 0.285, -0.01),
          new THREE.Vector3(0.015, 0.29, -0.01),
        ],
        0.004,
        8,
        5,
      ),
    );
    cb.put(mSteelLt, WG, 0.04, 0.211, 0.02, Math.PI / 2, 0, 1.1, 0.24);
    cb.build(cart);
  }

  // ---------- yörüngedeki aletler ----------
  const orbit = new THREE.Group();
  orbit.rotation.set(0.42, 0, -0.3);
  root.add(orbit);
  const OR = 1.5;
  const oWrench = new THREE.Mesh(WG, mSteelLt);
  oWrench.scale.setScalar(0.62);
  oWrench.position.set(OR, 0, 0);
  const oDriver = new THREE.Group();
  oDriver.add(
    new THREE.Mesh(
      join([
        new THREE.CylinderGeometry(0.036, 0.03, 0.15, 10).translate(0, -0.1, 0),
        new THREE.SphereGeometry(0.036, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2)
          .scale(1, 0.6, 1)
          .translate(0, -0.175, 0),
      ]),
      mAmber,
    ),
    new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.02, 10).translate(0, -0.03, 0), mDark),
    new THREE.Mesh(
      join([
        new THREE.CylinderGeometry(0.01, 0.01, 0.2, 8).translate(0, 0.075, 0),
        rbox(0.026, 0.036, 0.007, 0.003, 1).translate(0, 0.185, 0),
      ]),
      mSteelLt,
    ),
  );
  oDriver.position.set(Math.cos(2.2) * OR, 0, Math.sin(2.2) * OR);
  const oNut = new THREE.Mesh(nutGeo(), mCopper);
  oNut.position.set(Math.cos(4.25) * OR, 0, Math.sin(4.25) * OR);
  orbit.add(oWrench, oDriver, oNut);

  // ---------- egzoz dumanı ----------
  const PUFFS = 7;
  const puffGeo = join([
    new THREE.IcosahedronGeometry(1, 1),
    new THREE.IcosahedronGeometry(0.7, 0).translate(0.75, 0.25, 0),
    new THREE.IcosahedronGeometry(0.65, 0).translate(-0.7, 0.15, 0.1),
  ]);
  const puffs = new THREE.InstancedMesh(puffGeo, mSmoke, PUFFS);
  puffs.frustumCulled = false;
  root.add(puffs);
  const wind = new THREE.Vector3(0.3, 0.1, -0.12);

  // ---------- kıvılcımlar ----------
  const NSP = 44;
  const sparks = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.0055, 0.0055, 1),
    new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
    NSP,
  );
  sparks.frustumCulled = false;
  sparks.renderOrder = 4;
  panel.add(sparks);
  const sp = Array.from({ length: NSP }, () => ({
    p: new THREE.Vector3(),
    v: new THREE.Vector3(),
    life: 0,
    max: 1,
  }));
  const sparkCol = new THREE.Color();
  const tmpV = new THREE.Vector3();
  let sparkAcc = 0;
  let sparkNext = 0;

  /* ================= durum ================= */
  const DUR = 3.6;
  const YAW0 = -0.36; // atölye hafif yandan görünür: kürenin levhaları ve sahanlığın derinliği okunur
  const shot = new OneShot(DUR);
  let open = 0.1;
  const L = [0.3, 0.3, 0.3]; // sarkıt sol, sarkıt sağ, ekranlar
  const LT = [0.42, 0.66, 0.9]; // tıklamada sırayla yanma anları (sn)
  let grind = 0;
  let wheelA = 0;
  let turbA = 0;
  let orbA = 0.6;
  let tumble = 0;
  let smokeT = 0;
  let ledT = 0;
  let screenClock = 0;
  let screenStep = 0;
  let swing = 0;
  let swingV = 0;
  let flickT = -1;
  let nextFlick = 3 + Math.random() * 4;
  let deadT = -1;
  let nextDead = 2 + Math.random() * 5;
  const dotC = new THREE.Color();
  const amberC = new THREE.Color(AMBER);
  const hotC = new THREE.Color(HOT);
  const dimC = new THREE.Color('#5A3A12');
  setDoor(open * MAXLIFT);

  return {
    group,
    poke() {
      shot.start();
      swingV += 2.4;
    },
    update(s) {
      const { dt, t, night, reduce } = s;
      const hv = s.hover;
      const rm = reduce ? 0.2 : 1;
      const p = shot.tick(dt);
      const poking = p >= 0;
      const tau = poking ? p * DUR : -1;
      const boost = poking ? smooth(0, 0.3, tau) * (1 - smooth(2.3, 3.3, tau)) : 0;

      // ---- kapı: boşta aralık, üzerine gelince yarı, tıklayınca tam açık ----
      const openT = poking && tau > 0.12 && tau < 3.05 ? 1 : 0.1 + hv * 0.5;
      const moving = Math.abs(openT - open) > 0.015;
      open = reduce ? openT : damp(open, openT, poking ? 5.5 : 3.5, dt);
      // motorun titremesi: kapı hareket ederken çıtalar hafifçe zangırdar
      const rattle = moving && !reduce ? Math.sin(t * 70) * 0.0025 : 0;
      setDoor(open * MAXLIFT + rattle);

      // ---- dış lambalar: vızıltı + ara sıra floresan titremesi ----
      let flick = 1;
      if (!reduce) {
        nextFlick -= dt;
        if (nextFlick <= 0 && flickT < 0) {
          flickT = 0;
          nextFlick = 4 + Math.random() * 7;
        }
        if (flickT >= 0) {
          flickT += dt;
          flick = Math.sin(flickT * 75) > 0.1 ? 1 : 0.2;
          if (flickT > 0.38) flickT = -1;
        }
      }
      const hum = reduce ? 1 : 0.94 + Math.sin(t * 9) * 0.035 + Math.sin(t * 23.3) * 0.025;
      const clack = poking ? smooth(1.1, 1.18, tau) : 1; // tıklamada dış lambalar da bir an söner
      const dark = poking && tau < 1.1 ? 1 - smooth(0.0, 0.1, tau) * 0.75 : 1;
      outLamps.forEach((l, i) => {
        const on = hum * (i === 0 ? flick : 1) * dark * (0.55 + 0.45 * clack) * (0.72 + night * 0.28);
        l.mat.color.copy(dimC).lerp(hotC, Math.min(1, on * 1.15));
        (l.halo.material as THREE.SpriteMaterial).opacity = on * (0.4 + night * 0.4);
        l.halo.scale.setScalar(0.3 + on * 0.16 + night * 0.14);
        l.coneMat.opacity = on * (0.11 + night * 0.16 + boost * 0.05);
      });

      // ---- içerideki ışıklar: tıklayınca önce söner, sonra sırayla "çat" diye yanar ----
      const base = 0.22 + hv * 0.5 + night * 0.08;
      for (let k = 0; k < 3; k++) {
        let target = base;
        let fl = 1;
        if (poking && tau < 3.2) {
          target = tau > LT[k] ? 1 : 0.02;
          const d = tau - LT[k];
          if (d > 0 && d < 0.2 && !reduce) fl = Math.sin(d * 95) > -0.2 ? 1 : 0.25;
        }
        L[k] = reduce ? target : damp(L[k], target, poking ? 20 : 5, dt);
        if (k < 2) {
          const lv = L[k] * fl * hum;
          const pl = pendLamps[k];
          pl.mat.color.copy(dimC).lerp(hotC, Math.min(1, lv * 1.2));
          (pl.halo.material as THREE.SpriteMaterial).opacity = lv * (0.5 + night * 0.25);
          pl.halo.scale.setScalar(0.16 + lv * 0.2);
        }
      }
      const amb = (L[0] + L[1]) / 2;
      curtainMat.opacity = (1 - amb) * 0.66;
      washMat.opacity = amb * (0.2 + night * 0.12);
      paneMat.color.copy(dimC).lerp(amberC, Math.min(1, 0.25 + amb * 0.9 + night * 0.15));
      spillMat.opacity = (0.12 + amb * 0.5) * (0.3 + open * 0.7) * (0.65 + night * 0.35) * hum;
      leakMat.opacity = (0.35 + amb * 0.5 + night * 0.15) * Math.max(0, 1 - open * 2.2) * hum;
      screenMat.color.setScalar(0.5 + L[2] * 0.5);

      // ---- tabela: amber neon, bir harfi ara sıra titrer ----
      let signLv = 0.74 + night * 0.26;
      if (poking) signLv *= tau < 1.3 ? 1 - smooth(0, 0.1, tau) * 0.7 * (1 - smooth(1.22, 1.3, tau)) : 1;
      const flash = poking ? smooth(1.22, 1.3, tau) * (1 - smooth(1.4, 2.0, tau)) : 0;
      signMat.color.setScalar(Math.min(1, signLv + flash * 0.3));
      signGlowMat.opacity = signLv * (0.1 + night * 0.3) + flash * 0.25;
      if (!reduce) {
        nextDead -= dt;
        if (nextDead <= 0 && deadT < 0) {
          deadT = 0;
          nextDead = 3 + Math.random() * 8;
        }
        if (deadT >= 0) {
          deadT += dt;
          deadMat.opacity = Math.sin(deadT * 48) > 0 ? 0.82 : 0.1;
          if (deadT > 0.5) {
            deadT = -1;
            deadMat.opacity = 0;
          }
        }
      }

      // ---- küçük ışıklar ----
      ledT += dt * (1 + hv * 1.5 + boost * 5) * (reduce ? 0.3 : 1);
      const chase = Math.floor(t * (reduce ? 1.5 : 7 + boost * 10));
      for (let i = 0; i < dots.length; i++) {
        const d = dots[i];
        let v = 1;
        if (d.kind === 0) {
          v = (((d.i - chase) % 3) + 3) % 3 === 0 ? 1 : 0.22;
          if (flash > 0.05) v = Math.floor(t * 14) % 2 ? 1 : 0.35;
          v *= signLv;
        } else if (d.kind === 1) {
          v = Math.sin(ledT * (2 + (d.i % 5)) + d.ph) > -0.2 ? 1 : 0.1;
          if (poking && tau > LT[2] && tau < 2.2) v = Math.floor(t * 12 + d.i) % 2 ? 1 : 0.4;
          v *= 0.35 + L[2] * 0.65;
        } else if (d.kind === 2) v = poking && tau < 3.05 ? 1 : 0.14;
        else if (d.kind === 3) v = poking && tau < 3.05 ? 0.14 : 0.85;
        else if (d.kind === 4) v = moving ? (Math.sin(t * 22) > 0 ? 1 : 0.15) : 0.18;
        else v = 0.9;
        dotC.copy(d.c).multiplyScalar(v);
        dotMesh.setColorAt(i, dotC);
      }
      if (dotMesh.instanceColor) dotMesh.instanceColor.needsUpdate = true;
      const bl = Math.sin(t * 3.2) > 0.55 ? 1 : 0.18;
      beaconMat.color.setRGB(1 * bl + 0.12, 0.3 * bl + 0.03, 0.25 * bl + 0.03);
      (beaconHalo.material as THREE.SpriteMaterial).opacity = bl * (0.35 + night * 0.5);
      winGlowMat.opacity = 0.78 + night * 0.22;
      winHaloMat.opacity = (0.1 + night * 0.3) * (0.85 + 0.15 * Math.sin(t * 1.7)) + boost * 0.12;

      // ---- ekranlar: terminal akar, grafik kayar ----
      screenClock += dt * (reduce ? 0.5 : 1.6 + L[2] * 2.2 + boost * 4);
      if (screenClock >= 1) {
        screenClock = 0;
        screenStep++;
        hist.shift();
        const last = hist[hist.length - 1];
        hist.push(Math.min(0.95, Math.max(0.12, last + (Math.random() - 0.5) * 0.3 + (boost > 0.5 ? 0.12 : 0))));
        drawScreens(sctx, screenStep, hist, L[2] > 0.7);
        screenTex.needsUpdate = true;
      }

      // ---- taş motoru + kıvılcımlar ----
      const grindT = poking && tau > 0.95 && tau < 2.5 ? 1 : 0;
      grind = damp(grind, grindT, grindT ? 5 : 2.5, dt);
      wheelA += dt * (0.15 + grind * 46) * rm;
      wheels.rotation.x = wheelA;
      const emitting = grind > 0.5 && grindT > 0 && !reduce;
      if (emitting) sparkAcc += dt * 70;
      let alive = 0;
      for (let i = 0; i < NSP; i++) {
        const q = sp[i];
        if (q.life <= 0 && emitting && sparkAcc >= 1 && i === sparkNext) {
          sparkAcc -= 1;
          sparkNext = (sparkNext + 1) % NSP;
          q.p.copy(SPARK0);
          q.v.set(0.15 + Math.random() * 0.75, 0.15 + Math.random() * 0.75, 0.9 + Math.random() * 1.3);
          q.max = q.life = 0.35 + Math.random() * 0.5;
        }
        if (q.life > 0) {
          q.life -= dt;
          q.v.y -= dt * 3.4;
          q.p.addScaledVector(q.v, dt);
          if (q.p.y < F + 0.006 && q.v.y < 0 && q.p.z < PZ + 0.29 && q.p.y > F - 0.03) {
            q.p.y = F + 0.006;
            q.v.y *= -0.38;
            q.v.multiplyScalar(0.8);
          }
          const k = Math.max(0, q.life / q.max);
          dummy.position.copy(q.p);
          dummy.lookAt(tmpV.copy(q.p).add(q.v));
          dummy.scale.set(1, 1, 0.018 + q.v.length() * 0.04);
          dummy.updateMatrix();
          sparks.setMatrixAt(i, dummy.matrix);
          sparks.setColorAt(i, sparkCol.setRGB(k, (0.45 + 0.35 * k) * k, 0.12 * k * k));
          alive++;
        } else {
          dummy.position.set(0, -9, 0);
          dummy.scale.setScalar(0.0001);
          dummy.updateMatrix();
          sparks.setMatrixAt(i, dummy.matrix);
        }
      }
      if (emitting && sp[sparkNext].life > 0) sparkNext = (sparkNext + 1) % NSP;
      dummy.scale.setScalar(1);
      dummy.rotation.set(0, 0, 0);
      sparks.visible = alive > 0;
      sparks.instanceMatrix.needsUpdate = true;
      if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true;

      // ---- alet arabası ----
      const cartK =
        poking && !reduce ? ease.outBack(smooth(0.9, 1.5, tau)) * (1 - ease.inOut(smooth(2.35, 2.95, tau))) : 0;
      cart.position.z = CART_Z0 + cartK * 0.4;
      const rolling = poking && ((tau > 0.9 && tau < 1.5) || (tau > 2.35 && tau < 2.95));
      cart.rotation.z = rolling ? Math.sin(t * 26) * 0.018 : 0;
      cart.position.y = F + (rolling ? Math.abs(Math.sin(t * 26)) * 0.004 : 0);

      // ---- vinç: zincirin ucundaki dişli sallanır ----
      swingV += (-16 * swing - 1.1 * swingV) * dt;
      swing += swingV * dt;
      const sw = reduce ? 0 : swing + Math.sin(t * 1.15) * 0.07;
      pend.rotation.z = sw;
      pend.rotation.x = reduce ? 0 : Math.sin(t * 0.83 + 1) * 0.05 + swing * 0.3;
      loadGear.rotation.y = 0.5 + Math.sin(t * 0.5) * 0.5 * rm + boost * Math.sin(t * 5) * 0.4;

      // ---- çanak, havalandırma, vanalar ----
      dish.rotation.z =
        Math.PI +
        Math.sin(t * 0.22) * 0.7 * rm +
        (poking && !reduce ? ease.inOut(smooth(0.3, 2.4, tau)) * Math.PI * 2 : 0);
      turbA += dt * (1.6 + hv * 2 + boost * 12) * rm;
      turbine.rotation.z = turbA;
      hatchWheel.rotateZ(dt * (0.25 + boost * 5) * rm);
      valve.rotateZ(-dt * (0.3 + boost * 6) * rm);

      // ---- yörüngedeki aletler ----
      orbA += dt * (0.42 + hv * 0.35 + boost * 2.6) * rm;
      orbit.rotation.y = orbA;
      tumble += dt * (0.8 + boost * 9) * rm;
      oWrench.rotation.set(tumble * 0.35, 0.4, tumble);
      oDriver.rotation.set(tumble * 0.8, tumble * 0.3, 0.6);
      oNut.rotation.set(tumble * 0.6, tumble * 0.9, 0);

      // ---- egzoz dumanı ----
      smokeT += dt * (1 + hv * 0.6 + boost * 2.8) * (reduce ? 0.3 : 1);
      for (let k = 0; k < PUFFS; k++) {
        const u = (smokeT * 0.3 + k / PUFFS) % 1;
        const size = (0.035 + u * 0.085) * Math.pow(Math.sin(Math.min(1, u * 1.2) * Math.PI), 0.6) * (1 + boost * 0.7);
        dummy.position.copy(smokeTip).addScaledVector(wind, u * u * 0.5);
        dummy.position.y += u * 0.42;
        dummy.position.x += Math.sin(u * 9 + k) * 0.03;
        dummy.rotation.set(k, u * 2 + k, u * 1.5);
        dummy.scale.setScalar(Math.max(0.0001, size));
        dummy.updateMatrix();
        puffs.setMatrixAt(k, dummy.matrix);
      }
      dummy.scale.setScalar(1);
      dummy.rotation.set(0, 0, 0);
      puffs.instanceMatrix.needsUpdate = true;

      // ---- gövde: süzülme, tıklamada esneme ----
      const shake = poking && tau > 0.12 && tau < 0.9 ? Math.sin(t * 55) * 0.006 * (1 - (tau - 0.12) / 0.78) : 0;
      const hop = poking ? ease.out(Math.sin(Math.min(1, tau / 0.9) * Math.PI)) * 0.05 : 0;
      root.position.set(shake * rm, Math.sin(t * 0.9) * 0.025 * rm + hop * rm, 0);
      root.rotation.y = YAW0 + Math.sin(t * 0.3) * 0.15 * rm;
      root.rotation.x = Math.sin(t * 0.55) * 0.025 * rm;
      const sq = poking && !reduce ? Math.sin(Math.min(1, tau / 0.45) * Math.PI) * 0.035 : 0;
      root.scale.set(1 + sq, 1 - sq, 1 + sq);
    },
  };
}
