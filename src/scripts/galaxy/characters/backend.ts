import * as THREE from 'three';
import { canvasTexture, clay, OneShot, rbox, smooth, tube, type Character } from './kit';
import { backendShow } from './shows';
import {
  Baker,
  bodyMotion,
  bulbs,
  extrude,
  frame,
  halo,
  lightCone,
  place,
  puffs,
  rng,
  shell,
  texMat,
  V,
} from './forge';

/**
 * Backend: buharla çalışan bir makine dairesi gezegeni.
 * Gövde: zamanla yeşile çalmış bakır levhalar, pirinç perçinler. Ön yüz: dökme demir cephe, pirinç levha.
 * İçeride: arka duvarda camlı pirinç sunucu dolapları (LED'leri istek geldikçe yanar), ortada pistonlu bir
 * kazan ve basınç göstergesi, zeminde istek paketlerini (JSON sandıkları) soldan kazana, oradan sağdaki
 * cam veritabanı tankına taşıyan konveyör; tavanda vanalı borular.
 * Dışarıda: iki baca ve buhar, yan tarafta gövdeye gömülü dönen büyük dişli, vana çarkı, yörüngede
 * kargo taşıyan küçük bir zeplin.
 * Boşta: konveyör akar, pistonlar ritimle iner kalkar, buhar tüter, tankın seviyesi dalgalanır.
 * Üzerine gelince: trafik artar, LED'ler sıklaşır.
 * Tıklayınca: basınç kırmızıya çıkar, pistonlar hızlanır, bacalardan buhar fışkırır, dişli döner, zeplin yalpalar.
 */

const COPPER = '#B5673A';
const BRASS = '#C9A24E';
const PATINA = '#5FA89A';
const GLOW = '#9FF0C8';
const AMBER = '#FFB24A';

function copperTexture(bump: boolean) {
  return canvasTexture(1024, 512, (x, w, h) => {
    const rnd = rng(81);
    x.fillStyle = bump ? '#7A7A7A' : '#8E4E2C';
    x.fillRect(0, 0, w, h);
    const rows = [0, 70, 150, 236, 326, 420, 512];
    for (let r = 0; r < rows.length - 1; r++) {
      const y0 = rows[r];
      const ph = rows[r + 1] - y0;
      const n = 10 - r;
      const pw = w / n;
      const off = r % 2 ? pw / 2 : 0;
      for (let c = -1; c < n; c++) {
        const px = c * pw + off;
        const k = rnd();
        if (bump) {
          const v = 120 + Math.round(k * 20);
          x.fillStyle = `rgb(${v},${v},${v})`;
        } else {
          const base = [150 + k * 40, 80 + k * 26, 44 + k * 14];
          x.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`;
        }
        x.fillRect(px + 3, y0 + 3, pw - 6, ph - 6);
        if (!bump) {
          // ısıl renk geçişi
          const g = x.createLinearGradient(px, y0, px + pw, y0 + ph);
          g.addColorStop(0, 'rgba(255,200,150,0.15)');
          g.addColorStop(1, 'rgba(60,20,10,0.25)');
          x.fillStyle = g;
          x.fillRect(px + 3, y0 + 3, pw - 6, ph - 6);
        }
        x.fillStyle = bump ? '#D0D0D0' : '#D9B25C';
        for (const [dx, dy] of [
          [10, 10],
          [pw - 10, 10],
          [10, ph - 10],
          [pw - 10, ph - 10],
        ]) {
          x.beginPath();
          x.arc(px + dx, y0 + dy, bump ? 4 : 3.2, 0, Math.PI * 2);
          x.fill();
        }
      }
    }
    if (bump) return;
    // yeşil pas akıntıları
    for (let i = 0; i < 70; i++) {
      const sx = rnd() * w;
      const sy = rows[Math.floor(rnd() * 5)] + 4;
      const len = 20 + rnd() * 70;
      const g = x.createLinearGradient(0, sy, 0, sy + len);
      g.addColorStop(0, 'rgba(95,168,154,0.75)');
      g.addColorStop(1, 'rgba(95,168,154,0)');
      x.fillStyle = g;
      x.fillRect(sx, sy, 4 + rnd() * 10, len);
    }
    for (let i = 0; i < 180; i++) {
      x.fillStyle = `rgba(95,168,154,${rnd() * 0.35})`;
      x.beginPath();
      x.arc(rnd() * w, rnd() * h, 2 + rnd() * 6, 0, Math.PI * 2);
      x.fill();
    }
    x.fillStyle = '#3A2A20';
    x.fillRect(0, 0, w, 8);
  });
}

function ironTexture() {
  return canvasTexture(512, 512, (x, w, h) => {
    const rnd = rng(82);
    x.fillStyle = '#2C2826';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 2400; i++) {
      x.fillStyle = `rgba(${rnd() > 0.5 ? '90,80,72' : '10,8,6'},${rnd() * 0.25})`;
      x.fillRect(rnd() * w, rnd() * h, 2, 2);
    }
    // dökme süs: ince çerçeveler
    x.strokeStyle = 'rgba(201,162,78,0.25)';
    x.lineWidth = 3;
    x.strokeRect(30, 30, w - 60, h - 60);
  });
}

function rackWall() {
  return canvasTexture(320, 256, (x, w, h) => {
    x.fillStyle = '#1E1A17';
    x.fillRect(0, 0, w, h);
    // tuğla duvar
    for (let j = 0; j < h; j += 16)
      for (let i = -((j / 16) % 2) * 16; i < w; i += 32) {
        x.fillStyle = `rgb(${70 + ((i * 7 + j * 3) % 20)},${36},${28})`;
        x.fillRect(i + 1, j + 1, 30, 14);
      }
    // dolaplar
    for (let k = 0; k < 4; k++) {
      const px = 14 + k * 76;
      x.fillStyle = '#5A3E22';
      x.fillRect(px, 20, 64, 176);
      x.fillStyle = '#C9A24E';
      x.fillRect(px + 2, 22, 60, 4);
      x.fillRect(px + 2, 190, 60, 4);
      x.fillStyle = '#0E1412';
      x.fillRect(px + 6, 30, 52, 156);
      for (let u = 0; u < 9; u++) {
        x.fillStyle = '#2A2E2C';
        x.fillRect(px + 8, 33 + u * 17, 48, 13);
        x.fillStyle = '#4A4E4C';
        for (let v = 0; v < 6; v++) x.fillRect(px + 24 + v * 5, 37 + u * 17, 3, 5);
      }
      x.fillStyle = 'rgba(200,230,220,0.1)';
      x.fillRect(px + 6, 30, 20, 156);
    }
  });
}

function floorPlates() {
  return canvasTexture(256, 160, (x, w, h) => {
    x.fillStyle = '#3A3430';
    x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(0,0,0,0.5)';
    for (let i = 0; i < w; i += 64) x.strokeRect(i, 0, 64, h);
    x.fillStyle = 'rgba(120,110,100,0.5)';
    for (let j = 6; j < h; j += 12)
      for (let i = 6 + ((j / 12) % 2) * 6; i < w; i += 12) {
        x.save();
        x.translate(i, j);
        x.rotate(0.6);
        x.fillRect(-4, -1, 8, 2);
        x.restore();
      }
  });
}

function crateTexture() {
  return canvasTexture(64, 64, (x, w, h) => {
    x.fillStyle = '#A87C4A';
    x.fillRect(0, 0, w, h);
    x.strokeStyle = '#6B4628';
    x.lineWidth = 4;
    x.strokeRect(2, 2, w - 4, h - 4);
    x.beginPath();
    x.moveTo(4, 4);
    x.lineTo(w - 4, h - 4);
    x.stroke();
    x.fillStyle = '#2A1A10';
    x.font = 'bold 14px monospace';
    x.textAlign = 'center';
    x.fillText('{ }', w / 2, h / 2 + 5);
  });
}

function gearShape(n: number, r: number, tooth: number, hole: number) {
  const s = new THREE.Shape();
  for (let i = 0; i < n * 2; i++) {
    const a0 = (i / (n * 2)) * Math.PI * 2;
    const a1 = ((i + 1) / (n * 2)) * Math.PI * 2;
    const rr = i % 2 ? r : r + tooth;
    if (i === 0) s.moveTo(Math.cos(a0) * rr, Math.sin(a0) * rr);
    s.lineTo(Math.cos(a0) * rr, Math.sin(a0) * rr);
    s.lineTo(Math.cos(a1) * rr, Math.sin(a1) * rr);
  }
  const hp = new THREE.Path();
  hp.absarc(0, 0, hole, 0, Math.PI * 2, true);
  s.holes.push(hp);
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    const p = new THREE.Path();
    p.absarc(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6, r * 0.18, 0, Math.PI * 2, true);
    s.holes.push(p);
  }
  return s;
}

export default function create(): Character {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);
  const bake = new Baker();

  const mCopper = clay(COPPER, { rough: 0.5 });
  const mBrass = clay(BRASS, { rough: 0.4 });
  const mIron = clay('#2C2826');
  const mIronLt = clay('#4A4440');
  const mPatina = clay(PATINA);
  const mOx = clay('#6E2A22');
  const mWood = clay('#6B4628');
  const mGlass = new THREE.MeshStandardMaterial({
    color: '#CFE8E0',
    roughness: 0.1,
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
  });
  const mBelt = clay('#1E1C1A');
  const mCream = clay('#EFE6D2');

  const cuBump = copperTexture(true);
  cuBump.colorSpace = THREE.NoColorSpace;
  const HW = 0.47;
  const F = -0.35;
  const TOP = 0.28;
  const ZB = 0.12;
  const S = shell(root, bake, {
    hw: HW,
    f: F,
    top: TOP,
    zb: ZB,
    hull: new THREE.MeshStandardMaterial({
      map: copperTexture(false),
      bumpMap: cuBump,
      bumpScale: 1.6,
      roughness: 0.55,
      metalness: 0.15,
      emissive: '#3A1A0E',
      emissiveIntensity: 0.35,
    }),
    facade: texMat(ironTexture(), 0.7),
    facadeUV: 1.4,
    rim: mBrass,
    collar: mIron,
    floor: texMat(floorPlates(), 0.7),
    back: texMat(rackWall(), 0.85),
    left: texMat(rackWall(), 0.85),
    ceil: mIron,
    corner: 0.05,
  });
  const { PZ, zc: ZC } = S;

  /* ---------- cephe: pirinç çerçeve, perçinler, levha, göstergeler ---------- */
  const fr = new THREE.Shape();
  fr.moveTo(-HW - 0.04, F - 0.04);
  fr.lineTo(HW + 0.04, F - 0.04);
  fr.lineTo(HW + 0.04, TOP + 0.04);
  fr.lineTo(-HW - 0.04, TOP + 0.04);
  fr.lineTo(-HW - 0.04, F - 0.04);
  const frh = new THREE.Path();
  frh.moveTo(-HW, F);
  frh.lineTo(-HW, TOP);
  frh.lineTo(HW, TOP);
  frh.lineTo(HW, F);
  frh.lineTo(-HW, F);
  fr.holes.push(frh);
  bake.put(mBrass, extrude(fr, 0.02, 0.006, 4), 0, 0, PZ + 0.022);
  const rivet = new THREE.IcosahedronGeometry(0.012, 0);
  for (let i = 0; i <= 12; i++) {
    const u = -HW - 0.02 + (i / 12) * (HW * 2 + 0.04);
    bake.put(mBrass, rivet, u, TOP + 0.02, PZ + 0.036);
    bake.put(mBrass, rivet, u, F - 0.02, PZ + 0.036);
  }
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.34, 0.065),
    texMat(
      canvasTexture(340, 66, (x, w, h) => {
        x.fillStyle = BRASS;
        x.fillRect(0, 0, w, h);
        x.strokeStyle = '#6B4E22';
        x.lineWidth = 3;
        x.strokeRect(5, 5, w - 10, h - 10);
        x.fillStyle = '#2A1A0A';
        x.font = '600 26px Georgia, serif';
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.fillText('BACKEND WORKS', w / 2, h / 2 + 2);
      }),
      0.4,
    ),
  );
  plate.position.set(0, TOP + 0.12, PZ + 0.034);
  root.add(plate);
  // cephe göstergeleri (sol alt) ve sinyal lambaları (sağ alt)
  const gauge = (gx: number, gy: number, r: number, gz = PZ + 0.03) => {
    bake.put(mBrass, new THREE.CylinderGeometry(r, r, 0.02, 24), gx, gy, gz, Math.PI / 2);
    const face = new THREE.Mesh(
      new THREE.CircleGeometry(r * 0.85, 24),
      texMat(
        canvasTexture(96, 96, (x, w, h) => {
          x.fillStyle = '#F2EAD6';
          x.fillRect(0, 0, w, h);
          x.strokeStyle = '#2A2420';
          x.lineWidth = 2;
          for (let i = 0; i <= 10; i++) {
            const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
            x.beginPath();
            x.moveTo(48 + Math.cos(a) * 30, 48 + Math.sin(a) * 30);
            x.lineTo(48 + Math.cos(a) * 38, 48 + Math.sin(a) * 38);
            x.stroke();
          }
          x.strokeStyle = '#B33A2E';
          x.lineWidth = 5;
          x.beginPath();
          x.arc(48, 48, 36, Math.PI * 0.25 - 0.5, Math.PI * 0.25);
          x.stroke();
        }),
        0.6,
      ),
    );
    face.position.set(gx, gy, gz + 0.011);
    root.add(face);
    const piv = new THREE.Group();
    piv.position.set(gx, gy, gz + 0.013);
    const nd = new THREE.Mesh(rbox(0.003, r * 0.75, 0.002, 0.001), mOx);
    nd.position.y = r * 0.32;
    piv.add(nd);
    root.add(piv);
    return piv;
  };
  const needles = [gauge(-0.36, F - 0.13, 0.055), gauge(-0.22, F - 0.13, 0.04)];
  const sig = bulbs(
    root,
    [0.2, 0.27, 0.34].map((sx) => new THREE.Vector3(sx, F - 0.13, PZ + 0.045)),
    0.016,
    0.1,
  );
  for (const sx of [0.2, 0.27, 0.34])
    bake.put(mBrass, new THREE.CylinderGeometry(0.022, 0.022, 0.012, 16), sx, F - 0.13, PZ + 0.03, Math.PI / 2);

  /* ---------- oda: kazan + pistonlar ---------- */
  const BX = -0.04;
  const BZ = ZB + 0.12;
  bake.put(mCopper, new THREE.CylinderGeometry(0.11, 0.11, 0.3, 28), BX, F + 0.17, BZ);
  bake.put(mCopper, new THREE.SphereGeometry(0.11, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), BX, F + 0.32, BZ);
  for (const yy of [F + 0.05, F + 0.17, F + 0.29])
    bake.put(mBrass, new THREE.TorusGeometry(0.112, 0.008, 6, 32), BX, yy, BZ, Math.PI / 2);
  bake.put(mIron, new THREE.CylinderGeometry(0.03, 0.03, 0.05, 12), BX, F + 0.17, BZ + 0.12, Math.PI / 2);
  // kazan kapağı + yanan ateş
  const fireMat = new THREE.MeshBasicMaterial({ color: AMBER });
  const fire = new THREE.Mesh(new THREE.CircleGeometry(0.03, 16), fireMat);
  fire.position.set(BX, F + 0.08, BZ + 0.111);
  root.add(fire);
  bake.put(mIron, new THREE.TorusGeometry(0.034, 0.008, 6, 20), BX, F + 0.08, BZ + 0.112);
  const fireH = halo(AMBER, 0.2, 0.4);
  fireH.position.set(BX, F + 0.08, BZ + 0.14);
  root.add(fireH);
  // kazan basınç göstergesi
  const bgauge = gauge(BX, F + 0.22, 0.04, BZ + 0.112);
  // pistonlar
  const pistons = [-1, 1].map((sx) => {
    const px = BX + sx * 0.16;
    bake.put(mIronLt, new THREE.CylinderGeometry(0.03, 0.03, 0.12, 14), px, F + 0.06, BZ);
    bake.put(mBrass, new THREE.TorusGeometry(0.031, 0.005, 5, 16), px, F + 0.12, BZ, Math.PI / 2);
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.16, 8), mBrass);
    root.add(rod);
    const cap = new THREE.Mesh(rbox(0.05, 0.02, 0.05, 0.006), mIron);
    root.add(cap);
    return { px, rod, cap, sx };
  });
  // volan
  const flywheel = new THREE.Mesh(extrude(gearShape(14, 0.07, 0.012, 0.012), 0.012, 0.003, 4), mIron);
  flywheel.position.set(BX, F + 0.24, BZ - 0.1);
  root.add(flywheel);

  /* ---------- konveyör + paketler + veritabanı tankı ---------- */
  const CZ = ZC + 0.13;
  const CY = F + 0.05;
  bake.put(mIronLt, rbox(HW * 2 - 0.04, 0.03, 0.07, 0.008), 0, CY, CZ);
  bake.put(mBelt, rbox(HW * 2 - 0.05, 0.006, 0.06, 0.002), 0, CY + 0.017, CZ);
  for (let i = 0; i < 9; i++)
    bake.put(
      mIron,
      new THREE.CylinderGeometry(0.008, 0.008, 0.07, 8),
      -HW + 0.05 + i * ((HW * 2 - 0.1) / 8),
      F + 0.02,
      CZ,
      Math.PI / 2,
    );
  for (const sx of [-HW + 0.04, HW - 0.04]) bake.put(mIron, rbox(0.012, 0.05, 0.06, 0.002), sx, F + 0.025, CZ);
  const crateMat = texMat(crateTexture(), 0.8);
  const CRATES = 5;
  const crates = Array.from({ length: CRATES }, () => {
    const m = new THREE.Mesh(rbox(0.045, 0.045, 0.045, 0.005), crateMat);
    root.add(m);
    return m;
  });
  // veritabanı tankı (sağ arka)
  const TX = 0.32;
  const TZ = ZB + 0.1;
  bake.put(mBrass, new THREE.CylinderGeometry(0.085, 0.09, 0.025, 24), TX, F + 0.012, TZ);
  bake.put(mBrass, new THREE.CylinderGeometry(0.09, 0.085, 0.025, 24), TX, F + 0.33, TZ);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    bake.put(
      mBrass,
      new THREE.CylinderGeometry(0.006, 0.006, 0.3, 6),
      TX + Math.cos(a) * 0.082,
      F + 0.17,
      TZ + Math.sin(a) * 0.082,
    );
  }
  const tankGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.3, 24, 1, true), mGlass);
  tankGlass.position.set(TX, F + 0.17, TZ);
  tankGlass.renderOrder = 3;
  root.add(tankGlass);
  const liquidMat = new THREE.MeshBasicMaterial({ color: GLOW, transparent: true, opacity: 0.55 });
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 1, 24), liquidMat);
  liquid.position.set(TX, F + 0.025, TZ);
  root.add(liquid);
  // disk katmanları (veritabanı simgesi gibi)
  for (let k = 0; k < 3; k++)
    bake.put(mPatina, new THREE.TorusGeometry(0.078, 0.004, 4, 32), TX, F + 0.1 + k * 0.08, TZ, Math.PI / 2);
  const bubbles = Array.from({ length: 6 }, () => {
    const b = new THREE.Mesh(
      new THREE.SphereGeometry(0.008, 6, 4),
      new THREE.MeshBasicMaterial({ color: '#E8FFF4', transparent: true, opacity: 0.8 }),
    );
    root.add(b);
    return b;
  });
  const tankH = halo(GLOW, 0.4, 0.25);
  tankH.position.set(TX, F + 0.17, TZ + 0.1);
  root.add(tankH);

  /* ---------- sunucu dolabı LED'leri (arka duvar önünde) ---------- */
  const ledPts: THREE.Vector3[] = [];
  for (let k = 0; k < 4; k++) {
    if (k === 3) continue; // tank önünde kalır
    const cxp = -HW + 0.06 + k * ((HW * 2) / 4.2) + 0.075;
    for (let u = 0; u < 7; u++)
      ledPts.push(
        new THREE.Vector3(cxp - 0.04 + (u % 2) * 0.02, TOP - 0.11 - u * 0.065 * ((TOP - F) / 0.62) * 0.95, ZB + 0.006),
      );
  }
  const leds = bulbs(root, ledPts, 0.005, 0.035);

  /* ---------- tavan boruları ---------- */
  bake.put(
    mCopper,
    tube([new THREE.Vector3(-HW, TOP - 0.05, ZB + 0.05), new THREE.Vector3(HW, TOP - 0.05, ZB + 0.05)], 0.016, 4, 10),
  );
  bake.put(
    mCopper,
    tube(
      [
        new THREE.Vector3(BX, F + 0.43, BZ),
        new THREE.Vector3(BX, TOP - 0.05, BZ - 0.02),
        new THREE.Vector3(BX + 0.05, TOP - 0.05, ZB + 0.05),
      ],
      0.014,
      10,
      8,
    ),
  );
  bake.put(
    mBrass,
    tube(
      [
        new THREE.Vector3(-HW, TOP - 0.1, ZB + 0.08),
        new THREE.Vector3(-0.2, TOP - 0.1, ZB + 0.08),
        new THREE.Vector3(-0.15, F + 0.25, BZ),
      ],
      0.01,
      12,
      8,
    ),
  );
  for (const vx of [-0.3, 0.2]) {
    bake.put(mOx, new THREE.TorusGeometry(0.022, 0.005, 5, 14), vx, TOP - 0.05, ZB + 0.075);
    bake.put(mOx, rbox(0.04, 0.004, 0.004, 0.001), vx, TOP - 0.05, ZB + 0.075);
  }
  // tavan lambası (kafesli)
  bake.put(mIron, new THREE.CylinderGeometry(0.002, 0.002, 0.04, 4), 0.15, TOP - 0.02, ZC);
  bake.put(mIron, new THREE.SphereGeometry(0.024, 8, 6), 0.15, TOP - 0.055, ZC);
  const cageH = halo('#FFD89A', 0.3, 0.35);
  cageH.position.set(0.15, TOP - 0.06, ZC + 0.03);
  root.add(cageH);
  const cageC = lightCone('#FFD89A', 0.03, 0.2, TOP - 0.06 - F);
  cageC.cone.position.set(0.15, (TOP - 0.06 + F) / 2, ZC);
  root.add(cageC.cone);

  /* ---------- dış: bacalar, dişli, vana çarkı ---------- */
  const chim = [V(-0.3, 1, -0.2), V(0.2, 1, -0.3)].map((d, i) => {
    const m = frame(d, 0.92);
    bake.frame.copy(m);
    const hh = 0.28 - i * 0.07;
    bake.put(mIron, new THREE.CylinderGeometry(0.05, 0.065, hh, 18), 0, 0, hh / 2, Math.PI / 2);
    bake.put(mBrass, new THREE.TorusGeometry(0.055, 0.01, 6, 20), 0, 0, hh * 0.6);
    bake.put(mIron, new THREE.CylinderGeometry(0.065, 0.055, 0.03, 18), 0, 0, hh + 0.01, Math.PI / 2);
    bake.frame.identity();
    const tip = new THREE.Vector3().setFromMatrixPosition(
      m.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, hh + 0.04)),
    );
    return { tip, p: puffs(root, 6, '#D6D8DE', 0.035) };
  });
  const GF = frame(V(-1, 0.1, 0.1), 0.9);
  const bigGear = new THREE.Mesh(extrude(gearShape(18, 0.22, 0.035, 0.04), 0.04, 0.006, 4), mBrass);
  place(bigGear, GF);
  root.add(bigGear);
  bake.frame.copy(GF);
  bake.put(mIron, new THREE.CylinderGeometry(0.05, 0.05, 0.08, 16), 0, 0, 0.02, Math.PI / 2);
  bake.frame.identity();
  const VF = frame(V(0.8, -0.55, 0.3), 0.95);
  const valve = new THREE.Group();
  place(valve, VF.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.06)));
  root.add(valve);
  valve.add(new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.009, 6, 24), mOx));
  for (let i = 0; i < 3; i++) {
    const sp = new THREE.Mesh(rbox(0.12, 0.008, 0.008, 0.002), mOx);
    sp.rotation.z = (i / 3) * Math.PI;
    valve.add(sp);
  }
  bake.frame.copy(VF);
  bake.put(mBrass, new THREE.CylinderGeometry(0.014, 0.02, 0.06, 10), 0, 0, 0.03, Math.PI / 2);
  bake.frame.identity();
  // gövdeye dolanan boru
  {
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 10; k++) {
      const u = k / 10;
      const a = 0.2 + u * 2.6;
      pts.push(
        new THREE.Vector3(Math.cos(a) * 0.9, -0.35 - Math.sin(u * Math.PI) * 0.3, -Math.sin(a) * 0.9)
          .normalize()
          .multiplyScalar(0.99),
      );
    }
    bake.put(mCopper, tube(pts, 0.022, 50, 8));
    for (let k = 1; k < 10; k += 3) {
      const m = frame(pts[k].clone().normalize(), 0.99);
      bake.frame.copy(m);
      bake.put(mBrass, new THREE.TorusGeometry(0.026, 0.008, 6, 14), 0, 0, 0, 0, Math.PI / 2);
      bake.frame.identity();
    }
  }

  /* ---------- yörünge: zeplin ---------- */
  const orbit = new THREE.Group();
  orbit.rotation.set(0.22, 0, -0.18);
  root.add(orbit);
  const ship = new THREE.Group();
  orbit.add(ship);
  const hull = new THREE.Mesh(new THREE.SphereGeometry(0.07, 18, 12), clay('#CDBFA0'));
  hull.scale.set(1, 1, 2.2);
  ship.add(hull);
  for (const zz of [-0.08, 0, 0.08]) {
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.07 * Math.sqrt(1 - (zz / 0.154) ** 2), 0.003, 4, 24), mBrass);
    band.position.z = zz;
    ship.add(band);
  }
  for (const [rx, ry] of [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ]) {
    const fin = new THREE.Mesh(rbox(0.004 + Math.abs(ry) * 0.05, 0.004 + Math.abs(rx) * 0.05, 0.05, 0.002), mOx);
    fin.position.set(rx * 0.03, ry * 0.03, -0.14);
    ship.add(fin);
  }
  const gondola = new THREE.Mesh(rbox(0.04, 0.025, 0.07, 0.006), mWood);
  gondola.position.y = -0.085;
  ship.add(gondola);
  const cargo = new THREE.Mesh(rbox(0.03, 0.03, 0.03, 0.004), crateMat);
  cargo.position.y = -0.12;
  ship.add(cargo);
  const prop = new THREE.Mesh(rbox(0.06, 0.008, 0.003, 0.002), mBrass);
  prop.position.z = -0.17;
  ship.add(prop);

  bake.build(root);

  /* ================= durum ================= */
  const DUR = 4;
  const shot = new OneShot(DUR);
  let beltT = 0;
  let pistA = 0;
  let gearA = 0;
  let orbA = 1.2;
  let level = 0.55;
  const ledC = new THREE.Color(GLOW);
  const ambC = new THREE.Color(AMBER);
  const redC = new THREE.Color('#FF5A4A');
  const greenC = new THREE.Color('#6CF0A0');
  const crateBox = { x0: -HW + 0.05, x1: HW - 0.05 };

  const show = backendShow(root);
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
      const boost = poking ? smooth(0, 0.5, tau) * (1 - smooth(2.6, 3.4, tau)) : 0;
      const speed = 1 + hv * 0.8 + boost * 3;

      // basınç
      const press = 0.35 + 0.08 * Math.sin(t * 0.9) + hv * 0.15 + boost * 0.5;
      const ang = (a: number) => Math.PI * 0.75 - a * Math.PI * 1.5;
      for (const n of [...needles, bgauge])
        n.rotation.z = ang(press + Math.sin(t * 13) * 0.01 * (1 + boost * 4)) - Math.PI / 2;

      // pistonlar
      pistA += dt * 4 * speed * rm;
      for (const ps of pistons) {
        const yy = F + 0.17 + Math.sin(pistA + (ps.sx > 0 ? Math.PI : 0)) * 0.04;
        ps.rod.position.set(ps.px, yy, BZ);
        ps.cap.position.set(ps.px, yy + 0.085, BZ);
      }
      flywheel.rotation.z = -pistA * 0.5;

      // ateş
      const fl = 0.75 + 0.25 * Math.sin(t * 11) * Math.sin(t * 7.3) + boost * 0.3;
      fireMat.color.set(AMBER).multiplyScalar(0.6 + fl * 0.4);
      (fireH.material as THREE.SpriteMaterial).opacity = fl * (0.15 + night * 0.4);

      // konveyör: paketler soldan kazana, kazandan tanka
      beltT += dt * 0.12 * speed * rm;
      crates.forEach((c, i) => {
        const u = (beltT + i / CRATES) % 1;
        c.position.set(crateBox.x0 + u * (crateBox.x1 - crateBox.x0), CY + 0.043, CZ);
        const near = 1 - smooth(0.72, 0.9, u);
        c.scale.setScalar(Math.max(0.001, near * Math.min(1, u * 10)));
        c.rotation.y = u * 0.5;
      });
      // tank seviyesi
      level = 0.5 + 0.12 * Math.sin(t * 0.5) + boost * 0.25;
      const lh = level * 0.28;
      liquid.scale.y = lh;
      liquid.position.y = F + 0.025 + lh / 2;
      liquidMat.opacity = 0.45 + night * 0.25;
      (tankH.material as THREE.SpriteMaterial).opacity = 0.08 + night * 0.35 + boost * 0.2;
      bubbles.forEach((b, i) => {
        const u = (t * 0.4 * speed + i / 6) % 1;
        b.position.set(TX + Math.sin(i * 2.1) * 0.04, F + 0.03 + u * lh, TZ + Math.cos(i * 1.7) * 0.04);
        b.visible = u * lh < lh - 0.01;
      });

      // LED'ler
      ledPts.forEach((_, i) => {
        const r = Math.sin(t * (3 + (i % 5)) * speed + i * 2.3);
        leds.set(i, i % 4 ? ledC : ambC, r > 0.2 ? 1 : 0.25, night);
      });
      leds.commit();
      const ok = press < 0.7;
      sig.set(0, greenC, ok ? 1 : 0.2, night);
      sig.set(1, ambC, press > 0.55 ? 1 : 0.2, night);
      sig.set(2, redC, !ok && Math.sin(t * 14) > 0 ? 1 : 0.15, night);
      sig.commit();
      (cageH.material as THREE.SpriteMaterial).opacity = 0.15 + night * 0.4;
      cageC.m.opacity = 0.04 + night * 0.1;

      // bacalar
      chim.forEach((c, i) => {
        c.p.update(c.tip, t + i * 3, speed * (1 + boost * 1.5), 0.35 + boost * 0.3);
        c.p.mat.opacity = 0.8 - night * 0.25;
      });

      // dişli + vana
      gearA += dt * (0.3 + hv * 0.4 + boost * 3) * rm;
      place(bigGear, GF.clone().multiply(new THREE.Matrix4().makeRotationZ(gearA)));
      valve.rotation.z = -gearA * 1.6;

      // zeplin
      orbA += dt * (0.22 + hv * 0.15 + boost * 0.6) * rm;
      ship.position.set(
        Math.cos(orbA) * 1.4,
        Math.sin(orbA * 2) * 0.05 + (poking ? Math.sin(tau * 6) * 0.04 * (1 - smooth(0, 3, tau)) : 0),
        -Math.sin(orbA) * 1.4,
      );
      ship.rotation.set(
        0,
        orbA + Math.PI,
        poking ? Math.sin(tau * 5) * 0.2 * (1 - smooth(0, 3, tau)) : Math.sin(t) * 0.04,
      );
      prop.rotation.z += dt * 20 * rm;
      cargo.rotation.y = Math.sin(t * 1.5) * 0.3;

      show(tau, s);
      bodyMotion(root, t, tau, rm, reduce, -0.3);
    },
  };
}
