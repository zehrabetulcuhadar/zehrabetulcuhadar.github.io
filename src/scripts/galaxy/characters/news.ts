import * as THREE from 'three';
import { canvasTexture, clay, OneShot, rbox, smooth, type Character } from './kit';
import { newsShow } from './shows';
import { Baker, bodyMotion, frame, halo, lightCone, liveCanvas, place, rng, shell, texMat, V } from './forge';

/**
 * News: bir haber stüdyosu gezegeni.
 * Gövde: gazete kolajı; sütunlar, kalın manşetler, yarım ton (halftone) fotoğraflar, "SON DAKİKA" etiketleri.
 * Ön yüz: lacivert yayın stüdyosu cephesi, "ZERO NEWS" logosu, kırmızı "ON AIR" lambası ve pencerenin
 * altında kayan LED haber bandı.
 * İçeride: logolu sunucu masası, arkada canlı dünya haritası ekranı, yan masada daktilo ve gazete
 * yığını, tripodlu stüdyo kamerası, tavanda spot ışıklı truss.
 * Dışarıda: tepede dönen uydu çanağı ve kırmızı ışıklı anten direği, gezegeni saran kayan manşet halkası,
 * yörüngede bir yayın uydusu.
 * Tıklayınca: "SON DAKİKA": bant kırmızıya döner, ON AIR yanıp söner, çanak sinyal gönderir,
 * daktilo yazar, pencereden gazeteler uçar.
 */

const NAVY = '#1C2333';
const RED = '#E03B3B';
const AMBER = '#FFB84A';
const CYAN = '#5EC8F2';

const HEADLINES = [
  'AI · Yeni dil modeli kodu inceliyor',
  '.NET · Performans iyileştirmeleri yayında',
  'Angular · Signals artık varsayılan',
  'Web · Tarayıcılar yeni CSS özelliklerini destekliyor',
  'Zero · Bu hafta yeni bir yıldız doğdu',
];

function newsTexture() {
  return canvasTexture(1024, 512, (x, w, h) => {
    const rnd = rng(2026);
    x.fillStyle = '#E3E0D8';
    x.fillRect(0, 0, w, h);
    const cols = 8;
    const cw = w / cols;
    for (let c = 0; c < cols; c++) {
      let y = 14 + rnd() * 20;
      const x0 = c * cw + 8;
      const ww = cw - 16;
      while (y < h - 10) {
        const r = rnd();
        if (r < 0.18) {
          // manşet
          x.fillStyle = '#1A1A1A';
          x.font = `900 ${18 + Math.floor(rnd() * 8)}px Georgia, serif`;
          const words = ['MARKETS', 'SCIENCE', 'CODE', 'SPACE', 'TECH', 'WORLD', 'CULTURE', 'AI'];
          x.fillText(words[Math.floor(rnd() * words.length)], x0, y + 18);
          y += 28;
        } else if (r < 0.3) {
          // halftone fotoğraf
          const ph = 40 + rnd() * 40;
          x.fillStyle = '#CFCBC2';
          x.fillRect(x0, y, ww, ph);
          for (let i = 0; i < ww; i += 5)
            for (let j = 0; j < ph; j += 5) {
              const v = Math.sin(i * 0.08 + c) * Math.cos(j * 0.1) * 0.5 + 0.5;
              x.fillStyle = '#2A2A2A';
              x.beginPath();
              x.arc(x0 + i + 2, y + j + 2, v * 2.2, 0, Math.PI * 2);
              x.fill();
            }
          y += ph + 8;
        } else if (r < 0.34) {
          x.fillStyle = RED;
          x.fillRect(x0, y, 70, 14);
          x.fillStyle = '#FFFFFF';
          x.font = 'bold 10px system-ui';
          x.fillText('SON DAKİKA', x0 + 4, y + 11);
          y += 20;
        } else {
          x.fillStyle = 'rgba(40,40,40,0.5)';
          for (let i = 0; i < 4; i++) {
            x.fillRect(x0, y, ww * (i === 3 ? 0.6 : 1), 2.5);
            y += 6;
          }
          y += 4;
        }
      }
      x.fillStyle = 'rgba(40,40,40,0.35)';
      x.fillRect(c * cw, 10, 1, h - 20);
    }
    // künye bandı
    x.fillStyle = '#1A1A1A';
    x.fillRect(0, h * 0.47, w, 34);
    x.fillStyle = '#E3E0D8';
    x.font = '900 24px Georgia, serif';
    for (let i = 0; i < w; i += 340) x.fillText('THE DAILY ZERO', i + 20, h * 0.47 + 25);
  });
}

function drawMap(x: CanvasRenderingContext2D, w: number, h: number, t: number, breaking: number) {
  x.fillStyle = '#0E1626';
  x.fillRect(0, 0, w, h);
  // basit dünya kıtaları (elipslerden)
  x.fillStyle = '#24405E';
  const blobs: [number, number, number, number][] = [
    [0.22, 0.38, 0.12, 0.14],
    [0.27, 0.66, 0.06, 0.15],
    [0.5, 0.33, 0.07, 0.08],
    [0.52, 0.58, 0.07, 0.15],
    [0.7, 0.38, 0.15, 0.12],
    [0.82, 0.7, 0.06, 0.06],
  ];
  for (const [bx, by, bw, bh] of blobs) {
    x.beginPath();
    x.ellipse(bx * w, by * h, bw * w, bh * h, 0, 0, Math.PI * 2);
    x.fill();
  }
  x.strokeStyle = 'rgba(94,200,242,0.15)';
  for (let i = 0; i < w; i += 32) {
    x.beginPath();
    x.moveTo(i, 0);
    x.lineTo(i, h);
    x.stroke();
  }
  const pts = [
    [0.2, 0.35],
    [0.53, 0.3],
    [0.56, 0.36],
    [0.72, 0.4],
    [0.28, 0.65],
    [0.8, 0.68],
  ];
  pts.forEach(([px, py], i) => {
    const u = (t * 0.6 + i * 0.37) % 1;
    x.strokeStyle = breaking > 0.5 && i === 2 ? RED : CYAN;
    x.lineWidth = 2;
    x.globalAlpha = 1 - u;
    x.beginPath();
    x.arc(px * w, py * h, 4 + u * 18, 0, Math.PI * 2);
    x.stroke();
    x.globalAlpha = 1;
    x.fillStyle = breaking > 0.5 && i === 2 ? RED : CYAN;
    x.beginPath();
    x.arc(px * w, py * h, 3.5, 0, Math.PI * 2);
    x.fill();
  });
  x.fillStyle = RED;
  x.fillRect(10, 10, 54, 20);
  x.fillStyle = '#FFFFFF';
  x.font = 'bold 14px system-ui';
  x.fillText('LIVE', 20, 25);
  if (breaking > 0) {
    x.fillStyle = `rgba(224,59,59,${0.9 * breaking})`;
    x.fillRect(0, h - 46, w, 46);
    x.fillStyle = `rgba(255,255,255,${breaking})`;
    x.font = '900 28px system-ui';
    x.fillText('SON DAKİKA', 14, h - 14);
  }
}

export default function create(): Character {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);
  const bake = new Baker();

  const mNavy = clay(NAVY, { rough: 0.5 });
  const mSteel = clay('#8F98A8', { rough: 0.4 });
  const mDark = clay('#14171E');
  const mWhite = clay('#ECEDEF', { rough: 0.5 });
  const mRed = clay(RED, { rough: 0.4 });
  const mWood = clay('#5A3E2B', { rough: 0.6 });

  const R = 0.95;
  const HW = 0.46;
  const F = -0.28;
  const TOP = 0.3;
  const ZB = 0.06;
  const hullMat = new THREE.MeshStandardMaterial({ map: newsTexture(), roughness: 0.9 });
  const S = shell(root, bake, {
    hw: HW,
    f: F,
    top: TOP,
    zb: ZB,
    hull: hullMat,
    facade: texMat(
      canvasTexture(256, 256, (x, w, h) => {
        x.fillStyle = NAVY;
        x.fillRect(0, 0, w, h);
        x.strokeStyle = 'rgba(255,255,255,0.05)';
        for (let i = 0; i < w; i += 16) {
          x.beginPath();
          x.moveTo(i, 0);
          x.lineTo(i, h);
          x.stroke();
        }
      }),
      0.4,
    ),
    facadeUV: 1.4,
    rim: mRed,
    collar: mDark,
    floor: texMat(
      canvasTexture(128, 128, (x, w, h) => {
        x.fillStyle = '#2A3040';
        x.fillRect(0, 0, w, h);
        x.strokeStyle = '#353C4E';
        x.lineWidth = 2;
        x.strokeRect(0, 0, w / 2, h / 2);
        x.strokeRect(w / 2, h / 2, w / 2, h / 2);
      }),
      0.5,
    ),
    back: texMat(
      canvasTexture(64, 64, (x, w, h) => {
        x.fillStyle = '#34405C';
        x.fillRect(0, 0, w, h);
      }),
      0.7,
    ),
    left: clay('#2A3550', { rough: 0.7 }),
    ceil: mDark,
    corner: 0.04,
  });
  const { PZ, zc: ZC } = S;

  /* ---------- ön yüz: logo, ON AIR, LED bandı ---------- */
  const logo = new THREE.Mesh(
    new THREE.PlaneGeometry(0.34, 0.075),
    texMat(
      canvasTexture(340, 75, (x, w, h) => {
        x.fillStyle = RED;
        x.fillRect(0, 0, 120, h);
        x.fillStyle = '#FFFFFF';
        x.font = '900 40px system-ui';
        x.fillText('ZERO', 8, 52);
        x.fillStyle = '#F2F2F2';
        x.fillRect(120, 0, w - 120, h);
        x.fillStyle = NAVY;
        x.fillText('NEWS', 134, 52);
      }),
      0.4,
    ),
  );
  logo.position.set(-0.17, TOP + 0.1, PZ + 0.034);
  root.add(logo);
  const onAirMat = new THREE.MeshBasicMaterial({
    map: canvasTexture(200, 70, (x, w, h) => {
      x.fillStyle = '#FFFFFF';
      x.beginPath();
      x.roundRect(2, 2, w - 4, h - 4, 14);
      x.fill();
      x.fillStyle = '#1A0A0A';
      x.font = '900 40px system-ui';
      x.textAlign = 'center';
      x.fillText('ON AIR', w / 2, 50);
    }),
  });
  const onAir = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.052), onAirMat);
  onAir.position.set(0.25, TOP + 0.1, PZ + 0.04);
  root.add(onAir);
  bake.put(mDark, rbox(0.165, 0.066, 0.03, 0.01), 0.25, TOP + 0.1, PZ + 0.022);
  const onAirH = halo(RED, 0.3, 0);
  onAirH.position.set(0.25, TOP + 0.1, PZ + 0.06);
  root.add(onAirH);
  // LED bandı
  const tickC = liveCanvas(1024, 64);
  const ticker = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.056), tickC.mat);
  ticker.position.set(0, F - 0.085, PZ + 0.034);
  root.add(ticker);
  bake.put(mDark, rbox(0.93, 0.08, 0.02, 0.008), 0, F - 0.085, PZ + 0.02);
  // pencere çerçevesi
  bake.put(mSteel, rbox(HW * 2 + 0.04, 0.02, 0.03, 0.006), 0, TOP + 0.01, PZ + 0.025);
  bake.put(mSteel, rbox(HW * 2 + 0.04, 0.02, 0.03, 0.006), 0, F - 0.01, PZ + 0.025);
  bake.put(mSteel, rbox(0.02, TOP - F + 0.04, 0.03, 0.006), -HW - 0.01, (TOP + F) / 2, PZ + 0.025);
  bake.put(mSteel, rbox(0.02, TOP - F + 0.04, 0.03, 0.006), HW + 0.01, (TOP + F) / 2, PZ + 0.025);

  /* ---------- oda: arka duvar dünya haritası ---------- */
  const mapC = liveCanvas(512, 256);
  const mapScr = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), mapC.mat);
  mapScr.position.set(0.02, 0.1, ZB + 0.01);
  root.add(mapScr);
  bake.put(mDark, rbox(0.52, 0.27, 0.01, 0.006), 0.02, 0.1, ZB + 0.003);
  const mapH = halo(CYAN, 0.6, 0.08);
  mapH.position.set(0.02, 0.1, ZB + 0.08);
  root.add(mapH);

  /* ---------- sunucu masası ---------- */
  const DX = 0.05;
  const DZ = ZC + 0.02;
  const DY = F + 0.11;
  const deskShape = new THREE.Shape();
  deskShape.absarc(0, 0, 0.2, Math.PI * 0.15, Math.PI * 0.85, false);
  deskShape.absarc(0, 0, 0.12, Math.PI * 0.85, Math.PI * 0.15, true);
  const deskTop = new THREE.ExtrudeGeometry(deskShape, { depth: 0.012, bevelEnabled: false, curveSegments: 20 });
  deskTop.rotateX(Math.PI / 2);
  bake.put(mWhite, deskTop, DX, DY + 0.006, DZ + 0.2);
  const deskFront = new THREE.CylinderGeometry(0.195, 0.195, DY - F, 28, 1, true, -Math.PI * 0.35, Math.PI * 0.7);
  bake.put(mNavy, deskFront, DX, (DY + F) / 2, DZ + 0.2 - 0.0, 0, Math.PI, 0);
  const deskLogo = new THREE.Mesh(
    new THREE.PlaneGeometry(0.09, 0.04),
    new THREE.MeshBasicMaterial({
      map: canvasTexture(180, 80, (x, w, h) => {
        x.fillStyle = RED;
        x.fillRect(0, 0, w, h);
        x.fillStyle = '#FFFFFF';
        x.font = '900 34px system-ui';
        x.textAlign = 'center';
        x.fillText('ZN', w / 2, 54);
      }),
    }),
  );
  deskLogo.position.set(DX, (DY + F) / 2, DZ + 0.2 - 0.193 + 0.0);
  deskLogo.position.z = DZ + 0.2 - 0.195 + 0.001;
  root.add(deskLogo);
  // masa üzeri: kağıtlar, mikrofon, laptop
  bake.put(mWhite, new THREE.BoxGeometry(0.04, 0.003, 0.03), DX - 0.04, DY + 0.014, DZ + 0.04, 0, 0.2);
  bake.put(mDark, new THREE.CylinderGeometry(0.002, 0.003, 0.04, 6), DX + 0.05, DY + 0.032, DZ + 0.04);
  bake.put(mDark, new THREE.SphereGeometry(0.008, 8, 6), DX + 0.05, DY + 0.054, DZ + 0.04);
  bake.put(mSteel, rbox(0.06, 0.004, 0.04, 0.002), DX, DY + 0.014, DZ + 0.02);
  bake.put(mSteel, rbox(0.06, 0.04, 0.004, 0.002), DX, DY + 0.034, DZ + 0.0, -0.25);

  /* ---------- yan masa: daktilo + gazete yığını (sağ) ---------- */
  const TX = 0.33;
  const TZ = ZB + 0.12;
  const TY = F + 0.12;
  bake.put(mWood, rbox(0.17, 0.012, 0.11, 0.004), TX, TY, TZ);
  for (const [lx, lz] of [
    [-0.075, -0.045],
    [0.075, -0.045],
    [-0.075, 0.045],
    [0.075, 0.045],
  ])
    bake.put(mWood, new THREE.CylinderGeometry(0.005, 0.005, TY - F, 6), TX + lx, (TY + F) / 2, TZ + lz);
  const mType = clay('#2D3A2E', { rough: 0.35 });
  bake.put(mType, rbox(0.09, 0.035, 0.07, 0.012), TX - 0.02, TY + 0.024, TZ + 0.01);
  bake.put(
    mDark,
    new THREE.CylinderGeometry(0.01, 0.01, 0.1, 12),
    TX - 0.02,
    TY + 0.048,
    TZ - 0.015,
    0,
    0,
    Math.PI / 2,
  );
  for (let r = 0; r < 3; r++)
    for (let k = 0; k < 7; k++)
      bake.put(
        mWhite,
        new THREE.CylinderGeometry(0.0035, 0.0035, 0.004, 8),
        TX - 0.05 + k * 0.01,
        TY + 0.03 + r * 0.004,
        TZ + 0.03 + r * -0.01,
        -0.5,
      );
  const paper = new THREE.Mesh(
    new THREE.PlaneGeometry(0.06, 0.08),
    new THREE.MeshStandardMaterial({ color: '#FAF8F2', roughness: 0.9, side: THREE.DoubleSide }),
  );
  paper.position.set(TX - 0.02, TY + 0.075, TZ - 0.02);
  paper.rotation.x = -0.2;
  root.add(paper);
  const mPaper = clay('#E3E0D8', { rough: 0.9 });
  for (let i = 0; i < 5; i++)
    bake.put(
      mPaper,
      new THREE.BoxGeometry(0.05, 0.006, 0.07),
      TX + 0.055,
      TY + 0.01 + i * 0.006,
      TZ + 0.01,
      0,
      (i % 2 ? 1 : -1) * 0.08,
    );

  /* ---------- stüdyo kamerası (sol önde) ---------- */
  const CX = -0.28;
  const CZ = ZC + 0.1;
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * Math.PI * 2;
    const foot = new THREE.Vector3(CX + Math.cos(a) * 0.06, F, CZ + Math.sin(a) * 0.06);
    const topP = new THREE.Vector3(CX, F + 0.14, CZ);
    const d = topP.clone().sub(foot);
    const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), d, new THREE.Vector3(0, 1, 0));
    const q = new THREE.Quaternion()
      .setFromRotationMatrix(m)
      .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)));
    const mid = foot.clone().add(topP).multiplyScalar(0.5);
    bake.putM(
      mDark,
      new THREE.CylinderGeometry(0.004, 0.004, d.length(), 5),
      new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1)),
    );
  }
  const cam = new THREE.Group();
  cam.position.set(CX, F + 0.16, CZ);
  root.add(cam);
  cam.add(new THREE.Mesh(rbox(0.08, 0.05, 0.06, 0.008), mDark));
  const lensBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.05, 14), mDark);
  lensBarrel.rotation.z = Math.PI / 2;
  lensBarrel.position.x = 0.06;
  cam.add(lensBarrel);
  const tally = new THREE.Mesh(new THREE.SphereGeometry(0.006, 8, 6), new THREE.MeshBasicMaterial({ color: RED }));
  tally.position.set(0, 0.03, 0);
  cam.add(tally);
  const tallyH = halo(RED, 0.06, 0);
  tallyH.position.copy(tally.position);
  cam.add(tallyH);
  cam.rotation.y = -0.5;

  /* ---------- tavan truss + spotlar ---------- */
  bake.put(mSteel, new THREE.BoxGeometry(HW * 2 - 0.02, 0.012, 0.012), 0, TOP - 0.03, ZC);
  bake.put(mSteel, new THREE.BoxGeometry(HW * 2 - 0.02, 0.012, 0.012), 0, TOP - 0.03, ZC + 0.04);
  const spots: { s: THREE.Sprite; c: { cone: THREE.Mesh; m: THREE.MeshBasicMaterial } }[] = [];
  for (const sx of [-0.2, 0.05, 0.3]) {
    bake.put(mDark, new THREE.CylinderGeometry(0.018, 0.022, 0.04, 12), sx, TOP - 0.06, ZC + 0.02, 0.4);
    const sp = halo('#FFF6E0', 0.14, 0.2);
    sp.position.set(sx, TOP - 0.08, ZC + 0.03);
    root.add(sp);
    const c = lightCone('#FFF6E0', 0.02, 0.1, 0.22);
    c.cone.position.set(sx, TOP - 0.19, ZC + 0.06);
    c.cone.rotation.x = 0.35;
    root.add(c.cone);
    spots.push({ s: sp, c });
  }

  /* ---------- tepe: uydu çanağı + anten direği ---------- */
  const DF = frame(V(0.3, 1, 0.05), 0.93);
  bake.frame.copy(DF);
  bake.put(mSteel, new THREE.CylinderGeometry(0.06, 0.08, 0.04, 16), 0, 0, 0.02, Math.PI / 2);
  bake.put(mSteel, new THREE.CylinderGeometry(0.018, 0.022, 0.12, 10), 0, 0, 0.1, Math.PI / 2);
  bake.frame.identity();
  const dishYaw = new THREE.Group();
  place(dishYaw, DF.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.16)));
  root.add(dishYaw);
  const dishTilt = new THREE.Group();
  dishYaw.add(dishTilt);
  const dishG = new THREE.LatheGeometry(
    Array.from({ length: 12 }, (_, i) => new THREE.Vector2((i / 11) * 0.17, ((i / 11) * 0.17) ** 2 * 2)),
    32,
  );
  const dish = new THREE.Mesh(dishG, clay('#E8EAEE', { side: THREE.DoubleSide, rough: 0.5 }));
  dish.rotation.x = Math.PI / 2;
  dishTilt.add(dish);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.15, 4), mSteel);
  arm.rotation.x = Math.PI / 2;
  arm.position.z = 0.075;
  dishTilt.add(arm);
  const lnbMat = new THREE.MeshBasicMaterial({ color: RED });
  const lnb = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.008, 0.025, 10), lnbMat);
  lnb.rotation.x = Math.PI / 2;
  lnb.position.z = 0.15;
  dishTilt.add(lnb);
  const waves = [0, 1, 2].map(() => {
    const m = new THREE.MeshBasicMaterial({
      color: CYAN,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.004, 4, 32), m);
    dishTilt.add(r);
    return { r, m };
  });
  const AF = frame(V(-0.4, 1, -0.1), 0.93);
  bake.frame.copy(AF);
  bake.put(mDark, new THREE.CylinderGeometry(0.03, 0.04, 0.03, 10), 0, 0, 0.015, Math.PI / 2);
  bake.put(mSteel, new THREE.CylinderGeometry(0.006, 0.01, 0.42, 6), 0, 0, 0.23, Math.PI / 2);
  for (let i = 0; i < 4; i++)
    bake.put(mSteel, new THREE.BoxGeometry(0.1 - i * 0.02, 0.005, 0.005), 0, 0, 0.12 + i * 0.08);
  bake.frame.identity();
  const beaconMat = new THREE.MeshBasicMaterial({ color: RED });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), beaconMat);
  place(beacon, AF.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.445)));
  root.add(beacon);
  const beaconH = halo(RED, 0.14, 0);
  beaconH.position.copy(beacon.position);
  root.add(beaconH);

  /* ---------- manşet halkası ---------- */
  const ringC = liveCanvas(2048, 64);
  ringC.tex.wrapS = THREE.RepeatWrapping;
  ringC.tex.repeat.x = 3;
  const ringG = new THREE.Group();
  ringG.rotation.set(0.28, 0, -0.14);
  root.add(ringG);
  const ringMat = new THREE.MeshBasicMaterial({ map: ringC.tex, side: THREE.DoubleSide, transparent: true });
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.34, 1.34, 0.07, 160, 1, true), ringMat);
  ringG.add(ring);
  const drawRing = (red: number) => {
    const x = ringC.x;
    x.fillStyle = red > 0.5 ? '#3A0E10' : '#101624';
    x.fillRect(0, 0, 2048, 64);
    x.fillStyle = red > 0.5 ? '#FFD9D9' : AMBER;
    x.font = 'bold 34px monospace';
    let px = 10;
    const items = red > 0.5 ? Array(6).fill('SON DAKİKA · BREAKING NEWS') : HEADLINES;
    for (const hd of items) {
      if (px + x.measureText(hd).width > 2040) break;
      x.fillText(hd, px, 44);
      px += x.measureText(hd).width + 30;
      x.fillStyle = RED;
      x.fillText('●', px - 24, 44);
      x.fillStyle = red > 0.5 ? '#FFD9D9' : AMBER;
    }
    ringC.tex.needsUpdate = true;
  };
  drawRing(0);

  /* ---------- yörünge: yayın uydusu ---------- */
  const sat = new THREE.Group();
  root.add(sat);
  sat.add(new THREE.Mesh(rbox(0.08, 0.08, 0.1, 0.01), clay('#D9B45A', { rough: 0.3 })));
  const panelTex = canvasTexture(128, 64, (x, w, h) => {
    x.fillStyle = '#1D3A6B';
    x.fillRect(0, 0, w, h);
    x.strokeStyle = '#7FA6D8';
    x.lineWidth = 2;
    for (let i = 0; i <= w; i += 16) {
      x.beginPath();
      x.moveTo(i, 0);
      x.lineTo(i, h);
      x.stroke();
    }
    for (let j = 0; j <= h; j += 16) {
      x.beginPath();
      x.moveTo(0, j);
      x.lineTo(w, j);
      x.stroke();
    }
  });
  const panelMat = new THREE.MeshStandardMaterial({ map: panelTex, roughness: 0.3, metalness: 0.4 });
  for (const s of [-1, 1]) {
    const pnl = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.006, 0.08), panelMat);
    pnl.position.x = s * 0.15;
    sat.add(pnl);
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.05, 4), mSteel);
    strut.rotation.z = Math.PI / 2;
    strut.position.x = s * 0.045;
    sat.add(strut);
  }
  const satDish = new THREE.Mesh(
    new THREE.SphereGeometry(0.04, 16, 8, 0, Math.PI * 2, 0, Math.PI / 3),
    clay('#ECEDEF', { side: THREE.DoubleSide }),
  );
  satDish.position.y = -0.07;
  satDish.rotation.x = Math.PI;
  sat.add(satDish);

  /* ---------- uçan gazeteler ---------- */
  const flyTex = newsTexture();
  const flyers = [0, 1, 2, 3].map((k) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(0.12, 0.085),
      new THREE.MeshStandardMaterial({ map: flyTex, side: THREE.DoubleSide, roughness: 0.9 }),
    );
    m.visible = false;
    root.add(m);
    return { m, dir: new THREE.Vector3(-0.6 + k * 0.4, 0.4 + (k % 2) * 0.2, 1).normalize(), spin: 3 + k };
  });

  bake.build(root);

  /* ================= durum ================= */
  const DUR = 4;
  const shot = new OneShot(DUR);
  let tickAcc = 1;
  let tickX = 0;
  let mapAcc = 1;
  let ringRed = 0;
  let dishA = 0;
  const tickTextW = { w: 0 };

  const show = newsShow(root, new THREE.Vector3().setFromMatrixPosition(DF));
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
      const breaking = poking ? smooth(0, 0.25, tau) * (1 - smooth(3.3, 4, tau)) : 0;
      const speed = 1 + hv * 0.8;

      // LED bandı
      tickX += dt * 70 * speed * (poking ? 1.6 : 1);
      tickAcc += dt;
      if (tickAcc > 0.05) {
        tickAcc = 0;
        const x = tickC.x;
        x.fillStyle = breaking > 0.5 ? '#3A0E10' : '#0B0F18';
        x.fillRect(0, 0, 1024, 64);
        x.font = 'bold 36px monospace';
        const txt =
          breaking > 0.5 ? 'SON DAKİKA ● BREAKING ● SON DAKİKA ● BREAKING ● ' : HEADLINES.join('   ●   ') + '   ●   ';
        tickTextW.w = x.measureText(txt).width;
        const off = tickX % tickTextW.w;
        x.fillStyle = breaking > 0.5 ? '#FFD9D9' : AMBER;
        x.fillText(txt, -off, 46);
        x.fillText(txt, -off + tickTextW.w, 46);
        // LED nokta dokusu
        x.fillStyle = 'rgba(0,0,0,0.35)';
        for (let i = 0; i < 1024; i += 4) x.fillRect(i, 0, 1, 64);
        for (let j = 0; j < 64; j += 4) x.fillRect(0, j, 1024, 1);
        tickC.tex.needsUpdate = true;
      }
      tickC.mat.color.setScalar(0.85 + night * 0.15);

      // harita ekranı
      mapAcc += dt;
      if (mapAcc > 0.1) {
        mapAcc = 0;
        drawMap(mapC.x, mapC.w, mapC.h, t * speed, breaking);
        mapC.tex.needsUpdate = true;
      }
      mapC.mat.color.setScalar(0.85 + night * 0.15);
      (mapH.material as THREE.SpriteMaterial).opacity = 0.03 + night * 0.12;

      // ON AIR
      const onLv = poking ? (Math.sin(tau * 14) > 0 ? 1 : 0.3) : 0.85;
      onAirMat.color
        .set(RED)
        .lerp(new THREE.Color('#FFFFFF'), 0.1)
        .multiplyScalar(0.4 + onLv * 0.6);
      (onAirH.material as THREE.SpriteMaterial).opacity = onLv * (0.05 + night * 0.35);
      (tallyH.material as THREE.SpriteMaterial).opacity = 0.2 + night * 0.5;

      // spotlar
      spots.forEach(({ s: sp, c }, k) => {
        (sp.material as THREE.SpriteMaterial).opacity = 0.08 + night * 0.3;
        c.m.opacity = 0.02 + night * 0.07 + (poking ? breaking * 0.05 * (k === 1 ? 1 : 0.5) : 0);
      });

      // daktilo: tıklamada kağıt yukarı ilerler, gazete yığını
      paper.position.y = TY + 0.075 + (poking ? smooth(0.3, 2.8, tau) * 0.03 : 0);

      // kamera hafif pan
      cam.rotation.y = -0.5 + Math.sin(t * 0.3) * 0.1 * rm;

      // çanak
      dishA += dt * (0.25 + (poking ? breaking * 2 : 0)) * rm;
      dishYaw.rotation.z = Math.sin(dishA) * 0.9;
      dishTilt.rotation.x = 0.55 + Math.sin(dishA * 0.6) * 0.15;
      lnbMat.color.set(RED).multiplyScalar(0.5 + 0.5 * Math.sin(t * 4));
      waves.forEach(({ r, m }, k) => {
        const u = (t * (poking ? 1.6 : 0.6) + k / 3) % 1;
        r.position.z = 0.15 + u * 0.35;
        r.scale.setScalar(0.5 + u * 2.5);
        m.opacity = (1 - u) * (poking ? 0.8 : 0.15 + night * 0.25);
      });
      const blink = Math.sin(t * 2.5) > 0.6 ? 1 : 0.15;
      beaconMat.color.set(RED).multiplyScalar(0.4 + blink * 0.6);
      (beaconH.material as THREE.SpriteMaterial).opacity = blink * (0.1 + night * 0.6);

      // manşet halkası
      const wantRed = breaking > 0.5 ? 1 : 0;
      if (wantRed !== ringRed) {
        ringRed = wantRed;
        drawRing(ringRed);
      }
      ringC.tex.offset.x = (t * 0.02 * speed) % 1;
      ringMat.color.setScalar(0.85 + night * 0.15);
      ringG.rotation.y = t * 0.03 * rm;

      // uydu
      const sa = t * 0.25 * rm + 0.8;
      sat.position.set(Math.cos(sa) * 1.3, 0.78 + Math.sin(sa * 0.7) * 0.08, Math.sin(sa) * 1.3);
      sat.rotation.set(0.3, -sa, Math.sin(t * 0.5) * 0.2);

      // uçan gazeteler
      flyers.forEach((f, k) => {
        const kk = tau - 0.5 - k * 0.2;
        if (!poking || kk < 0 || kk > 2.4) {
          f.m.visible = false;
          return;
        }
        f.m.visible = true;
        const u = kk / 2.4;
        f.m.position.copy(f.dir).multiplyScalar(0.3 + u * 1.3);
        f.m.position.z += PZ - 0.2;
        f.m.position.y += Math.sin(u * Math.PI) * 0.1;
        f.m.rotation.set(kk * f.spin * 0.5, kk * f.spin, kk * 1.5);
        f.m.scale.setScalar(Math.min(1, kk * 4) * (1 - smooth(0.8, 1, u)) + 0.001);
      });

      show(tau, s);
      bodyMotion(root, t, tau, rm, reduce, -0.25, 0.1);
    },
  };
}
