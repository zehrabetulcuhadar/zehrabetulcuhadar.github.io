import * as THREE from 'three';
import { canvasTexture, clay, OneShot, rbox, smooth, tube, type Character } from './kit';
import { qualityShow } from './shows';
import { Baker, bodyMotion, frame, halo, liveCanvas, place, rng, shell, texMat, V } from './forge';

/**
 * Quality: bir test laboratuvarı gezegeni.
 * Gövde: açık seramik altıgen paneller; bazı panellerde yeşil durum ışıkları, havalandırma ızgaraları.
 * Ön yüz: grafit bir panel, "QA LAB" plakası, kapsama (coverage) göstergesi.
 * İçeride: arka duvarda canlı test sonuçları panosu, zeminde kod bloklarını taşıyan bant ve
 * blokları tarayan bir tarayıcı kapı (geçen blok yeşil ya da kırmızı yanar), sağda mikroskop,
 * solda renkli sıvılı deney tüpleri.
 * Dışarıda: tepede endüstriyel durum lambası (kırmızı/sarı/yeşil), gövdede gezinen küçük bir böcek (bug),
 * yörüngede bir büyüteç ve yeşil tik kutucuklarından bir halka.
 * Tıklayınca: tüm testler sırayla koşar, lamba sarıdan yeşile döner, büyüteç böceği yakalar, "ALL PASSED".
 */

const GREEN = '#3DDC84';
const RED = '#F0605A';
const AMBER = '#F5B841';
const CYAN = '#5CC8F0';

function hullTexture(bump: boolean) {
  return canvasTexture(1024, 512, (x, w, h) => {
    const rnd = rng(77);
    x.fillStyle = bump ? '#FFFFFF' : '#D9E1DF';
    x.fillRect(0, 0, w, h);
    const s = 22;
    const hx = s * Math.sqrt(3);
    for (let row = -1; row < h / (s * 1.5) + 1; row++) {
      for (let col = -1; col < w / hx + 1; col++) {
        const cx = col * hx + (row % 2 ? hx / 2 : 0);
        const cy = row * s * 1.5;
        x.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = Math.PI / 6 + (k * Math.PI) / 3;
          const px = cx + Math.cos(a) * (s - 2);
          const py = cy + Math.sin(a) * (s - 2);
          if (k) x.lineTo(px, py);
          else x.moveTo(px, py);
        }
        x.closePath();
        const r = rnd();
        if (bump) {
          x.fillStyle = '#C8C8C8';
          x.fill();
          x.strokeStyle = '#303030';
          x.lineWidth = 3;
          x.stroke();
          continue;
        }
        x.fillStyle = r < 0.15 ? '#C9D3D1' : r < 0.25 ? '#E6ECEA' : '#D9E1DF';
        x.fill();
        x.strokeStyle = '#9AA7A5';
        x.lineWidth = 2.5;
        x.stroke();
        if (r > 0.93) {
          // havalandırma ızgarası
          x.fillStyle = '#5B6866';
          for (let i = -2; i <= 2; i++) x.fillRect(cx - 9, cy + i * 4 - 1, 18, 2);
        } else if (r > 0.86) {
          x.fillStyle = GREEN;
          x.beginPath();
          x.arc(cx + 12, cy - 10, 3.5, 0, Math.PI * 2);
          x.fill();
          x.fillStyle = '#6F7E7C';
          x.fillRect(cx - 14, cy + 4, 20, 3);
          x.fillRect(cx - 14, cy + 10, 12, 3);
        } else if (r > 0.82) {
          x.strokeStyle = GREEN;
          x.lineWidth = 4;
          x.beginPath();
          x.moveTo(cx - 9, cy);
          x.lineTo(cx - 2, cy + 8);
          x.lineTo(cx + 11, cy - 9);
          x.stroke();
        } else if (r > 0.8) {
          x.fillStyle = '#7A8886';
          x.font = 'bold 8px monospace';
          x.textAlign = 'center';
          x.fillText(`T-${Math.floor(rnd() * 900 + 100)}`, cx, cy + 4);
          x.textAlign = 'left';
        }
      }
    }
    if (!bump) {
      // uyarı şeridi (ekvator altında ince bant)
      const y0 = h * 0.62;
      for (let i = 0; i < w; i += 24) {
        x.fillStyle = (i / 24) % 2 ? '#2E3436' : AMBER;
        x.beginPath();
        x.moveTo(i, y0);
        x.lineTo(i + 12, y0);
        x.lineTo(i + 24, y0 + 12);
        x.lineTo(i + 12, y0 + 12);
        x.fill();
      }
    }
  });
}

const TESTS = [
  'renders home page',
  'login with valid user',
  'rejects empty form',
  'adds item to cart',
  'handles 0.1 + 0.2',
  'API returns 200',
  'dark mode toggle',
];

function drawBoard(x: CanvasRenderingContext2D, w: number, h: number, t: number, states: number[], allPass: number) {
  x.fillStyle = '#10171C';
  x.fillRect(0, 0, w, h);
  x.fillStyle = '#1B262D';
  x.fillRect(0, 0, w, 40);
  x.font = 'bold 20px monospace';
  x.fillStyle = '#CFE8E0';
  x.fillText('npm test', 14, 27);
  const done = states.filter((s) => s >= 1).length;
  x.fillStyle = '#7B8C92';
  x.font = '16px monospace';
  x.textAlign = 'right';
  x.fillText(`${done}/${states.length}`, w - 14, 27);
  x.textAlign = 'left';
  states.forEach((s, i) => {
    const y = 64 + i * 32;
    x.font = '18px monospace';
    if (s < 0) {
      x.fillStyle = '#4A5960';
      x.fillText('○', 16, y);
    } else if (s < 1) {
      x.fillStyle = AMBER;
      x.fillText('◐◓◑◒'[Math.floor(t * 10) % 4], 16, y);
    } else if (s < 2) {
      x.fillStyle = GREEN;
      x.fillText('✓', 16, y);
    } else {
      x.fillStyle = RED;
      x.fillText('✗', 16, y);
    }
    x.fillStyle = s < 0 ? '#56666D' : '#C8D6D2';
    x.fillText(TESTS[i], 44, y);
    if (s >= 1) {
      x.fillStyle = '#56666D';
      x.font = '14px monospace';
      x.textAlign = 'right';
      x.fillText(`${3 + ((i * 37) % 40)}ms`, w - 14, y);
      x.textAlign = 'left';
    }
  });
  // ilerleme çubuğu
  x.fillStyle = '#22303A';
  x.fillRect(14, h - 26, w - 28, 10);
  x.fillStyle = states.some((s) => s >= 2) ? RED : GREEN;
  x.fillRect(14, h - 26, ((w - 28) * done) / states.length, 10);
  if (allPass > 0) {
    x.fillStyle = `rgba(61,220,132,${0.9 * allPass})`;
    x.fillRect(w * 0.12, h * 0.36, w * 0.76, h * 0.26);
    x.fillStyle = `rgba(10,22,16,${allPass})`;
    x.font = '800 38px monospace';
    x.textAlign = 'center';
    x.fillText('ALL PASSED ✓', w / 2, h / 2 + 10);
    x.textAlign = 'left';
  }
}

export default function create(): Character {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);
  const bake = new Baker();

  const mGraph = clay('#2D3338', { rough: 0.5 });
  const mSteel = clay('#9AA6AE', { rough: 0.4 });
  const mWhite = clay('#E9EEF0', { rough: 0.6 });
  const mDark = clay('#161B1F');
  const mBench = clay('#C9D2D6', { rough: 0.55 });
  const mBelt = clay('#262B2F', { rough: 0.9 });
  const mGreen = clay(GREEN, { emissive: 0.5 });

  const R = 0.95;
  const HW = 0.46;
  const F = -0.34;
  const TOP = 0.3;
  const ZB = 0.06;
  const hullMap = hullTexture(false);
  const hullBump = hullTexture(true);
  const hullMat = new THREE.MeshStandardMaterial({
    map: hullMap,
    bumpMap: hullBump,
    bumpScale: 1.2,
    roughness: 0.35,
    metalness: 0.05,
  });
  const mWall = texMat(
    canvasTexture(256, 256, (x, w, h) => {
      x.fillStyle = '#E4EAEA';
      x.fillRect(0, 0, w, h);
      x.strokeStyle = '#C3CDCC';
      x.lineWidth = 2;
      for (let i = 0; i <= w; i += 32) {
        x.beginPath();
        x.moveTo(i, 0);
        x.lineTo(i, h);
        x.stroke();
        x.beginPath();
        x.moveTo(0, i);
        x.lineTo(w, i);
        x.stroke();
      }
    }),
    0.5,
  );
  mWall.map!.wrapS = mWall.map!.wrapT = THREE.RepeatWrapping;
  mWall.map!.repeat.set(2, 2);
  const S = shell(root, bake, {
    hw: HW,
    f: F,
    top: TOP,
    zb: ZB,
    hull: hullMat,
    facade: texMat(
      canvasTexture(256, 256, (x, w, h) => {
        x.fillStyle = '#30373C';
        x.fillRect(0, 0, w, h);
        const rnd = rng(9);
        for (let i = 0; i < 300; i++) {
          x.fillStyle = `rgba(${rnd() > 0.5 ? '150,165,170' : '10,12,14'},${rnd() * 0.12})`;
          x.fillRect(0, rnd() * h, w, 1);
        }
      }),
      0.45,
    ),
    facadeUV: 1.4,
    rim: mGreen,
    collar: mDark,
    floor: texMat(
      canvasTexture(128, 128, (x, w, h) => {
        x.fillStyle = '#B9C3C4';
        x.fillRect(0, 0, w, h);
        x.fillStyle = '#A7B2B3';
        x.fillRect(0, 0, w / 2, h / 2);
        x.fillRect(w / 2, h / 2, w / 2, h / 2);
      }),
      0.6,
    ),
    back: mWall,
    left: mWall,
    ceil: mWhite,
    corner: 0.05,
  });
  const { PZ, zc: ZC } = S;

  /* ---------- ön yüz: pencere çerçevesi, plaka, kapsama göstergesi ---------- */
  bake.put(mSteel, rbox(HW * 2 + 0.05, 0.022, 0.03, 0.008), 0, TOP + 0.012, PZ + 0.03);
  bake.put(mSteel, rbox(HW * 2 + 0.05, 0.022, 0.03, 0.008), 0, F - 0.012, PZ + 0.03);
  bake.put(mSteel, rbox(0.022, TOP - F + 0.04, 0.03, 0.008), -HW - 0.012, (TOP + F) / 2, PZ + 0.03);
  bake.put(mSteel, rbox(0.022, TOP - F + 0.04, 0.03, 0.008), HW + 0.012, (TOP + F) / 2, PZ + 0.03);
  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.34, 0.07),
    texMat(
      canvasTexture(340, 70, (x, w, h) => {
        x.fillStyle = '#E9EEF0';
        x.fillRect(0, 0, w, h);
        x.fillStyle = '#1D2427';
        x.font = '800 34px system-ui, sans-serif';
        x.textAlign = 'center';
        x.fillText('QA · LAB', w / 2 - 22, 46);
        x.fillStyle = GREEN;
        x.beginPath();
        x.arc(w - 40, h / 2, 16, 0, Math.PI * 2);
        x.fill();
        x.strokeStyle = '#fff';
        x.lineWidth = 5;
        x.beginPath();
        x.moveTo(w - 48, h / 2);
        x.lineTo(w - 42, h / 2 + 7);
        x.lineTo(w - 31, h / 2 - 7);
        x.stroke();
      }),
      0.5,
    ),
  );
  plate.position.set(0, TOP + 0.11, PZ + 0.033);
  root.add(plate);
  bake.put(mDark, rbox(0.36, 0.088, 0.01, 0.006), 0, TOP + 0.11, PZ + 0.027);
  // kapsama göstergesi (alt)
  const covC = liveCanvas(256, 48);
  const cov = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.065), covC.mat);
  cov.position.set(0, F - 0.1, PZ + 0.033);
  root.add(cov);
  bake.put(mDark, rbox(0.38, 0.082, 0.01, 0.006), 0, F - 0.1, PZ + 0.027);
  // vida başları
  for (const [vx, vy] of [
    [-0.55, 0.3],
    [0.55, 0.3],
    [-0.55, -0.3],
    [0.55, -0.3],
  ])
    bake.put(mSteel, new THREE.CylinderGeometry(0.014, 0.014, 0.012, 8), vx, vy, PZ + 0.03, Math.PI / 2);

  /* ---------- arka duvar: test panosu ---------- */
  const boardC = liveCanvas(512, 320);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.275), boardC.mat);
  board.position.set(-0.04, 0.09, ZB + 0.012);
  root.add(board);
  bake.put(mDark, rbox(0.46, 0.295, 0.012, 0.006), -0.04, 0.09, ZB + 0.004);
  const boardH = halo(GREEN, 0.6, 0.1);
  boardH.position.set(-0.04, 0.09, ZB + 0.08);
  root.add(boardH);

  /* ---------- tavan lambaları ---------- */
  const lampMat = new THREE.MeshBasicMaterial({ color: '#EAF8FF' });
  for (const lx of [-0.2, 0.2]) {
    const l = new THREE.Mesh(rbox(0.22, 0.008, 0.05, 0.004), lampMat);
    l.position.set(lx, TOP - 0.006, ZC);
    root.add(l);
  }

  /* ---------- tezgahlar ---------- */
  // sol: deney tüpleri
  const LBX = -0.33;
  const LBY = F + 0.16;
  const LBZ = ZB + 0.09;
  bake.put(mBench, rbox(0.2, 0.014, 0.12, 0.004), LBX, LBY, LBZ);
  bake.put(mWhite, rbox(0.18, LBY - F, 0.1, 0.008), LBX, (LBY + F) / 2, LBZ - 0.005);
  bake.put(mSteel, rbox(0.15, 0.012, 0.04, 0.004), LBX, LBY + 0.04, LBZ + 0.02);
  const tubeCols = [GREEN, CYAN, AMBER, '#B48CFF', RED];
  const liquids: THREE.MeshBasicMaterial[] = [];
  const glass = new THREE.MeshStandardMaterial({
    color: '#DDF3F7',
    transparent: true,
    opacity: 0.35,
    roughness: 0.1,
    depthWrite: false,
  });
  tubeCols.forEach((col, k) => {
    const tx = LBX - 0.06 + k * 0.03;
    const g = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.1, 12, 1, true), glass);
    g.position.set(tx, LBY + 0.057, LBZ + 0.02);
    g.renderOrder = 2;
    root.add(g);
    const m = new THREE.MeshBasicMaterial({ color: col });
    const lq = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.045 + k * 0.006, 10), m);
    lq.position.set(tx, LBY + 0.03 + (k * 0.006) / 2, LBZ + 0.02);
    root.add(lq);
    liquids.push(m);
  });
  // sağ: mikroskop
  const RBX = 0.3;
  const RBY = F + 0.16;
  const RBZ = ZB + 0.09;
  bake.put(mBench, rbox(0.24, 0.014, 0.12, 0.004), RBX, RBY, RBZ);
  bake.put(mWhite, rbox(0.22, RBY - F, 0.1, 0.008), RBX, (RBY + F) / 2, RBZ - 0.005);
  bake.put(mWhite, rbox(0.07, 0.012, 0.06, 0.006), RBX - 0.03, RBY + 0.013, RBZ);
  bake.put(
    mWhite,
    tube(
      [
        new THREE.Vector3(RBX - 0.05, RBY + 0.015, RBZ - 0.02),
        new THREE.Vector3(RBX - 0.06, RBY + 0.08, RBZ - 0.02),
        new THREE.Vector3(RBX - 0.035, RBY + 0.13, RBZ - 0.01),
      ],
      0.01,
      16,
      8,
    ),
  );
  bake.put(mDark, new THREE.CylinderGeometry(0.014, 0.012, 0.08, 12), RBX - 0.02, RBY + 0.11, RBZ + 0.005, 0.5);
  bake.put(mDark, new THREE.CylinderGeometry(0.008, 0.008, 0.03, 8), RBX - 0.04, RBY + 0.155, RBZ - 0.016, 0.5);
  bake.put(mSteel, rbox(0.05, 0.006, 0.04, 0.003), RBX - 0.015, RBY + 0.05, RBZ + 0.01);
  // monitör + klavye
  const scopeC = liveCanvas(96, 64);
  bake.put(mDark, rbox(0.08, 0.055, 0.008, 0.003), RBX + 0.07, RBY + 0.06, RBZ - 0.03);
  bake.put(mSteel, rbox(0.006, 0.03, 0.006, 0.002), RBX + 0.07, RBY + 0.02, RBZ - 0.03);
  const scope = new THREE.Mesh(new THREE.PlaneGeometry(0.072, 0.047), scopeC.mat);
  scope.position.set(RBX + 0.07, RBY + 0.06, RBZ - 0.0255);
  root.add(scope);
  bake.put(mWhite, rbox(0.06, 0.005, 0.02, 0.002), RBX + 0.07, RBY + 0.01, RBZ + 0.03);

  /* ---------- konveyör bant + tarayıcı kapı ---------- */
  const BY = F + 0.07;
  const BZ = ZC + 0.1;
  const BL = HW * 2;
  const beltTex = canvasTexture(256, 32, (x, w, h) => {
    x.fillStyle = '#262B2F';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#353B40';
    for (let i = 0; i < w; i += 16) x.fillRect(i, 0, 3, h);
  });
  beltTex.wrapS = THREE.RepeatWrapping;
  beltTex.repeat.set(3, 1);
  const beltTop = new THREE.Mesh(
    new THREE.PlaneGeometry(BL, 0.1),
    new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.9 }),
  );
  beltTop.rotation.x = -Math.PI / 2;
  beltTop.position.set(0, BY + 0.001, BZ);
  root.add(beltTop);
  bake.put(mBelt, new THREE.BoxGeometry(BL, 0.02, 0.1), 0, BY - 0.01, BZ);
  bake.put(mSteel, rbox(BL, 0.026, 0.008, 0.003), 0, BY - 0.004, BZ + 0.054);
  bake.put(mSteel, rbox(BL, 0.026, 0.008, 0.003), 0, BY - 0.004, BZ - 0.054);
  for (let i = -3; i <= 3; i++)
    bake.put(mSteel, new THREE.CylinderGeometry(0.006, 0.006, BY - F, 6), i * 0.13, (BY + F) / 2 - 0.01, BZ + 0.05);
  // tarayıcı kapı
  const SX = 0.06;
  bake.put(mGraph, rbox(0.025, 0.17, 0.13, 0.006), SX - 0.05, BY + 0.085, BZ);
  bake.put(mGraph, rbox(0.025, 0.17, 0.13, 0.006), SX + 0.05, BY + 0.085, BZ);
  bake.put(mGraph, rbox(0.125, 0.03, 0.13, 0.008), SX, BY + 0.17, BZ);
  const scanMat = new THREE.MeshBasicMaterial({
    color: GREEN,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const scanPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.15), scanMat);
  scanPlane.rotation.y = Math.PI / 2;
  scanPlane.position.set(SX, BY + 0.08, BZ);
  root.add(scanPlane);
  const scanLamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.012, 10, 8),
    new THREE.MeshBasicMaterial({ color: GREEN }),
  );
  scanLamp.position.set(SX, BY + 0.192, BZ);
  root.add(scanLamp);
  const scanH = halo(GREEN, 0.12, 0.3);
  scanH.position.copy(scanLamp.position);
  root.add(scanH);
  // kod blokları
  const NB = 6;
  const blockTex = canvasTexture(64, 64, (x, w, h) => {
    x.fillStyle = '#FFFFFF';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#2D3338';
    x.font = 'bold 30px monospace';
    x.textAlign = 'center';
    x.fillText('{ }', w / 2, h / 2 + 10);
  });
  const blocks = new THREE.InstancedMesh(
    new THREE.BoxGeometry(0.055, 0.045, 0.055),
    new THREE.MeshStandardMaterial({ map: blockTex, roughness: 0.6 }),
    NB,
  );
  root.add(blocks);
  const isBug = [false, false, true, false, false, false];

  /* ---------- tepe: endüstriyel durum lambası ---------- */
  const AF = frame(V(0.1, 1, 0.04), 0.93);
  bake.frame.copy(AF);
  bake.put(mGraph, new THREE.CylinderGeometry(0.07, 0.085, 0.04, 20), 0, 0, 0.02, Math.PI / 2);
  bake.put(mSteel, new THREE.CylinderGeometry(0.014, 0.014, 0.12, 10), 0, 0, 0.1, Math.PI / 2);
  bake.put(mGraph, new THREE.CylinderGeometry(0.045, 0.045, 0.012, 20), 0, 0, 0.165, Math.PI / 2);
  bake.put(mGraph, new THREE.CylinderGeometry(0.04, 0.045, 0.02, 20), 0, 0, 0.34, Math.PI / 2);
  bake.frame.identity();
  const andon = new THREE.Group();
  place(andon, AF);
  root.add(andon);
  const segCols = [GREEN, AMBER, RED];
  const segs = segCols.map((col, k) => {
    const m = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 0.1,
      roughness: 0.3,
      transparent: true,
      opacity: 0.92,
    });
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.05, 20), m);
    seg.rotation.x = Math.PI / 2;
    seg.position.z = 0.197 + k * 0.053;
    andon.add(seg);
    const hl = halo(col, 0.3, 0);
    hl.position.z = seg.position.z;
    andon.add(hl);
    return { m, hl };
  });

  /* ---------- gövdede gezinen böcek ---------- */
  const bug = new THREE.Group();
  root.add(bug);
  bug.scale.setScalar(1.4);
  const bugBody = new THREE.Group();
  bug.add(bugBody);
  const bugShell = new THREE.Mesh(
    new THREE.SphereGeometry(0.04, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    clay('#C53A33', { rough: 0.35 }),
  );
  bugShell.rotation.x = Math.PI / 2;
  bugShell.scale.set(0.85, 1.25, 0.8);
  bugBody.add(bugShell);
  const bugHead = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), mDark);
  bugHead.position.set(0, 0.05, 0.008);
  bugBody.add(bugHead);
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.09, 0.004), mDark);
  seam.position.set(0, 0, 0.033);
  bugBody.add(seam);
  for (const [sx, sy] of [
    [-0.012, 0.012],
    [0.014, -0.014],
    [-0.01, -0.024],
  ]) {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 6), mDark);
    d.position.set(sx, sy, 0.031);
    bugBody.add(d);
  }
  const legs: THREE.Mesh[] = [];
  for (let k = 0; k < 6; k++) {
    const side = k < 3 ? -1 : 1;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.04, 4), mDark);
    leg.position.set(side * 0.04, -0.025 + (k % 3) * 0.025, 0.005);
    leg.rotation.z = side * 1.2;
    bugBody.add(leg);
    legs.push(leg);
  }
  for (const s of [-1, 1]) {
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.002, 0.002, 0.035, 4), mDark);
    ant.position.set(s * 0.012, 0.075, 0.01);
    ant.rotation.z = -s * 0.5;
    bugBody.add(ant);
  }
  const checkTex = canvasTexture(128, 128, (x, w, h) => {
    x.fillStyle = GREEN;
    x.beginPath();
    x.arc(w / 2, h / 2, w * 0.44, 0, Math.PI * 2);
    x.fill();
    x.strokeStyle = '#FFFFFF';
    x.lineWidth = 14;
    x.lineCap = 'round';
    x.lineJoin = 'round';
    x.beginPath();
    x.moveTo(w * 0.28, h * 0.52);
    x.lineTo(w * 0.44, h * 0.68);
    x.lineTo(w * 0.72, h * 0.36);
    x.stroke();
  });
  const checkSpr = new THREE.Sprite(new THREE.SpriteMaterial({ map: checkTex, transparent: true, depthWrite: false }));
  checkSpr.scale.setScalar(0.001);
  root.add(checkSpr);

  /* ---------- yörüngede büyüteç ---------- */
  const mag = new THREE.Group();
  root.add(mag);
  const magInner = new THREE.Group();
  mag.add(magInner);
  magInner.add(new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.016, 12, 48), clay('#B8892E', { rough: 0.35 })));
  const lens = new THREE.Mesh(
    new THREE.CircleGeometry(0.125, 40),
    new THREE.MeshStandardMaterial({
      color: '#D8F4FF',
      transparent: true,
      opacity: 0.28,
      roughness: 0.05,
      metalness: 0.1,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  lens.renderOrder = 2;
  magInner.add(lens);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.16, 12), clay('#3A2A22', { rough: 0.6 }));
  handle.position.set(0.15, -0.15, 0);
  handle.rotation.z = Math.PI / 4;
  magInner.add(handle);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 12), clay('#B8892E', { rough: 0.35 }));
  collar.position.set(0.1, -0.1, 0);
  collar.rotation.z = Math.PI / 4;
  magInner.add(collar);
  const glint = halo('#FFFFFF', 0.12, 0.25);
  glint.position.set(-0.05, 0.05, 0.01);
  magInner.add(glint);

  /* ---------- tik kutucukları halkası ---------- */
  const NT = 30;
  const ringG = new THREE.Group();
  ringG.rotation.set(0.32, 0, 0.2);
  root.add(ringG);
  const tiles = new THREE.InstancedMesh(
    rbox(0.07, 0.07, 0.014, 0.012),
    new THREE.MeshStandardMaterial({ roughness: 0.4 }),
    NT,
  );
  const tickTex = canvasTexture(64, 64, (x, w, h) => {
    x.strokeStyle = '#FFFFFF';
    x.lineWidth = 9;
    x.lineCap = 'round';
    x.lineJoin = 'round';
    x.beginPath();
    x.moveTo(w * 0.24, h * 0.52);
    x.lineTo(w * 0.42, h * 0.7);
    x.lineTo(w * 0.76, h * 0.32);
    x.stroke();
  });
  const ticks = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.06, 0.06),
    new THREE.MeshBasicMaterial({ map: tickTex, transparent: true, depthWrite: false }),
    NT,
  );
  ringG.add(tiles, ticks);
  {
    const d = new THREE.Object3D();
    for (let i = 0; i < NT; i++) {
      const a = (i / NT) * Math.PI * 2;
      d.position.set(Math.cos(a) * 1.32, 0, Math.sin(a) * 1.32);
      d.lookAt(Math.cos(a) * 3, 0, Math.sin(a) * 3);
      d.updateMatrix();
      tiles.setMatrixAt(i, d.matrix);
      d.translateZ(0.008);
      d.updateMatrix();
      ticks.setMatrixAt(i, d.matrix);
    }
  }
  const ringTrack = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.005, 4, 128), mSteel);
  ringTrack.rotation.x = Math.PI / 2;
  ringG.add(ringTrack);

  bake.build(root);

  /* ================= durum ================= */
  const DUR = 4.2;
  const shot = new OneShot(DUR);
  const states = TESTS.map(() => 1);
  let boardAcc = 1;
  let scopeAcc = 1;
  let beltX = 0;
  let bugA = 0;
  let magA = 0;
  let caught = 0;
  let scanFlash = 0;
  let scanRed = 0;
  const dd = new THREE.Object3D();
  const c = new THREE.Color();
  const cGreen = new THREE.Color(GREEN);
  const cRed = new THREE.Color(RED);
  const cWhite = new THREE.Color('#EEF2F2');
  const cGrey = new THREE.Color('#9AA6AE');
  const cTileOff = new THREE.Color('#5A666C');
  const bugPos = new THREE.Vector3();
  const bugNext = new THREE.Vector3();
  const tmpM = new THREE.Matrix4();
  const magHome = new THREE.Vector3();
  const BUG_LAT = 0.82;
  const bugDir = (a: number, out: THREE.Vector3) =>
    out
      .set(
        Math.sin(a) * Math.cos(BUG_LAT),
        Math.sin(BUG_LAT) * 0.92 + Math.sin(a * 2) * 0.05,
        Math.cos(a) * Math.cos(BUG_LAT),
      )
      .normalize();

  const show = qualityShow(root);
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
      const speed = 1 + hv * 0.8;

      // testler sırayla koşar
      if (poking) {
        TESTS.forEach((_, i) => {
          const st = 0.2 + i * 0.32;
          states[i] = tau < st ? -1 : tau < st + 0.3 ? 0.5 : 1;
        });
      } else states.fill(1);
      const allPass = poking ? smooth(2.7, 2.9, tau) * (1 - smooth(3.8, 4.2, tau)) : 0;
      boardAcc += dt;
      if (boardAcc > 0.1) {
        boardAcc = 0;
        drawBoard(boardC.x, boardC.w, boardC.h, t, states, allPass);
        boardC.tex.needsUpdate = true;
        const x = covC.x;
        x.fillStyle = '#12181B';
        x.fillRect(0, 0, 256, 48);
        x.fillStyle = '#9FB1AE';
        x.font = 'bold 16px monospace';
        x.fillText('COVERAGE', 10, 30);
        const pct = poking ? Math.min(98, 70 + Math.floor(smooth(0.2, 2.6, tau) * 28)) : 98;
        x.fillStyle = '#26323A';
        x.fillRect(104, 18, 96, 12);
        x.fillStyle = GREEN;
        x.fillRect(104, 18, 96 * (pct / 100), 12);
        x.fillStyle = '#E6F2EE';
        x.fillText(`${pct}%`, 208, 30);
        covC.tex.needsUpdate = true;
      }
      boardC.mat.color.setScalar(0.85 + night * 0.15);
      covC.mat.color.setScalar(0.85 + night * 0.15);
      (boardH.material as THREE.SpriteMaterial).opacity = 0.03 + night * 0.12 + allPass * 0.25;
      lampMat.color.set('#EAF8FF').multiplyScalar(0.7 + night * 0.3);

      scopeAcc += dt;
      if (scopeAcc > 0.12) {
        scopeAcc = 0;
        const x = scopeC.x;
        x.fillStyle = '#0D1A18';
        x.fillRect(0, 0, 96, 64);
        const rnd = rng(Math.floor(t * 4));
        for (let i = 0; i < 14; i++) {
          x.fillStyle = i === 3 ? RED : 'rgba(61,220,132,0.7)';
          x.beginPath();
          x.arc(10 + rnd() * 76, 8 + rnd() * 48, 2 + rnd() * 5, 0, Math.PI * 2);
          x.fill();
        }
        x.strokeStyle = '#E6F2EE';
        x.beginPath();
        x.arc(48, 32, 14, 0, Math.PI * 2);
        x.stroke();
        scopeC.tex.needsUpdate = true;
      }
      scopeC.mat.color.setScalar(0.85 + night * 0.15);

      // deney tüpleri: hafif nabız
      liquids.forEach((m, k) => m.color.set(tubeCols[k]).multiplyScalar(0.75 + 0.25 * Math.sin(t * 2 + k)));

      // bant
      const bv = dt * 0.08 * speed * (poking ? 1.8 : 1) * rm;
      beltX += bv;
      beltTex.offset.x = (-beltX * 3) / BL;
      let anyIn = false;
      let bugIn = false;
      for (let i = 0; i < NB; i++) {
        const u = (((beltX / BL + i / NB) % 1) + 1) % 1;
        const x = -BL / 2 + 0.03 + u * (BL - 0.06);
        const edge = Math.min(1, u / 0.05, (1 - u) / 0.05);
        dd.position.set(x, BY + 0.023 * edge, BZ);
        dd.rotation.set(0, 0, 0);
        dd.scale.setScalar(Math.max(0.001, edge));
        dd.updateMatrix();
        blocks.setMatrixAt(i, dd.matrix);
        const scanned = x > SX;
        if (Math.abs(x - SX) < 0.03) {
          anyIn = true;
          if (isBug[i] && !poking) bugIn = true;
        }
        if (scanned && isBug[i] && !poking) c.copy(cRed).lerp(cWhite, 0.25);
        else if (scanned) c.copy(cGreen).lerp(cWhite, 0.55);
        else c.copy(cWhite);
        blocks.setColorAt(i, c);
      }
      blocks.instanceMatrix.needsUpdate = true;
      blocks.instanceColor!.needsUpdate = true;
      scanFlash += ((anyIn ? 1 : 0) - scanFlash) * Math.min(1, dt * 10);
      scanRed += ((bugIn ? 1 : 0) - scanRed) * Math.min(1, dt * 10);
      c.copy(cGreen).lerp(cRed, scanRed);
      scanMat.color.copy(c);
      scanMat.opacity = 0.12 + scanFlash * 0.35 + hv * 0.08;
      (scanLamp.material as THREE.MeshBasicMaterial).color.copy(c);
      (scanH.material as THREE.SpriteMaterial).color.copy(c);
      (scanH.material as THREE.SpriteMaterial).opacity = (0.08 + night * 0.4) * (0.5 + scanFlash * 0.5);
      scanPlane.position.y = BY + 0.08 + Math.sin(t * 5) * 0.03;

      // durum lambası: boşta yeşil; tıklamada önce sarı (testler koşuyor), sonra yeşil yanıp söner
      const running = poking && tau < 2.6;
      const lv = [
        running ? 0.1 : poking ? 0.6 + 0.4 * Math.sin(tau * 12) : 0.85,
        running ? 0.6 + 0.4 * Math.sin(t * 10) : 0.08,
        0.06,
      ];
      segs.forEach((sg, k) => {
        sg.m.emissiveIntensity = 0.1 + lv[k] * (0.6 + night * 0.6);
        (sg.hl.material as THREE.SpriteMaterial).opacity = lv[k] * (0.05 + night * 0.45);
      });

      // böcek
      if (caught <= 0) bugA += dt * 0.35 * speed * rm;
      bugDir(bugA, bugPos);
      bugDir(bugA + 0.05, bugNext);
      const up = bugNext.clone().sub(bugPos).normalize();
      place(bug, frame(bugPos, R + 0.005, up));
      legs.forEach((l, k) => (l.rotation.x = Math.sin(t * 18 + k * 2) * 0.4 * rm * (caught > 0 ? 0 : 1)));

      // büyüteç: yörünge, tıklamada böceğe dalar
      magA += dt * 0.32 * rm;
      magHome.set(Math.cos(magA) * 1.45, 0.25 + Math.sin(magA * 0.7) * 0.25, Math.sin(magA) * 1.45);
      const dive = poking ? smooth(0.3, 1.3, tau) * (1 - smooth(3.0, 3.9, tau)) : 0;
      tmpM.identity();
      const target = bugPos.clone().multiplyScalar(R + 0.2);
      mag.position.copy(magHome).lerp(target, dive);
      if (s.camera) {
        const camLocal = root.worldToLocal(s.camera.position.clone());
        mag.lookAt(root.localToWorld(camLocal.clone().lerp(bugPos.clone().multiplyScalar(4), dive * 0.6)));
      }
      magInner.rotation.z = Math.sin(t * 0.8) * 0.15;
      (glint.material as THREE.SpriteMaterial).opacity = 0.12 + night * 0.25;

      // yakalandı: böcek küçülür, yerinde yeşil tik belirir
      if (poking && tau > 1.4 && tau < 1.5 && caught <= 0) caught = 2.6;
      if (caught > 0) caught -= dt;
      const kk = caught > 0 ? 2.6 - caught : 99;
      const bugScale = caught > 0 ? 1 - smooth(0, 0.3, kk) : 1;
      bugBody.scale.setScalar(Math.max(0.001, caught > 0 && kk > 2.2 ? smooth(2.2, 2.6, kk) : bugScale));
      const cs = caught > 0 ? smooth(0.1, 0.4, kk) * (1 - smooth(2.0, 2.4, kk)) : 0;
      checkSpr.scale.setScalar(Math.max(0.001, cs * 0.18));
      checkSpr.position.copy(bugPos).multiplyScalar(R + 0.12 + cs * 0.05);

      // tik halkası: dalga
      ringG.rotation.y = t * 0.05 * rm;
      const wave = poking ? smooth(0.2, 2.6, tau) : -1;
      for (let i = 0; i < NT; i++) {
        let on: number;
        if (poking) on = i / NT < wave ? 1 : 0.05;
        else on = 0.55 + 0.45 * Math.sin(t * 1.2 - i * 0.5);
        c.copy(cTileOff).lerp(cGreen, on);
        tiles.setColorAt(i, c);
        c.copy(cGrey).multiplyScalar(0.3).lerp(cWhite, on);
        ticks.setColorAt(i, c);
      }
      tiles.instanceColor!.needsUpdate = true;
      ticks.instanceColor!.needsUpdate = true;

      show(tau, s);
      bodyMotion(root, t, tau, rm, reduce, -0.25, 2.7);
    },
  };
}
