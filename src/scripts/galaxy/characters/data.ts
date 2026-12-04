import * as THREE from 'three';
import { canvasTexture, clay, OneShot, rbox, smooth, type Character } from './kit';
import { dataShow } from './shows';
import { Baker, bodyMotion, frame, halo, lightCone, liveCanvas, place, rng, shell, texMat, V } from './forge';

/**
 * Data: bir veri gözlemevi gezegeni.
 * Gövde: gece mavisi bir küre; üstünde parlayan enlem-boylam ızgarası, nokta bulutları, akan veri çizgileri.
 * Ön yüz: kalın metal çerçeveli yuvarlak bir lomboz; içeride bir kontrol odası: arka duvarda canlı grafik
 * duvarı (çubuk, çizgi, halka grafik, sayaçlar), üç ekranlı operatör masası, solda parlayan veritabanı
 * diskleri, önde yuvarlak masada holografik 3B çubuk grafik.
 * Dışarıda: tepede dönen bir radyo teleskop çanağı, gezegenin çevresinde ekolayzer gibi inip kalkan
 * çubuklardan bir veri halkası.
 * Boşta: grafikler akar, hologram yavaşça döner, halka nefes alır.
 * Üzerine gelince: veri hızlanır, hologram parlar.
 * Tıklayınca: sorgu çalışır: tüm çubuklar yeni değerlere zıplar, duvarda "QUERY OK", çanak döner.
 */

const TEAL = '#4FE3C8';
const CYAN = '#6CC5EE';
const VIOLET = '#9C8CFF';
const CORAL = '#F2766B';
const AMBER = '#F7C548';

function globeTexture(emit: boolean) {
  return canvasTexture(1024, 512, (x, w, h) => {
    const rnd = rng(101);
    x.fillStyle = emit ? '#000000' : '#0F1A33';
    x.fillRect(0, 0, w, h);
    if (!emit) {
      for (let i = 0; i < 220; i++) {
        x.fillStyle = `rgba(${rnd() > 0.5 ? '40,70,120' : '8,14,30'},${0.2 + rnd() * 0.2})`;
        x.beginPath();
        x.arc(rnd() * w, rnd() * h, 10 + rnd() * 50, 0, Math.PI * 2);
        x.fill();
      }
    }
    x.strokeStyle = emit ? 'rgba(79,227,200,0.55)' : 'rgba(79,227,200,0.35)';
    x.lineWidth = 1.5;
    for (let i = 0; i <= w; i += 64) {
      x.beginPath();
      x.moveTo(i, 0);
      x.lineTo(i, h);
      x.stroke();
    }
    for (let j = 32; j < h; j += 48) {
      x.beginPath();
      x.moveTo(0, j);
      x.lineTo(w, j);
      x.stroke();
    }
    // nokta bulutları (kümeler)
    const cols = [TEAL, CYAN, VIOLET, AMBER, CORAL];
    for (let c = 0; c < 18; c++) {
      const cx = rnd() * w;
      const cy = 40 + rnd() * (h - 80);
      const col = cols[c % cols.length];
      const n = 20 + rnd() * 40;
      for (let i = 0; i < n; i++) {
        const a = rnd() * Math.PI * 2;
        const r = Math.pow(rnd(), 0.6) * 34;
        x.fillStyle = col;
        x.globalAlpha = 0.6 + rnd() * 0.4;
        x.beginPath();
        x.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.7, 1.4 + rnd() * 1.8, 0, Math.PI * 2);
        x.fill();
      }
    }
    x.globalAlpha = 1;
    // veri akış eğrileri
    for (let i = 0; i < 16; i++) {
      x.strokeStyle = cols[i % cols.length];
      x.globalAlpha = 0.55;
      x.lineWidth = 2;
      x.beginPath();
      const y0 = rnd() * h;
      x.moveTo(0, y0);
      let yy = y0;
      for (let px = 0; px < w; px += 32) {
        yy += (rnd() - 0.5) * 30;
        x.lineTo(px, yy);
      }
      x.stroke();
    }
    x.globalAlpha = 1;
    // küçük çubuk glifleri
    for (let i = 0; i < 30; i++) {
      const bx = rnd() * w;
      const by = 40 + rnd() * (h - 60);
      for (let k = 0; k < 5; k++) {
        const bh = 4 + rnd() * 16;
        x.fillStyle = cols[(i + k) % cols.length];
        x.fillRect(bx + k * 5, by - bh, 3.5, bh);
      }
    }
    if (!emit) {
      x.fillStyle = '#0A1022';
      x.fillRect(0, 0, w, 8);
    }
  });
}

function wallPanel() {
  return canvasTexture(256, 256, (x, w, h) => {
    x.fillStyle = '#1A2238';
    x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(108,197,238,0.15)';
    for (let i = 0; i < w; i += 32) x.strokeRect(i + 2, 2, 28, h - 4);
  });
}

function floorTex() {
  return canvasTexture(256, 160, (x, w, h) => {
    x.fillStyle = '#20283E';
    x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(79,227,200,0.18)';
    for (let i = 0; i < w; i += 32) {
      x.beginPath();
      x.moveTo(i, 0);
      x.lineTo(i, h);
      x.stroke();
    }
    for (let j = 0; j < h; j += 32) {
      x.beginPath();
      x.moveTo(0, j);
      x.lineTo(w, j);
      x.stroke();
    }
  });
}

/** Grafik duvarı: dört panel, her karede yeniden çizilir. */
function drawWall(x: CanvasRenderingContext2D, w: number, h: number, t: number, vals: number[], flash: number) {
  x.fillStyle = '#0B1222';
  x.fillRect(0, 0, w, h);
  const pw = w / 2;
  const ph = h / 2;
  const frameP = (px: number, py: number, title: string) => {
    x.strokeStyle = 'rgba(108,197,238,0.35)';
    x.lineWidth = 2;
    x.strokeRect(px + 4, py + 4, pw - 8, ph - 8);
    x.fillStyle = 'rgba(200,230,255,0.75)';
    x.font = '600 13px system-ui, sans-serif';
    x.fillText(title, px + 12, py + 20);
  };
  // 1: çubuk
  frameP(0, 0, 'yazılar / konu');
  vals.forEach((v, i) => {
    const bh = v * (ph - 46);
    x.fillStyle = [TEAL, CYAN, VIOLET, AMBER, CORAL, TEAL, CYAN, VIOLET][i % 8];
    x.fillRect(16 + i * ((pw - 32) / vals.length), ph - 12 - bh, (pw - 32) / vals.length - 5, bh);
  });
  // 2: çizgi
  frameP(pw, 0, 'ziyaret / gün');
  x.strokeStyle = TEAL;
  x.lineWidth = 2.5;
  x.beginPath();
  for (let i = 0; i <= 30; i++) {
    const px = pw + 14 + (i / 30) * (pw - 28);
    const py = ph * 0.6 - Math.sin(i * 0.5 + t * 1.5) * 18 - Math.sin(i * 0.17 + t * 0.4) * 14;
    if (i === 0) x.moveTo(px, py);
    else x.lineTo(px, py);
  }
  x.stroke();
  x.strokeStyle = 'rgba(156,140,255,0.8)';
  x.beginPath();
  for (let i = 0; i <= 30; i++) {
    const px = pw + 14 + (i / 30) * (pw - 28);
    const py = ph * 0.72 - Math.sin(i * 0.3 + t) * 10;
    if (i === 0) x.moveTo(px, py);
    else x.lineTo(px, py);
  }
  x.stroke();
  // 3: halka
  frameP(0, ph, 'dağılım');
  let a0 = -Math.PI / 2 + t * 0.2;
  const parts = [0.34, 0.26, 0.22, 0.18];
  parts.forEach((pp, i) => {
    x.strokeStyle = [TEAL, VIOLET, AMBER, CORAL][i];
    x.lineWidth = 14;
    x.beginPath();
    x.arc(pw * 0.32, ph * 1.58, 32, a0, a0 + pp * Math.PI * 2 - 0.05);
    x.stroke();
    a0 += pp * Math.PI * 2;
  });
  x.fillStyle = 'rgba(200,230,255,0.85)';
  x.font = '700 14px monospace';
  ['SELECT', 'GROUP BY', 'ORDER BY'].forEach((s, i) => x.fillText(s, pw * 0.62, ph * 1.42 + i * 18));
  // 4: sayaçlar
  frameP(pw, ph, 'canlı');
  x.font = '700 30px monospace';
  x.fillStyle = TEAL;
  x.fillText(String(1000 + (Math.floor(t * 37) % 9000)), pw + 18, ph + 62);
  x.font = '600 12px system-ui, sans-serif';
  x.fillStyle = 'rgba(200,230,255,0.6)';
  x.fillText('satır / sn', pw + 18, ph + 80);
  x.fillStyle = AMBER;
  x.font = '700 22px monospace';
  x.fillText(`${(99.2 + Math.sin(t) * 0.5).toFixed(1)}%`, pw + 18, ph + 110);
  if (flash > 0) {
    x.fillStyle = `rgba(79,227,200,${0.85 * flash})`;
    x.fillRect(w * 0.15, h * 0.38, w * 0.7, h * 0.24);
    x.fillStyle = `rgba(10,18,34,${flash})`;
    x.font = '800 34px monospace';
    x.textAlign = 'center';
    x.fillText('QUERY OK · 0.03s', w / 2, h / 2 + 12);
    x.textAlign = 'left';
  }
}

export default function create(): Character {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);
  const bake = new Baker();

  const mMetal = clay('#3A4458', { rough: 0.45 });
  const mMetalLt = clay('#7A86A0', { rough: 0.4 });
  const mDark = clay('#141A2A');
  const mDesk = clay('#2A3248');
  const mChair = clay('#3A3050');
  const mTeal = clay(TEAL, { emissive: 0.4 });

  const R = 0.95;
  const HW = 0.47;
  const F = -0.47;
  const TOP = 0.47;
  const ZB = 0.12;
  const globeMap = globeTexture(false);
  const globeEmit = globeTexture(true);
  const hullMat = new THREE.MeshStandardMaterial({
    map: globeMap,
    emissiveMap: globeEmit,
    emissive: '#FFFFFF',
    emissiveIntensity: 0.35,
    roughness: 0.4,
    metalness: 0.2,
  });
  const mWall = texMat(wallPanel(), 0.7);
  const S = shell(root, bake, {
    hw: HW,
    f: F,
    top: TOP,
    zb: ZB,
    hull: hullMat,
    facade: texMat(
      canvasTexture(256, 256, (x, w, h) => {
        x.fillStyle = '#5E6A82';
        x.fillRect(0, 0, w, h);
        const rnd = rng(3);
        for (let i = 0; i < 600; i++) {
          x.fillStyle = `rgba(${rnd() > 0.5 ? '120,135,160' : '10,14,24'},${rnd() * 0.15})`;
          x.fillRect(rnd() * w, rnd() * h, 2, 2);
        }
      }),
      0.5,
    ),
    facadeUV: 1.4,
    rim: mMetalLt,
    collar: mDark,
    floor: texMat(floorTex(), 0.6),
    back: mWall,
    left: mWall,
    ceil: mDark,
    corner: HW,
  });
  const { PZ, zc: ZC } = S;

  /* ---------- lomboz çerçevesi: kalın halka, cıvatalar, ölçek çentikleri ---------- */
  bake.put(mMetalLt, new THREE.TorusGeometry(HW + 0.02, 0.026, 14, 64), 0, 0, PZ + 0.025);
  bake.put(mMetal, new THREE.TorusGeometry(HW + 0.06, 0.01, 8, 64), 0, 0, PZ + 0.03);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    bake.put(
      mMetalLt,
      new THREE.CylinderGeometry(0.013, 0.013, 0.02, 6),
      Math.cos(a) * (HW + 0.095),
      Math.sin(a) * (HW + 0.095),
      PZ + 0.03,
      Math.PI / 2,
    );
  }
  // çevredeki ölçek ışıkları (halka göstergesi)
  const TICKS = 36;
  const tickMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
  const ticks = new THREE.InstancedMesh(rbox(0.01, 0.03, 0.006, 0.002), tickMat, TICKS);
  {
    const d = new THREE.Object3D();
    for (let i = 0; i < TICKS; i++) {
      const a = (i / TICKS) * Math.PI * 2;
      d.position.set(Math.cos(a) * (HW + 0.15), Math.sin(a) * (HW + 0.15), PZ + 0.03);
      d.rotation.z = a - Math.PI / 2;
      d.updateMatrix();
      ticks.setMatrixAt(i, d.matrix);
    }
  }
  root.add(ticks);

  /* ---------- grafik duvarı ---------- */
  const wallC = liveCanvas(512, 320);
  const wallScreen = new THREE.Mesh(new THREE.PlaneGeometry(HW * 1.5, HW * 0.92), wallC.mat);
  wallScreen.position.set(0, 0.13, ZB + 0.009);
  root.add(wallScreen);
  bake.put(mDark, rbox(HW * 1.56, HW * 0.98, 0.008, 0.006), 0, 0.13, ZB + 0.001);
  const wallH = halo(CYAN, 0.7, 0.12);
  wallH.position.set(0, 0.1, ZB + 0.08);
  root.add(wallH);

  /* ---------- operatör masası (sağ) ---------- */
  const DX = 0.22;
  const DY = F + 0.15;
  const DZ = ZB + 0.15;
  bake.put(mDesk, rbox(0.24, 0.015, 0.1, 0.004), DX, DY, DZ);
  bake.put(mDark, rbox(0.22, DY - F, 0.08, 0.006), DX, (DY + F) / 2, DZ - 0.005);
  const monC = liveCanvas(96, 64);
  const mons = [-1, 0, 1].map((k) => {
    const g = new THREE.Group();
    g.position.set(DX + k * 0.075, DY + 0.06, DZ - 0.02 + Math.abs(k) * 0.015);
    g.rotation.y = -k * 0.35;
    g.add(new THREE.Mesh(rbox(0.07, 0.048, 0.006, 0.003), mDark));
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.064, 0.042), monC.mat);
    sc.position.z = 0.0035;
    g.add(sc);
    root.add(g);
    bake.put(mMetal, rbox(0.006, 0.04, 0.006, 0.002), DX + k * 0.075, DY + 0.025, DZ - 0.025 + Math.abs(k) * 0.015);
    return g;
  });
  void mons;
  // sandalye
  bake.put(mChair, rbox(0.07, 0.012, 0.06, 0.008), DX, F + 0.08, DZ + 0.11);
  bake.put(mChair, rbox(0.07, 0.08, 0.012, 0.01), DX, F + 0.13, DZ + 0.14, -0.1);
  bake.put(mMetal, new THREE.CylinderGeometry(0.005, 0.005, 0.06, 6), DX, F + 0.045, DZ + 0.11);
  bake.put(mMetal, new THREE.CylinderGeometry(0.035, 0.035, 0.006, 5), DX, F + 0.01, DZ + 0.11);

  /* ---------- veritabanı diskleri (sol) ---------- */
  const dbX = -0.3;
  const dbZ = ZB + 0.1;
  const dbLv: THREE.MeshBasicMaterial[] = [];
  for (let k = 0; k < 4; k++) {
    const y = F + 0.04 + k * 0.075;
    bake.put(mMetal, new THREE.CylinderGeometry(0.075, 0.075, 0.055, 28), dbX, y, dbZ);
    const m = new THREE.MeshBasicMaterial({ color: TEAL, transparent: true, opacity: 0.8 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.076, 0.004, 4, 32), m);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(dbX, y + 0.028, dbZ);
    root.add(ring);
    dbLv.push(m);
  }
  bake.put(mMetalLt, new THREE.CylinderGeometry(0.075, 0.075, 0.01, 28), dbX, F + 0.31, dbZ);

  /* ---------- holografik çubuk grafik masası (ön orta) ---------- */
  const HX = -0.04;
  const HZ = ZC + 0.12;
  bake.put(mDesk, new THREE.CylinderGeometry(0.11, 0.09, 0.08, 28), HX, F + 0.04, HZ);
  bake.put(mMetalLt, new THREE.TorusGeometry(0.105, 0.006, 6, 32), HX, F + 0.08, HZ, Math.PI / 2);
  const holoBase = new THREE.Mesh(
    new THREE.CircleGeometry(0.1, 32),
    new THREE.MeshBasicMaterial({
      color: TEAL,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  holoBase.rotation.x = -Math.PI / 2;
  holoBase.position.set(HX, F + 0.081, HZ);
  root.add(holoBase);
  const holo = new THREE.Group();
  holo.position.set(HX, F + 0.082, HZ);
  root.add(holo);
  const GRID = 5;
  const holoBars = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.022, 1, 0.022).translate(0, 0.5, 0),
    new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
    GRID * GRID,
  );
  holo.add(holoBars);
  const hb = Array.from({ length: GRID * GRID }, (_, i) => ({ cur: 0.05, tgt: 0.05 + Math.random() * 0.12, i }));
  const holoH = halo(TEAL, 0.35, 0.2);
  holoH.position.set(HX, F + 0.15, HZ);
  root.add(holoH);
  const holoCone = lightCone(TEAL, 0.1, 0.1, 0.16);
  holoCone.cone.position.set(HX, F + 0.16, HZ);
  root.add(holoCone.cone);

  /* ---------- tavan ışık şeridi ---------- */
  const strip = new THREE.Mesh(rbox(0.4, 0.008, 0.02, 0.004), new THREE.MeshBasicMaterial({ color: '#CFEFFF' }));
  strip.position.set(0, TOP - 0.06, ZC);
  root.add(strip);

  /* ---------- tepe: radyo teleskop ---------- */
  const DF = frame(V(-0.15, 1, 0.0), 0.92);
  bake.frame.copy(DF);
  bake.put(mMetal, new THREE.CylinderGeometry(0.1, 0.12, 0.05, 20), 0, 0, 0.025, Math.PI / 2);
  bake.put(mMetal, new THREE.CylinderGeometry(0.03, 0.04, 0.16, 12), 0, 0, 0.12, Math.PI / 2);
  bake.frame.identity();
  const dishYaw = new THREE.Group();
  place(dishYaw, DF.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.2)));
  root.add(dishYaw);
  const dishTilt = new THREE.Group();
  dishYaw.add(dishTilt);
  const dishG = new THREE.LatheGeometry(
    Array.from({ length: 12 }, (_, i) => new THREE.Vector2((i / 11) * 0.2, ((i / 11) * 0.2) ** 2 * 1.6)),
    32,
  );
  const dish = new THREE.Mesh(dishG, clay('#D8DCE6', { side: THREE.DoubleSide, rough: 0.5 }));
  dish.rotation.x = Math.PI / 2;
  dishTilt.add(dish);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.16, 4), mMetalLt);
    strut.position.set(Math.cos(a) * 0.09, Math.sin(a) * 0.09, 0.09);
    strut.lookAt(0, 0, 0.17);
    strut.rotateX(Math.PI / 2);
    dishTilt.add(strut);
  }
  const feedMat = new THREE.MeshBasicMaterial({ color: TEAL });
  const feed = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), feedMat);
  feed.position.z = 0.17;
  dishTilt.add(feed);
  const feedH = halo(TEAL, 0.14, 0.4);
  feedH.position.z = 0.17;
  dishTilt.add(feedH);

  /* ---------- veri halkası: ekolayzer çubukları ---------- */
  const RING = 64;
  const ringG = new THREE.Group();
  ringG.rotation.set(0.28, 0, -0.18);
  root.add(ringG);
  const ringBars = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.03, 1, 0.03).translate(0, 0.5, 0),
    new THREE.MeshStandardMaterial({ roughness: 0.4, emissive: '#FFFFFF', emissiveIntensity: 0.15 }),
    RING,
  );
  ringG.add(ringBars);
  const palette = [TEAL, CYAN, VIOLET, AMBER, CORAL].map((c) => new THREE.Color(c));
  for (let i = 0; i < RING; i++) ringBars.setColorAt(i, palette[Math.floor((i / RING) * 5 * 3) % 5]);
  const ringTrack = new THREE.Mesh(new THREE.TorusGeometry(1.33, 0.006, 4, 128), mTeal);
  ringTrack.rotation.x = Math.PI / 2;
  ringG.add(ringTrack);

  bake.build(root);

  /* ================= durum ================= */
  const DUR = 4;
  const shot = new OneShot(DUR);
  const vals = Array.from({ length: 8 }, () => 0.3 + Math.random() * 0.6);
  const tvals = vals.slice();
  let wallAcc = 1;
  let monAcc = 1;
  let holoA = 0;
  let dishA = 0;
  let flash = 0;
  let requeried = false;
  const dd = new THREE.Object3D();
  const holoCols = [new THREE.Color(TEAL), new THREE.Color(CYAN), new THREE.Color(VIOLET)];
  const c = new THREE.Color();
  const tickOn = new THREE.Color(TEAL);
  const tickOff = new THREE.Color('#2A3A50');

  const show = dataShow(root);
  return {
    group,
    poke() {
      shot.start();
      requeried = false;
    },
    update(s) {
      const { dt, t, night, reduce } = s;
      const hv = s.hover;
      const rm = reduce ? 0.2 : 1;
      const p = shot.tick(dt);
      const poking = p >= 0;
      const tau = poking ? p * DUR : -1;
      const boost = poking ? smooth(0, 0.3, tau) * (1 - smooth(2.4, 3.2, tau)) : 0;
      const speed = 1 + hv * 0.8 + boost * 2;

      // sorgu: yeni değerler
      if (poking && tau > 0.35 && !requeried) {
        requeried = true;
        for (let i = 0; i < tvals.length; i++) tvals[i] = 0.2 + Math.random() * 0.75;
        hb.forEach((b) => (b.tgt = 0.03 + Math.random() * 0.2));
      }
      flash = poking ? smooth(0.35, 0.5, tau) * (1 - smooth(1.6, 2.0, tau)) : 0;
      for (let i = 0; i < vals.length; i++) {
        if (!poking && Math.random() < dt * 0.15 * speed) tvals[i] = 0.25 + Math.random() * 0.7;
        vals[i] += (tvals[i] - vals[i]) * Math.min(1, dt * 5);
      }
      wallAcc += dt;
      if (wallAcc > 0.1) {
        wallAcc = 0;
        drawWall(wallC.x, wallC.w, wallC.h, t * speed, vals, flash);
        wallC.tex.needsUpdate = true;
      }
      wallC.mat.color.setScalar(0.8 + night * 0.2);
      (wallH.material as THREE.SpriteMaterial).opacity = 0.05 + night * 0.15 + flash * 0.2;

      monAcc += dt;
      if (monAcc > 0.15) {
        monAcc = 0;
        const x = monC.x;
        x.fillStyle = '#0B1222';
        x.fillRect(0, 0, 96, 64);
        x.fillStyle = TEAL;
        x.font = '9px monospace';
        for (let i = 0; i < 6; i++)
          x.fillText(
            ((t * 13 + i * 7) % 97).toFixed(2).padStart(6, ' ') + ' ' + '█'.repeat(1 + ((i + Math.floor(t * 3)) % 6)),
            4,
            10 + i * 9,
          );
        monC.tex.needsUpdate = true;
      }
      monC.mat.color.setScalar(0.8 + night * 0.2);

      // veritabanı halkaları
      dbLv.forEach(
        (m, k) => (m.opacity = (0.3 + 0.7 * (Math.sin(t * 2 * speed - k * 0.8) * 0.5 + 0.5)) * (0.5 + night * 0.5)),
      );

      // hologram
      holoA += dt * (0.25 + hv * 0.5 + boost * 3) * rm;
      holo.rotation.y = holoA;
      hb.forEach((b) => {
        if (!poking && Math.random() < dt * 0.3) b.tgt = 0.03 + Math.random() * 0.17;
        b.cur += (b.tgt - b.cur) * Math.min(1, dt * 4);
        const gx = (b.i % GRID) - (GRID - 1) / 2;
        const gz = Math.floor(b.i / GRID) - (GRID - 1) / 2;
        dd.position.set(gx * 0.032, 0, gz * 0.032);
        dd.scale.set(1, Math.max(0.001, b.cur), 1);
        dd.updateMatrix();
        holoBars.setMatrixAt(b.i, dd.matrix);
        c.copy(holoCols[(b.i + Math.floor(b.cur * 20)) % 3]).multiplyScalar(0.6 + night * 0.4 + hv * 0.2);
        holoBars.setColorAt(b.i, c);
      });
      holoBars.instanceMatrix.needsUpdate = true;
      holoBars.instanceColor!.needsUpdate = true;
      (holoH.material as THREE.SpriteMaterial).opacity = 0.1 + night * 0.3 + hv * 0.15;
      holoCone.m.opacity = 0.04 + night * 0.08 + hv * 0.05;
      (holoBase.material as THREE.MeshBasicMaterial).opacity = 0.25 + night * 0.25;
      (strip.material as THREE.MeshBasicMaterial).color.set('#CFEFFF').multiplyScalar(0.6 + night * 0.4);

      // lomboz göstergesi: tarama ışığı
      const sweep = (t * 0.5 * speed) % 1;
      for (let i = 0; i < TICKS; i++) {
        const d = (i / TICKS - sweep + 1) % 1;
        c.copy(tickOff).lerp(tickOn, Math.max(0, 1 - d * 5) * (0.6 + night * 0.4) + (poking ? flash * 0.6 : 0));
        ticks.setColorAt(i, c);
      }
      ticks.instanceColor!.needsUpdate = true;
      hullMat.emissiveIntensity = 0.25 + night * 0.35 + boost * 0.2;

      // çanak
      dishA += dt * (0.2 + boost * 3) * rm;
      dishYaw.rotation.z = Math.sin(dishA) * 1.2 + (poking && !reduce ? smooth(0.2, 2.2, tau) * Math.PI * 2 : 0);
      dishTilt.rotation.x = 0.5 + Math.sin(dishA * 0.7) * 0.2;
      (feedH.material as THREE.SpriteMaterial).opacity = (0.15 + night * 0.5) * (0.6 + 0.4 * Math.sin(t * 4));

      // ekolayzer halkası
      for (let i = 0; i < RING; i++) {
        const a = (i / RING) * Math.PI * 2;
        const v =
          0.04 +
          0.06 * (0.5 + 0.5 * Math.sin(t * 2.2 * speed + i * 0.45)) * (0.6 + 0.4 * Math.sin(t * 0.7 + i * 0.13)) +
          boost * 0.08 * Math.abs(Math.sin(i * 1.7 + t * 9));
        dd.position.set(Math.cos(a) * 1.33, 0, Math.sin(a) * 1.33);
        dd.rotation.set(0, -a, 0);
        dd.scale.set(1, Math.max(0.001, v), 1);
        dd.updateMatrix();
        ringBars.setMatrixAt(i, dd.matrix);
      }
      ringBars.instanceMatrix.needsUpdate = true;
      ringG.rotation.y = t * 0.06 * rm;

      show(tau, s);
      bodyMotion(root, t, tau, rm, reduce, -0.3);
    },
  };
}
