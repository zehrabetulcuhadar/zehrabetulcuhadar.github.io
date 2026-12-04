import * as THREE from 'three';
import { canvasTexture, clay, ease, OneShot, rbox, smooth, type Character } from './kit';
import { architectureShow } from './shows';
import { Baker, bodyMotion, frame, halo, lightCone, liveCanvas, place, rng, shell, texMat, V } from './forge';

/**
 * Architecture: bir mimarlık stüdyosu gezegeni.
 * Gövde: mavi bir proje (blueprint) kağıdı; beyaz ızgara, kat planları, cepheler, ölçü çizgileri, kuzey oku.
 * Ön yüz: brüt beton cephe, çelik lento, "STUDIO · A" plakası, pencerenin üstünde ölçü çizgisi.
 * İçeride: eğimli çizim masasında kendiliğinden çizilen bir cephe, mimar lambası, maket bina,
 * duvarda iğnelenmiş eskizler, rulo projeler rafı, sarkıt lamba.
 * Dışarıda: tepede bir kule vinç ve yanında yükselen bir bina iskeleti; yörüngede gönye ve pergel,
 * gezegeni saran bir şerit metre halkası.
 * Tıklayınca: vinç döner, taşıdığı bloğu binanın tepesine indirir ve yeni bir kat oturur.
 */

const BLUE = '#1E4F8F';
const YELLOW = '#F2B33D';
const WARM = '#FFD9A0';

function blueprint(w: number, h: number, seed: number, dense = 1) {
  return canvasTexture(w, h, (x) => {
    const rnd = rng(seed);
    x.fillStyle = BLUE;
    x.fillRect(0, 0, w, h);
    // ızgara
    x.strokeStyle = 'rgba(255,255,255,0.08)';
    x.lineWidth = 1;
    for (let i = 0; i <= w; i += 16) {
      x.beginPath();
      x.moveTo(i, 0);
      x.lineTo(i, h);
      x.stroke();
    }
    for (let i = 0; i <= h; i += 16) {
      x.beginPath();
      x.moveTo(0, i);
      x.lineTo(w, i);
      x.stroke();
    }
    x.strokeStyle = 'rgba(255,255,255,0.16)';
    for (let i = 0; i <= w; i += 64) {
      x.beginPath();
      x.moveTo(i, 0);
      x.lineTo(i, h);
      x.stroke();
    }
    for (let i = 0; i <= h; i += 64) {
      x.beginPath();
      x.moveTo(0, i);
      x.lineTo(w, i);
      x.stroke();
    }
    x.strokeStyle = 'rgba(235,245,255,0.75)';
    x.fillStyle = 'rgba(235,245,255,0.75)';
    const n = Math.round(12 * dense);
    for (let k = 0; k < n; k++) {
      const cx = rnd() * w;
      const cy = rnd() * h * 0.8 + h * 0.1;
      const kind = k % 4;
      x.lineWidth = 2;
      if (kind === 0) {
        // kat planı
        const pw = 90 + rnd() * 70;
        const ph = 60 + rnd() * 50;
        x.strokeRect(cx, cy, pw, ph);
        x.lineWidth = 1.2;
        x.beginPath();
        x.moveTo(cx + pw * 0.45, cy);
        x.lineTo(cx + pw * 0.45, cy + ph * 0.6);
        x.moveTo(cx, cy + ph * 0.55);
        x.lineTo(cx + pw * 0.3, cy + ph * 0.55);
        x.stroke();
        x.beginPath();
        x.arc(cx + pw * 0.45, cy + ph * 0.6, ph * 0.3, 0, Math.PI / 2);
        x.stroke();
        // ölçü çizgisi
        x.beginPath();
        x.moveTo(cx, cy - 10);
        x.lineTo(cx + pw, cy - 10);
        x.moveTo(cx, cy - 14);
        x.lineTo(cx, cy - 6);
        x.moveTo(cx + pw, cy - 14);
        x.lineTo(cx + pw, cy - 6);
        x.stroke();
        x.font = '10px monospace';
        x.fillText(`${Math.round(pw * 5)}`, cx + pw / 2 - 10, cy - 14);
      } else if (kind === 1) {
        // cephe
        const bw = 70 + rnd() * 50;
        const bh = 50 + rnd() * 40;
        x.strokeRect(cx, cy, bw, bh);
        x.beginPath();
        x.moveTo(cx - 6, cy);
        x.lineTo(cx + bw / 2, cy - bh * 0.45);
        x.lineTo(cx + bw + 6, cy);
        x.stroke();
        x.lineWidth = 1;
        for (let i = 0; i < 3; i++) x.strokeRect(cx + 8 + i * (bw / 3), cy + 10, bw / 3 - 16, bh * 0.35);
        x.strokeRect(cx + bw / 2 - 8, cy + bh * 0.55, 16, bh * 0.45);
      } else if (kind === 2) {
        // kuzey oku / pusula
        x.lineWidth = 1.5;
        x.beginPath();
        x.arc(cx, cy, 22, 0, Math.PI * 2);
        x.stroke();
        x.beginPath();
        x.moveTo(cx, cy - 30);
        x.lineTo(cx + 6, cy);
        x.lineTo(cx, cy + 30);
        x.lineTo(cx - 6, cy);
        x.closePath();
        x.stroke();
        x.font = 'bold 12px monospace';
        x.fillText('N', cx - 4, cy - 34);
      } else {
        // kesit eğrisi + daireler
        x.lineWidth = 1.2;
        x.beginPath();
        for (let i = 0; i <= 40; i++) {
          const px = cx + i * 3;
          const py = cy - Math.sin(i / 6) * 14;
          if (i) x.lineTo(px, py);
          else x.moveTo(px, py);
        }
        x.stroke();
        x.setLineDash([4, 4]);
        x.beginPath();
        x.moveTo(cx, cy + 20);
        x.lineTo(cx + 120, cy + 20);
        x.stroke();
        x.setLineDash([]);
      }
    }
    // antet kutusu
    x.lineWidth = 2;
    x.strokeRect(w - 210, h - 70, 190, 52);
    x.font = 'bold 14px monospace';
    x.fillText('ZERO · STUDIO', w - 200, h - 48);
    x.font = '11px monospace';
    x.fillText('SCALE 1:100   SHEET A-01', w - 200, h - 28);
  });
}

function drawSheet(x: CanvasRenderingContext2D, w: number, h: number, prog: number) {
  x.fillStyle = '#F4F1E8';
  x.fillRect(0, 0, w, h);
  x.strokeStyle = 'rgba(30,79,143,0.15)';
  x.lineWidth = 1;
  for (let i = 0; i <= w; i += 12) {
    x.beginPath();
    x.moveTo(i, 0);
    x.lineTo(i, h);
    x.stroke();
  }
  for (let i = 0; i <= h; i += 12) {
    x.beginPath();
    x.moveTo(0, i);
    x.lineTo(w, i);
    x.stroke();
  }
  // çizilecek çizgiler (bir bina cephesi)
  const L: [number, number, number, number][] = [
    [30, 160, 226, 160],
    [50, 160, 50, 70],
    [206, 160, 206, 70],
    [50, 70, 128, 30],
    [128, 30, 206, 70],
    [50, 70, 206, 70],
    [70, 90, 100, 90],
    [70, 90, 70, 120],
    [100, 90, 100, 120],
    [70, 120, 100, 120],
    [156, 90, 186, 90],
    [156, 90, 156, 120],
    [186, 90, 186, 120],
    [156, 120, 186, 120],
    [116, 160, 116, 118],
    [116, 118, 140, 118],
    [140, 118, 140, 160],
    [30, 176, 226, 176],
  ];
  const total = L.length;
  const upto = prog * total;
  x.strokeStyle = '#1E4F8F';
  x.lineWidth = 2;
  let pen: [number, number] = [0, 0];
  for (let i = 0; i < total; i++) {
    const f = Math.max(0, Math.min(1, upto - i));
    if (f <= 0) break;
    const [a, b, c, d] = L[i];
    const ex = a + (c - a) * f;
    const ey = b + (d - b) * f;
    x.beginPath();
    x.moveTo(a, b);
    x.lineTo(ex, ey);
    x.stroke();
    pen = [ex, ey];
  }
  if (prog > 0.98) {
    x.fillStyle = '#1E4F8F';
    x.font = 'bold 12px monospace';
    x.fillText('A-01  ✓', 30, 196);
  }
  if (prog < 1 && prog > 0) {
    x.fillStyle = '#C0392B';
    x.beginPath();
    x.arc(pen[0], pen[1], 3, 0, Math.PI * 2);
    x.fill();
  }
}

export default function create(): Character {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);
  const bake = new Baker();

  const mConcrete = texMat(
    canvasTexture(256, 256, (x, w, h) => {
      const rnd = rng(5);
      x.fillStyle = '#B9B5AD';
      x.fillRect(0, 0, w, h);
      for (let i = 0; i < 1500; i++) {
        x.fillStyle = `rgba(${rnd() > 0.5 ? '230,228,222' : '90,86,80'},${rnd() * 0.12})`;
        x.fillRect(rnd() * w, rnd() * h, 2, 2);
      }
      x.strokeStyle = 'rgba(80,76,70,0.35)';
      x.lineWidth = 1.5;
      for (let i = 0; i <= h; i += 32) {
        x.beginPath();
        x.moveTo(0, i);
        x.lineTo(w, i);
        x.stroke();
      }
      x.fillStyle = 'rgba(70,66,60,0.5)';
      for (let i = 16; i < w; i += 64)
        for (let j = 16; j < h; j += 32) {
          x.beginPath();
          x.arc(i, j, 2.5, 0, Math.PI * 2);
          x.fill();
        }
    }),
    0.85,
  );
  const mSteel = clay('#3B4046', { rough: 0.4 });
  const mWhite = clay('#F1EFEA', { rough: 0.7 });
  const mWood = clay('#A9784D', { rough: 0.6 });
  const mDark = clay('#22262B');
  const mYellow = clay(YELLOW, { rough: 0.45 });
  const mGlass = new THREE.MeshStandardMaterial({
    color: '#9FC6E0',
    roughness: 0.15,
    metalness: 0.2,
    emissive: '#FFC870',
    emissiveIntensity: 0,
  });

  const R = 0.95;
  const HW = 0.46;
  const F = -0.33;
  const TOP = 0.3;
  const ZB = 0.06;
  const hullMat = new THREE.MeshStandardMaterial({ map: blueprint(1024, 512, 21, 2.6), roughness: 0.75 });
  const S = shell(root, bake, {
    hw: HW,
    f: F,
    top: TOP,
    zb: ZB,
    hull: hullMat,
    facade: mConcrete,
    facadeUV: 1.4,
    rim: mSteel,
    collar: mDark,
    floor: texMat(
      canvasTexture(128, 128, (x, w, h) => {
        x.fillStyle = '#B88D63';
        x.fillRect(0, 0, w, h);
        x.strokeStyle = '#8F6A47';
        x.lineWidth = 2;
        for (let i = 0; i <= h; i += 16) {
          x.beginPath();
          x.moveTo(0, i);
          x.lineTo(w, i);
          x.stroke();
        }
      }),
      0.7,
    ),
    back: texMat(
      canvasTexture(128, 128, (x, w, h) => {
        x.fillStyle = '#E9E5DC';
        x.fillRect(0, 0, w, h);
      }),
      0.9,
    ),
    left: mConcrete,
    ceil: mWhite,
    corner: 0.012,
  });
  const { PZ, zc: ZC } = S;

  /* ---------- ön yüz: çelik çerçeve, lento, plaka, ölçü çizgisi ---------- */
  bake.put(mSteel, new THREE.BoxGeometry(HW * 2 + 0.12, 0.045, 0.05), 0, TOP + 0.022, PZ + 0.03);
  bake.put(mSteel, new THREE.BoxGeometry(HW * 2 + 0.06, 0.012, 0.07), 0, TOP + 0.05, PZ + 0.035);
  bake.put(mSteel, new THREE.BoxGeometry(0.02, TOP - F, 0.04), -HW - 0.01, (TOP + F) / 2, PZ + 0.02);
  bake.put(mSteel, new THREE.BoxGeometry(0.02, TOP - F, 0.04), HW + 0.01, (TOP + F) / 2, PZ + 0.02);
  bake.put(mSteel, new THREE.BoxGeometry(HW * 2 + 0.04, 0.02, 0.08), 0, F - 0.01, PZ + 0.03);
  // pencere kayıtları (ince çelik bölmeler)
  bake.put(mSteel, new THREE.BoxGeometry(0.008, TOP - F, 0.01), -HW / 3 - 0.1, (TOP + F) / 2, PZ + 0.002);
  bake.put(mSteel, new THREE.BoxGeometry(0.008, TOP - F, 0.01), HW / 3 + 0.1, (TOP + F) / 2, PZ + 0.002);
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.3, 0.06),
    texMat(
      canvasTexture(300, 60, (x, w, h) => {
        x.fillStyle = '#2A2E33';
        x.fillRect(0, 0, w, h);
        x.fillStyle = '#E9E5DC';
        x.font = '600 30px system-ui, sans-serif';
        x.textAlign = 'center';
        x.fillText('STUDIO · A', w / 2, h / 2 + 11);
      }),
      0.4,
    ),
  );
  plate.position.set(0, TOP + 0.14, PZ + 0.026);
  root.add(plate);
  const dim = new THREE.Mesh(
    new THREE.PlaneGeometry(HW * 2, 0.05),
    new THREE.MeshBasicMaterial({
      transparent: true,
      map: canvasTexture(512, 28, (x, w, h) => {
        x.strokeStyle = '#2A2E33';
        x.fillStyle = '#2A2E33';
        x.lineWidth = 2;
        x.beginPath();
        x.moveTo(4, h / 2);
        x.lineTo(w - 4, h / 2);
        x.moveTo(4, 4);
        x.lineTo(4, h - 4);
        x.moveTo(w - 4, 4);
        x.lineTo(w - 4, h - 4);
        x.stroke();
        x.fillStyle = '#B9B5AD';
        x.fillRect(w / 2 - 34, 0, 68, h);
        x.fillStyle = '#2A2E33';
        x.font = 'bold 18px monospace';
        x.textAlign = 'center';
        x.fillText('9200', w / 2, h / 2 + 6);
      }),
    }),
  );
  dim.position.set(0, TOP + 0.085, PZ + 0.026);
  root.add(dim);
  // saksı + bitki (sağ alt)
  bake.put(mConcrete, new THREE.CylinderGeometry(0.05, 0.04, 0.07, 16), HW + 0.12, F - 0.03, PZ + 0.04);
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2;
    bake.put(
      clay('#4E7A4A'),
      new THREE.SphereGeometry(0.03, 8, 6),
      HW + 0.12 + Math.cos(a) * 0.025,
      F + 0.03 + (k % 3) * 0.02,
      PZ + 0.04 + Math.sin(a) * 0.025,
      0,
      0,
      0,
      [1, 1.6, 1],
    );
  }

  /* ---------- oda: çizim masası ---------- */
  const TX = -0.14;
  const TY = F + 0.17;
  const TZ = ZC - 0.02;
  bake.put(mSteel, new THREE.CylinderGeometry(0.008, 0.008, TY - F, 6), TX - 0.12, (TY + F) / 2, TZ - 0.05);
  bake.put(mSteel, new THREE.CylinderGeometry(0.008, 0.008, TY - F, 6), TX + 0.12, (TY + F) / 2, TZ - 0.05);
  bake.put(mSteel, new THREE.CylinderGeometry(0.008, 0.008, TY - F, 6), TX - 0.12, (TY + F) / 2, TZ + 0.05);
  bake.put(mSteel, new THREE.CylinderGeometry(0.008, 0.008, TY - F, 6), TX + 0.12, (TY + F) / 2, TZ + 0.05);
  const tableTilt = new THREE.Group();
  tableTilt.position.set(TX, TY + 0.03, TZ);
  tableTilt.rotation.x = 0.5;
  root.add(tableTilt);
  const tableTop = new THREE.Mesh(rbox(0.3, 0.012, 0.2, 0.004), mWood);
  tableTilt.add(tableTop);
  const sheetC = liveCanvas(256, 210);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.17), sheetC.mat);
  sheet.rotation.x = -Math.PI / 2;
  sheet.position.y = 0.0065;
  tableTilt.add(sheet);
  const ruler = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.004, 0.012), mDark);
  ruler.position.set(0, 0.009, 0.03);
  tableTilt.add(ruler);
  // mimar lambası
  const LX = TX + 0.17;
  bake.put(mSteel, new THREE.CylinderGeometry(0.012, 0.012, 0.02, 10), LX, TY + 0.035, TZ - 0.08);
  bake.put(mSteel, new THREE.CylinderGeometry(0.004, 0.004, 0.16, 6), LX - 0.03, TY + 0.1, TZ - 0.08, 0, 0, 0.4);
  bake.put(mSteel, new THREE.CylinderGeometry(0.004, 0.004, 0.13, 6), LX - 0.1, TY + 0.2, TZ - 0.06, 0, 0, -1.1);
  bake.put(mDark, new THREE.ConeGeometry(0.035, 0.05, 16, 1, true), LX - 0.16, TY + 0.2, TZ - 0.05, 0, 0, 0.6);
  const bulbMat = new THREE.MeshBasicMaterial({ color: WARM });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), bulbMat);
  bulb.position.set(LX - 0.155, TY + 0.185, TZ - 0.05);
  root.add(bulb);
  const lampCone = lightCone(WARM, 0.025, 0.13, 0.2);
  lampCone.cone.position.set(LX - 0.19, TY + 0.1, TZ - 0.03);
  lampCone.cone.rotation.z = 0.5;
  root.add(lampCone.cone);
  const lampH = halo(WARM, 0.2, 0.3);
  lampH.position.copy(bulb.position);
  root.add(lampH);
  // tabure
  bake.put(mWood, new THREE.CylinderGeometry(0.04, 0.04, 0.012, 16), TX, F + 0.1, TZ + 0.14);
  bake.put(mSteel, new THREE.CylinderGeometry(0.005, 0.005, 0.1, 6), TX, F + 0.05, TZ + 0.14);
  bake.put(mSteel, new THREE.TorusGeometry(0.03, 0.003, 4, 16), TX, F + 0.04, TZ + 0.14, Math.PI / 2);

  /* ---------- maket bina (sağ) ---------- */
  const MX = 0.27;
  const MZ = ZC + 0.04;
  bake.put(mWood, rbox(0.14, F + 0.12 - F, 0.12, 0.006), MX, F + 0.06, MZ);
  bake.put(mWhite, rbox(0.12, 0.006, 0.1, 0.002), MX, F + 0.123, MZ);
  bake.put(mWhite, new THREE.BoxGeometry(0.05, 0.14, 0.05), MX - 0.025, F + 0.196, MZ - 0.015);
  bake.put(mWhite, new THREE.BoxGeometry(0.035, 0.09, 0.07), MX + 0.025, F + 0.171, MZ + 0.005);
  bake.put(mWhite, new THREE.BoxGeometry(0.06, 0.04, 0.04), MX + 0.01, F + 0.146, MZ + 0.03);
  bake.put(clay('#7FA36E'), new THREE.SphereGeometry(0.012, 8, 6), MX - 0.045, F + 0.138, MZ + 0.035);
  bake.put(clay('#7FA36E'), new THREE.SphereGeometry(0.01, 8, 6), MX + 0.048, F + 0.136, MZ + 0.04);

  /* ---------- arka duvar: iğnelenmiş eskizler + rulo projeler ---------- */
  const sketchTex = blueprint(256, 192, 8, 0.4);
  const sketchMat = texMat(sketchTex, 0.8);
  const paperMat = texMat(
    canvasTexture(128, 96, (x, w, h) => {
      x.fillStyle = '#F4F1E8';
      x.fillRect(0, 0, w, h);
      x.strokeStyle = '#3A3A3A';
      x.lineWidth = 1.5;
      x.beginPath();
      x.moveTo(10, 80);
      x.lineTo(40, 30);
      x.lineTo(70, 60);
      x.lineTo(100, 20);
      x.lineTo(118, 80);
      x.stroke();
      x.strokeRect(20, 50, 30, 30);
      x.beginPath();
      x.arc(90, 60, 14, 0, Math.PI * 2);
      x.stroke();
    }),
    0.9,
  );
  const pins: [number, number, number, number, THREE.Material][] = [
    [-0.3, 0.17, 0.16, 0.12, sketchMat],
    [-0.12, 0.2, 0.12, 0.09, paperMat],
    [0.05, 0.16, 0.14, 0.1, sketchMat],
    [0.22, 0.19, 0.12, 0.09, paperMat],
    [0.33, 0.06, 0.1, 0.075, paperMat],
  ];
  pins.forEach(([px, py, pw, ph, m], k) => {
    bake.put(m, new THREE.PlaneGeometry(pw, ph), px, py, ZB + 0.003 + k * 0.0005, 0, 0, (k % 2 ? 1 : -1) * 0.04);
    bake.put(clay('#C0392B'), new THREE.SphereGeometry(0.006, 6, 4), px, py + ph / 2 - 0.01, ZB + 0.008);
  });
  // rulo rafı (sol)
  bake.put(mWood, new THREE.BoxGeometry(0.16, 0.012, 0.08), -0.36, F + 0.12, ZB + 0.05);
  bake.put(mWood, new THREE.BoxGeometry(0.012, 0.12, 0.08), -0.44, F + 0.06, ZB + 0.05);
  bake.put(mWood, new THREE.BoxGeometry(0.012, 0.12, 0.08), -0.28, F + 0.06, ZB + 0.05);
  const rollCols = ['#E9E5DC', '#9FC6E0', '#E9E5DC', '#DCC9A3', '#9FC6E0'];
  rollCols.forEach((col, k) => {
    bake.put(
      clay(col),
      new THREE.CylinderGeometry(0.012, 0.012, 0.18, 10),
      -0.42 + k * 0.03,
      F + 0.2,
      ZB + 0.05 + (k % 2) * 0.012,
      0.15 * (k % 2 ? 1 : -1),
      0,
      0.2 - k * 0.08,
    );
  });
  // sarkıt lamba
  bake.put(mDark, new THREE.CylinderGeometry(0.002, 0.002, 0.08, 4), 0.1, TOP - 0.04, ZC);
  bake.put(mDark, new THREE.ConeGeometry(0.05, 0.035, 20, 1, true), 0.1, TOP - 0.09, ZC);
  const pend = new THREE.Mesh(new THREE.SphereGeometry(0.013, 10, 8), bulbMat);
  pend.position.set(0.1, TOP - 0.1, ZC);
  root.add(pend);
  const pendH = halo(WARM, 0.24, 0.25);
  pendH.position.copy(pend.position);
  root.add(pendH);

  /* ---------- tepe: kule vinç ---------- */
  const CF = frame(V(-0.22, 1, 0.08), 0.93);
  const MAST = 0.42;
  bake.frame.copy(CF);
  bake.put(mConcrete, new THREE.BoxGeometry(0.1, 0.1, 0.04), 0, 0, 0.02);
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    bake.put(
      mYellow,
      new THREE.CylinderGeometry(0.007, 0.007, MAST, 6),
      sx * 0.025,
      sy * 0.025,
      0.04 + MAST / 2,
      Math.PI / 2,
    );
  // çapraz bağlar: her yüzde zikzak
  for (let side = 0; side < 4; side++) {
    const ang = (side * Math.PI) / 2;
    const nx = Math.cos(ang);
    const ny = Math.sin(ang);
    for (let i = 0; i < 10; i++) {
      const z = 0.04 + (i + 0.5) * (MAST / 10);
      const g = new THREE.CylinderGeometry(0.0025, 0.0025, Math.hypot(0.05, MAST / 10), 3);
      g.rotateZ((i % 2 ? 1 : -1) * Math.atan2(0.05, MAST / 10));
      g.rotateX(Math.PI / 2);
      g.rotateZ(ang + Math.PI / 2);
      bake.put(mYellow, g, nx * 0.025, ny * 0.025, z);
    }
  }
  for (let i = 0; i <= 10; i += 2)
    bake.put(mYellow, new THREE.TorusGeometry(0.035, 0.003, 3, 4), 0, 0, 0.04 + i * (MAST / 10), 0, 0, Math.PI / 4);
  bake.frame.identity();
  const slew = new THREE.Group();
  place(slew, CF.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.04 + MAST)));
  root.add(slew);
  const jb = new Baker();
  const JIB = 0.52;
  const CJ = 0.15;
  jb.put(mDark, rbox(0.07, 0.07, 0.05, 0.008), 0, 0, 0.025);
  jb.put(clay('#E8E4DA'), rbox(0.05, 0.05, 0.04, 0.008), 0.02, 0, 0.065);
  // ana bom (üçgen kafes)
  for (const [oy, oz] of [
    [-0.018, 0.04],
    [0.018, 0.04],
    [0, 0.075],
  ])
    jb.put(mYellow, new THREE.CylinderGeometry(0.0055, 0.0055, JIB + CJ, 6), (JIB - CJ) / 2, oy, oz, 0, 0, Math.PI / 2);
  for (let i = 0; i < 14; i++) {
    const x = -CJ + (i / 13) * (JIB + CJ);
    jb.put(mYellow, new THREE.CylinderGeometry(0.0025, 0.0025, 0.045, 3), x, -0.009, 0.0575, 0.8);
    jb.put(mYellow, new THREE.CylinderGeometry(0.0025, 0.0025, 0.045, 3), x, 0.009, 0.0575, -0.8);
  }
  // karşı ağırlık + kule tepesi + gergi
  jb.put(mConcrete, new THREE.BoxGeometry(0.07, 0.05, 0.045), -CJ + 0.03, 0, 0.02);
  jb.put(mYellow, new THREE.CylinderGeometry(0.004, 0.004, 0.12, 5), 0, 0, 0.13, Math.PI / 2);
  const tie = (ax: number, az: number, bx: number, bz: number) => {
    const dx = bx - ax;
    const dz = bz - az;
    const g = new THREE.CylinderGeometry(0.0018, 0.0018, Math.hypot(dx, dz), 3);
    g.rotateZ(-Math.PI / 2);
    g.rotateY(-Math.atan2(dz, dx));
    jb.put(mDark, g, (ax + bx) / 2, 0, (az + bz) / 2);
  };
  tie(0, 0.19, JIB * 0.7, 0.075);
  tie(0, 0.19, -CJ + 0.03, 0.045);
  jb.build(slew);
  const warnMat = new THREE.MeshBasicMaterial({ color: '#FF4A3D' });
  const warn = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), warnMat);
  warn.position.set(0, 0, 0.195);
  slew.add(warn);
  const warnH = halo('#FF4A3D', 0.1, 0);
  warnH.position.copy(warn.position);
  slew.add(warnH);
  const trolley = new THREE.Group();
  slew.add(trolley);
  trolley.add(new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.03, 0.012), mDark));
  trolley.position.z = 0.032;
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 1, 3).translate(0, -0.5, 0), mDark);
  cable.rotation.x = Math.PI / 2;
  trolley.add(cable);
  const hook = new THREE.Group();
  trolley.add(hook);
  hook.add(new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.012, 0.02), mDark));
  const cargo = new THREE.Mesh(rbox(0.07, 0.07, 0.045, 0.004), clay('#D6D2C8', { rough: 0.8 }));
  cargo.position.z = -0.035;
  hook.add(cargo);

  /* ---------- tepe: yükselen bina iskeleti ---------- */
  const BF = frame(V(0.17, 1, -0.05), 0.92);
  const FH = 0.05;
  const BASE = 3;
  const MAXF = 5;
  bake.frame.copy(BF);
  bake.put(mConcrete, new THREE.BoxGeometry(0.2, 0.2, 0.05), 0, 0, 0.025);
  bake.frame.identity();
  const tower = new THREE.Group();
  place(tower, BF.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.05)));
  root.add(tower);
  tower.scale.setScalar(1.4);
  const floors: THREE.Group[] = [];
  const mSlab = clay('#CFCBC2', { rough: 0.8 });
  for (let i = 0; i < MAXF; i++) {
    const fl = new THREE.Group();
    fl.position.z = i * FH;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.008), mSlab);
    slab.position.z = FH - 0.004;
    fl.add(slab);
    for (const [sx, sy] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.01, FH), mSlab);
      col.position.set(sx * 0.052, sy * 0.052, FH / 2);
      fl.add(col);
    }
    const g = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.098, FH - 0.01), mGlass);
    g.position.z = FH / 2 - 0.004;
    fl.add(g);
    tower.add(fl);
    floors.push(fl);
  }
  // iskele çubukları (bir yüzde)
  const scaffold = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.004, 1).translate(0, 0, 0.5), mYellow);
  scaffold.position.set(0.07, -0.07, 0);
  tower.add(scaffold);
  const scaffold2 = scaffold.clone();
  scaffold2.position.set(0.07, 0.07, 0);
  tower.add(scaffold2);

  /* ---------- yörünge: şerit metre halkası, gönye, pergel ---------- */
  const ringG = new THREE.Group();
  ringG.rotation.set(0.3, 0, -0.16);
  root.add(ringG);
  const tapeTex = canvasTexture(2048, 32, (x, w, h) => {
    x.fillStyle = YELLOW;
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#2A2E33';
    for (let i = 0; i < w; i += 8) {
      const big = i % 80 === 0;
      x.fillRect(i, 0, 1.5, big ? h * 0.6 : i % 40 === 0 ? h * 0.42 : h * 0.25);
      if (big) {
        x.font = 'bold 12px monospace';
        x.fillText(String(i / 80), i + 3, h - 4);
      }
    }
  });
  tapeTex.wrapS = THREE.RepeatWrapping;
  const tape = new THREE.Mesh(
    new THREE.CylinderGeometry(1.36, 1.36, 0.04, 160, 1, true),
    new THREE.MeshStandardMaterial({ map: tapeTex, roughness: 0.5, side: THREE.DoubleSide }),
  );
  ringG.add(tape);
  const tapeCase = new THREE.Group();
  ringG.add(tapeCase);
  const caseMesh = new THREE.Mesh(rbox(0.14, 0.14, 0.06, 0.03), mYellow);
  caseMesh.rotation.y = Math.PI / 2;
  tapeCase.add(caseMesh);
  const caseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.065, 20), mDark);
  caseRing.rotation.z = Math.PI / 2;
  tapeCase.add(caseRing);
  // gönye (üçgen)
  const sq = new THREE.Shape();
  sq.moveTo(0, 0);
  sq.lineTo(0.22, 0);
  sq.lineTo(0, 0.16);
  sq.closePath();
  const hole = new THREE.Path();
  hole.moveTo(0.04, 0.03);
  hole.lineTo(0.13, 0.03);
  hole.lineTo(0.04, 0.095);
  hole.closePath();
  sq.holes.push(hole);
  const setSquare = new THREE.Mesh(
    new THREE.ExtrudeGeometry(sq, { depth: 0.008, bevelEnabled: false }),
    new THREE.MeshStandardMaterial({ color: '#F28B5B', transparent: true, opacity: 0.75, roughness: 0.2 }),
  );
  setSquare.geometry.translate(-0.07, -0.05, -0.004);
  root.add(setSquare);
  // pergel
  const compass = new THREE.Group();
  root.add(compass);
  const legA = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.003, 0.22, 6).translate(0, -0.11, 0), mSteel);
  const legB = legA.clone();
  legA.rotation.z = 0.25;
  legB.rotation.z = -0.25;
  compass.add(legA, legB);
  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.03, 10), clay('#B8892E', { rough: 0.35 }));
  knob.position.y = 0.015;
  compass.add(knob);
  const lead = new THREE.Mesh(new THREE.ConeGeometry(0.005, 0.02, 6), mDark);
  lead.position.set(0.055, -0.215, 0);
  lead.rotation.z = Math.PI;
  legB.add(lead);
  lead.position.set(0, -0.225, 0);

  bake.build(root);

  /* ================= durum ================= */
  const DUR = 4.4;
  const shot = new OneShot(DUR);
  let level = BASE;
  let landed = false;
  let sheetAcc = 1;
  let sheetT = 0;
  let slewA = 0.4;
  let orbitA = 0;
  let pop = 0;
  const shown = floors.map((_, i) => (i < BASE ? 1 : 0));
  // binanın tepesini vinç (slew) uzayına çevir
  const inv = new THREE.Matrix4();
  const tgt = new THREE.Vector3();
  const swing = { yaw: 0, dist: 0.3, drop: 0.15 };

  const show = architectureShow(root, new THREE.Vector3().setFromMatrixPosition(BF).multiplyScalar(1.22));
  return {
    group,
    poke() {
      if (shot.on) return;
      shot.start();
      landed = false;
    },
    update(s) {
      const { dt, t, night, reduce } = s;
      const hv = s.hover;
      const rm = reduce ? 0.2 : 1;
      const p = shot.tick(dt);
      const poking = p >= 0;
      const tau = poking ? p * DUR : -1;
      const speed = 1 + hv * 0.8;

      // çizim masası: cephe yavaşça çizilir, tıklamada hızlanır
      sheetT += dt * (poking ? 0.5 : 0.07 * speed);
      const prog = Math.min(1, (sheetT % 1.4) / 1.1);
      sheetAcc += dt;
      if (sheetAcc > 0.08) {
        sheetAcc = 0;
        drawSheet(sheetC.x, sheetC.w, sheetC.h, prog);
        sheetC.tex.needsUpdate = true;
      }
      sheetC.mat.color.setScalar(0.85 + night * 0.15);
      ruler.position.z = 0.06 - prog * 0.1;

      // lambalar
      bulbMat.color.set(WARM).multiplyScalar(0.7 + night * 0.3);
      (lampH.material as THREE.SpriteMaterial).opacity = 0.05 + night * 0.4;
      (pendH.material as THREE.SpriteMaterial).opacity = 0.05 + night * 0.35;
      lampCone.m.opacity = 0.03 + night * 0.12;
      mGlass.emissiveIntensity = night * 0.35;
      (warnH.material as THREE.SpriteMaterial).opacity = (0.1 + night * 0.6) * (Math.sin(t * 3) > 0.3 ? 1 : 0.1);
      warnMat.color.set('#FF4A3D').multiplyScalar(Math.sin(t * 3) > 0.3 ? 1 : 0.35);

      // vinç hedefi: binanın tepesi
      tower.updateMatrix();
      slew.updateMatrix();
      tgt.set(0, 0, level * FH + 0.035).applyMatrix4(tower.matrix);
      inv.copy(slew.matrix).invert();
      tgt.applyMatrix4(inv);
      const tYaw = Math.atan2(tgt.y, tgt.x);
      const tDist = Math.min(JIB - 0.03, Math.hypot(tgt.x, tgt.y));
      const tDrop = Math.max(0.05, 0.032 - tgt.z);

      // vinç hareketi
      let yaw: number;
      let dist: number;
      let drop: number;
      if (poking) {
        const a = ease.inOut(smooth(0, 1.4, tau));
        const down = smooth(1.4, 2.2, tau) * (1 - smooth(2.6, 3.3, tau));
        const back = ease.inOut(smooth(3.0, 4.3, tau));
        yaw = swing.yaw + (tYaw - swing.yaw) * a;
        dist = swing.dist + (tDist - swing.dist) * a;
        drop = 0.1 + (tDrop - 0.1) * down;
        if (tau > 2.2 && !landed) {
          landed = true;
          level = level >= MAXF ? BASE : level + 1;
          pop = 1;
        }
        cargo.visible = tau < 2.2 || tau > 3.6;
        cargo.scale.setScalar(tau > 3.6 ? smooth(3.6, 4.2, tau) : 1);
        yaw += (swing.yaw - yaw) * back;
        dist += (swing.dist - dist) * back;
      } else {
        slewA += dt * 0.12 * rm * speed;
        yaw = Math.sin(slewA) * 0.9 + 0.6;
        dist = 0.3 + Math.sin(slewA * 0.7) * 0.1;
        drop = 0.1 + Math.sin(t * 0.9) * 0.01;
        swing.yaw = yaw;
        swing.dist = dist;
        cargo.visible = true;
        cargo.scale.setScalar(1);
      }
      // place() quaternion'unu koru: dönüşü yerel z ekseninde uygula
      slew.quaternion
        .setFromRotationMatrix(CF)
        .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), yaw));
      trolley.position.x = dist;
      hook.position.z = -drop;
      hook.rotation.x = Math.sin(t * 1.3) * 0.08 * rm;
      cable.scale.y = drop;

      // katlar
      pop = Math.max(0, pop - dt * 1.6);
      floors.forEach((fl, i) => {
        const want = i < level ? 1 : 0;
        shown[i] += (want - shown[i]) * Math.min(1, dt * (want ? 8 : 3));
        const bounce = i === level - 1 && pop > 0 ? Math.sin(pop * Math.PI) * 0.25 : 0;
        fl.scale.set(1 + bounce * 0.3, 1 + bounce * 0.3, Math.max(0.001, shown[i] * (1 - bounce * 0.4)));
        fl.visible = shown[i] > 0.01;
      });
      scaffold.scale.z = scaffold2.scale.z = level * FH + 0.03;

      // yörünge araçları
      orbitA += dt * 0.18 * rm;
      ringG.rotation.y = -orbitA * 0.4;
      tapeTex.offset.x = orbitA * 0.05;
      tapeCase.position.set(Math.cos(orbitA * 1.3) * 1.36, 0, Math.sin(orbitA * 1.3) * 1.36);
      tapeCase.rotation.y = -orbitA * 1.3;
      const a2 = orbitA + 2.2;
      setSquare.position.set(Math.cos(a2) * 1.25, 0.55 + Math.sin(t * 0.8) * 0.05, Math.sin(a2) * 1.25);
      setSquare.rotation.set(0.4, -a2, t * 0.3 * rm);
      const a3 = orbitA + 4.2;
      compass.position.set(Math.cos(a3) * 1.3, -0.5 + Math.sin(t * 0.7) * 0.05, Math.sin(a3) * 1.3);
      compass.rotation.set(0.2, -a3, Math.sin(t * 0.9) * 0.4 * rm);
      const open = 0.25 + Math.sin(t * 1.1) * 0.08 + (poking ? smooth(0, 1, tau) * (1 - smooth(3, 4, tau)) * 0.25 : 0);
      legA.rotation.z = open;
      legB.rotation.z = -open;

      show(tau, s);
      bodyMotion(root, t, tau, rm, reduce, -0.25, 2.2);
    },
  };
}
