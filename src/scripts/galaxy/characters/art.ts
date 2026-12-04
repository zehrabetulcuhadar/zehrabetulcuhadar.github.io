import * as THREE from 'three';
import { canvasTexture, clay, OneShot, rbox, smooth, type Character } from './kit';
import { artShow } from './shows';
import { Baker, bodyMotion, frame, halo, lightCone, liveCanvas, place, rng, shell, texMat, V } from './forge';

/**
 * Art: bir ressam atölyesi gezegeni.
 * Gövde: ham keten tuval; üzerinde dengeli bir paletle sıçramış boya lekeleri ve damlalar.
 * Ön yüz: badanalı tuğla duvar, çelik kayıtlı büyük atölye penceresi, "ATELIER" yazısı ve pencere
 * pervazından aşağı süzülen renkli boya damlaları.
 * İçeride: ortada şövalede kendi kendine boyanan bir tuval (tıklayınca tamamlanır), kaidede alçı büst,
 * fırça kavanozları ve boya tüpleriyle dolu masa, duvarda çerçeveli tablolar (biri ayçiçekleri),
 * tavandaki çatı penceresinden süzülen ışık.
 * Dışarıda: tepede fırçalarla dolu dev bir boya kavanozu, yörüngede bir ahşap palet ve gezegenin
 * çevresine renkli bir fırça darbesi çizen dev bir fırça.
 * Tıklayınca: kavanozdan boya sıçrar, fırça hızlanır, tuvaldeki resim tamamlanır, damlalar uzar.
 */

const PAL = ['#2F5DA8', '#D8A23A', '#C7433A', '#2E8C83', '#E7C9A0', '#6B4FA0'];
const LIGHT = '#FFF1D6';

function linenTexture() {
  return canvasTexture(1024, 512, (x, w, h) => {
    const rnd = rng(1853);
    x.fillStyle = '#E9E0CC';
    x.fillRect(0, 0, w, h);
    // keten dokusu
    for (let i = 0; i < w; i += 3) {
      x.fillStyle = `rgba(150,130,100,${0.05 + rnd() * 0.06})`;
      x.fillRect(i, 0, 1, h);
    }
    for (let j = 0; j < h; j += 3) {
      x.fillStyle = `rgba(150,130,100,${0.05 + rnd() * 0.06})`;
      x.fillRect(0, j, w, 1);
    }
    // sıçramalar
    for (let k = 0; k < 46; k++) {
      const col = PAL[Math.floor(rnd() * PAL.length)];
      const cx = rnd() * w;
      const cy = rnd() * h;
      const r = 6 + rnd() * 22;
      x.fillStyle = col;
      x.beginPath();
      for (let a = 0; a <= 24; a++) {
        const ang = (a / 24) * Math.PI * 2;
        const rr = r * (0.7 + rnd() * 0.5);
        const px = cx + Math.cos(ang) * rr;
        const py = cy + Math.sin(ang) * rr;
        if (a) x.lineTo(px, py);
        else x.moveTo(px, py);
      }
      x.fill();
      for (let d = 0; d < 8; d++) {
        const ang = rnd() * Math.PI * 2;
        const dd = r * (1.3 + rnd() * 1.6);
        x.beginPath();
        x.arc(cx + Math.cos(ang) * dd, cy + Math.sin(ang) * dd, 1 + rnd() * 3.5, 0, Math.PI * 2);
        x.fill();
      }
      if (rnd() > 0.55) {
        x.fillRect(cx - 2, cy, 4, r + rnd() * 50);
        x.beginPath();
        x.arc(cx, cy + r + 50 * rnd(), 3.5, 0, Math.PI * 2);
        x.fill();
      }
    }
    // birkaç geniş fırça darbesi
    for (let k = 0; k < 10; k++) {
      x.strokeStyle = PAL[Math.floor(rnd() * PAL.length)];
      x.globalAlpha = 0.75;
      x.lineWidth = 8 + rnd() * 10;
      x.lineCap = 'round';
      x.beginPath();
      const sx = rnd() * w;
      const sy = rnd() * h;
      x.moveTo(sx, sy);
      x.bezierCurveTo(sx + 40, sy - 30, sx + 90, sy + 30, sx + 140 + rnd() * 60, sy + (rnd() - 0.5) * 40);
      x.stroke();
      x.globalAlpha = 1;
    }
  });
}

function brickTexture(red = false) {
  return canvasTexture(256, 256, (x, w, h) => {
    const rnd = rng(4);
    x.fillStyle = red ? '#8A7468' : '#D9D4CB';
    x.fillRect(0, 0, w, h);
    const bh = 16;
    const bw = 40;
    for (let r = 0; r < h / bh; r++)
      for (let c = -1; c < w / bw + 1; c++) {
        const ox = (r % 2) * (bw / 2);
        const v = 225 + Math.floor(rnd() * 22);
        if (red) {
          const k = Math.floor(rnd() * 40);
          x.fillStyle = `rgb(${160 + k},${82 + k / 2},${60 + k / 3})`;
        } else x.fillStyle = `rgb(${v},${v - 4},${v - 10})`;
        x.fillRect(c * bw + ox + 2, r * bh + 2, bw - 4, bh - 4);
      }
    for (let i = 0; i < 200; i++) {
      x.fillStyle = `rgba(150,130,110,${rnd() * 0.12})`;
      x.fillRect(rnd() * w, rnd() * h, 3, 3);
    }
  });
}

/** Şövaledeki tuval: adım adım bir manzara (gökyüzü, tepeler, güneş, ağaç, tarla). */
function paintScene(x: CanvasRenderingContext2D, w: number, h: number, prog: number) {
  x.fillStyle = '#F5F0E4';
  x.fillRect(0, 0, w, h);
  const rnd = rng(77);
  const layers: [string, number, (i: number) => [number, number, number, number]][] = [
    ['#7FA7D9', 70, () => [rnd() * w, rnd() * h * 0.5, 30 + rnd() * 30, 10]],
    ['#F2C14E', 12, () => [w * 0.72 + (rnd() - 0.5) * 20, h * 0.22 + (rnd() - 0.5) * 20, 10, 10]],
    ['#4F7F4A', 50, () => [rnd() * w, h * 0.5 + rnd() * h * 0.15, 40 + rnd() * 30, 12]],
    ['#C9A24A', 60, () => [rnd() * w, h * 0.68 + rnd() * h * 0.32, 40 + rnd() * 30, 10]],
    ['#2F4A2E', 20, () => [w * 0.28 + (rnd() - 0.5) * 30, h * 0.42 + (rnd() - 0.5) * 30, 18, 14]],
    ['#5A3A22', 4, () => [w * 0.28, h * 0.5 + rnd() * 20, 6, 30]],
    ['#C7433A', 14, () => [rnd() * w, h * 0.75 + rnd() * h * 0.2, 6, 6]],
  ];
  const total = layers.reduce((a, l) => a + l[1], 0);
  let n = Math.floor(prog * total);
  for (const [col, cnt, gen] of layers) {
    for (let i = 0; i < cnt; i++) {
      const [px, py, sw, sh] = gen(i);
      if (n-- <= 0) return;
      x.fillStyle = col;
      x.globalAlpha = 0.85;
      x.beginPath();
      x.ellipse(px, py, sw / 2, sh / 2, (rnd() - 0.5) * 0.6, 0, Math.PI * 2);
      x.fill();
      x.globalAlpha = 1;
    }
  }
}

function sunflowerTexture() {
  return canvasTexture(128, 160, (x, w, h) => {
    x.fillStyle = '#D9C38A';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#C49A45';
    x.fillRect(0, h * 0.7, w, h * 0.3);
    x.fillStyle = '#3E6A8C';
    x.beginPath();
    x.moveTo(w * 0.32, h * 0.95);
    x.lineTo(w * 0.36, h * 0.62);
    x.lineTo(w * 0.64, h * 0.62);
    x.lineTo(w * 0.68, h * 0.95);
    x.fill();
    const flowers: [number, number, number][] = [
      [0.5, 0.32, 18],
      [0.3, 0.42, 14],
      [0.7, 0.44, 15],
      [0.42, 0.18, 12],
      [0.62, 0.2, 11],
    ];
    for (const [fx, fy, r] of flowers) {
      x.strokeStyle = '#5E7A2E';
      x.lineWidth = 3;
      x.beginPath();
      x.moveTo(fx * w, fy * h);
      x.lineTo(w * 0.5, h * 0.62);
      x.stroke();
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2;
        x.fillStyle = k % 2 ? '#F0B429' : '#E89A1C';
        x.beginPath();
        x.ellipse(
          fx * w + Math.cos(a) * r * 0.8,
          fy * h + Math.sin(a) * r * 0.8,
          r * 0.45,
          r * 0.18,
          a,
          0,
          Math.PI * 2,
        );
        x.fill();
      }
      x.fillStyle = '#6B4320';
      x.beginPath();
      x.arc(fx * w, fy * h, r * 0.42, 0, Math.PI * 2);
      x.fill();
    }
  });
}

function abstractTexture(seed: number) {
  return canvasTexture(128, 128, (x, w, h) => {
    const rnd = rng(seed);
    x.fillStyle = '#EFE8DA';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) {
      x.fillStyle = PAL[Math.floor(rnd() * PAL.length)];
      if (rnd() > 0.5) x.fillRect(rnd() * w * 0.6, rnd() * h * 0.6, 20 + rnd() * 50, 20 + rnd() * 50);
      else {
        x.beginPath();
        x.arc(rnd() * w, rnd() * h, 10 + rnd() * 30, 0, Math.PI * 2);
        x.fill();
      }
    }
  });
}

export default function create(): Character {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);
  const bake = new Baker();

  const mSteel = clay('#2C2F33', { rough: 0.45 });
  const mWood = clay('#A47A50', { rough: 0.6 });
  const mWoodDk = clay('#5E4330', { rough: 0.6 });
  const mPlaster = clay('#F1ECE2', { rough: 0.85 });
  const mWhite = clay('#F6F2EA', { rough: 0.7 });
  const mGlass = new THREE.MeshStandardMaterial({
    color: '#DDEFF2',
    transparent: true,
    opacity: 0.3,
    roughness: 0.05,
    depthWrite: false,
  });

  const R = 0.95;
  const HW = 0.44;
  const F = -0.3;
  const TOP = 0.3;
  const ZB = 0.06;
  const hullMat = new THREE.MeshStandardMaterial({ map: linenTexture(), roughness: 0.9 });
  const mBrick = texMat(brickTexture(), 0.9);
  const S = shell(root, bake, {
    hw: HW,
    f: F,
    top: TOP,
    zb: ZB,
    hull: hullMat,
    facade: texMat(brickTexture(true), 0.9),
    facadeUV: 1.0,
    rim: mSteel,
    collar: clay('#1E1C1A'),
    floor: texMat(
      canvasTexture(128, 128, (x, w, h) => {
        const rnd = rng(8);
        x.fillStyle = '#B8A58A';
        x.fillRect(0, 0, w, h);
        x.strokeStyle = '#9C8A70';
        x.lineWidth = 2;
        for (let i = 0; i <= h; i += 20) {
          x.beginPath();
          x.moveTo(0, i);
          x.lineTo(w, i);
          x.stroke();
        }
        for (let k = 0; k < 30; k++) {
          x.fillStyle = PAL[Math.floor(rnd() * PAL.length)];
          x.beginPath();
          x.arc(rnd() * w, rnd() * h, 1 + rnd() * 3, 0, Math.PI * 2);
          x.fill();
        }
      }),
      0.8,
    ),
    back: mBrick,
    left: mBrick,
    ceil: clay('#E6DFD2', { rough: 0.9 }),
    corner: 0.01,
  });
  const { PZ, zc: ZC } = S;

  /* ---------- ön yüz: atölye penceresi, yazı, damlalar ---------- */
  bake.put(mSteel, new THREE.BoxGeometry(HW * 2 + 0.04, 0.025, 0.03), 0, TOP + 0.012, PZ + 0.02);
  bake.put(mSteel, new THREE.BoxGeometry(HW * 2 + 0.04, 0.025, 0.05), 0, F - 0.012, PZ + 0.025);
  for (const sx of [-1, 1])
    bake.put(mSteel, new THREE.BoxGeometry(0.025, TOP - F + 0.05, 0.03), sx * (HW + 0.012), (TOP + F) / 2, PZ + 0.02);
  for (let i = 1; i < 5; i++)
    bake.put(mSteel, new THREE.BoxGeometry(0.008, TOP - F, 0.01), -HW + (i * HW * 2) / 5, (TOP + F) / 2, PZ + 0.003);
  for (let j = 1; j < 3; j++)
    bake.put(mSteel, new THREE.BoxGeometry(HW * 2, 0.008, 0.01), 0, F + (j * (TOP - F)) / 3 + 0.08, PZ + 0.003);
  // bir cam bölme açık (eğik)
  const pane = new THREE.Mesh(new THREE.PlaneGeometry((HW * 2) / 5 - 0.01, (TOP - F) / 3 - 0.02), mGlass);
  const paneHinge = new THREE.Group();
  paneHinge.position.set(-HW + (HW * 2) / 10 + (HW * 2) / 5, TOP - 0.005, PZ + 0.01);
  root.add(paneHinge);
  pane.position.y = -((TOP - F) / 3 - 0.02) / 2;
  paneHinge.add(pane);
  const paneFrame = new THREE.Mesh(new THREE.BoxGeometry((HW * 2) / 5, 0.008, 0.008), mSteel);
  paneFrame.position.y = -((TOP - F) / 3 - 0.02);
  paneHinge.add(paneFrame);
  paneHinge.rotation.x = -0.45;
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.09),
    new THREE.MeshBasicMaterial({
      transparent: true,
      map: canvasTexture(500, 90, (x, w, h) => {
        x.fillStyle = '#F3EDE2';
        x.font = 'italic 600 58px Georgia, serif';
        x.textAlign = 'center';
        x.fillText('Atelier Zero', w / 2, 62);
      }),
    }),
  );
  sign.position.set(0, TOP + 0.11, PZ + 0.03);
  root.add(sign);
  // damlalar (pervazdan aşağı, uzayabilen)
  const drips: { m: THREE.Mesh; base: number; ph: number }[] = [];
  [-0.3, -0.12, 0.05, 0.22, 0.36].forEach((dx, k) => {
    const col = PAL[k % PAL.length];
    const m = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.008, 1, 4, 8).translate(0, -0.5, 0),
      clay(col, { rough: 0.25 }),
    );
    m.position.set(dx, F - 0.02, PZ + 0.045);
    root.add(m);
    const blob = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), clay(col, { rough: 0.25 }));
    blob.scale.set(1.4, 0.6, 1);
    blob.position.set(dx, F - 0.02, PZ + 0.045);
    root.add(blob);
    drips.push({ m, base: 0.04 + (k % 3) * 0.025, ph: k * 1.3 });
  });

  /* ---------- oda: şövale + tuval ---------- */
  const EX = -0.04;
  const EZ = ZC + 0.02;
  const mEasel = clay('#8A6440', { rough: 0.6 });
  bake.put(mEasel, new THREE.BoxGeometry(0.012, 0.42, 0.012), EX - 0.08, F + 0.2, EZ, 0.08, 0, -0.12);
  bake.put(mEasel, new THREE.BoxGeometry(0.012, 0.42, 0.012), EX + 0.08, F + 0.2, EZ, 0.08, 0, 0.12);
  bake.put(mEasel, new THREE.BoxGeometry(0.012, 0.4, 0.012), EX, F + 0.19, EZ - 0.09, -0.35, 0, 0);
  bake.put(mEasel, new THREE.BoxGeometry(0.2, 0.014, 0.03), EX, F + 0.1, EZ + 0.012);
  const canvasC = liveCanvas(256, 200);
  const canv = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.19), canvasC.mat);
  canv.position.set(EX, F + 0.215, EZ + 0.03);
  canv.rotation.x = -0.08;
  root.add(canv);
  bake.put(mWhite, new THREE.BoxGeometry(0.25, 0.2, 0.012), EX, F + 0.215, EZ + 0.022, -0.08);
  // fırça (tuvale uzanan)
  const brushArm = new THREE.Group();
  brushArm.position.set(EX + 0.05, F + 0.2, EZ + 0.08);
  root.add(brushArm);
  const bhandle = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.004, 0.1, 6).translate(0, 0.05, 0), mWoodDk);
  brushArm.add(bhandle);
  const btip = new THREE.Mesh(new THREE.ConeGeometry(0.005, 0.016, 6), clay(PAL[0]));
  btip.rotation.x = Math.PI;
  btip.position.y = -0.006;
  brushArm.add(btip);

  /* ---------- alçı büst (sol) ---------- */
  const BX = -0.3;
  const BZ = ZC + 0.03;
  bake.put(mPlaster, new THREE.BoxGeometry(0.1, 0.16, 0.1), BX, F + 0.08, BZ);
  bake.put(mPlaster, new THREE.BoxGeometry(0.12, 0.014, 0.12), BX, F + 0.167, BZ);
  bake.put(
    mPlaster,
    new THREE.SphereGeometry(0.055, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    BX,
    F + 0.175,
    BZ,
    0,
    0,
    0,
    [1.2, 0.7, 0.8],
  );
  bake.put(mPlaster, new THREE.CylinderGeometry(0.018, 0.022, 0.04, 12), BX, F + 0.225, BZ);
  bake.put(mPlaster, new THREE.SphereGeometry(0.034, 18, 14), BX, F + 0.27, BZ + 0.003, 0, 0, 0, [0.9, 1.1, 1]);
  bake.put(
    mPlaster,
    new THREE.SphereGeometry(0.036, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2.2),
    BX,
    F + 0.285,
    BZ - 0.006,
    -0.3,
    0,
    0,
    [0.95, 0.8, 1],
  );
  bake.put(mPlaster, new THREE.ConeGeometry(0.006, 0.016, 6), BX, F + 0.268, BZ + 0.037, Math.PI / 2);

  /* ---------- boya masası (sağ) ---------- */
  const TX = 0.28;
  const TZ = ZB + 0.12;
  const TY = F + 0.13;
  bake.put(mWood, rbox(0.2, 0.014, 0.1, 0.004), TX, TY, TZ);
  for (const [lx, lz] of [
    [-0.09, -0.04],
    [0.09, -0.04],
    [-0.09, 0.04],
    [0.09, 0.04],
  ])
    bake.put(mWoodDk, new THREE.BoxGeometry(0.01, TY - F, 0.01), TX + lx, (TY + F) / 2, TZ + lz);
  bake.put(mWhite, new THREE.BoxGeometry(0.18, 0.004, 0.08), TX, TY + 0.009, TZ, 0, 0.05);
  // kavanozlar + fırçalar
  for (let k = 0; k < 3; k++) {
    const jx = TX - 0.06 + k * 0.045;
    bake.put(mGlass, new THREE.CylinderGeometry(0.016, 0.016, 0.04, 12, 1, true), jx, TY + 0.027, TZ - 0.025);
    bake.put(
      clay(['#9FB7C6', '#C7A88A', '#B9B0D0'][k], { rough: 0.3 }),
      new THREE.CylinderGeometry(0.015, 0.015, 0.02, 12),
      jx,
      TY + 0.017,
      TZ - 0.025,
    );
    for (let b = 0; b < 3; b++) {
      bake.put(
        mWoodDk,
        new THREE.CylinderGeometry(0.002, 0.0025, 0.08, 5),
        jx + (b - 1) * 0.006,
        TY + 0.06,
        TZ - 0.025,
        0,
        0,
        (b - 1) * 0.15,
      );
    }
  }
  // boya tüpleri
  for (let k = 0; k < 5; k++) {
    bake.put(
      mWhite,
      new THREE.CylinderGeometry(0.008, 0.006, 0.04, 8),
      TX - 0.02 + k * 0.022,
      TY + 0.016,
      TZ + 0.025,
      Math.PI / 2,
      0,
      0.3,
    );
    bake.put(
      clay(PAL[k], { rough: 0.3 }),
      new THREE.CylinderGeometry(0.0085, 0.0085, 0.012, 8),
      TX - 0.02 + k * 0.022 + 0.0,
      TY + 0.016,
      TZ + 0.012,
      Math.PI / 2,
      0,
      0.3,
    );
  }
  // tabure
  bake.put(mWood, new THREE.CylinderGeometry(0.035, 0.035, 0.012, 14), EX + 0.12, F + 0.09, EZ + 0.13);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    bake.put(
      mWoodDk,
      new THREE.CylinderGeometry(0.004, 0.004, 0.09, 5),
      EX + 0.12 + Math.cos(a) * 0.022,
      F + 0.045,
      EZ + 0.13 + Math.sin(a) * 0.022,
      Math.sin(a) * 0.2,
      0,
      -Math.cos(a) * 0.2,
    );
  }

  /* ---------- duvardaki tablolar ---------- */
  const frames: [number, number, number, number, THREE.Texture][] = [
    [-0.3, 0.12, 0.11, 0.14, sunflowerTexture()],
    [-0.15, 0.17, 0.09, 0.09, abstractTexture(1)],
    [0.13, 0.15, 0.12, 0.09, abstractTexture(2)],
    [0.3, 0.1, 0.08, 0.1, abstractTexture(3)],
  ];
  const mFrame = clay('#B8892E', { rough: 0.35 });
  frames.forEach(([fx, fy, fw, fh, tex]) => {
    bake.put(mFrame, new THREE.BoxGeometry(fw + 0.02, fh + 0.02, 0.012), fx, fy, ZB + 0.006);
    bake.put(texMat(tex, 0.8), new THREE.PlaneGeometry(fw, fh), fx, fy, ZB + 0.0125);
  });

  /* ---------- çatı penceresi ışığı ---------- */
  const skyMat = new THREE.MeshBasicMaterial({ color: '#DDEBFF' });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.12), skyMat);
  sky.rotation.x = Math.PI / 2;
  sky.position.set(EX, TOP - 0.002, ZC);
  root.add(sky);
  bake.put(mSteel, new THREE.BoxGeometry(0.21, 0.008, 0.008), EX, TOP - 0.004, ZC);
  bake.put(mSteel, new THREE.BoxGeometry(0.008, 0.008, 0.13), EX, TOP - 0.004, ZC);
  const beam = lightCone(LIGHT, 0.09, 0.16, TOP - F - 0.02);
  beam.cone.position.set(EX, (TOP + F) / 2, ZC + 0.02);
  root.add(beam.cone);
  const lampH = halo(LIGHT, 0.4, 0.15);
  lampH.position.set(EX, TOP - 0.04, ZC);
  root.add(lampH);

  /* ---------- tepe: dev boya kavanozu ---------- */
  const JF = frame(V(0.18, 1, 0.08), 0.92);
  bake.frame.copy(JF);
  bake.put(mGlass, new THREE.CylinderGeometry(0.12, 0.11, 0.22, 28, 1, true), 0, 0, 0.11, Math.PI / 2);
  bake.put(
    clay('#B9B0D0', { rough: 0.25 }),
    new THREE.CylinderGeometry(0.11, 0.105, 0.12, 28),
    0,
    0,
    0.065,
    Math.PI / 2,
  );
  bake.put(
    clay('#C9C3D8', { rough: 0.25 }),
    new THREE.CylinderGeometry(0.112, 0.112, 0.004, 28),
    0,
    0,
    0.127,
    Math.PI / 2,
  );
  bake.put(mSteel, new THREE.TorusGeometry(0.12, 0.008, 6, 28), 0, 0, 0.22);
  const bcols = ['#C7433A', '#2F5DA8', '#D8A23A', '#2E8C83'];
  bcols.forEach((col, k) => {
    const a = (k / 4) * Math.PI * 2 + 0.4;
    const tilt = 0.25;
    const ox = Math.cos(a) * 0.04;
    const oy = Math.sin(a) * 0.04;
    const len = 0.42 + (k % 2) * 0.06;
    // sap (z boyunca, hafif açılı)
    const g = new THREE.CylinderGeometry(0.013, 0.017, len, 8);
    g.rotateX(Math.PI / 2);
    g.rotateY(Math.cos(a) * tilt);
    g.rotateX(-Math.sin(a) * tilt);
    bake.put(
      clay(col, { rough: 0.35 }),
      g,
      ox + Math.cos(a) * len * 0.12,
      oy + Math.sin(a) * len * 0.12,
      0.08 + len / 2,
    );
    const fer = new THREE.CylinderGeometry(0.018, 0.016, 0.045, 8);
    fer.rotateX(Math.PI / 2);
    fer.rotateY(Math.cos(a) * tilt);
    fer.rotateX(-Math.sin(a) * tilt);
    bake.put(
      clay('#C9C9CC', { rough: 0.25 }),
      fer,
      ox + Math.cos(a) * len * 0.24,
      oy + Math.sin(a) * len * 0.24,
      0.08 + len,
    );
    const bristle = new THREE.ConeGeometry(0.021, 0.07, 10);
    bristle.rotateX(Math.PI / 2);
    bristle.rotateY(Math.cos(a) * tilt);
    bristle.rotateX(-Math.sin(a) * tilt);
    bake.put(
      clay(col, { rough: 0.6 }),
      bristle,
      ox + Math.cos(a) * len * 0.27,
      oy + Math.sin(a) * len * 0.27,
      0.08 + len + 0.045,
    );
  });
  bake.frame.identity();
  // sıçrayan boya damlaları
  const splats = Array.from({ length: 14 }, (_, k) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), clay(PAL[k % PAL.length], { rough: 0.2 }));
    m.visible = false;
    root.add(m);
    const a = (k / 14) * Math.PI * 2;
    return { m, v: new THREE.Vector3(Math.cos(a) * 0.5, 1.4 + (k % 3) * 0.25, Math.sin(a) * 0.5 + 0.2) };
  });
  const jarTop = new THREE.Vector3(0, 0, 0.14).applyMatrix4(JF);
  const up = new THREE.Vector3(0, 0, 1).transformDirection(JF);

  /* ---------- yörünge: palet + fırça darbesi halkası ---------- */
  const pal = new THREE.Group();
  root.add(pal);
  const ps = new THREE.Shape();
  ps.moveTo(0.1, 0);
  ps.bezierCurveTo(0.1, 0.08, -0.02, 0.1, -0.08, 0.06);
  ps.bezierCurveTo(-0.13, 0.02, -0.12, -0.07, -0.04, -0.08);
  ps.bezierCurveTo(0.0, -0.085, 0.02, -0.05, 0.05, -0.05);
  ps.bezierCurveTo(0.09, -0.05, 0.1, -0.03, 0.1, 0);
  const thumb = new THREE.Path();
  thumb.absarc(0.045, -0.015, 0.016, 0, Math.PI * 2, true);
  ps.holes.push(thumb);
  const palGeo = new THREE.ExtrudeGeometry(ps, {
    depth: 0.008,
    bevelEnabled: true,
    bevelSize: 0.003,
    bevelThickness: 0.003,
    bevelSegments: 2,
  });
  pal.add(new THREE.Mesh(palGeo, clay('#C49A6C', { rough: 0.5 })));
  PAL.forEach((col, k) => {
    const a = 1.6 + k * 0.48;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), clay(col, { rough: 0.25 }));
    b.scale.set(1, 1, 0.45);
    b.position.set(Math.cos(a) * 0.07 - 0.01, Math.sin(a) * 0.05, 0.012);
    pal.add(b);
  });
  pal.scale.setScalar(1.6);

  const strokeTex = canvasTexture(2048, 64, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, 0);
    PAL.slice(0, 5).forEach((c, i) => g.addColorStop(i / 4, c));
    x.fillStyle = g;
    const rnd = rng(5);
    for (let i = 0; i < w; i += 2) {
      const top = 8 + Math.sin(i * 0.01) * 4 + rnd() * 6;
      const bot = h - 8 - Math.cos(i * 0.013) * 4 - rnd() * 6;
      x.fillRect(i, top, 2, bot - top);
    }
    // kıl izleri
    x.globalCompositeOperation = 'destination-out';
    for (let k = 0; k < 40; k++) {
      x.fillStyle = `rgba(0,0,0,${0.2 + rnd() * 0.4})`;
      x.fillRect(0, rnd() * h, w, 1);
    }
    x.globalCompositeOperation = 'source-over';
  });
  strokeTex.wrapS = THREE.RepeatWrapping;
  const fadeTex = canvasTexture(256, 4, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#000');
    g.addColorStop(0.08, '#fff');
    g.addColorStop(0.85, '#fff');
    g.addColorStop(1, '#000');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
  });
  fadeTex.wrapS = THREE.RepeatWrapping;
  const ringG = new THREE.Group();
  ringG.rotation.set(0.3, 0, -0.15);
  root.add(ringG);
  const RR = 1.34;
  const strokeMat = new THREE.MeshStandardMaterial({
    map: strokeTex,
    alphaMap: fadeTex,
    transparent: true,
    side: THREE.DoubleSide,
    roughness: 0.4,
    depthWrite: false,
  });
  const strokeRing = new THREE.Mesh(new THREE.CylinderGeometry(RR, RR, 0.06, 160, 1, true, 0, Math.PI * 2), strokeMat);
  ringG.add(strokeRing);
  const bigBrush = new THREE.Group();
  ringG.add(bigBrush);
  const bbH = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.02, 0.36, 10).translate(0, 0.2, 0),
    clay('#2B2B2E', { rough: 0.35 }),
  );
  bigBrush.add(bbH);
  const bbF = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.02, 0.06, 10).translate(0, 0.0, 0),
    clay('#C9C9CC', { rough: 0.25 }),
  );
  bigBrush.add(bbF);
  const bbTipMat = new THREE.MeshStandardMaterial({
    color: PAL[0],
    emissive: PAL[0],
    emissiveIntensity: 0.08,
    roughness: 0.6,
  });
  const bbT = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.09, 12).rotateX(Math.PI).translate(0, -0.075, 0), bbTipMat);
  bigBrush.add(bbT);

  bake.build(root);

  /* ================= durum ================= */
  const DUR = 4;
  const shot = new OneShot(DUR);
  let paintT = 0.3;
  let canvasAcc = 1;
  let brushA = 0;
  const tipCols = PAL.slice(0, 5).map((c) => new THREE.Color(c));

  const show = artShow(root);
  return {
    group,
    poke() {
      shot.start();
      splats.forEach((s) => (s.m.visible = true));
    },
    update(s) {
      const { dt, t, night, reduce } = s;
      const hv = s.hover;
      const rm = reduce ? 0.2 : 1;
      const p = shot.tick(dt);
      const poking = p >= 0;
      const tau = poking ? p * DUR : -1;
      const boost = poking ? smooth(0, 0.3, tau) * (1 - smooth(3, 4, tau)) : 0;

      // tuval kendiliğinden boyanır; tıklamada tamamlanır; bitince bir süre bekler ve baştan başlar
      paintT += dt * (poking ? 0.45 : 0.03 * (1 + hv));
      if (paintT > 1.5) paintT = 0;
      const prog = Math.min(1, paintT);
      canvasAcc += dt;
      if (canvasAcc > 0.12) {
        canvasAcc = 0;
        paintScene(canvasC.x, canvasC.w, canvasC.h, prog);
        canvasC.tex.needsUpdate = true;
      }
      canvasC.mat.color.setScalar(0.85 + night * 0.15);
      // fırça tuvalin üstünde gezinir
      const bx = Math.sin(t * 2.3 * (1 + boost * 2)) * 0.07;
      const by = Math.cos(t * 1.7 * (1 + boost * 2)) * 0.05;
      brushArm.position.set(EX + bx, F + 0.215 + by, EZ + 0.045);
      brushArm.rotation.z = -0.6 + Math.sin(t * 2.3) * 0.15;
      brushArm.visible = prog < 1;

      // ışık
      skyMat.color.set('#DDEBFF').multiplyScalar(night ? 0.5 + (1 - night) * 0.5 : 1);
      beam.m.opacity = 0.06 * (1 - night) + 0.03 + boost * 0.05;
      (lampH.material as THREE.SpriteMaterial).opacity = 0.05 + (1 - night) * 0.15;

      // damlalar
      drips.forEach((d, k) => {
        const len = d.base + Math.sin(t * 0.6 + d.ph) * 0.01 + boost * (0.04 + (k % 2) * 0.03);
        d.m.scale.set(1, Math.max(0.01, len), 1);
      });
      paneHinge.rotation.x = -0.45 + Math.sin(t * 0.4) * 0.05 * rm;

      // sıçrayan boya
      splats.forEach((sp, k) => {
        if (!poking) {
          sp.m.visible = false;
          return;
        }
        const kk = tau - 0.1 - (k % 4) * 0.05;
        if (kk < 0 || kk > 1.6) {
          sp.m.visible = false;
          return;
        }
        sp.m.visible = true;
        const v = sp.v;
        sp.m.position
          .copy(jarTop)
          .addScaledVector(up, v.y * kk - 1.6 * kk * kk)
          .add(new THREE.Vector3(v.x * kk * 0.6, 0, v.z * kk * 0.6));
        sp.m.scale.setScalar(1 - smooth(1.1, 1.6, kk));
      });

      // fırça darbesi halkası: fırça önde, iz arkasında
      brushA += dt * (0.25 + hv * 0.2 + boost * 1.2) * rm;
      const ang = brushA;
      bigBrush.position.set(Math.cos(ang) * RR, 0.04, -Math.sin(ang) * RR);
      bigBrush.rotation.set(0, ang, 0.5);
      // silindirde u = 0.25 + açı/2π: izin en parlak yeri fırçanın hemen arkası olsun
      fadeTex.offset.x = 0.6 - ang / (Math.PI * 2);
      strokeTex.offset.x = -(ang / (Math.PI * 2)) * 0.2;
      const ci = Math.floor((brushA * 0.3) % 5);
      bbTipMat.color.copy(tipCols[ci]);
      bbTipMat.emissive.copy(tipCols[ci]);

      // palet
      const pa = t * 0.2 * rm + 3.6;
      pal.position.set(Math.cos(pa) * 1.25, 0.55 + Math.sin(t * 0.7) * 0.05, Math.sin(pa) * 1.25);
      pal.rotation.set(-0.9, -pa * 0.3, Math.sin(t * 0.5) * 0.3);

      show(tau, s);
      bodyMotion(root, t, tau, rm, reduce, -0.25, 0.2);
    },
  };
}
