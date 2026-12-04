import * as THREE from 'three';
import { canvasTexture, clay, damp, ease, glow, OneShot, rbox, smooth, tube, type Character } from './kit';
import { aboutShow } from './shows';
import { Baker, cutSphere, extrude, fadeTexture, frame, halo, place, rng, V } from './forge';

/**
 * Hakkımda: Zero'nun atölye-odası olan bir gezegen.
 * Gövde, yıldızlı bir gece gökyüzü gibi kalın fırça darbeleriyle boyanmış (girdaplar, sarı yıldız lekeleri).
 * Ön yüzü sıvalı bir cephe; kemerli pencereden bir oda görünür: dizüstünde kod açık bir çalışma masası,
 * yarım kalmış bir tuvalin durduğu şövale, dergi ve kitap rafı, sehpada elektro gitar, minderinde uyuyan kedi,
 * arka duvarda yuvarlak bir pencere ve yay takımyıldızı afişi, tavanda sarkan lamba, pencerede ışık zinciri.
 * Dışarıda: tepede korkuluklu bir seyir terası ve teleskop, ona çıkan merdiven, kemerin iki yanında fenerler,
 * pencere önünde çiçek saksısı, asılı "ZERO" tabelası, yörüngede bir kâğıt uçak.
 * Boşta: ışık zinciri yavaşça dalgalanır, kedinin kuyruğu kıpırdar, teleskop gökyüzünü tarar, ekranda imleç yanıp söner.
 * Üzerine gelince: oda ısınır, ekran yazmaya başlar, uçak hızlanır.
 * Tıklayınca: ışıklar sırayla yanar, kedi başını kaldırır, teleskop döner, tuvale yeni bir fırça darbesi düşer,
 * gitarın telleri titrer, kâğıt uçak bir takla atar.
 * Gece: fenerler, lamba, ışık zinciri ve pencere daha parlak.
 */

const WARM = '#FFC978';
const LAMP = '#FFE2B0';

/* ------------------------------------------------------------------ dokular */

/** Gece gökyüzü fırça darbeleri: akış alanını izleyen kısa kıvrık darbeler, sarı yıldız lekeleri. */
function skyTexture(bump: boolean) {
  return canvasTexture(1024, 512, (x, w, h) => {
    const rnd = rng(31);
    x.fillStyle = bump ? '#808080' : '#1A2A55';
    x.fillRect(0, 0, w, h);
    // girdap merkezleri
    const swirls = [
      [0.18, 0.45, 90],
      [0.46, 0.3, 120],
      [0.72, 0.55, 100],
      [0.9, 0.25, 70],
      [0.32, 0.75, 80],
    ].map(([a, b, r]) => [a * w, b * h, r]);
    const flow = (px: number, py: number) => {
      let ax = 1;
      let ay = Math.sin(px * 0.012) * 0.35;
      for (const [cx, cy, r] of swirls) {
        const dx = px - cx;
        const dy = py - cy;
        const d2 = dx * dx + dy * dy;
        const k = Math.exp(-d2 / (r * r * 1.6)) * 2.4;
        ax += (-dy / Math.sqrt(d2 + 1)) * k;
        ay += (dx / Math.sqrt(d2 + 1)) * k;
      }
      const l = Math.hypot(ax, ay) || 1;
      return [ax / l, ay / l];
    };
    const blues = ['#2B4C8C', '#3A62A8', '#21386E', '#4C78B8', '#1C2F5E', '#5E8CC4', '#2F558F'];
    x.lineCap = 'round';
    for (let i = 0; i < 2600; i++) {
      let px = rnd() * w;
      let py = rnd() * h;
      const len = 6 + Math.floor(rnd() * 10);
      const lw = 3 + rnd() * 5;
      if (bump) {
        const v = 110 + Math.round(rnd() * 70);
        x.strokeStyle = `rgb(${v},${v},${v})`;
      } else {
        const near = swirls.some(([cx, cy, r]) => Math.hypot(px - cx, py - cy) < r * 0.9);
        x.strokeStyle =
          near && rnd() > 0.55 ? (rnd() > 0.5 ? '#8FB3D9' : '#D9D0A0') : blues[Math.floor(rnd() * blues.length)];
        x.globalAlpha = 0.75 + rnd() * 0.25;
      }
      x.lineWidth = lw;
      x.beginPath();
      x.moveTo(px, py);
      for (let k = 0; k < len; k++) {
        const [fx, fy] = flow(px, py);
        px += fx * 3.2;
        py += fy * 3.2;
        x.lineTo(px, py);
      }
      x.stroke();
    }
    x.globalAlpha = 1;
    // yıldız lekeleri: hale halkaları + sarı çekirdek
    for (let i = 0; i < 26; i++) {
      const sx = rnd() * w;
      const sy = 30 + rnd() * (h - 60);
      const r = 6 + rnd() * 12;
      for (let ring = 3; ring >= 0; ring--) {
        x.lineWidth = 3;
        x.strokeStyle = bump
          ? '#C8C8C8'
          : ring === 0
            ? '#F4D35E'
            : `rgba(${ring > 1 ? '160,190,210' : '232,214,130'},0.8)`;
        for (let a = 0; a < Math.PI * 2; a += 0.5) {
          x.beginPath();
          x.arc(sx, sy, r * (0.4 + ring * 0.45), a, a + 0.38);
          x.stroke();
        }
      }
      x.fillStyle = bump ? '#E0E0E0' : '#F8E07A';
      x.beginPath();
      x.arc(sx, sy, r * 0.42, 0, Math.PI * 2);
      x.fill();
    }
    if (bump) return;
    // ağız çevresinde koyu çerçeve
    x.fillStyle = '#141D3A';
    x.fillRect(0, 0, w, 8);
  });
}

/** Sıvalı cephe: sıcak kirli beyaz, hafif çatlaklar, aşınmış lekeler. */
function plasterTexture() {
  return canvasTexture(512, 512, (x, w, h) => {
    const rnd = rng(41);
    x.fillStyle = '#E4D8C4';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 1800; i++) {
      const v = rnd();
      x.fillStyle = v > 0.5 ? `rgba(255,250,240,${rnd() * 0.25})` : `rgba(120,96,70,${rnd() * 0.08})`;
      x.beginPath();
      x.arc(rnd() * w, rnd() * h, 1 + rnd() * 5, 0, Math.PI * 2);
      x.fill();
    }
    // birkaç tuğla görünümlü dökülme
    for (let i = 0; i < 6; i++) {
      const bx = rnd() * w;
      const by = rnd() * h;
      x.fillStyle = 'rgba(150,84,60,0.35)';
      for (let k = 0; k < 4; k++) x.fillRect(bx + (k % 2) * 22, by + Math.floor(k / 2) * 10, 20, 8);
    }
    x.strokeStyle = 'rgba(90,70,50,0.25)';
    x.lineWidth = 1;
    for (let i = 0; i < 8; i++) {
      let px = rnd() * w;
      let py = rnd() * h;
      x.beginPath();
      x.moveTo(px, py);
      for (let k = 0; k < 6; k++) {
        px += (rnd() - 0.5) * 30;
        py += rnd() * 18;
        x.lineTo(px, py);
      }
      x.stroke();
    }
  });
}

/** Ahşap döşeme. */
function floorTexture() {
  return canvasTexture(256, 160, (x, w, h) => {
    const rnd = rng(43);
    const pw = 26;
    for (let i = 0; i < w / pw; i++) {
      const v = 120 + rnd() * 30;
      x.fillStyle = `rgb(${v},${v * 0.72},${v * 0.48})`;
      x.fillRect(i * pw, 0, pw, h);
      x.strokeStyle = 'rgba(60,36,20,0.25)';
      for (let k = 0; k < 5; k++) {
        x.beginPath();
        x.moveTo(i * pw + 3 + rnd() * (pw - 6), 0);
        x.bezierCurveTo(i * pw + rnd() * pw, h / 3, i * pw + rnd() * pw, (2 * h) / 3, i * pw + rnd() * pw, h);
        x.stroke();
      }
      x.fillStyle = 'rgba(40,24,12,0.55)';
      x.fillRect(i * pw, 0, 1.5, h);
      x.fillRect(i * pw, rnd() * h, pw, 1.5);
    }
  });
}

/** Duvar kâğıdı: koyu petrol yeşili, ince altın çizgili desen. */
function wallpaperTexture() {
  return canvasTexture(256, 256, (x, w, h) => {
    x.fillStyle = '#2F4A4E';
    x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(214,180,110,0.28)';
    x.lineWidth = 1;
    for (let i = 0; i < w; i += 16) {
      x.beginPath();
      x.moveTo(i, 0);
      x.lineTo(i, h);
      x.stroke();
    }
    x.fillStyle = 'rgba(214,180,110,0.35)';
    for (let j = 8; j < h; j += 32)
      for (let i = 8; i < w; i += 32) {
        x.beginPath();
        x.moveTo(i, j - 4);
        x.lineTo(i + 3, j);
        x.lineTo(i, j + 4);
        x.lineTo(i - 3, j);
        x.fill();
      }
    // lambri
    x.fillStyle = '#5A3F2C';
    x.fillRect(0, h - 70, w, 70);
    x.fillStyle = 'rgba(255,255,255,0.08)';
    x.fillRect(0, h - 70, w, 3);
    x.strokeStyle = 'rgba(0,0,0,0.25)';
    for (let i = 0; i < w; i += 40) x.strokeRect(i + 5, h - 60, 30, 48);
  });
}

/** Yay takımyıldızı afişi (ince çizgili, minimal). */
function posterTexture() {
  return canvasTexture(160, 220, (x, w, h) => {
    x.fillStyle = '#10182E';
    x.fillRect(0, 0, w, h);
    x.strokeStyle = '#C9A55A';
    x.lineWidth = 2;
    x.strokeRect(8, 8, w - 16, h - 16);
    const pts = [
      [52, 70],
      [72, 60],
      [96, 64],
      [110, 84],
      [96, 108],
      [70, 112],
      [56, 96],
      [118, 50],
      [40, 130],
      [104, 140],
    ];
    x.strokeStyle = 'rgba(220,210,170,0.6)';
    x.lineWidth = 1;
    const links = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 6],
      [6, 0],
      [2, 7],
      [6, 8],
      [4, 9],
    ];
    for (const [a, b] of links) {
      x.beginPath();
      x.moveTo(pts[a][0], pts[a][1]);
      x.lineTo(pts[b][0], pts[b][1]);
      x.stroke();
    }
    x.fillStyle = '#F4E6B0';
    for (const [px, py] of pts) {
      x.beginPath();
      x.arc(px, py, 2.6, 0, Math.PI * 2);
      x.fill();
    }
    x.fillStyle = '#C9A55A';
    x.font = '600 15px Georgia, serif';
    x.textAlign = 'center';
    x.fillText('SAGITTARIUS', w / 2, 178);
    x.font = 'italic 11px Georgia, serif';
    x.fillText('25 · XI', w / 2, 196);
  });
}

/** Tuval: sıcak renklerle yarım kalmış bir natürmort; darbe sayısı arttıkça tamamlanır. */
function paintCanvas(x: CanvasRenderingContext2D, strokes: number) {
  const w = 160;
  const h = 200;
  const rnd = rng(77);
  x.fillStyle = '#EFE6D2';
  x.fillRect(0, 0, w, h);
  // kara kalem taslak
  x.strokeStyle = 'rgba(80,70,60,0.5)';
  x.lineWidth = 1;
  x.beginPath();
  x.ellipse(80, 150, 28, 34, 0, 0, Math.PI * 2);
  x.stroke();
  for (let i = 0; i < 5; i++) {
    x.beginPath();
    x.arc(44 + i * 18, 70 + (i % 2) * 18, 16, 0, Math.PI * 2);
    x.stroke();
  }
  const pal = ['#2E4A7D', '#4A6FA8', '#E3A72F', '#F2C94C', '#C86B2E', '#6E8B3D', '#8B5A2B', '#D8873A'];
  const n = Math.min(strokes, 420);
  for (let i = 0; i < n; i++) {
    const zone = rnd();
    let px: number;
    let py: number;
    let col: string;
    if (zone < 0.35) {
      // arka plan
      px = rnd() * w;
      py = rnd() * 120;
      col = pal[Math.floor(rnd() * 2)];
    } else if (zone < 0.7) {
      // çiçekler
      const f = Math.floor(rnd() * 5);
      const a = rnd() * Math.PI * 2;
      const r = rnd() * 16;
      px = 44 + f * 18 + Math.cos(a) * r;
      py = 70 + (f % 2) * 18 + Math.sin(a) * r;
      col = r < 6 ? '#8B5A2B' : pal[2 + Math.floor(rnd() * 3)];
    } else if (zone < 0.85) {
      px = 52 + rnd() * 56;
      py = 118 + rnd() * 66;
      col = rnd() > 0.5 ? '#D8873A' : '#C86B2E';
    } else {
      px = rnd() * w;
      py = 170 + rnd() * 30;
      col = rnd() > 0.5 ? '#6E8B3D' : '#8B5A2B';
    }
    x.strokeStyle = col;
    x.lineWidth = 3 + rnd() * 3;
    x.lineCap = 'round';
    const a = rnd() * Math.PI * 2;
    x.beginPath();
    x.moveTo(px, py);
    x.lineTo(px + Math.cos(a) * 6, py + Math.sin(a) * 6);
    x.stroke();
  }
}

/** Dizüstü ekranı: koyu editörde kod; hover'da satırlar yazılır. */
const CODE = [
  ['#C792EA', '@Component', '#89DDFF', '({'],
  ['#82AAFF', '  selector:', '#C3E88D', " 'app-zero',"],
  ['#89DDFF', '})', '', ''],
  ['#C792EA', 'export class', '#FFCB6B', ' Zero {'],
  ['#F07178', '  curiosity', '#89DDFF', ' = Infinity;'],
  ['#82AAFF', '  learn', '#89DDFF', '(topic) {'],
  ['#C792EA', '    return', '#C3E88D', ' topic.deep();'],
  ['#89DDFF', '  }', '', ''],
  ['#89DDFF', '}', '', ''],
];
function drawCode(x: CanvasRenderingContext2D, lines: number, blink: boolean) {
  const w = 192;
  const h = 128;
  x.fillStyle = '#1E2230';
  x.fillRect(0, 0, w, h);
  x.fillStyle = '#272C3D';
  x.fillRect(0, 0, w, 12);
  ['#FF6B5A', '#F7C548', '#5BC07A'].forEach((c, i) => {
    x.fillStyle = c;
    x.beginPath();
    x.arc(8 + i * 9, 6, 2.6, 0, Math.PI * 2);
    x.fill();
  });
  x.font = '9px monospace';
  x.textBaseline = 'top';
  const n = Math.min(lines, CODE.length);
  for (let i = 0; i < n; i++) {
    const [c1, t1, c2, t2] = CODE[i];
    x.fillStyle = '#4B5368';
    x.fillText(String(i + 1).padStart(2, ' '), 3, 16 + i * 12);
    x.fillStyle = c1;
    x.fillText(t1, 18, 16 + i * 12);
    if (t2) {
      x.fillStyle = c2;
      x.fillText(t2, 18 + x.measureText(t1).width, 16 + i * 12);
    }
  }
  if (blink) {
    const y = 16 + Math.min(n, CODE.length - 1) * 12;
    x.fillStyle = '#E6E6E6';
    x.fillRect(n >= CODE.length ? 30 : 18, y, 5, 10);
  }
}

/** Kitap ve dergi sırtları. */
function spinesTexture() {
  return canvasTexture(256, 128, (x, w, h) => {
    const rnd = rng(51);
    x.fillStyle = '#3A2A1E';
    x.fillRect(0, 0, w, h);
    const cols = ['#7A2E2E', '#2E4A6E', '#C9A55A', '#3E5E4A', '#8A5A3A', '#D9CBB0', '#5A3F6E', '#B4643E', '#1F2A38'];
    for (const row of [0, 1]) {
      let px = 4;
      const y0 = row * 64 + 4;
      while (px < w - 8) {
        const bw = 6 + rnd() * 12;
        const bh = 40 + rnd() * 18;
        x.fillStyle = cols[Math.floor(rnd() * cols.length)];
        x.fillRect(px, y0 + 58 - bh, bw, bh);
        x.fillStyle = 'rgba(255,255,255,0.18)';
        x.fillRect(px + 1, y0 + 62 - bh, bw - 2, 2);
        x.fillRect(px + 1, y0 + 50, bw - 2, 2);
        px += bw + 1;
        if (rnd() > 0.85) px += 10;
      }
    }
  });
}

/** Tabela: koyu ahşap üstüne altın serif harfler. */
function signTexture() {
  return canvasTexture(256, 96, (x, w, h) => {
    x.fillStyle = '#3B2A1E';
    x.fillRect(0, 0, w, h);
    x.strokeStyle = '#C9A55A';
    x.lineWidth = 3;
    x.strokeRect(8, 8, w - 16, h - 16);
    x.fillStyle = '#E2C27A';
    x.font = '600 48px Georgia, "Times New Roman", serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText('ZERO', w / 2, h / 2 + 3);
  });
}

/** Halı: oval, kenar desenli. */
function rugTexture() {
  return canvasTexture(256, 160, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    x.fillStyle = '#7A2E2E';
    x.beginPath();
    x.ellipse(w / 2, h / 2, w / 2 - 2, h / 2 - 2, 0, 0, Math.PI * 2);
    x.fill();
    x.strokeStyle = '#D9B66E';
    x.lineWidth = 5;
    x.beginPath();
    x.ellipse(w / 2, h / 2, w / 2 - 14, h / 2 - 14, 0, 0, Math.PI * 2);
    x.stroke();
    x.strokeStyle = '#2E4A6E';
    x.lineWidth = 3;
    x.beginPath();
    x.ellipse(w / 2, h / 2, w / 2 - 28, h / 2 - 26, 0, 0, Math.PI * 2);
    x.stroke();
    x.fillStyle = '#D9B66E';
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 8) {
      x.beginPath();
      x.arc(w / 2 + Math.cos(a) * 60, h / 2 + Math.sin(a) * 34, 4, 0, Math.PI * 2);
      x.fill();
    }
  });
}

/* ---------------------------------------------------------------- parçalar */

/** Elektro gitar gövdesi (offset, iki boynuzlu). */
function guitarBody() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.11);
  s.bezierCurveTo(0.075, -0.11, 0.085, -0.04, 0.06, 0.0);
  s.bezierCurveTo(0.05, 0.02, 0.07, 0.06, 0.05, 0.09);
  s.bezierCurveTo(0.04, 0.1, 0.025, 0.07, 0.015, 0.05);
  s.lineTo(-0.015, 0.05);
  s.bezierCurveTo(-0.03, 0.085, -0.05, 0.1, -0.058, 0.075);
  s.bezierCurveTo(-0.07, 0.04, -0.05, 0.02, -0.062, 0.0);
  s.bezierCurveTo(-0.09, -0.05, -0.07, -0.11, 0, -0.11);
  return s;
}

function planeGeo() {
  const g = new THREE.BufferGeometry();
  const v = new Float32Array([
    0, 0, 0.12, -0.08, 0, -0.06, 0, -0.015, -0.04, 0, 0, 0.12, 0, -0.015, -0.04, 0.08, 0, -0.06, 0, 0, 0.12, 0, -0.015,
    -0.04, 0, -0.04, -0.05,
  ]);
  g.setAttribute('position', new THREE.BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
}

export default function create(): Character {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);

  /* ---------- malzemeler ---------- */
  const tex = (map: THREE.Texture, rough = 0.85) =>
    new THREE.MeshStandardMaterial({ map, roughness: rough, metalness: 0 });
  const mPlaster = tex(plasterTexture(), 0.9);
  const mWood = clay('#7A5236');
  const mWoodDk = clay('#4A3020');
  const mWoodLt = clay('#A87C55');
  const mBrass = clay('#C9A55A', { rough: 0.45 });
  const mIron = clay('#2A2C30');
  const mIronLt = clay('#55595F');
  const mCream = clay('#EFE6D2');
  const mStone = clay('#BFB3A0');
  const mTerracotta = clay('#B4643E');
  const mLeaf = clay('#4E7A45');
  const mLeafLt = clay('#6E9A55');
  const mRed = clay('#9E3A33');
  const mOchre = clay('#D9A441');
  const mLilac = clay('#8C7BB8');
  const mCatFur = clay('#3A3536');
  const mCatLt = clay('#D8CFC6');
  const mCushion = clay('#2E4A6E');
  const mGuitar = clay('#B33A2E', { rough: 0.4 });
  const mPick = clay('#E9E2D2', { rough: 0.5 });
  const mFabric = clay('#C9B79A');
  const mCeil = clay('#3A3028');
  const mChrome = clay('#C9CED6', { rough: 0.35 });
  const mLaptop = clay('#9AA0A8', { rough: 0.45 });

  /* ---------- ölçüler ---------- */
  const R = 0.95;
  const PR = 0.7;
  const PZ = Math.sqrt(R * R - PR * PR);
  const HW = 0.44; // kemerin yarı genişliği
  const F = -0.34; // zemin
  const SPR = 0.1; // kemerin başladığı yükseklik
  const ARY = 0.34; // kemerin dikey yarıçapı
  const ZB = 0.12; // arka duvar
  const DEPTH = PZ - ZB;
  const ZC = (PZ + ZB) / 2;
  const bake = new Baker();
  const archPath = <T extends THREE.Path>(p: T, hw: number, f: number, spr: number, ary: number) => {
    p.moveTo(-hw, f);
    p.lineTo(hw, f);
    p.lineTo(hw, spr);
    p.absellipse(0, spr, hw, ary, 0, Math.PI, false, 0);
    p.lineTo(-hw, f);
    return p;
  };

  /* ---------- gövde: yıldızlı gece ---------- */
  const skyBump = skyTexture(true);
  skyBump.colorSpace = THREE.NoColorSpace;
  const hullMat = new THREE.MeshStandardMaterial({
    map: skyTexture(false),
    bumpMap: skyBump,
    bumpScale: 2.2,
    roughness: 0.75,
    metalness: 0,
    emissive: '#18264F',
    emissiveIntensity: 0.45,
  });
  root.add(new THREE.Mesh(cutSphere(R, PR, new THREE.Vector3(0, 0, 1)), hullMat));

  /* ---------- cephe: sıva, kemerli pencere, taş söve ---------- */
  const fs = new THREE.Shape();
  fs.absarc(0, 0, PR - 0.012, 0, Math.PI * 2, false);
  fs.holes.push(archPath(new THREE.Path(), HW, F, SPR, ARY));
  const facadeGeo = extrude(fs, 0.05, 0.008, 56);
  // ekstrüzyonun uv'si birim değil: düzlemsel yeniden eşle
  {
    const pos = facadeGeo.attributes.position;
    const uv = facadeGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 1.4 + 0.5, pos.getY(i) / 1.4 + 0.5);
  }
  bake.put(mPlaster, facadeGeo, 0, 0, PZ - 0.02);
  bake.put(mWoodDk, new THREE.TorusGeometry(PR - 0.004, 0.026, 10, 72), 0, 0, PZ - 0.012);
  bake.put(mIron, new THREE.CylinderGeometry(PR + 0.004, PR + 0.004, 0.07, 64, 1, true), 0, 0, PZ - 0.05, Math.PI / 2);
  // taş söve: kemeri çevreleyen kalın çerçeve + kilit taşı
  const sv = new THREE.Shape();
  archPath(sv, HW + 0.05, F - 0.03, SPR, ARY + 0.05);
  sv.holes.push(archPath(new THREE.Path(), HW, F, SPR, ARY));
  bake.put(mStone, extrude(sv, 0.025, 0.008, 40), 0, 0, PZ + 0.02);
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * Math.PI;
    const ex = Math.cos(a) * (HW + 0.025);
    const ey = SPR + Math.sin(a) * (ARY + 0.025);
    bake.put(mWoodDk, rbox(0.006, 0.05, 0.03, 0.002), ex, ey, PZ + 0.022, 0, 0, a - Math.PI / 2);
  }
  bake.put(mStone, rbox(0.07, 0.08, 0.04, 0.01), 0, SPR + ARY + 0.035, PZ + 0.03);
  // pencere eşiği + çiçek saksısı
  bake.put(mStone, rbox(HW * 2 + 0.14, 0.03, 0.08, 0.01), 0, F - 0.045, PZ + 0.04);
  bake.put(mTerracotta, rbox(0.5, 0.06, 0.07, 0.01), 0, F - 0.095, PZ + 0.045);
  bake.put(mWoodDk, rbox(0.48, 0.006, 0.06, 0.002), 0, F - 0.064, PZ + 0.045);
  {
    const rnd = rng(3);
    for (let i = 0; i < 16; i++) {
      const fx = -0.22 + (i / 15) * 0.44 + (rnd() - 0.5) * 0.02;
      const fy = F - 0.05 + rnd() * 0.04;
      bake.put(
        rnd() > 0.5 ? mLeaf : mLeafLt,
        new THREE.SphereGeometry(0.022, 8, 6),
        fx,
        fy,
        PZ + 0.05 + (rnd() - 0.5) * 0.03,
        0,
        0,
        0,
        [1, 0.8, 0.8],
      );
      if (i % 2 === 0)
        bake.put(i % 4 ? mOchre : mRed, new THREE.IcosahedronGeometry(0.012, 0), fx, fy + 0.025, PZ + 0.07);
    }
  }
  // asılı tabela
  bake.put(mIron, rbox(0.18, 0.008, 0.008, 0.002), -0.44, 0.42, PZ + 0.08, 0, 0, 0);
  bake.put(mIron, rbox(0.008, 0.008, 0.08, 0.002), -0.52, 0.42, PZ + 0.04);
  const signG = new THREE.Group();
  signG.position.set(-0.4, 0.42, PZ + 0.08);
  root.add(signG);
  for (const sx of [-0.045, 0.045]) {
    const ch = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.04, 4), mIronLt);
    ch.position.set(sx, -0.02, 0);
    signG.add(ch);
  }
  const sign = new THREE.Mesh(rbox(0.14, 0.055, 0.012, 0.004), [mWoodDk]);
  sign.position.y = -0.065;
  signG.add(sign);
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(0.135, 0.05), tex(signTexture(), 0.6));
  signFace.position.set(0, -0.065, 0.0065);
  signG.add(signFace);
  // fenerler
  const lanterns = [-1, 1].map((sx) => {
    const lx = sx * (HW + 0.13);
    const ly = 0.0;
    bake.put(mIron, rbox(0.02, 0.06, 0.012, 0.004), lx, ly + 0.07, PZ + 0.03);
    bake.put(mIron, rbox(0.008, 0.008, 0.05, 0.002), lx, ly + 0.08, PZ + 0.06);
    bake.put(mIron, new THREE.ConeGeometry(0.035, 0.03, 4), lx, ly + 0.055, PZ + 0.085, 0, Math.PI / 4);
    bake.put(mIron, rbox(0.05, 0.008, 0.05, 0.002), lx, ly - 0.035, PZ + 0.085);
    for (const [dx, dz] of [
      [-0.022, -0.022],
      [0.022, -0.022],
      [-0.022, 0.022],
      [0.022, 0.022],
    ])
      bake.put(mIron, new THREE.CylinderGeometry(0.003, 0.003, 0.07, 4), lx + dx, ly + 0.005, PZ + 0.085 + dz);
    const mat = new THREE.MeshBasicMaterial({ color: WARM, transparent: true, opacity: 0.9 });
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.065, 0.04), mat);
    glass.position.set(lx, ly + 0.005, PZ + 0.085);
    root.add(glass);
    const h = halo(WARM, 0.32, 0.4);
    h.position.set(lx, ly + 0.005, PZ + 0.11);
    root.add(h);
    return { mat, h };
  });

  /* ---------- oda ---------- */
  const floorG = new THREE.PlaneGeometry(HW * 2, DEPTH);
  bake.put(tex(floorTexture(), 0.8), floorG, 0, F, ZC, -Math.PI / 2);
  const mPaper = tex(wallpaperTexture(), 0.9);
  // arka duvar: kemer biçimli, ortasında yuvarlak pencere
  const bw = new THREE.Shape();
  archPath(bw, HW, F, SPR, ARY);
  const owin = new THREE.Path();
  owin.absarc(0.08, 0.2, 0.1, 0, Math.PI * 2, true);
  bw.holes.push(owin);
  const bwG = new THREE.ShapeGeometry(bw, 40);
  {
    const pos = bwG.attributes.position;
    const uv = bwG.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + HW) / (HW * 2), (pos.getY(i) - F) / (SPR + ARY - F));
  }
  bake.put(mPaper, bwG, 0, 0, ZB);
  bake.put(mPaper, new THREE.PlaneGeometry(DEPTH, SPR - F), -HW, (SPR + F) / 2, ZC, 0, Math.PI / 2);
  bake.put(mPaper, new THREE.PlaneGeometry(DEPTH, SPR - F), HW, (SPR + F) / 2, ZC, 0, -Math.PI / 2);
  // tonoz tavan
  const vault = new THREE.CylinderGeometry(HW, HW, DEPTH, 32, 1, true, Math.PI / 2, Math.PI);
  bake.put(
    new THREE.MeshStandardMaterial({ color: '#3A3028', roughness: 0.9, side: THREE.BackSide }),
    vault,
    0,
    SPR,
    ZC,
    Math.PI / 2,
    0,
    0,
    [1, 1, ARY / HW],
  );
  // tavan kirişleri
  for (const bz of [ZB + 0.1, ZB + 0.3]) {
    for (let i = 0; i < 12; i++) {
      const a0 = (i / 12) * Math.PI;
      const a1 = ((i + 1) / 12) * Math.PI;
      const am = (a0 + a1) / 2;
      const len = Math.hypot((Math.cos(a1) - Math.cos(a0)) * HW, (Math.sin(a1) - Math.sin(a0)) * ARY);
      const ang = Math.atan2((Math.sin(a1) - Math.sin(a0)) * ARY, (Math.cos(a1) - Math.cos(a0)) * HW);
      bake.put(
        mWoodDk,
        rbox(len + 0.004, 0.018, 0.022, 0.003),
        Math.cos(am) * (HW - 0.01),
        SPR + Math.sin(am) * (ARY - 0.01),
        bz,
        0,
        0,
        ang,
      );
    }
  }
  // yuvarlak pencere: gökyüzü + çerçeve + kayıtlar
  const winSkyMat = new THREE.MeshBasicMaterial({
    map: canvasTexture(128, 128, (x, w, h) => {
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#0E1838');
      g.addColorStop(1, '#2A3F78');
      x.fillStyle = g;
      x.fillRect(0, 0, w, h);
      const rnd = rng(8);
      for (let i = 0; i < 40; i++) {
        x.fillStyle = `rgba(255,240,200,${0.4 + rnd() * 0.6})`;
        x.fillRect(rnd() * w, rnd() * h, 1.5, 1.5);
      }
      x.fillStyle = '#F4E6B0';
      x.beginPath();
      x.arc(88, 36, 12, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = '#0E1838';
      x.beginPath();
      x.arc(94, 32, 11, 0, Math.PI * 2);
      x.fill();
    }),
  });
  const winSky = new THREE.Mesh(new THREE.CircleGeometry(0.1, 32), winSkyMat);
  winSky.position.set(0.08, 0.2, ZB - 0.01);
  root.add(winSky);
  bake.put(mWood, new THREE.TorusGeometry(0.1, 0.012, 8, 40), 0.08, 0.2, ZB + 0.004);
  bake.put(mWood, rbox(0.2, 0.008, 0.008, 0.002), 0.08, 0.2, ZB + 0.004);
  bake.put(mWood, rbox(0.008, 0.2, 0.008, 0.002), 0.08, 0.2, ZB + 0.004);
  // afiş
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1375), tex(posterTexture(), 0.7));
  poster.position.set(-0.22, 0.16, ZB + 0.004);
  root.add(poster);
  bake.put(mWoodDk, rbox(0.108, 0.146, 0.006, 0.002), -0.22, 0.16, ZB + 0.001);
  // ışık zinciri: kemer boyunca sarkan ampuller
  const BULBS = 13;
  const bulbGeo = new THREE.SphereGeometry(0.009, 8, 6);
  const bulbs = new THREE.InstancedMesh(bulbGeo, new THREE.MeshBasicMaterial({ color: '#FFFFFF' }), BULBS);
  const bulbHalo = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.06, 0.06),
    new THREE.MeshBasicMaterial({
      map: (halo('#fff', 1).material as THREE.SpriteMaterial).map,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
    BULBS,
  );
  bulbHalo.renderOrder = 3;
  {
    const wire: THREE.Vector3[] = [];
    const d = new THREE.Object3D();
    for (let i = 0; i < BULBS; i++) {
      const u = i / (BULBS - 1);
      const a = Math.PI * (0.92 - u * 0.84);
      const px = Math.cos(a) * (HW - 0.04);
      const py = SPR + Math.sin(a) * (ARY - 0.05) - Math.sin(u * Math.PI * 4) * 0.012 - 0.02;
      wire.push(new THREE.Vector3(px, py + 0.008, PZ - 0.035));
      d.position.set(px, py - 0.004, PZ - 0.035);
      d.updateMatrix();
      bulbs.setMatrixAt(i, d.matrix);
      d.position.z += 0.01;
      d.updateMatrix();
      bulbHalo.setMatrixAt(i, d.matrix);
    }
    bake.put(mIron, tube(wire, 0.0018, 80, 4));
  }
  root.add(bulbs, bulbHalo);
  // sarkıt lamba
  const PLX = -0.08;
  const PLZ = ZC - 0.02;
  bake.put(mIron, new THREE.CylinderGeometry(0.002, 0.002, 0.16, 4), PLX, SPR + ARY - 0.1, PLZ);
  bake.put(mBrass, new THREE.CylinderGeometry(0.02, 0.06, 0.05, 20, 1, true), PLX, SPR + ARY - 0.19, PLZ);
  const pBulbMat = new THREE.MeshBasicMaterial({ color: LAMP });
  const pBulb = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), pBulbMat);
  pBulb.position.set(PLX, SPR + ARY - 0.21, PLZ);
  root.add(pBulb);
  const pHalo = halo(LAMP, 0.4, 0.4);
  pHalo.position.set(PLX, SPR + ARY - 0.22, PLZ + 0.03);
  root.add(pHalo);
  const pConeMat = glow(LAMP, 0.12);
  pConeMat.map = fadeTexture();
  pConeMat.side = THREE.DoubleSide;
  const PCH = SPR + ARY - 0.22 - F;
  const pCone = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.26, PCH, 24, 1, true), pConeMat);
  pCone.position.set(PLX, F + PCH / 2, PLZ);
  pCone.renderOrder = 2;
  root.add(pCone);

  /* ---------- halı ---------- */
  const rug = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.26),
    new THREE.MeshStandardMaterial({ map: rugTexture(), transparent: true, roughness: 0.95 }),
  );
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(-0.04, F + 0.002, ZC + 0.04);
  root.add(rug);

  /* ---------- sol: kitaplık ---------- */
  const SHX = -HW + 0.06;
  const SHH = 0.42;
  bake.put(mWoodDk, rbox(0.1, SHH, 0.012, 0.003), SHX, F + SHH / 2, ZB + 0.012);
  for (const sz of [-1, 1]) bake.put(mWood, rbox(0.012, SHH, 0.2, 0.003), SHX + sz * 0.05, F + SHH / 2, ZB + 0.1);
  for (let i = 0; i < 4; i++) bake.put(mWood, rbox(0.1, 0.012, 0.2, 0.003), SHX, F + 0.006 + i * 0.135, ZB + 0.1);
  const spines = tex(spinesTexture(), 0.8);
  for (let i = 0; i < 3; i++) {
    const sp = new THREE.Mesh(new THREE.PlaneGeometry(0.088, 0.12), spines);
    sp.position.set(SHX, F + 0.072 + i * 0.135, ZB + 0.17);
    if (i === 1) sp.scale.x = -1;
    root.add(sp);
  }
  // rafın tepesinde plak ve küçük saksı
  bake.put(
    mIron,
    new THREE.CylinderGeometry(0.05, 0.05, 0.004, 32),
    SHX + 0.0,
    F + SHH + 0.03,
    ZB + 0.08,
    0,
    0,
    Math.PI / 2 - 0.25,
  );
  bake.put(
    mRed,
    new THREE.CylinderGeometry(0.016, 0.016, 0.005, 16),
    SHX + 0.002,
    F + SHH + 0.03,
    ZB + 0.08,
    0,
    0,
    Math.PI / 2 - 0.25,
  );
  bake.put(mTerracotta, new THREE.CylinderGeometry(0.018, 0.014, 0.03, 12), SHX, F + SHH + 0.022, ZB + 0.17);
  for (let i = 0; i < 5; i++)
    bake.put(
      mLeaf,
      new THREE.SphereGeometry(0.012, 6, 5),
      SHX + Math.cos(i) * 0.012,
      F + SHH + 0.045 + (i % 2) * 0.01,
      ZB + 0.17 + Math.sin(i) * 0.012,
      0,
      0,
      0,
      [0.5, 1.4, 0.4],
    );

  /* ---------- masa + dizüstü ---------- */
  const DX = -0.08;
  const DY = F + 0.17;
  const DZ = ZB + 0.09;
  bake.put(mWood, rbox(0.34, 0.02, 0.14, 0.005), DX, DY, DZ);
  for (const [lx, lz] of [
    [-0.155, -0.055],
    [0.155, -0.055],
    [-0.155, 0.055],
    [0.155, 0.055],
  ])
    bake.put(mWoodDk, new THREE.CylinderGeometry(0.008, 0.006, DY - F, 8), DX + lx, (DY + F) / 2, DZ + lz);
  // dizüstü: taban + açık kapak + ekran
  bake.put(mLaptop, rbox(0.16, 0.008, 0.11, 0.004), DX - 0.02, DY + 0.014, DZ + 0.01);
  bake.put(mIron, new THREE.PlaneGeometry(0.14, 0.06), DX - 0.02, DY + 0.0185, DZ + 0.0, -Math.PI / 2);
  const lid = new THREE.Group();
  lid.position.set(DX - 0.02, DY + 0.018, DZ - 0.045);
  lid.rotation.x = -0.28;
  root.add(lid);
  const lidBack = new THREE.Mesh(rbox(0.16, 0.105, 0.006, 0.004), mLaptop);
  lidBack.position.y = 0.052;
  lid.add(lidBack);
  const codeCanvas = document.createElement('canvas');
  codeCanvas.width = 192;
  codeCanvas.height = 128;
  const cx = codeCanvas.getContext('2d')!;
  const codeTex = new THREE.CanvasTexture(codeCanvas);
  codeTex.colorSpace = THREE.SRGBColorSpace;
  const codeMat = new THREE.MeshBasicMaterial({ map: codeTex });
  const codeScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.144, 0.094), codeMat);
  codeScreen.position.set(0, 0.053, 0.0035);
  lid.add(codeScreen);
  const scrHalo = halo('#8FB0FF', 0.22, 0.15);
  scrHalo.position.set(DX - 0.02, DY + 0.07, DZ);
  root.add(scrHalo);
  // fincan, defter, kalem
  bake.put(mCream, new THREE.CylinderGeometry(0.016, 0.014, 0.034, 16), DX + 0.11, DY + 0.027, DZ + 0.03);
  bake.put(mWoodDk, new THREE.CircleGeometry(0.014, 16), DX + 0.11, DY + 0.0435, DZ + 0.03, -Math.PI / 2);
  bake.put(
    mCream,
    new THREE.TorusGeometry(0.01, 0.003, 6, 12, Math.PI),
    DX + 0.127,
    DY + 0.028,
    DZ + 0.03,
    0,
    0,
    -Math.PI / 2,
  );
  bake.put(mRed, rbox(0.07, 0.008, 0.09, 0.003), DX + 0.1, DY + 0.014, DZ - 0.03, 0, 0.3);
  bake.put(mCream, rbox(0.064, 0.002, 0.084, 0.001), DX + 0.1, DY + 0.019, DZ - 0.03, 0, 0.3);
  bake.put(
    mOchre,
    new THREE.CylinderGeometry(0.003, 0.003, 0.07, 6),
    DX + 0.1,
    DY + 0.022,
    DZ - 0.03,
    Math.PI / 2,
    0,
    0.9,
  );
  // sandalye (arkası bize dönük)
  const CHX = DX - 0.02;
  const CHZ = DZ + 0.13;
  bake.put(mWoodDk, rbox(0.1, 0.012, 0.09, 0.004), CHX, F + 0.1, CHZ);
  for (const [lx, lz] of [
    [-0.042, -0.038],
    [0.042, -0.038],
    [-0.042, 0.038],
    [0.042, 0.038],
  ])
    bake.put(mWoodDk, new THREE.CylinderGeometry(0.005, 0.005, 0.1, 6), CHX + lx, F + 0.05, CHZ + lz);
  for (const lx of [-0.042, 0.042])
    bake.put(mWoodDk, new THREE.CylinderGeometry(0.005, 0.005, 0.12, 6), CHX + lx, F + 0.16, CHZ + 0.04);
  bake.put(mWood, rbox(0.1, 0.035, 0.008, 0.004), CHX, F + 0.2, CHZ + 0.04);
  // sandalyeye atılmış hırka
  bake.put(mLilac, rbox(0.1, 0.05, 0.012, 0.01), CHX, F + 0.17, CHZ + 0.048, 0.15);

  /* ---------- sağ: şövale + tuval ---------- */
  const EX = 0.24;
  const EZ = ZB + 0.12;
  const easel = new THREE.Group();
  easel.position.set(EX, F, EZ);
  easel.rotation.y = -0.35;
  root.add(easel);
  const legG = new THREE.CylinderGeometry(0.006, 0.006, 0.46, 6);
  for (const [lx, lz, rz, rx] of [
    [-0.055, 0.02, -0.12, 0.08],
    [0.055, 0.02, 0.12, 0.08],
    [0, -0.07, 0, -0.25],
  ]) {
    const l = new THREE.Mesh(legG, mWoodLt);
    l.position.set(lx, 0.22, lz);
    l.rotation.set(rx, 0, rz);
    easel.add(l);
  }
  const ledge = new THREE.Mesh(rbox(0.16, 0.01, 0.025, 0.003), mWoodLt);
  ledge.position.set(0, 0.14, 0.04);
  easel.add(ledge);
  const paintC = document.createElement('canvas');
  paintC.width = 160;
  paintC.height = 200;
  const px2 = paintC.getContext('2d')!;
  let strokes = 160;
  paintCanvas(px2, strokes);
  const paintTex = new THREE.CanvasTexture(paintC);
  paintTex.colorSpace = THREE.SRGBColorSpace;
  const canvasBoard = new THREE.Mesh(rbox(0.15, 0.19, 0.012, 0.002), mCream);
  canvasBoard.position.set(0, 0.24, 0.04);
  canvasBoard.rotation.x = -0.1;
  easel.add(canvasBoard);
  const paint = new THREE.Mesh(
    new THREE.PlaneGeometry(0.145, 0.185),
    new THREE.MeshStandardMaterial({ map: paintTex, roughness: 0.7 }),
  );
  paint.position.set(0, 0, 0.0065);
  canvasBoard.add(paint);
  // palet ve fırçalar taburede
  bake.put(mWoodDk, new THREE.CylinderGeometry(0.035, 0.035, 0.01, 18), EX + 0.12, F + 0.11, EZ + 0.12);
  for (const a of [0.4, 2.4, 4.4])
    bake.put(
      mWoodDk,
      new THREE.CylinderGeometry(0.004, 0.004, 0.11, 5),
      EX + 0.12 + Math.cos(a) * 0.025,
      F + 0.055,
      EZ + 0.12 + Math.sin(a) * 0.025,
    );
  bake.put(
    mWoodLt,
    new THREE.CylinderGeometry(0.03, 0.03, 0.004, 20),
    EX + 0.12,
    F + 0.118,
    EZ + 0.12,
    0,
    0,
    0,
    [1, 1, 0.75],
  );
  ['#2E4A7D', '#E3A72F', '#C86B2E', '#EFE6D2', '#6E8B3D'].forEach((c, i) => {
    const a = i * 1.1;
    bake.put(
      clay(c),
      new THREE.SphereGeometry(0.006, 6, 4),
      EX + 0.12 + Math.cos(a) * 0.018,
      F + 0.121,
      EZ + 0.12 + Math.sin(a) * 0.014,
      0,
      0,
      0,
      [1, 0.4, 1],
    );
  });
  bake.put(mTerracotta, new THREE.CylinderGeometry(0.012, 0.01, 0.03, 10), EX + 0.07, F + 0.015, EZ + 0.15);
  for (let i = 0; i < 3; i++)
    bake.put(
      mWoodLt,
      new THREE.CylinderGeometry(0.0025, 0.0025, 0.07, 5),
      EX + 0.07 + (i - 1) * 0.004,
      F + 0.05,
      EZ + 0.15,
      (i - 1) * 0.15,
      0,
      (i - 1) * 0.2,
    );

  /* ---------- gitar sehpada ---------- */
  const guitar = new THREE.Group();
  guitar.position.set(0.3, F + 0.1, ZC + 0.12);
  guitar.rotation.set(-0.12, -0.5, -0.12);
  root.add(guitar);
  const gBody = new THREE.Mesh(
    new THREE.ExtrudeGeometry(guitarBody(), {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 2,
      curveSegments: 18,
    }).translate(0, 0, -0.011),
    mGuitar,
  );
  guitar.add(gBody);
  const pg = new THREE.Mesh(
    new THREE.ShapeGeometry(guitarBody(), 12).scale(0.7, 0.7, 1).translate(0.008, -0.02, 0),
    mPick,
  );
  pg.position.z = 0.0155;
  guitar.add(pg);
  const neck = new THREE.Mesh(rbox(0.018, 0.17, 0.012, 0.004), mWoodLt);
  neck.position.set(0, 0.13, 0.006);
  guitar.add(neck);
  const head = new THREE.Mesh(rbox(0.026, 0.05, 0.01, 0.004), mWoodDk);
  head.position.set(0.004, 0.235, 0.004);
  head.rotation.z = -0.08;
  guitar.add(head);
  for (let i = 0; i < 2; i++) {
    const pu = new THREE.Mesh(rbox(0.034, 0.012, 0.006, 0.002), mIron);
    pu.position.set(0, -0.045 + i * 0.04, 0.019);
    guitar.add(pu);
  }
  const strMat = new THREE.MeshBasicMaterial({ color: '#E8E2D0' });
  const strings: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.0007, 0.0007, 0.3, 3), strMat);
    st.position.set(-0.006 + i * 0.004, 0.08, 0.0175);
    guitar.add(st);
    strings.push(st);
  }
  // sehpa
  bake.put(mIron, new THREE.CylinderGeometry(0.003, 0.003, 0.12, 5), 0.3, F + 0.06, ZC + 0.09, 0.3);
  for (const a of [0.5, 2.6, 4.7])
    bake.put(
      mIron,
      new THREE.CylinderGeometry(0.003, 0.003, 0.06, 4),
      0.3 + Math.cos(a) * 0.02,
      F + 0.02,
      ZC + 0.11 + Math.sin(a) * 0.02,
      Math.sin(a) * 0.7,
      0,
      -Math.cos(a) * 0.7,
    );

  /* ---------- kedi minderinde ---------- */
  const CTX = -0.2;
  const CTZ = ZC + 0.12;
  bake.put(mCushion, new THREE.CylinderGeometry(0.075, 0.08, 0.03, 24), CTX, F + 0.015, CTZ, 0, 0, 0);
  bake.put(mCushion, new THREE.TorusGeometry(0.07, 0.016, 8, 24), CTX, F + 0.03, CTZ, Math.PI / 2);
  const cat = new THREE.Group();
  cat.position.set(CTX, F + 0.05, CTZ);
  cat.rotation.y = 0.5;
  root.add(cat);
  const catBody = new THREE.Mesh(new THREE.SphereGeometry(0.05, 18, 12), mCatFur);
  catBody.scale.set(1.15, 0.58, 0.85);
  cat.add(catBody);
  const catHead = new THREE.Group();
  catHead.position.set(0.045, 0.008, 0.03);
  cat.add(catHead);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(0.026, 14, 10), mCatFur);
  hd.scale.set(1, 0.85, 0.95);
  catHead.add(hd);
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), mCatLt);
  muzzle.position.set(0.016, -0.007, 0.012);
  muzzle.scale.set(1, 0.7, 0.9);
  catHead.add(muzzle);
  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.018, 4), mCatFur);
    ear.position.set(-0.002, 0.022, s * 0.013);
    ear.rotation.set(s * 0.3, 0, -0.15);
    catHead.add(ear);
    const eye = new THREE.Mesh(rbox(0.002, 0.0015, 0.007, 0.0006), mIron);
    eye.position.set(0.022, 0.004, s * 0.009 + 0.004);
    catHead.add(eye);
  }
  const tailPts = [
    new THREE.Vector3(-0.05, -0.005, 0),
    new THREE.Vector3(-0.06, -0.01, 0.04),
    new THREE.Vector3(-0.02, -0.015, 0.06),
    new THREE.Vector3(0.03, -0.015, 0.055),
  ];
  const tail = new THREE.Mesh(tube(tailPts, 0.008, 20, 6), mCatFur);
  cat.add(tail);
  const catChest = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 8), mCatLt);
  catChest.position.set(0.03, -0.012, 0.035);
  cat.add(catChest);

  /* ---------- dış: seyir terası + teleskop ---------- */
  const TF = frame(V(0.12, 1, 0.05), R - 0.03, new THREE.Vector3(0, 0, -1));
  bake.frame.copy(TF);
  bake.put(mWoodDk, new THREE.CylinderGeometry(0.26, 0.26, 0.03, 32), 0, 0, 0.03, Math.PI / 2);
  bake.put(mWood, new THREE.CylinderGeometry(0.25, 0.25, 0.012, 32), 0, 0, 0.05, Math.PI / 2);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    bake.put(
      mIron,
      new THREE.CylinderGeometry(0.004, 0.004, 0.09, 5),
      Math.cos(a) * 0.24,
      Math.sin(a) * 0.24,
      0.1,
      Math.PI / 2,
    );
  }
  bake.put(mIron, new THREE.TorusGeometry(0.24, 0.006, 6, 48), 0, 0, 0.145);
  bake.put(mIron, new THREE.TorusGeometry(0.24, 0.004, 6, 48), 0, 0, 0.1);
  // tripod
  for (const a of [0.3, 2.4, 4.5])
    bake.put(
      mIronLt,
      new THREE.CylinderGeometry(0.005, 0.005, 0.14, 5),
      Math.cos(a) * 0.035,
      Math.sin(a) * 0.035,
      0.12,
      Math.PI / 2 + Math.sin(a) * 0.35,
      0,
      -Math.cos(a) * 0.35,
    );
  const scope = new THREE.Group();
  place(scope, TF.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.19)));
  root.add(scope);
  const scopeTilt = new THREE.Group();
  scope.add(scopeTilt);
  const tubeM = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.02, 0.2, 18), mBrass);
  tubeM.position.y = 0.03;
  scopeTilt.add(tubeM);
  const lensRing = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.025, 18), mWoodDk);
  lensRing.position.y = 0.12;
  scopeTilt.add(lensRing);
  const eyepiece = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.04, 8), mIron);
  eyepiece.position.y = -0.085;
  scopeTilt.add(eyepiece);
  const lensMat = new THREE.MeshBasicMaterial({ color: '#9FC2FF', transparent: true, opacity: 0.8 });
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.026, 18), lensMat);
  lens.rotation.x = -Math.PI / 2;
  lens.position.y = 0.1326;
  scopeTilt.add(lens);
  // merdiven: sol yandan terasa
  bake.frame.identity();
  {
    const a0 = V(-0.75, 0.3, -0.45);
    const a1 = V(-0.22, 0.97, -0.1);
    const railL: THREE.Vector3[] = [];
    const railR: THREE.Vector3[] = [];
    const STEPS = 9;
    for (let i = 0; i <= STEPS; i++) {
      const d = a0
        .clone()
        .lerp(a1, i / STEPS)
        .normalize();
      const tg = a1.clone().sub(a0).normalize();
      const sd = new THREE.Vector3().crossVectors(d, tg).normalize();
      const base = d.clone().multiplyScalar(R + 0.04);
      railL.push(base.clone().addScaledVector(sd, 0.04));
      railR.push(base.clone().addScaledVector(sd, -0.04));
      if (i > 0 && i < STEPS) {
        const m = new THREE.Matrix4().makeBasis(sd, tg, d).setPosition(base);
        bake.putM(mWood, rbox(0.08, 0.008, 0.01, 0.002), m);
      }
    }
    bake.put(mWoodDk, tube(railL, 0.006, 24, 5));
    bake.put(mWoodDk, tube(railR, 0.006, 24, 5));
  }
  // arka: küçük baca (atölye sobası) ve dumanı
  const CF = frame(V(-0.35, 0.65, -0.65), R - 0.02);
  bake.frame.copy(CF);
  bake.put(mTerracotta, rbox(0.08, 0.08, 0.16, 0.008), 0, 0, 0.08);
  bake.put(mIron, rbox(0.1, 0.1, 0.015, 0.004), 0, 0, 0.165);
  bake.frame.identity();
  const smokeTip = new THREE.Vector3().setFromMatrixPosition(
    CF.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.18)),
  );
  const smokeMat = new THREE.MeshStandardMaterial({ color: '#C9CDD6', roughness: 1, transparent: true, opacity: 0.85 });
  const smoke = [0, 1, 2, 3, 4].map(() => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.03, 1), smokeMat);
    root.add(m);
    return m;
  });
  // arka-sağ: yuvarlak lomboz pencere (ışık sızar)
  const PF2 = frame(V(0.85, -0.15, -0.5), R);
  bake.frame.copy(PF2);
  bake.put(mBrass, new THREE.TorusGeometry(0.075, 0.014, 8, 32), 0, 0, 0.005);
  bake.frame.identity();
  const portMat = new THREE.MeshBasicMaterial({ color: WARM, transparent: true, opacity: 0.85 });
  const port = new THREE.Mesh(new THREE.CircleGeometry(0.07, 28), portMat);
  place(port, PF2.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.002)));
  root.add(port);
  bake.build(root);

  /* ---------- yörünge: kâğıt uçak ---------- */
  const orbit = new THREE.Group();
  orbit.rotation.set(0.35, 0, -0.25);
  root.add(orbit);
  const plane = new THREE.Group();
  orbit.add(plane);
  const paperMat = new THREE.MeshStandardMaterial({ color: '#F4EFE4', roughness: 0.9, side: THREE.DoubleSide });
  const planeMesh = new THREE.Mesh(planeGeo(), paperMat);
  planeMesh.scale.setScalar(1.3);
  plane.add(planeMesh);
  // uçağın ardındaki kesik iz
  const TRAIL = 18;
  const trail = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.006, 6, 4),
    new THREE.MeshBasicMaterial({ color: '#C9A55A', transparent: true, opacity: 0.7 }),
    TRAIL,
  );
  orbit.add(trail);

  /* ================= durum ================= */
  const DUR = 4;
  const YAW0 = -0.3;
  const shot = new OneShot(DUR);
  let orbA = 0.8;
  let scanA = 0;
  let typeAcc = 0;
  let codeLines = 2;
  let codeHold = 0;
  let lastCodeKey = '';
  let strokeAcc = 0;
  const bulbC = new THREE.Color();
  const warmC = new THREE.Color(WARM);
  const dimC = new THREE.Color('#5A4020');
  const black = new THREE.Color(0, 0, 0);
  const dummy = new THREE.Object3D();
  const OR = 1.38;
  drawCode(cx, codeLines, true);
  codeTex.needsUpdate = true;

  const show = aboutShow(root);
  return {
    group,
    poke() {
      shot.start();
    },
    update(s) {
      const { dt, t, night, reduce } = s;
      const hv = s.hover;
      const rm = reduce ? 0.2 : 1;
      const p = shot.tick(dt);
      const poking = p >= 0;
      const tau = poking ? p * DUR : -1;
      const boost = poking ? smooth(0, 0.4, tau) * (1 - smooth(2.6, 3.4, tau)) : 0;
      const warm = 0.75 + hv * 0.25 + night * 0.25;

      // ---- ışık zinciri: boşta yavaş dalga, tıklamada sırayla yanma ----
      for (let i = 0; i < BULBS; i++) {
        let on = 0.65 + 0.35 * Math.sin(t * 1.4 - i * 0.7);
        if (poking) {
          const k = smooth(i * 0.08, i * 0.08 + 0.15, tau);
          on = k * (0.7 + 0.3 * Math.sin(t * 12 - i * 1.3));
        }
        bulbC.copy(dimC).lerp(warmC, on * warm);
        bulbs.setColorAt(i, bulbC);
        bulbC.copy(black).lerp(warmC, on * (0.35 + night * 0.65));
        bulbHalo.setColorAt(i, bulbC);
      }
      bulbs.instanceColor!.needsUpdate = true;
      bulbHalo.instanceColor!.needsUpdate = true;

      // ---- lamba, fenerler, lomboz ----
      const flick = poking && tau < 0.3 ? 0.4 + 0.6 * Math.abs(Math.sin(tau * 40)) : 1;
      pBulbMat.color.set(LAMP).multiplyScalar(0.5 + 0.5 * flick * warm);
      (pHalo.material as THREE.SpriteMaterial).opacity = flick * (0.22 + hv * 0.1 + night * 0.35);
      pConeMat.opacity = flick * (0.06 + hv * 0.04 + night * 0.12);
      for (const [i, l] of lanterns.entries()) {
        const fl = 0.85 + 0.15 * Math.sin(t * (7 + i * 2.3)) * Math.sin(t * 3.1 + i);
        l.mat.color.set(WARM).multiplyScalar(0.55 + 0.45 * fl * (0.6 + night * 0.4));
        (l.h.material as THREE.SpriteMaterial).opacity = fl * (0.04 + night * 0.5 + boost * 0.1);
      }
      portMat.color.set(WARM).multiplyScalar(0.5 + night * 0.5);
      (scrHalo.material as THREE.SpriteMaterial).opacity = 0.08 + hv * 0.08 + night * 0.18;
      winSkyMat.color.setScalar(0.75 + night * 0.25);
      lensMat.opacity = 0.5 + night * 0.4;

      // ---- dizüstü: hover'da yazar ----
      if (codeLines >= CODE.length) {
        codeHold += dt;
        if (codeHold > 3) {
          codeHold = 0;
          codeLines = 2;
        }
      } else if (hv > 0.3 || poking) {
        typeAcc += dt * (2 + boost * 6);
        if (typeAcc > 1) {
          typeAcc = 0;
          codeLines++;
        }
      }
      const blink = Math.floor(t * 2) % 2 === 0;
      const ck = `${codeLines}|${blink}`;
      if (ck !== lastCodeKey) {
        drawCode(cx, codeLines, blink);
        codeTex.needsUpdate = true;
        lastCodeKey = ck;
      }
      codeMat.color.setScalar(0.85 + night * 0.15);

      // ---- tuval: tıklamada yeni fırça darbeleri ----
      if (poking && tau > 0.6 && tau < 2.4) {
        strokeAcc += dt * 70;
        if (strokeAcc > 6) {
          strokes = strokes >= 420 ? 160 : strokes + Math.floor(strokeAcc);
          strokeAcc = 0;
          paintCanvas(px2, strokes);
          paintTex.needsUpdate = true;
        }
      }

      // ---- kedi: nefes, kuyruk, tıklamada baş kalkar ----
      const breath = Math.sin(t * 1.6) * 0.04;
      catBody.scale.set(1.15, 0.58 + breath * 0.5, 0.85 + breath * 0.3);
      const look = poking && !reduce ? smooth(0.2, 0.6, tau) * (1 - smooth(2.4, 3.0, tau)) : 0;
      catHead.position.y = 0.008 + look * 0.025;
      catHead.rotation.set(0, -look * 0.6, look * 0.35);
      tail.rotation.y = Math.sin(t * (1.2 + hv * 2)) * 0.18 * rm;

      // ---- teleskop gökyüzünü tarar ----
      scanA += dt * (0.25 + boost * 2.5) * rm;
      scope.rotation.z =
        Math.sin(scanA) * 0.9 + (poking && !reduce ? ease.inOut(smooth(0.3, 2.2, tau)) * Math.PI * 2 : 0);
      scopeTilt.rotation.x = 0.55 + Math.sin(scanA * 0.7) * 0.15;

      // ---- gitar telleri ----
      for (const [i, st] of strings.entries()) {
        const v = poking ? Math.sin(t * 90 + i) * 0.0012 * (1 - smooth(0.6, 2.4, tau)) : 0;
        st.position.x = -0.006 + i * 0.004 + v * rm;
      }

      // ---- duman ----
      for (const [k, m] of smoke.entries()) {
        const u = (t * 0.18 * (1 + boost) + k / smoke.length) % 1;
        m.position.copy(smokeTip);
        m.position.y += u * 0.35;
        m.position.x += Math.sin(u * 6 + k) * 0.03 - u * 0.1;
        m.scale.setScalar(Math.max(0.001, (0.5 + u * 1.5) * Math.sin(Math.min(1, u * 1.3) * Math.PI)));
      }
      smokeMat.opacity = 0.75 - night * 0.25;

      // ---- kâğıt uçak ----
      orbA += dt * (0.32 + hv * 0.25 + boost * 1.1) * rm;
      const loop = poking && !reduce ? ease.inOut(smooth(0.4, 1.8, tau)) * Math.PI * 2 : 0;
      plane.position.set(Math.cos(orbA) * OR, Math.sin(orbA * 2) * 0.06 + Math.sin(loop) * 0.18, -Math.sin(orbA) * OR);
      plane.rotation.set(0, orbA + Math.PI, 0);
      plane.rotateX(-loop + Math.cos(orbA * 2) * 0.1);
      plane.rotateZ(Math.sin(orbA * 2) * 0.2);
      for (let i = 0; i < TRAIL; i++) {
        const a = orbA - (i + 1) * 0.045;
        dummy.position.set(Math.cos(a) * OR, Math.sin(a * 2) * 0.06, -Math.sin(a) * OR);
        dummy.scale.setScalar(Math.max(0.001, (1 - i / TRAIL) * (i % 2 ? 0.0001 : 1)));
        dummy.updateMatrix();
        trail.setMatrixAt(i, dummy.matrix);
      }
      trail.instanceMatrix.needsUpdate = true;

      // ---- tabela sallanır ----
      signG.rotation.x =
        Math.sin(t * 1.3) * 0.08 * rm + (poking ? Math.sin(tau * 9) * 0.25 * (1 - smooth(0, 2, tau)) : 0);

      // ---- gövde ----
      const hop = poking ? ease.out(Math.sin(Math.min(1, tau / 0.8) * Math.PI)) * 0.02 : 0;
      show(tau, s);
      root.position.set(0, Math.sin(t * 0.85) * 0.025 * rm + hop * rm, 0);
      root.rotation.y = YAW0 + Math.sin(t * 0.28) * 0.15 * rm;
      root.rotation.x = Math.sin(t * 0.5) * 0.025 * rm;
      const sq = poking && !reduce ? Math.sin(Math.min(1, tau / 0.4) * Math.PI) * 0.012 : 0;
      root.scale.set(1 + sq, 1 - sq, 1 + sq);
    },
  };
}
