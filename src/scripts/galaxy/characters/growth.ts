import * as THREE from 'three';
import { canvasTexture, clay, ease, OneShot, rbox, smooth, tube, type Character } from './kit';
import { growthShow } from './shows';
import { Baker, bodyMotion, bulbs, frame, halo, lightCone, place, rng, shell, texMat, V } from './forge';

/**
 * Gelişim alanım: kitaplardan katman katman örülmüş bir kütüphane gezegeni; tepesinde cam bir sera
 * ve içinde bir bilgi ağacı.
 * Gövde: yaldız çizgili kitap sırtı katmanları. Ön yüz: ahşap kütüphane cephesi; içeride iki yanı tavana
 * kadar raf, sürgülü merdiven, ortada saksıda büyüyen genç bir ağaç, yeşil abajurlu okuma masası,
 * açık kitap ve küre. Dışarıda: tepede pirinç iskeletli cam kubbe sera ve içinde ışık meyveli ağaç,
 * seradan gövdeye inen kök-kablolar (içlerinden ışık akar), yörüngede sayfaları açılıp kapanan iki kitap.
 * Boşta: ışık köklerden ağaca akar, meyveler yanıp söner, kitaplar süzülür.
 * Üzerine gelince: merdiven rafta kayar, ağaç parlar.
 * Tıklayınca: ağaç çiçeğe durur, meyveler sırayla yanar, köklerden ışık dalgası geçer, kitaplar hızlanır.
 */

const GOLD = '#E8C46A';
const LEAF_GLOW = '#BFF08A';

/** Kitap sırtı katmanları: her bant bir raf sırası. */
function strataTexture(bump: boolean) {
  return canvasTexture(1024, 512, (x, w, h) => {
    const rnd = rng(61);
    x.fillStyle = bump ? '#606060' : '#2C1E16';
    x.fillRect(0, 0, w, h);
    const cols = [
      '#6E2A2A',
      '#2A4B6E',
      '#3F5E3A',
      '#8A5A2B',
      '#C9B48A',
      '#4A3A64',
      '#9C4A2C',
      '#1F3A3A',
      '#B08A3E',
      '#5C2E44',
    ];
    let y = 10;
    while (y < h) {
      const bh = 20 + rnd() * 10;
      let px = 0;
      while (px < w) {
        const bw = 5 + rnd() * 9;
        const hh = bh - rnd() * 8;
        if (bump) {
          const v = 130 + Math.round(rnd() * 60);
          x.fillStyle = `rgb(${v},${v},${v})`;
          x.fillRect(px + 1, y + bh - hh, bw - 1, hh);
        } else {
          x.fillStyle = cols[Math.floor(rnd() * cols.length)];
          x.fillRect(px + 1, y + bh - hh, bw - 1, hh);
          x.fillStyle = 'rgba(232,196,106,0.75)';
          x.fillRect(px + 2, y + bh - hh + 5, bw - 3, 1.5);
          x.fillRect(px + 2, y + bh - 7, bw - 3, 1.5);
          if (bw > 11 && rnd() > 0.7) x.fillRect(px + bw / 2 - 2, y + bh - hh / 2 - 3, 3, 6);
          x.fillStyle = 'rgba(0,0,0,0.25)';
          x.fillRect(px + bw - 2, y + bh - hh, 2, hh);
        }
        px += bw;
        if (rnd() > 0.93) px += 6;
      }
      // raf tahtası
      x.fillStyle = bump ? '#909090' : '#5A3A22';
      x.fillRect(0, y + bh, w, 7);
      if (!bump) {
        x.fillStyle = 'rgba(255,220,160,0.12)';
        x.fillRect(0, y + bh, w, 2);
      }
      y += bh + 7;
    }
    if (!bump) {
      x.fillStyle = '#3A2616';
      x.fillRect(0, 0, w, 10);
    }
  });
}

/** Raf duvarı (oda içi): ön cepheden bakılan kitap sıraları. */
function shelfWall(seed: number) {
  return canvasTexture(256, 320, (x, w, h) => {
    const rnd = rng(seed);
    x.fillStyle = '#3B2616';
    x.fillRect(0, 0, w, h);
    const cols = ['#6E2A2A', '#2A4B6E', '#3F5E3A', '#8A5A2B', '#C9B48A', '#4A3A64', '#9C4A2C', '#B08A3E'];
    const rows = 5;
    const rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let px = 6;
      const y0 = r * rh;
      while (px < w - 8) {
        const bw = 6 + rnd() * 10;
        const bh = rh * (0.55 + rnd() * 0.3);
        const lean = rnd() > 0.92;
        x.save();
        x.translate(px, y0 + rh - 8);
        if (lean) x.rotate(-0.25);
        x.fillStyle = cols[Math.floor(rnd() * cols.length)];
        x.fillRect(0, -bh, bw, bh);
        x.fillStyle = 'rgba(232,196,106,0.6)';
        x.fillRect(1, -bh + 4, bw - 2, 1.2);
        x.restore();
        px += bw + (lean ? 6 : 0.5);
        if (rnd() > 0.9) px += 14;
      }
      x.fillStyle = '#6B4628';
      x.fillRect(0, y0 + rh - 8, w, 8);
      x.fillStyle = 'rgba(0,0,0,0.3)';
      x.fillRect(0, y0, w, 6);
    }
    x.fillStyle = '#4A2E1A';
    x.fillRect(0, 0, 6, h);
    x.fillRect(w - 6, 0, 6, h);
  });
}

/** Arka duvar: yüksek pencere, dışında gece/gündüz bahçesi. */
function backWall() {
  return canvasTexture(320, 256, (x, w, h) => {
    x.fillStyle = '#5A3F2A';
    x.fillRect(0, 0, w, h);
    // ahşap lambri panelleri
    x.strokeStyle = 'rgba(0,0,0,0.3)';
    x.lineWidth = 2;
    for (let i = 0; i < 4; i++) x.strokeRect(10 + i * 78, h - 80, 66, 66);
    // pencere
    const wx = 100;
    const wy = 26;
    const ww = 120;
    const wh = 140;
    const g = x.createLinearGradient(0, wy, 0, wy + wh);
    g.addColorStop(0, '#8FB7D6');
    g.addColorStop(1, '#D9E6C8');
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(wx, wy + wh);
    x.lineTo(wx, wy + 50);
    x.arc(wx + ww / 2, wy + 50, ww / 2, Math.PI, 0);
    x.lineTo(wx + ww, wy + wh);
    x.closePath();
    x.fill();
    // dışarıda ağaç tepeleri
    const rnd = rng(4);
    for (let i = 0; i < 40; i++) {
      x.fillStyle = `rgba(${60 + rnd() * 40},${110 + rnd() * 40},${60 + rnd() * 30},0.8)`;
      x.beginPath();
      x.arc(wx + rnd() * ww, wy + wh - rnd() * 40, 6 + rnd() * 10, 0, Math.PI * 2);
      x.fill();
    }
    x.strokeStyle = '#3B2616';
    x.lineWidth = 6;
    x.beginPath();
    x.moveTo(wx, wy + wh);
    x.lineTo(wx, wy + 50);
    x.arc(wx + ww / 2, wy + 50, ww / 2, Math.PI, 0);
    x.lineTo(wx + ww, wy + wh);
    x.closePath();
    x.stroke();
    x.lineWidth = 4;
    x.beginPath();
    x.moveTo(wx + ww / 2, wy);
    x.lineTo(wx + ww / 2, wy + wh);
    x.moveTo(wx, wy + 80);
    x.lineTo(wx + ww, wy + 80);
    x.stroke();
  });
}

function parquet() {
  return canvasTexture(256, 160, (x, w, h) => {
    const rnd = rng(66);
    for (let j = 0; j < h; j += 20)
      for (let i = -((j / 20) % 2) * 20; i < w; i += 40) {
        const v = 110 + rnd() * 35;
        x.fillStyle = `rgb(${v},${v * 0.68},${v * 0.42})`;
        x.fillRect(i, j, 39, 19);
      }
    x.fillStyle = 'rgba(120,30,30,0.6)';
    x.fillRect(60, 40, 140, 90);
    x.strokeStyle = 'rgba(232,196,106,0.7)';
    x.lineWidth = 3;
    x.strokeRect(68, 48, 124, 74);
  });
}

function facadeTexture() {
  return canvasTexture(512, 512, (x, w, h) => {
    const rnd = rng(67);
    for (let i = 0; i < w; i += 32) {
      const v = 80 + rnd() * 20;
      x.fillStyle = `rgb(${v},${v * 0.62},${v * 0.4})`;
      x.fillRect(i, 0, 32, h);
      x.strokeStyle = 'rgba(30,18,10,0.35)';
      for (let k = 0; k < 6; k++) {
        x.beginPath();
        const sx = i + 4 + rnd() * 24;
        x.moveTo(sx, 0);
        x.bezierCurveTo(sx + rnd() * 8 - 4, h / 3, sx + rnd() * 8 - 4, (2 * h) / 3, sx + rnd() * 6 - 3, h);
        x.stroke();
      }
      x.fillStyle = 'rgba(20,10,4,0.5)';
      x.fillRect(i, 0, 2, h);
    }
  });
}

export default function create(): Character {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);
  const bake = new Baker();

  const mWood = clay('#6B4628');
  const mWoodDk = clay('#3E2716');
  const mWoodLt = clay('#9C7048');
  const mBrass = clay('#C9A55A', { rough: 0.4 });
  const mGreen = clay('#2F6B4A', { rough: 0.5 });
  const mCream = clay('#EFE6D2');
  const mLeaf = clay('#3F7A3A');
  const mLeaf2 = clay('#5E9A4A');
  const mBark = clay('#5A3A24');
  const mPot = clay('#8A4A30');
  const mRed = clay('#7A2E2E');
  const mBlue = clay('#2A4B6E');
  const mGlobe = clay('#3E6E8A');

  const strBump = strataTexture(true);
  strBump.colorSpace = THREE.NoColorSpace;
  const HW = 0.46;
  const F = -0.36;
  const TOP = 0.3;
  const ZB = 0.12;
  const S = shell(root, bake, {
    hw: HW,
    f: F,
    top: TOP,
    zb: ZB,
    hull: new THREE.MeshStandardMaterial({
      map: strataTexture(false),
      bumpMap: strBump,
      bumpScale: 2,
      roughness: 0.8,
      emissive: '#2A1A10',
      emissiveIntensity: 0.4,
    }),
    facade: texMat(facadeTexture(), 0.75),
    facadeUV: 1.4,
    rim: mBrass,
    collar: mWoodDk,
    floor: texMat(parquet(), 0.8),
    back: texMat(backWall(), 0.85),
    left: texMat(shelfWall(5), 0.85),
    right: texMat(shelfWall(9), 0.85),
    ceil: mWoodDk,
  });
  const { PZ, zc: ZC } = S;

  /* ---------- cephe süsleri: oyma çerçeve, pirinç levha, duvar lambaları ---------- */
  for (const [w, h, x0, y0] of [
    [HW * 2 + 0.1, 0.035, 0, TOP + 0.035],
    [HW * 2 + 0.12, 0.04, 0, F - 0.04],
    [0.035, TOP - F + 0.08, -HW - 0.035, (TOP + F) / 2],
    [0.035, TOP - F + 0.08, HW + 0.035, (TOP + F) / 2],
  ])
    bake.put(mWoodDk, rbox(w, h, 0.04, 0.01), x0, y0, PZ + 0.025);
  for (const sx of [-1, 1]) {
    bake.put(mWoodLt, rbox(0.05, 0.05, 0.03, 0.012), sx * (HW + 0.035), TOP + 0.035, PZ + 0.04);
    bake.put(mWoodLt, rbox(0.05, 0.05, 0.03, 0.012), sx * (HW + 0.035), F - 0.04, PZ + 0.04);
  }
  const plaque = new THREE.Mesh(
    new THREE.PlaneGeometry(0.26, 0.06),
    texMat(
      canvasTexture(256, 64, (x, w, h) => {
        x.fillStyle = '#B8924A';
        x.fillRect(0, 0, w, h);
        x.strokeStyle = '#6B4E22';
        x.lineWidth = 3;
        x.strokeRect(5, 5, w - 10, h - 10);
        x.fillStyle = '#3A2810';
        x.font = '600 26px Georgia, serif';
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.fillText('BIBLIOTHECA', w / 2, h / 2 + 2);
      }),
      0.45,
    ),
  );
  plaque.position.set(0, TOP + 0.12, PZ + 0.034);
  root.add(plaque);
  const wallLamps = [-1, 1].map((sx) => {
    const lx = sx * (HW + 0.13);
    bake.put(mBrass, rbox(0.03, 0.05, 0.012, 0.005), lx, 0.02, PZ + 0.032);
    bake.put(
      mBrass,
      tube(
        [
          new THREE.Vector3(lx, 0.02, PZ + 0.035),
          new THREE.Vector3(lx, 0.07, PZ + 0.07),
          new THREE.Vector3(lx, 0.1, PZ + 0.08),
        ],
        0.004,
        8,
        5,
      ),
    );
    bake.put(mGreen, new THREE.CylinderGeometry(0.015, 0.035, 0.03, 16, 1, true), lx, 0.1, PZ + 0.08);
    const h = halo('#FFE2A0', 0.3, 0.3);
    h.position.set(lx, 0.085, PZ + 0.1);
    root.add(h);
    return h;
  });

  /* ---------- oda: sürgülü merdiven, okuma masası, saksıda ağaç ---------- */
  // merdiven sol rafta, rayda kayar
  bake.put(mBrass, new THREE.CylinderGeometry(0.004, 0.004, S.depth, 6), -HW + 0.03, TOP - 0.04, ZC, Math.PI / 2);
  const ladder = new THREE.Group();
  root.add(ladder);
  for (const sz of [-0.03, 0.03]) {
    const r = new THREE.Mesh(rbox(0.012, TOP - F - 0.02, 0.012, 0.003), mWoodLt);
    r.position.set(0, (TOP + F) / 2, sz);
    ladder.add(r);
  }
  for (let i = 0; i < 8; i++) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.06, 5), mWoodLt);
    r.rotation.x = Math.PI / 2;
    r.position.y = F + 0.05 + i * 0.075;
    ladder.add(r);
  }
  ladder.rotation.z = -0.16;
  // okuma masası
  const DX = 0.2;
  const DY = F + 0.16;
  const DZ = ZB + 0.12;
  bake.put(mWood, rbox(0.2, 0.018, 0.12, 0.004), DX, DY, DZ);
  bake.put(mWoodDk, rbox(0.18, DY - F - 0.01, 0.1, 0.006), DX, (DY + F) / 2 - 0.005, DZ);
  bake.put(mBrass, rbox(0.03, 0.006, 0.004, 0.002), DX - 0.05, DY - 0.05, DZ + 0.052);
  bake.put(mBrass, rbox(0.03, 0.006, 0.004, 0.002), DX + 0.05, DY - 0.05, DZ + 0.052);
  // açık kitap
  bake.put(mRed, rbox(0.1, 0.006, 0.07, 0.002), DX - 0.02, DY + 0.012, DZ + 0.02);
  for (const s of [-1, 1])
    bake.put(mCream, rbox(0.046, 0.006, 0.064, 0.002), DX - 0.02 + s * 0.024, DY + 0.018, DZ + 0.02, 0, 0, -s * 0.12);
  // banker lambası
  bake.put(mBrass, new THREE.CylinderGeometry(0.018, 0.022, 0.008, 16), DX + 0.06, DY + 0.013, DZ - 0.03);
  bake.put(mBrass, new THREE.CylinderGeometry(0.003, 0.003, 0.06, 6), DX + 0.06, DY + 0.045, DZ - 0.03);
  bake.put(
    mGreen,
    new THREE.CylinderGeometry(0.035, 0.035, 0.03, 16, 1, true, 0, Math.PI),
    DX + 0.06,
    DY + 0.08,
    DZ - 0.03,
    0,
    Math.PI / 2,
    Math.PI / 2,
  );
  const deskBulb = halo('#FFE2A0', 0.22, 0.4);
  deskBulb.position.set(DX + 0.06, DY + 0.06, DZ);
  root.add(deskBulb);
  const deskCone = lightCone('#FFE2A0', 0.02, 0.08, 0.06);
  deskCone.cone.position.set(DX + 0.06, DY + 0.04, DZ - 0.02);
  root.add(deskCone.cone);
  // küre
  bake.put(mWoodDk, new THREE.CylinderGeometry(0.012, 0.02, 0.01, 12), DX - 0.06, DY + 0.014, DZ - 0.035);
  bake.put(mBrass, new THREE.TorusGeometry(0.028, 0.002, 4, 24), DX - 0.06, DY + 0.05, DZ - 0.035, 0, 0, 0.4);
  const globeM = new THREE.Mesh(new THREE.SphereGeometry(0.024, 16, 12), mGlobe);
  globeM.position.set(DX - 0.06, DY + 0.05, DZ - 0.035);
  root.add(globeM);
  // tabure + kitap yığını
  bake.put(mWood, new THREE.CylinderGeometry(0.03, 0.03, 0.012, 14), DX - 0.02, F + 0.08, DZ + 0.12);
  for (const a of [0.4, 2.5, 4.6])
    bake.put(
      mWoodDk,
      new THREE.CylinderGeometry(0.004, 0.004, 0.08, 5),
      DX - 0.02 + Math.cos(a) * 0.02,
      F + 0.04,
      DZ + 0.12 + Math.sin(a) * 0.02,
    );
  [mBlue, mRed, mGreen].forEach((m, i) =>
    bake.put(m, rbox(0.07, 0.016, 0.05, 0.003), -0.12, F + 0.008 + i * 0.016, ZC + 0.14, 0, i * 0.3),
  );
  // saksıdaki ağaç (odanın ortası, tavana doğru)
  const TX = -0.12;
  const TZ = ZB + 0.12;
  bake.put(mPot, new THREE.CylinderGeometry(0.05, 0.04, 0.07, 18), TX, F + 0.035, TZ);
  bake.put(mWoodDk, new THREE.CircleGeometry(0.046, 16), TX, F + 0.068, TZ, -Math.PI / 2);
  bake.put(
    mBark,
    tube(
      [
        new THREE.Vector3(TX, F + 0.06, TZ),
        new THREE.Vector3(TX + 0.01, F + 0.2, TZ),
        new THREE.Vector3(TX - 0.01, F + 0.34, TZ + 0.01),
      ],
      0.01,
      12,
      6,
    ),
  );
  bake.put(
    mBark,
    tube(
      [
        new THREE.Vector3(TX, F + 0.22, TZ),
        new THREE.Vector3(TX + 0.06, F + 0.3, TZ),
        new THREE.Vector3(TX + 0.08, F + 0.38, TZ + 0.01),
      ],
      0.005,
      10,
      5,
    ),
  );
  const roomLeaves: THREE.Vector3[] = [];
  {
    const rnd = rng(12);
    for (let i = 0; i < 26; i++) {
      const p = new THREE.Vector3(TX + (rnd() - 0.4) * 0.2, F + 0.33 + rnd() * 0.16, TZ + (rnd() - 0.5) * 0.1);
      roomLeaves.push(p);
      bake.put(
        rnd() > 0.5 ? mLeaf : mLeaf2,
        new THREE.IcosahedronGeometry(0.03 + rnd() * 0.02, 0),
        p.x,
        p.y,
        p.z,
        rnd(),
        rnd(),
        rnd(),
        [1, 0.7, 1],
      );
    }
  }
  // tavandan sarkan avize
  bake.put(mBrass, new THREE.CylinderGeometry(0.002, 0.002, 0.06, 4), 0.1, TOP - 0.03, ZC);
  bake.put(mBrass, new THREE.TorusGeometry(0.05, 0.004, 6, 24), 0.1, TOP - 0.06, ZC, Math.PI / 2);
  const chand = bulbs(
    root,
    Array.from({ length: 6 }, (_, i) => {
      const a = (i / 6) * Math.PI * 2;
      return new THREE.Vector3(0.1 + Math.cos(a) * 0.05, TOP - 0.05, ZC + Math.sin(a) * 0.05);
    }),
    0.007,
    0.07,
  );

  /* ---------- tepe: cam kubbe sera + ağaç ---------- */
  const DOMEF = frame(V(0.05, 1, -0.05), 0.9);
  bake.frame.copy(DOMEF);
  bake.put(mWoodDk, new THREE.CylinderGeometry(0.33, 0.35, 0.06, 40), 0, 0, 0.03, Math.PI / 2);
  bake.put(mBrass, new THREE.TorusGeometry(0.31, 0.012, 8, 48), 0, 0, 0.065);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 8; k++) {
      const th = (k / 8) * (Math.PI / 2);
      pts.push(
        new THREE.Vector3(
          Math.cos(a) * Math.cos(th) * 0.31,
          Math.sin(a) * Math.cos(th) * 0.31,
          0.065 + Math.sin(th) * 0.36,
        ),
      );
    }
    bake.put(mBrass, tube(pts, 0.006, 16, 5));
  }
  for (const th of [0.5, 1.0])
    bake.put(mBrass, new THREE.TorusGeometry(Math.cos(th) * 0.31, 0.004, 5, 48), 0, 0, 0.065 + Math.sin(th) * 0.36);
  bake.put(mBrass, new THREE.SphereGeometry(0.025, 12, 8), 0, 0, 0.44);
  bake.frame.identity();
  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(0.31, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({
      color: '#CFE8E0',
      roughness: 0.1,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  place(
    glass,
    DOMEF.clone().multiply(
      new THREE.Matrix4()
        .makeTranslation(0, 0, 0.065)
        .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2))
        .multiply(new THREE.Matrix4().makeScale(1, 1.16, 1)),
    ),
  );
  glass.renderOrder = 4;
  // ağaç
  const tree = new THREE.Group();
  place(tree, DOMEF.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.065)));
  root.add(tree);
  tree.add(
    new THREE.Mesh(
      tube(
        [new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.01, 0.0, 0.12), new THREE.Vector3(-0.01, 0.01, 0.2)],
        0.025,
        12,
        8,
      ),
      mBark,
    ),
  );
  for (const [ax, ay] of [
    [0.1, 0.05],
    [-0.09, 0.06],
    [0.02, -0.1],
  ])
    tree.add(
      new THREE.Mesh(
        tube(
          [new THREE.Vector3(0, 0, 0.14), new THREE.Vector3(ax * 0.6, ay * 0.6, 0.2), new THREE.Vector3(ax, ay, 0.25)],
          0.01,
          10,
          5,
        ),
        mBark,
      ),
    );
  const crownPts: THREE.Vector3[] = [];
  {
    const rnd = rng(33);
    const leafG = new THREE.IcosahedronGeometry(0.06, 1);
    const crown = new THREE.InstancedMesh(leafG, mLeaf, 34);
    const d = new THREE.Object3D();
    for (let i = 0; i < 34; i++) {
      const a = rnd() * Math.PI * 2;
      const r = Math.sqrt(rnd()) * 0.19;
      d.position.set(Math.cos(a) * r, Math.sin(a) * r, 0.22 + rnd() * 0.1 - r * 0.25);
      d.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
      d.scale.setScalar(0.6 + rnd() * 0.6);
      d.updateMatrix();
      crown.setMatrixAt(i, d.matrix);
      crown.setColorAt(i, new THREE.Color(rnd() > 0.5 ? '#3F7A3A' : '#5E9A4A'));
      if (i % 3 === 0) crownPts.push(d.position.clone().multiplyScalar(1.12));
    }
    tree.add(crown);
  }
  const fruit = bulbs(tree, crownPts, 0.012, 0.09);
  // çiçekler (tıklamada açılır)
  const blossom = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.018, 0),
    clay('#F2B6C6'),
    crownPts.length * 2,
  );
  {
    const d = new THREE.Object3D();
    const rnd = rng(9);
    for (let i = 0; i < crownPts.length * 2; i++) {
      d.position
        .copy(crownPts[i % crownPts.length])
        .add(new THREE.Vector3((rnd() - 0.5) * 0.08, (rnd() - 0.5) * 0.08, (rnd() - 0.5) * 0.05));
      d.scale.setScalar(0.001);
      d.updateMatrix();
      blossom.setMatrixAt(i, d.matrix);
    }
  }
  tree.add(blossom);
  const blossomBase = Array.from({ length: crownPts.length * 2 }, (_, i) => {
    const m = new THREE.Matrix4();
    blossom.getMatrixAt(i, m);
    return new THREE.Vector3().setFromMatrixPosition(m);
  });

  /* ---------- kök-kablolar: seradan gövdeye iner, içlerinden ışık akar ---------- */
  const roots: THREE.CatmullRomCurve3[] = [];
  for (const [a, len] of [
    [-0.2, 1.3],
    [0.9, 1.1],
    [2.2, 1.4],
    [3.35, 1.2],
  ]) {
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 8; k++) {
      const u = k / 8;
      const th = 0.32 + u * len;
      const ph = a + Math.sin(u * 5 + a) * 0.25;
      pts.push(
        new THREE.Vector3(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph) * -1).multiplyScalar(
          0.965,
        ),
      );
    }
    const c = new THREE.CatmullRomCurve3(pts);
    roots.push(c);
    bake.put(mBark, new THREE.TubeGeometry(c, 40, 0.014, 6));
  }
  const sap = roots.map(() =>
    [0, 1, 2].map(() => {
      const h = halo(LEAF_GLOW, 0.08, 0.8);
      root.add(h);
      return h;
    }),
  );

  /* ---------- yörünge: kanat çırpan iki kitap ---------- */
  const orbit = new THREE.Group();
  orbit.rotation.set(0.3, 0, -0.2);
  root.add(orbit);
  const flyers = [0, 1].map((k) => {
    const g = new THREE.Group();
    orbit.add(g);
    const cover = k ? mBlue : mRed;
    const wings = [-1, 1].map((s) => {
      const piv = new THREE.Group();
      g.add(piv);
      const c = new THREE.Mesh(rbox(0.09, 0.006, 0.12, 0.002), cover);
      c.position.x = s * 0.045;
      const pg = new THREE.Mesh(rbox(0.084, 0.008, 0.112, 0.002), mCream);
      pg.position.set(s * 0.043, 0.006, 0);
      piv.add(c, pg);
      return { piv, s };
    });
    return { g, wings, k };
  });

  bake.build(root);

  /* ================= durum ================= */
  const DUR = 4;
  const shot = new OneShot(DUR);
  let orbA = 0.5;
  let flow = 0;
  const gold = new THREE.Color(GOLD);
  const leafC = new THREE.Color(LEAF_GLOW);
  const warmC = new THREE.Color('#FFD89A');
  const dd = new THREE.Object3D();

  const show = growthShow(root);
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

      // merdiven
      const slide =
        Math.sin(t * 0.35) * 0.06 * rm +
        hv * 0.08 +
        (poking && !reduce ? Math.sin(Math.min(1, tau / 2.4) * Math.PI) * 0.12 : 0);
      ladder.position.set(-HW + 0.05, 0, ZC - 0.02 + slide);

      // ışık akışı
      flow += dt * (0.25 + hv * 0.2 + boost * 0.9) * rm;
      roots.forEach((c, i) =>
        sap[i].forEach((h, k) => {
          const u = 1 - ((flow + k / 3 + i * 0.13) % 1);
          h.position.copy(c.getPoint(u)).multiplyScalar(1.015);
          (h.material as THREE.SpriteMaterial).opacity = Math.sin(u * Math.PI) * (0.15 + night * 0.75 + boost * 0.3);
        }),
      );

      // meyveler
      crownPts.forEach((_, i) => {
        let lv = 0.4 + 0.6 * Math.max(0, Math.sin(t * 1.3 + i * 1.7));
        if (poking) lv = Math.max(lv, smooth(0.3 + i * 0.12, 0.5 + i * 0.12, tau));
        lv = Math.min(1, lv * (0.7 + hv * 0.3));
        fruit.set(i, i % 2 ? gold : leafC, lv, night);
      });
      fruit.commit();
      // çiçek açma
      const bloom = poking && !reduce ? ease.outBack(smooth(0.4, 1.2, tau)) * (1 - smooth(2.6, 3.3, tau)) : 0;
      blossomBase.forEach((b, i) => {
        dd.position.copy(b);
        dd.rotation.set(i, t * 0.5 + i, 0);
        dd.scale.setScalar(Math.max(0.001, bloom * (0.8 + (i % 3) * 0.2)));
        dd.updateMatrix();
        blossom.setMatrixAt(i, dd.matrix);
      });
      blossom.instanceMatrix.needsUpdate = true;
      tree.rotation.z = Math.sin(t * 0.6) * 0.04 * rm;

      // iç ışıklar
      for (let i = 0; i < 6; i++) chand.set(i, warmC, 0.75 + 0.25 * Math.sin(t * 2 + i) * 0.3 + boost * 0.25, night);
      chand.commit();
      (deskBulb.material as THREE.SpriteMaterial).opacity = 0.18 + night * 0.4 + hv * 0.1;
      deskCone.m.opacity = 0.05 + night * 0.12;
      wallLamps.forEach((h) => ((h.material as THREE.SpriteMaterial).opacity = 0.05 + night * 0.45));
      globeM.rotation.y += dt * (0.3 + boost * 3) * rm;

      // uçan kitaplar
      orbA += dt * (0.3 + hv * 0.2 + boost * 1.2) * rm;
      for (const f of flyers) {
        const a = orbA + f.k * Math.PI;
        const r = 1.32 + f.k * 0.08;
        f.g.position.set(Math.cos(a) * r, Math.sin(a * 1.5 + f.k) * 0.08, -Math.sin(a) * r);
        f.g.rotation.set(0.2, a + Math.PI / 2, 0);
        const flap = (Math.sin(t * (4 + boost * 8) + f.k) * 0.5 + 0.5) * 0.9 * rm + 0.15;
        for (const w of f.wings) w.piv.rotation.z = w.s * flap;
      }

      show(tau, s);
      bodyMotion(root, t, tau, rm, reduce, -0.3);
    },
  };
}
