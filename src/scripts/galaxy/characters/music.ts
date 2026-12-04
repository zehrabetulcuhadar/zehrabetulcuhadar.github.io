import * as THREE from 'three';
import { canvasTexture, clay, OneShot, rbox, smooth, type Character } from './kit';
import { musicShow } from './shows';
import { Baker, bodyMotion, halo, lightCone, liveCanvas, rng, shell, texMat } from './forge';

/**
 * Music: bir kayıt stüdyosu gezegeni.
 * Gövde: koyu erik rengi akustik sünger paneller (kama desenli).
 * Ön yüz: ceviz ahşap panel, pirinç çerçeveli kontrol odası camı, kırmızı "REC" lambası ve
 * pencerenin altında iki analog VU metre.
 * İçeride: önde faderlı ve ışıklı mikser masası, iki yanda woofer'ı ritimle titreşen monitör hoparlörler,
 * pop filtreli mikrofon, sehpada akustik gitar, synth klavye, arka duvarda çalan bir parçanın dalga
 * formu ve ilerleyen oynatma çizgisi.
 * Dışarıda: gezegeni saran dev bir kulaklık (kafa bandı tepede, kulaklıklar iki yanda, ritimle ses
 * halkaları yayar), yörüngede dönen bir plak ve bir kaset, süzülen notalar.
 * Tıklayınca: "drop": ritim sertleşir, hoparlörler pompalar, faderlar kalkar, REC yanar, notalar fışkırır.
 */

const PLUM = '#3A2140';
const BRASS = '#C9A253';
const WARM = '#FFC98A';
const RED = '#E8443A';
const LAV = '#B79BF5';

function foamTexture(bump: boolean) {
  return canvasTexture(1024, 512, (x, w, h) => {
    const s = 22;
    x.fillStyle = bump ? '#000000' : '#26142C';
    x.fillRect(0, 0, w, h);
    // yumurta kolisi sünger: her hücrede yumuşak bir tepe
    for (let i = 0; i <= w / s; i++)
      for (let j = 0; j <= h / s; j++) {
        const cx = i * s + (j % 2 ? s / 2 : 0);
        const cy = j * s;
        const g = x.createRadialGradient(cx - 3, cy - 3, 1, cx, cy, s * 0.62);
        if (bump) {
          g.addColorStop(0, '#FFFFFF');
          g.addColorStop(1, '#000000');
        } else {
          g.addColorStop(0, '#5E3868');
          g.addColorStop(0.6, '#3E2347');
          g.addColorStop(1, '#26142C');
        }
        x.fillStyle = g;
        x.beginPath();
        x.arc(cx, cy, s * 0.62, 0, Math.PI * 2);
        x.fill();
      }
  });
}

function drawWave(x: CanvasRenderingContext2D, w: number, h: number, play: number, drop: number) {
  x.fillStyle = '#16121C';
  x.fillRect(0, 0, w, h);
  const tracks = [
    ['VOX', '#FF8FB1'],
    ['GTR', WARM],
    ['KEYS', LAV],
    ['DRUMS', '#7FD8C8'],
  ];
  const th = (h - 24) / tracks.length;
  tracks.forEach(([name, col], k) => {
    const y0 = 20 + k * th;
    x.fillStyle = '#221B2C';
    x.fillRect(44, y0 + 2, w - 48, th - 4);
    x.fillStyle = '#8C809E';
    x.font = 'bold 11px monospace';
    x.fillText(name, 4, y0 + th / 2 + 4);
    x.fillStyle = col;
    for (let i = 0; i < w - 50; i += 2) {
      const v = Math.abs(Math.sin(i * 0.11 + k * 2) * Math.sin(i * 0.023 + k)) * (k === 3 ? (i % 24 < 4 ? 1 : 0.3) : 1);
      const a = v * (th / 2 - 4) * (i / (w - 50) > 0.6 ? 1 + drop * 0.6 : 1);
      x.fillRect(46 + i, y0 + th / 2 - a, 1.5, a * 2);
    }
  });
  const px = 46 + play * (w - 50);
  x.fillStyle = '#FFFFFF';
  x.fillRect(px, 14, 2, h - 16);
  x.fillStyle = '#2A2236';
  x.fillRect(0, 0, w, 14);
  x.fillStyle = '#C9BEDD';
  x.font = '10px monospace';
  const sec = Math.floor(play * 214);
  x.fillText(
    `zero — lofi study mix   ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')} / 3:34   96 BPM`,
    4,
    10,
  );
}

export default function create(): Character {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);
  const bake = new Baker();

  const mWalnut = texMat(
    canvasTexture(256, 256, (x, w, h) => {
      const rnd = rng(12);
      x.fillStyle = '#5B3A26';
      x.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) {
        x.strokeStyle = `rgba(${rnd() > 0.5 ? '40,24,14' : '120,80,50'},${0.15 + rnd() * 0.2})`;
        x.lineWidth = 1 + rnd() * 2;
        x.beginPath();
        const y = rnd() * h;
        x.moveTo(0, y);
        for (let k = 0; k <= 8; k++) x.lineTo((k / 8) * w, y + Math.sin(k + i) * 4);
        x.stroke();
      }
    }),
    0.5,
  );
  const mBrass = clay(BRASS, { rough: 0.3, emissive: 0.12 });
  const mDark = clay('#17131C');
  const mBlack = clay('#24202A', { rough: 0.45 });
  const mGrey = clay('#8E8898', { rough: 0.4 });
  const mCream = clay('#EDE4D3', { rough: 0.6 });

  const R = 0.95;
  const HW = 0.46;
  const F = -0.29;
  const TOP = 0.27;
  const ZB = 0.06;
  const hullMat = new THREE.MeshStandardMaterial({
    map: foamTexture(false),
    bumpMap: foamTexture(true),
    bumpScale: 3,
    roughness: 0.95,
  });
  const S = shell(root, bake, {
    hw: HW,
    f: F,
    top: TOP,
    zb: ZB,
    hull: hullMat,
    facade: mWalnut,
    facadeUV: 1.4,
    rim: mBrass,
    collar: mDark,
    floor: texMat(
      canvasTexture(128, 128, (x, w, h) => {
        x.fillStyle = '#3C2A33';
        x.fillRect(0, 0, w, h);
        x.fillStyle = '#4A3540';
        for (let i = 0; i < w; i += 32)
          for (let j = 0; j < h; j += 32) if ((i + j) % 64 === 0) x.fillRect(i, j, 32, 32);
      }),
      0.8,
    ),
    back: texMat(foamTexture(false), 0.95),
    left: clay('#3A2440', { rough: 0.95 }),
    ceil: mDark,
    corner: 0.06,
  });
  const { PZ, zc: ZC } = S;

  /* ---------- ön yüz: pirinç çerçeve, REC, VU metreler ---------- */
  const frameShape = new THREE.Shape();
  const fr = (p: THREE.Path, hw: number, top: number, f: number, r: number) => {
    p.moveTo(-hw + r, f);
    p.lineTo(hw - r, f);
    p.quadraticCurveTo(hw, f, hw, f + r);
    p.lineTo(hw, top - r);
    p.quadraticCurveTo(hw, top, hw - r, top);
    p.lineTo(-hw + r, top);
    p.quadraticCurveTo(-hw, top, -hw, top - r);
    p.lineTo(-hw, f + r);
    p.quadraticCurveTo(-hw, f, -hw + r, f);
  };
  fr(frameShape, HW + 0.03, TOP + 0.03, F - 0.03, 0.09);
  const hole = new THREE.Path();
  fr(hole, HW, TOP, F, 0.06);
  frameShape.holes.push(hole);
  bake.put(
    mBrass,
    new THREE.ExtrudeGeometry(frameShape, {
      depth: 0.015,
      bevelEnabled: true,
      bevelSize: 0.005,
      bevelThickness: 0.005,
      bevelSegments: 2,
      curveSegments: 8,
    }),
    0,
    0,
    PZ + 0.02,
  );
  const recMat = new THREE.MeshBasicMaterial({
    map: canvasTexture(160, 60, (x, w, h) => {
      x.fillStyle = '#FFFFFF';
      x.beginPath();
      x.roundRect(2, 2, w - 4, h - 4, 12);
      x.fill();
      x.fillStyle = '#1A0A0A';
      x.beginPath();
      x.arc(34, h / 2, 12, 0, Math.PI * 2);
      x.fill();
      x.font = '900 34px system-ui';
      x.fillText('REC', 56, 43);
    }),
  });
  const rec = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.045), recMat);
  rec.position.set(0, TOP + 0.11, PZ + 0.04);
  root.add(rec);
  bake.put(mDark, rbox(0.135, 0.06, 0.03, 0.01), 0, TOP + 0.11, PZ + 0.022);
  const recH = halo(RED, 0.25, 0);
  recH.position.set(0, TOP + 0.11, PZ + 0.07);
  root.add(recH);
  const vuC = liveCanvas(256, 96);
  const vu = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.1125), vuC.mat);
  vu.position.set(0, F - 0.11, PZ + 0.037);
  root.add(vu);
  bake.put(mBrass, rbox(0.32, 0.13, 0.02, 0.01), 0, F - 0.11, PZ + 0.025);
  // köşe düğmeleri
  for (const sx of [-1, 1]) {
    bake.put(mBlack, new THREE.CylinderGeometry(0.022, 0.024, 0.02, 16), sx * 0.24, F - 0.11, PZ + 0.04, Math.PI / 2);
    bake.put(mCream, new THREE.BoxGeometry(0.004, 0.016, 0.004), sx * 0.24, F - 0.1, PZ + 0.051);
  }

  /* ---------- arka duvar: DAW ekranı ---------- */
  const waveC = liveCanvas(512, 200);
  const wave = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.18), waveC.mat);
  wave.position.set(0, 0.1, ZB + 0.012);
  root.add(wave);
  bake.put(mDark, rbox(0.48, 0.2, 0.012, 0.006), 0, 0.1, ZB + 0.004);

  /* ---------- monitör hoparlörler ---------- */
  const woofers: THREE.Mesh[] = [];
  for (const sx of [-1, 1]) {
    const x0 = sx * 0.33;
    const y0 = F + 0.2;
    const z0 = ZB + 0.08;
    bake.put(mDark, new THREE.CylinderGeometry(0.008, 0.012, y0 - F - 0.06, 8), x0, F + (y0 - F - 0.06) / 2, z0);
    bake.put(mBlack, rbox(0.11, 0.17, 0.1, 0.012), x0, y0, z0, 0, -sx * 0.25);
    const wf = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.03, 0.012, 24), mGrey);
    wf.rotation.set(Math.PI / 2, 0, 0);
    const holder = new THREE.Group();
    holder.position.set(x0, y0 - 0.025, z0);
    holder.rotation.y = -sx * 0.25;
    root.add(holder);
    wf.position.z = 0.051;
    holder.add(wf);
    const tw = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), mGrey);
    tw.position.set(0, 0.06, 0.05);
    holder.add(tw);
    const ringW = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.004, 6, 24), mBrass);
    ringW.position.z = 0.052;
    holder.add(ringW);
    woofers.push(wf);
  }

  /* ---------- mikser masası ---------- */
  const MZ = ZC + 0.11;
  const MY = F + 0.1;
  bake.put(mBlack, rbox(0.4, MY - F, 0.1, 0.01), 0, (MY + F) / 2, MZ);
  const deck = new THREE.Group();
  deck.position.set(0, MY + 0.012, MZ);
  deck.rotation.x = 0.35;
  root.add(deck);
  deck.add(new THREE.Mesh(rbox(0.42, 0.02, 0.12, 0.006), mDark));
  const NF = 12;
  const faders = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 0.012, 0.016), mCream, NF);
  const leds = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.006, 0.004, 0.006),
    new THREE.MeshBasicMaterial({ color: '#fff' }),
    NF * 2,
  );
  const knobs = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.006, 0.006, 0.008, 8), mGrey, NF * 3);
  deck.add(faders, leds, knobs);
  {
    const d = new THREE.Object3D();
    for (let i = 0; i < NF; i++)
      for (let k = 0; k < 3; k++) {
        d.position.set(-0.18 + i * 0.033, 0.014, -0.045 + k * 0.016);
        d.updateMatrix();
        knobs.setMatrixAt(i * 3 + k, d.matrix);
      }
  }
  // fader yuvaları
  for (let i = 0; i < NF; i++) {
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.002, 0.05), mGrey);
    slot.position.set(-0.18 + i * 0.033, 0.011, 0.025);
    deck.add(slot);
  }

  /* ---------- mikrofon (sol) ---------- */
  const MX = -0.2;
  const MKZ = ZC - 0.02;
  bake.put(mDark, new THREE.CylinderGeometry(0.035, 0.035, 0.006, 16), MX, F + 0.003, MKZ);
  bake.put(mGrey, new THREE.CylinderGeometry(0.004, 0.004, 0.26, 6), MX, F + 0.13, MKZ);
  bake.put(mGrey, new THREE.CylinderGeometry(0.003, 0.003, 0.09, 6), MX + 0.035, F + 0.26, MKZ + 0.02, 0.6, 0, -0.9);
  const micG = new THREE.Group();
  micG.position.set(MX + 0.075, F + 0.28, MKZ + 0.045);
  root.add(micG);
  micG.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.04, 6, 12), mGrey));
  const grille = new THREE.Mesh(
    new THREE.SphereGeometry(0.017, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    clay('#B8B2C2', { rough: 0.3 }),
  );
  grille.position.y = 0.02;
  micG.add(grille);
  micG.rotation.z = -0.2;
  const pop = new THREE.Mesh(
    new THREE.CircleGeometry(0.035, 24),
    new THREE.MeshStandardMaterial({
      color: '#1A1620',
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  pop.position.set(MX + 0.075, F + 0.29, MKZ + 0.09);
  root.add(pop);
  bake.put(mDark, new THREE.TorusGeometry(0.035, 0.003, 4, 24), MX + 0.075, F + 0.29, MKZ + 0.09);

  /* ---------- akustik gitar (sağda sehpada) ---------- */
  const guitar = new THREE.Group();
  guitar.position.set(0.2, F + 0.03, ZC - 0.05);
  guitar.rotation.set(-0.2, -0.3, 0.12);
  root.add(guitar);
  const mSpruce = clay('#D8A66A', { rough: 0.45 });
  const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 24), mSpruce);
  lower.rotation.x = Math.PI / 2;
  lower.position.y = 0.06;
  guitar.add(lower);
  const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.03, 24), mSpruce);
  upper.rotation.x = Math.PI / 2;
  upper.position.y = 0.13;
  guitar.add(upper);
  const soundhole = new THREE.Mesh(new THREE.CircleGeometry(0.018, 18), mDark);
  soundhole.position.set(0, 0.11, 0.0155);
  guitar.add(soundhole);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.17, 0.012), clay('#4A2E1E'));
  neck.position.set(0, 0.25, 0.006);
  guitar.add(neck);
  const headG = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.04, 0.01), clay('#4A2E1E'));
  headG.position.set(0, 0.35, 0.004);
  guitar.add(headG);
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.006, 0.004), mDark);
  bridge.position.set(0, 0.05, 0.017);
  guitar.add(bridge);
  for (let k = 0; k < 4; k++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(0.0008, 0.29, 0.0008), mCream);
    st.position.set(-0.0045 + k * 0.003, 0.195, 0.019);
    guitar.add(st);
  }
  bake.put(mDark, new THREE.BoxGeometry(0.1, 0.008, 0.05), 0.2, F + 0.004, ZC - 0.05);

  /* ---------- synth klavye (arka sol, sehpada) ---------- */
  const KX = -0.12;
  const KZ = ZB + 0.08;
  bake.put(mGrey, new THREE.CylinderGeometry(0.004, 0.004, 0.14, 4), KX - 0.06, F + 0.07, KZ, 0, 0, 0.4);
  bake.put(mGrey, new THREE.CylinderGeometry(0.004, 0.004, 0.14, 4), KX - 0.06, F + 0.07, KZ, 0, 0, -0.4);
  bake.put(mGrey, new THREE.CylinderGeometry(0.004, 0.004, 0.14, 4), KX + 0.06, F + 0.07, KZ, 0, 0, 0.4);
  bake.put(mGrey, new THREE.CylinderGeometry(0.004, 0.004, 0.14, 4), KX + 0.06, F + 0.07, KZ, 0, 0, -0.4);
  bake.put(mBlack, rbox(0.2, 0.02, 0.07, 0.006), KX, F + 0.14, KZ);
  const keyTex = canvasTexture(256, 64, (x, w, h) => {
    x.fillStyle = '#F4F0E8';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#222';
    for (let i = 0; i < 22; i++) x.fillRect((i * w) / 22, 0, 1, h);
    for (let i = 0; i < 22; i++) if ([0, 1, 3, 4, 5].includes(i % 7)) x.fillRect((i * w) / 22 + 7, 0, 7, h * 0.6);
  });
  bake.put(texMat(keyTex, 0.5), new THREE.PlaneGeometry(0.17, 0.04), KX, F + 0.1505, KZ + 0.012, -Math.PI / 2);

  /* ---------- tavan: sıcak ampul dizisi ---------- */
  const bulbMat = new THREE.MeshBasicMaterial({ color: WARM });
  const strBulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.008, 8, 6), bulbMat, 9);
  {
    const d = new THREE.Object3D();
    for (let i = 0; i < 9; i++) {
      const u = i / 8;
      d.position.set(-HW + 0.04 + u * (HW * 2 - 0.08), TOP - 0.025 - Math.sin(u * Math.PI) * 0.035, ZC - 0.05);
      d.updateMatrix();
      strBulbs.setMatrixAt(i, d.matrix);
    }
  }
  root.add(strBulbs);
  const roomH = halo(WARM, 0.5, 0.15);
  roomH.position.set(0, TOP - 0.05, ZC);
  root.add(roomH);
  const roomCone = lightCone(LAV, 0.03, 0.14, 0.25);
  roomCone.cone.position.set(MX + 0.075, F + 0.25, MKZ + 0.04);
  root.add(roomCone.cone);

  /* ---------- dev kulaklık ---------- */
  const phones = new THREE.Group();
  root.add(phones);
  const band = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.05, 14, 72, Math.PI), mBlack);
  phones.add(band);
  const pad = new THREE.Mesh(
    new THREE.TorusGeometry(1.01, 0.04, 10, 40, Math.PI * 0.5),
    clay('#5A3A60', { rough: 0.9 }),
  );
  pad.rotation.z = Math.PI * 0.25;
  phones.add(pad);
  const cups: THREE.Group[] = [];
  const cupRings: { r: THREE.Mesh; m: THREE.MeshBasicMaterial; side: number; k: number }[] = [];
  for (const sx of [-1, 1]) {
    const cup = new THREE.Group();
    cup.position.set(sx * 1.06, 0, 0);
    phones.add(cup);
    const yoke = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.014, 8, 24, Math.PI), mGrey);
    yoke.rotation.set(0, (sx * Math.PI) / 2, 0);
    yoke.position.x = sx * 0.04;
    cup.add(yoke);
    const shellM = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.09, 32), mBlack);
    shellM.rotation.z = Math.PI / 2;
    shellM.position.x = sx * 0.07;
    cup.add(shellM);
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.01, 32), mBrass);
    plate.rotation.z = Math.PI / 2;
    plate.position.x = sx * 0.118;
    cup.add(plate);
    const cushion = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.04, 10, 32), clay('#2E2234', { rough: 0.95 }));
    cushion.rotation.y = Math.PI / 2;
    cushion.position.x = sx * 0.0;
    cup.add(cushion);
    const logoZ = new THREE.Mesh(
      new THREE.CircleGeometry(0.06, 24),
      new THREE.MeshBasicMaterial({
        map: canvasTexture(128, 128, (x, w, h) => {
          x.fillStyle = PLUM;
          x.beginPath();
          x.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2);
          x.fill();
          x.fillStyle = BRASS;
          x.font = '900 72px Georgia, serif';
          x.textAlign = 'center';
          x.fillText('Z', w / 2, h / 2 + 26);
        }),
      }),
    );
    logoZ.rotation.y = (sx * Math.PI) / 2;
    logoZ.position.x = sx * 0.124;
    cup.add(logoZ);
    cups.push(cup);
    for (let k = 0; k < 2; k++) {
      const m = new THREE.MeshBasicMaterial({
        color: LAV,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.005, 4, 40), m);
      r.rotation.y = Math.PI / 2;
      cup.add(r);
      cupRings.push({ r, m, side: sx, k });
    }
  }
  phones.rotation.z = 0.12;

  /* ---------- yörünge: plak + kaset ---------- */
  const vinyl = new THREE.Group();
  root.add(vinyl);
  const grooveTex = canvasTexture(256, 256, (x, w, h) => {
    x.fillStyle = '#111014';
    x.beginPath();
    x.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2);
    x.fill();
    for (let r = 40; r < w / 2 - 2; r += 3) {
      x.strokeStyle = `rgba(255,255,255,${0.04 + (r % 9 === 0 ? 0.05 : 0)})`;
      x.beginPath();
      x.arc(w / 2, h / 2, r, 0, Math.PI * 2);
      x.stroke();
    }
    x.fillStyle = '#E8443A';
    x.beginPath();
    x.arc(w / 2, h / 2, 36, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = '#F4E9D8';
    x.font = 'bold 14px Georgia';
    x.textAlign = 'center';
    x.fillText('ZERO', w / 2, h / 2 - 6);
    x.font = '10px Georgia';
    x.fillText('side A', w / 2, h / 2 + 12);
    x.fillStyle = '#111';
    x.beginPath();
    x.arc(w / 2, h / 2, 4, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = 'rgba(255,255,255,0.12)';
    x.beginPath();
    x.moveTo(w / 2, h / 2);
    x.arc(w / 2, h / 2, w / 2 - 4, -0.9, -0.6);
    x.fill();
  });
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.006, 40), [
    new THREE.MeshStandardMaterial({ color: '#111014', roughness: 0.3 }),
    new THREE.MeshStandardMaterial({ map: grooveTex, roughness: 0.25, transparent: true }),
    new THREE.MeshStandardMaterial({ map: grooveTex, roughness: 0.25, transparent: true }),
  ]);
  vinyl.add(disc);
  const cassette = new THREE.Group();
  root.add(cassette);
  cassette.add(new THREE.Mesh(rbox(0.2, 0.125, 0.025, 0.008), clay('#6A6080', { rough: 0.35 })));
  cassette.scale.setScalar(1.3);
  const lab = new THREE.Mesh(
    new THREE.PlaneGeometry(0.18, 0.08),
    texMat(
      canvasTexture(256, 112, (x, w, h) => {
        x.fillStyle = '#F2E6CF';
        x.fillRect(0, 0, w, h);
        x.fillStyle = LAV;
        x.fillRect(0, 0, w, 22);
        x.fillStyle = '#2A2236';
        x.font = 'bold 18px monospace';
        x.fillText('mixtape · vol. 1', 12, 17);
        x.fillStyle = '#2E2A33';
        x.beginPath();
        x.roundRect(40, 40, w - 80, 44, 22);
        x.fill();
        x.fillStyle = '#F2E6CF';
        x.beginPath();
        x.arc(76, 62, 14, 0, Math.PI * 2);
        x.arc(w - 76, 62, 14, 0, Math.PI * 2);
        x.fill();
      }),
      0.6,
    ),
  );
  lab.position.z = 0.0131;
  cassette.add(lab);

  /* ---------- notalar ---------- */
  const noteTex = canvasTexture(64, 64, (x, w, h) => {
    x.fillStyle = '#FFFFFF';
    x.font = 'bold 54px serif';
    x.textAlign = 'center';
    x.fillText('♪', w / 2, h * 0.82);
  });
  const notes = Array.from({ length: 6 }, (_, k) => {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: noteTex,
        color: [LAV, WARM, '#FF8FB1'][k % 3],
        transparent: true,
        depthWrite: false,
      }),
    );
    root.add(sp);
    return { sp, ph: k / 6, x: -0.35 + (k % 3) * 0.35 };
  });

  bake.build(root);

  /* ================= durum ================= */
  const DUR = 4.2;
  const shot = new OneShot(DUR);
  let play = 0.2;
  let waveAcc = 1;
  let vuAcc = 1;
  let vuL = 0;
  let vuR = 0;
  const d = new THREE.Object3D();
  const c = new THREE.Color();
  const cG = new THREE.Color('#5BE38A');
  const cA = new THREE.Color('#FFC14A');
  const cR = new THREE.Color(RED);
  const fv = Array.from({ length: NF }, (_, i) => 0.4 + Math.sin(i) * 0.2);

  const show = musicShow(root);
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
      const drop = poking ? smooth(0.4, 0.8, tau) * (1 - smooth(3.4, 4.2, tau)) : 0;
      const bpm = 96 + drop * 30;
      const beatPh = (t * bpm) / 60;
      const beat = Math.pow(1 - (beatPh % 1), 3) * (0.4 + hv * 0.3 + drop * 0.6) * rm;

      // DAW
      play = (play + dt / 214) % 1;
      waveAcc += dt;
      if (waveAcc > 0.1) {
        waveAcc = 0;
        drawWave(waveC.x, waveC.w, waveC.h, play, drop);
        waveC.tex.needsUpdate = true;
      }
      waveC.mat.color.setScalar(0.85 + night * 0.15);

      // VU metreler
      vuL += (Math.min(1, 0.35 + beat * 0.6 + Math.random() * 0.1) - vuL) * Math.min(1, dt * 12);
      vuR += (Math.min(1, 0.32 + beat * 0.55 + Math.random() * 0.12) - vuR) * Math.min(1, dt * 12);
      vuAcc += dt;
      if (vuAcc > 0.05) {
        vuAcc = 0;
        const x = vuC.x;
        x.fillStyle = '#F3E6C4';
        x.fillRect(0, 0, 256, 96);
        [vuL, vuR].forEach((v, k) => {
          const cx = 64 + k * 128;
          const cy = 88;
          x.strokeStyle = '#3A2A20';
          x.lineWidth = 2;
          x.beginPath();
          x.arc(cx, cy, 58, Math.PI * 1.2, Math.PI * 1.8);
          x.stroke();
          x.strokeStyle = RED;
          x.lineWidth = 4;
          x.beginPath();
          x.arc(cx, cy, 58, Math.PI * 1.65, Math.PI * 1.8);
          x.stroke();
          for (let i = 0; i <= 8; i++) {
            const a = Math.PI * (1.2 + (i / 8) * 0.6);
            x.strokeStyle = '#3A2A20';
            x.lineWidth = 1.5;
            x.beginPath();
            x.moveTo(cx + Math.cos(a) * 52, cy + Math.sin(a) * 52);
            x.lineTo(cx + Math.cos(a) * 60, cy + Math.sin(a) * 60);
            x.stroke();
          }
          const a = Math.PI * (1.2 + v * 0.6);
          x.strokeStyle = '#1A1210';
          x.lineWidth = 2.5;
          x.beginPath();
          x.moveTo(cx, cy);
          x.lineTo(cx + Math.cos(a) * 62, cy + Math.sin(a) * 62);
          x.stroke();
          x.fillStyle = '#3A2A20';
          x.font = 'bold 12px Georgia';
          x.fillText('VU', cx - 9, cy - 16);
        });
        vuC.tex.needsUpdate = true;
      }
      vuC.mat.color.setScalar(0.85 + night * 0.15);

      // REC
      const recOn = poking ? (Math.sin(tau * 6) > 0 ? 1 : 0.3) : 0.35;
      recMat.color.set('#FF8A80').multiplyScalar(0.45 + recOn * 0.55);
      (recH.material as THREE.SpriteMaterial).opacity = recOn * (0.05 + night * 0.4) * (poking ? 1 : 0.3);

      // hoparlörler
      woofers.forEach((w) => (w.position.z = 0.051 + beat * 0.012));

      // mikser
      for (let i = 0; i < NF; i++) {
        const target = poking
          ? 0.5 + 0.45 * smooth(0.2 + i * 0.03, 0.8 + i * 0.03, tau) * (1 - smooth(3.4, 4, tau))
          : 0.35 + 0.25 * Math.sin(t * 0.3 + i * 0.9);
        fv[i] += (target - fv[i]) * Math.min(1, dt * 6);
        d.position.set(-0.18 + i * 0.033, 0.017, 0.0 + fv[i] * 0.045);
        d.rotation.set(0, 0, 0);
        d.updateMatrix();
        faders.setMatrixAt(i, d.matrix);
        for (let k = 0; k < 2; k++) {
          d.position.set(-0.18 + i * 0.033 + (k ? 0.008 : -0.008), 0.013, -0.056);
          d.updateMatrix();
          leds.setMatrixAt(i * 2 + k, d.matrix);
          const lv = Math.min(1, fv[i] * 0.9 + beat * 0.6 * ((i + k) % 3 === 0 ? 1 : 0.6));
          c.copy(lv > 0.85 ? cR : lv > 0.6 ? cA : cG).multiplyScalar(0.3 + lv * 0.7);
          leds.setColorAt(i * 2 + k, c);
        }
      }
      faders.instanceMatrix.needsUpdate = true;
      leds.instanceMatrix.needsUpdate = true;
      leds.instanceColor!.needsUpdate = true;

      // ışıklar
      bulbMat.color.set(WARM).multiplyScalar(0.7 + night * 0.3);
      (roomH.material as THREE.SpriteMaterial).opacity = 0.04 + night * 0.2;
      roomCone.m.opacity = 0.02 + night * 0.08 + drop * 0.05;

      // kulaklık: ritimle hafif esneme, ses halkaları
      const pump = 1 + beat * 0.025;
      cups.forEach((cp) => cp.scale.setScalar(pump * 1.35));
      phones.position.y = beat * 0.01;
      cupRings.forEach(({ r, m, side, k }) => {
        const u = (beatPh + k * 0.5) % 1;
        r.position.x = side * (0.13 + u * 0.25);
        r.scale.setScalar(1 + u * 0.8);
        m.opacity = (1 - u) * (0.06 + night * 0.25 + drop * 0.4 + hv * 0.1);
      });

      // plak + kaset
      const va = t * 0.22 * rm + 2.4;
      vinyl.position.set(Math.cos(va) * 1.32, 0.55 + Math.sin(t * 0.7) * 0.05, Math.sin(va) * 1.32);
      vinyl.rotation.set(1.2, 0, 0.3);
      disc.rotation.y = -t * (1.2 + drop * 3) * rm;
      const ca = t * 0.18 * rm + 5.2;
      cassette.position.set(Math.cos(ca) * 1.3, -0.55 + Math.sin(t * 0.6) * 0.05, Math.sin(ca) * 1.3);
      cassette.rotation.set(0.2, -ca + Math.PI / 2, Math.sin(t * 0.5) * 0.2);

      // notalar
      notes.forEach((n, k) => {
        const rate = 0.12 + drop * 0.35 + hv * 0.08;
        const u = (t * rate + n.ph) % 1;
        const vis = Math.sin(u * Math.PI) * (0.5 + drop * 0.5);
        n.sp.position.set(n.x + Math.sin(u * 6 + k) * 0.06, TOP + 0.15 + u * 0.55, PZ + 0.1);
        n.sp.scale.setScalar(Math.max(0.001, 0.09 * vis));
        (n.sp.material as THREE.SpriteMaterial).opacity = vis * (0.6 + night * 0.4);
      });

      show(tau, s);
      bodyMotion(root, t, tau, rm, reduce, -0.25, 0.4);
    },
  };
}
