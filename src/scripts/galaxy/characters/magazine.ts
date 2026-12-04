import * as THREE from 'three';
import { canvasTexture, clay, OneShot, rbox, smooth, type Character } from './kit';
import { magazineShow } from './shows';
import { Baker, bodyMotion, frame, halo, lightCone, liveCanvas, place, rng, shell, texMat, V } from './forge';

/**
 * Magazine: bir dergi büfesi / okuma salonu gezegeni.
 * Gövde: dergi kapakları kolajı; renk blokları, iri tipografi parçaları, sayı numaraları, barkodlar.
 * Ön yüz: turuncu metal bir büfe; yarıya kadar kalkmış kepenk, "ZINE · KIOSK" tabelası, iki yanda
 * eğik dergi rafları.
 * İçeride: duvar boyu dergi rafları, berjer koltuk ve ayaklı lamba, sehpada açık bir dergi,
 * risograf baskı makinesi (tıklayınca yeni sayıyı basar), saksıda bitki.
 * Dışarıda: tepede sayfaları kendiliğinden çevrilen dev, açık bir dergi; gezegeni dolaşan kapaklar halkası.
 * Tıklayınca: dev dergi sayfaları hızla çevrilir, kapak halkası yelpaze gibi açılır, makine yeni sayıyı
 * basar, "YENİ SAYI" etiketi belirir.
 */

const ORANGE = '#F28C38';
const PINK = '#F06A9B';
const INK = '#1F1B24';
const CREAM = '#F5EEDF';
const COVER_COLS = ['#F06A9B', '#F28C38', '#4C7BD9', '#F2D04B', '#33A58C', '#8C5BD9', '#E5483D', '#1F1B24'];
const WARM = '#FFD39A';

function coverDraw(x: CanvasRenderingContext2D, ox: number, oy: number, w: number, h: number, k: number) {
  const rnd = rng(500 + k);
  const bg = COVER_COLS[k % COVER_COLS.length];
  const fg = k % COVER_COLS.length === 3 || k % COVER_COLS.length === 4 ? INK : CREAM;
  x.fillStyle = bg;
  x.fillRect(ox, oy, w, h);
  // grafik: daire, şerit ya da yarım ton
  const kind = k % 4;
  x.fillStyle = COVER_COLS[(k + 3) % COVER_COLS.length];
  if (kind === 0) {
    x.beginPath();
    x.arc(ox + w * 0.6, oy + h * 0.58, w * 0.32, 0, Math.PI * 2);
    x.fill();
  } else if (kind === 1) {
    for (let i = 0; i < 5; i++) x.fillRect(ox, oy + h * (0.35 + i * 0.1), w, h * 0.05);
  } else if (kind === 2) {
    for (let i = 0; i < w; i += 7)
      for (let j = h * 0.3; j < h * 0.9; j += 7) {
        x.beginPath();
        x.arc(ox + i + 3, oy + j + 3, 2.6 * Math.abs(Math.sin(i * 0.05 + j * 0.03)), 0, Math.PI * 2);
        x.fill();
      }
  } else {
    x.beginPath();
    x.moveTo(ox, oy + h);
    x.lineTo(ox + w * 0.5, oy + h * 0.3);
    x.lineTo(ox + w, oy + h);
    x.fill();
  }
  x.fillStyle = fg;
  x.font = `900 ${Math.round(w * 0.28)}px Georgia, serif`;
  x.textAlign = 'left';
  x.fillText(['ZINE', 'CODE', 'MOOD', 'FORM', 'IDEA', 'NOW'][k % 6], ox + w * 0.06, oy + h * 0.22);
  x.font = `bold ${Math.round(w * 0.07)}px system-ui`;
  x.fillText(`NO. ${String(1 + (k % 12)).padStart(2, '0')}`, ox + w * 0.06, oy + h * 0.3);
  x.fillStyle = '#FFFFFF';
  x.fillRect(ox + w * 0.7, oy + h * 0.86, w * 0.24, h * 0.1);
  x.fillStyle = INK;
  for (let i = 0; i < 14; i++)
    x.fillRect(ox + w * 0.72 + i * (w * 0.016), oy + h * 0.87, rnd() > 0.5 ? 1.5 : 0.8, h * 0.07);
}

function collageTexture() {
  return canvasTexture(1024, 512, (x, w, h) => {
    const rnd = rng(77);
    x.fillStyle = CREAM;
    x.fillRect(0, 0, w, h);
    let k = 0;
    for (let row = 0; row < 6; row++) {
      let px = -rnd() * 60;
      while (px < w) {
        const cw = 44 + rnd() * 22;
        const ch = cw * 1.3;
        x.save();
        x.translate(px + cw / 2, row * 85 + 43);
        x.rotate((rnd() - 0.5) * 0.3);
        x.fillStyle = 'rgba(0,0,0,0.18)';
        x.fillRect(-cw / 2 + 4, -ch / 2 + 4, cw, ch);
        coverDraw(x, -cw / 2, -ch / 2, cw, ch, k++);
        x.restore();
        px += cw + 10 + rnd() * 14;
      }
    }
  });
}

export default function create(): Character {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);
  const bake = new Baker();

  const mOrange = clay(ORANGE, { rough: 0.45 });
  const mDark = clay(INK, { rough: 0.5 });
  const mSteel = clay('#9AA0A8', { rough: 0.35 });
  const mWood = clay('#9B6B43', { rough: 0.6 });
  const mCream = clay(CREAM, { rough: 0.6 });

  const R = 0.95;
  const HW = 0.45;
  const F = -0.32;
  const TOP = 0.24;
  const ZB = 0.06;
  const hullMat = new THREE.MeshStandardMaterial({ map: collageTexture(), roughness: 0.35, metalness: 0.05 });
  const S = shell(root, bake, {
    hw: HW,
    f: F,
    top: TOP,
    zb: ZB,
    hull: hullMat,
    facade: texMat(
      canvasTexture(256, 256, (x, w, h) => {
        x.fillStyle = ORANGE;
        x.fillRect(0, 0, w, h);
        x.fillStyle = 'rgba(0,0,0,0.08)';
        for (let i = 0; i < w; i += 20) x.fillRect(i, 0, 3, h);
      }),
      0.45,
    ),
    facadeUV: 1.4,
    rim: mDark,
    collar: mDark,
    floor: texMat(
      canvasTexture(128, 128, (x, w, h) => {
        x.fillStyle = '#E2D6C2';
        x.fillRect(0, 0, w, h);
        x.fillStyle = '#CDBFA8';
        for (let i = 0; i < w; i += 32)
          for (let j = 0; j < h; j += 32) if ((i + j) % 64 === 0) x.fillRect(i, j, 32, 32);
      }),
      0.6,
    ),
    back: texMat(
      canvasTexture(64, 64, (x, w, h) => {
        x.fillStyle = '#2E5E57';
        x.fillRect(0, 0, w, h);
      }),
      0.8,
    ),
    left: clay('#2B5751', { rough: 0.8 }),
    ceil: mCream,
    corner: 0.02,
  });
  const { PZ, zc: ZC } = S;

  /* ---------- büfe cephesi ---------- */
  // kepenk (pencerenin üst kısmını kapatır, tıklamada kalkar)
  const shutterTex = canvasTexture(256, 128, (x, w, h) => {
    x.fillStyle = '#C8CDD3';
    x.fillRect(0, 0, w, h);
    for (let j = 0; j < h; j += 8) {
      x.fillStyle = '#9EA4AC';
      x.fillRect(0, j, w, 2);
      x.fillStyle = '#E2E6EA';
      x.fillRect(0, j + 2, w, 1);
    }
  });
  shutterTex.wrapT = THREE.RepeatWrapping;
  const shutterMat = new THREE.MeshStandardMaterial({ map: shutterTex, roughness: 0.4, metalness: 0.3 });
  const shutter = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2, 1).translate(0, -0.5, 0), shutterMat);
  shutter.position.set(0, TOP, PZ + 0.008);
  root.add(shutter);
  bake.put(mDark, rbox(HW * 2 + 0.06, 0.05, 0.06, 0.01), 0, TOP + 0.02, PZ + 0.03);
  // tabela
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.1),
    texMat(
      canvasTexture(620, 100, (x, w, h) => {
        x.fillStyle = INK;
        x.fillRect(0, 0, w, h);
        x.fillStyle = CREAM;
        x.font = '900 56px Georgia, serif';
        x.textAlign = 'center';
        x.fillText('ZINE', w / 2 - 110, 70);
        x.fillStyle = PINK;
        x.fillText('·', w / 2, 70);
        x.fillStyle = CREAM;
        x.font = '600 44px system-ui';
        x.fillText('KIOSK', w / 2 + 120, 68);
      }),
      0.4,
    ),
  );
  sign.position.set(0, TOP + 0.13, PZ + 0.034);
  root.add(sign);
  bake.put(mDark, rbox(0.64, 0.12, 0.02, 0.01), 0, TOP + 0.13, PZ + 0.022);
  // tezgah
  bake.put(mDark, rbox(HW * 2 + 0.08, 0.03, 0.09, 0.01), 0, F - 0.01, PZ + 0.04);
  // yan dergi rafları (eğik, kapaklarla)
  const coverAtlas = canvasTexture(1024, 512, (x) => {
    for (let k = 0; k < 16; k++) coverDraw(x, (k % 8) * 128, Math.floor(k / 8) * 256, 128, 256 * 0.66, k);
  });
  const coverMat = new THREE.MeshStandardMaterial({ map: coverAtlas, roughness: 0.35 });
  const coverGeo = (k: number, w: number, h: number) => {
    const g = new THREE.PlaneGeometry(w, h);
    const uv = g.getAttribute('uv');
    const u0 = (k % 8) / 8;
    const v1 = 1 - Math.floor(k / 8) * 0.5;
    const v0 = v1 - 0.5 * 0.66;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) / 8, v0 + uv.getY(i) * (v1 - v0));
    return g;
  };
  for (const sx of [-1, 1]) {
    const rx = sx * (HW + 0.13);
    for (let r = 0; r < 3; r++) {
      const ry = F + 0.02 + r * 0.13;
      bake.put(mSteel, new THREE.BoxGeometry(0.16, 0.006, 0.04), rx, ry, PZ + 0.04, 0.35);
      for (let c = 0; c < 2; c++)
        bake.put(
          coverMat,
          coverGeo((r * 2 + c + (sx > 0 ? 6 : 0)) % 16, 0.07, 0.095),
          rx - 0.037 + c * 0.075,
          ry + 0.05,
          PZ + 0.04,
          -0.3,
        );
    }
    bake.put(mSteel, new THREE.BoxGeometry(0.008, 0.4, 0.008), rx - 0.08, F + 0.18, PZ + 0.03);
    bake.put(mSteel, new THREE.BoxGeometry(0.008, 0.4, 0.008), rx + 0.08, F + 0.18, PZ + 0.03);
  }

  /* ---------- oda: arka duvar dergi rafı ---------- */
  for (let r = 0; r < 3; r++) {
    const y = F + 0.12 + r * 0.12;
    bake.put(mWood, new THREE.BoxGeometry(HW * 2 - 0.04, 0.008, 0.04), 0, y, ZB + 0.02);
    bake.put(mWood, new THREE.BoxGeometry(HW * 2 - 0.04, 0.02, 0.004), 0, y + 0.01, ZB + 0.04);
    for (let c = 0; c < 9; c++) {
      if (r === 2 && (c === 0 || c === 8)) continue;
      bake.put(
        coverMat,
        coverGeo((r * 9 + c) % 16, 0.07, 0.095),
        -HW + 0.07 + c * 0.0975,
        y + 0.055,
        ZB + 0.025,
        -0.12,
      );
    }
  }

  /* ---------- koltuk + lamba + sehpa ---------- */
  const CX = -0.25;
  const CZ = ZC + 0.08;
  const mChair = clay('#C9563A', { rough: 0.8 });
  bake.put(mChair, rbox(0.14, 0.05, 0.12, 0.02), CX, F + 0.06, CZ);
  bake.put(mChair, rbox(0.14, 0.14, 0.035, 0.02), CX, F + 0.12, CZ - 0.055, 0.1);
  bake.put(mChair, rbox(0.03, 0.07, 0.12, 0.015), CX - 0.075, F + 0.095, CZ);
  bake.put(mChair, rbox(0.03, 0.07, 0.12, 0.015), CX + 0.075, F + 0.095, CZ);
  for (const [lx, lz] of [
    [-0.06, -0.05],
    [0.06, -0.05],
    [-0.06, 0.05],
    [0.06, 0.05],
  ])
    bake.put(mDark, new THREE.CylinderGeometry(0.004, 0.003, 0.035, 6), CX + lx, F + 0.017, CZ + lz);
  // ayaklı lamba
  const LX = CX - 0.13;
  bake.put(mDark, new THREE.CylinderGeometry(0.03, 0.03, 0.006, 14), LX, F + 0.003, CZ - 0.04);
  bake.put(mDark, new THREE.CylinderGeometry(0.003, 0.003, 0.3, 6), LX, F + 0.15, CZ - 0.04);
  bake.put(mCream, new THREE.CylinderGeometry(0.03, 0.045, 0.05, 16, 1, true), LX, F + 0.31, CZ - 0.04);
  const bulbMat = new THREE.MeshBasicMaterial({ color: WARM });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), bulbMat);
  bulb.position.set(LX, F + 0.3, CZ - 0.04);
  root.add(bulb);
  const lampH = halo(WARM, 0.3, 0.2);
  lampH.position.copy(bulb.position);
  root.add(lampH);
  const lampC = lightCone(WARM, 0.045, 0.12, 0.25);
  lampC.cone.position.set(LX, F + 0.16, CZ - 0.04);
  root.add(lampC.cone);
  // sehpa + açık dergi
  const TX = -0.05;
  const TZ = ZC + 0.13;
  bake.put(mWood, new THREE.CylinderGeometry(0.06, 0.06, 0.01, 20), TX, F + 0.07, TZ);
  bake.put(mDark, new THREE.CylinderGeometry(0.005, 0.005, 0.07, 6), TX, F + 0.035, TZ);
  const openMag = canvasTexture(256, 160, (x, w, h) => {
    x.fillStyle = '#FBF7EE';
    x.fillRect(0, 0, w, h);
    x.fillStyle = PINK;
    x.fillRect(10, 10, w / 2 - 20, h * 0.5);
    x.fillStyle = INK;
    for (let i = 0; i < 9; i++) x.fillRect(w / 2 + 10, 14 + i * 12, w / 2 - 24, 3);
    for (let i = 0; i < 5; i++) x.fillRect(10, h * 0.6 + i * 10, w / 2 - 24, 3);
    x.fillStyle = 'rgba(0,0,0,0.15)';
    x.fillRect(w / 2 - 1, 0, 2, h);
  });
  bake.put(texMat(openMag, 0.6), new THREE.PlaneGeometry(0.08, 0.05), TX, F + 0.0755, TZ, -Math.PI / 2, 0, 0.3);
  bake.put(mCream, rbox(0.03, 0.035, 0.03, 0.006), TX + 0.04, F + 0.093, TZ - 0.01);

  /* ---------- risograf makinesi (sağ) ---------- */
  const MX = 0.27;
  const MZ = ZC + 0.02;
  bake.put(mCream, rbox(0.16, 0.12, 0.11, 0.015), MX, F + 0.06, MZ);
  bake.put(mDark, rbox(0.12, 0.02, 0.09, 0.008), MX, F + 0.13, MZ - 0.005);
  bake.put(mSteel, rbox(0.1, 0.006, 0.05, 0.003), MX, F + 0.045, MZ + 0.07, 0.1);
  bake.put(
    clay(PINK, { rough: 0.4 }),
    new THREE.CylinderGeometry(0.02, 0.02, 0.1, 14),
    MX,
    F + 0.09,
    MZ - 0.03,
    0,
    0,
    Math.PI / 2,
  );
  const panelMat = new THREE.MeshBasicMaterial({ color: '#7CE0B0' });
  const panelLed = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.015), panelMat);
  panelLed.position.set(MX + 0.05, F + 0.1, MZ + 0.0555);
  root.add(panelLed);
  const printed = new THREE.Mesh(coverGeo(4, 0.07, 0.095), coverMat);
  printed.rotation.x = -Math.PI / 2 + 0.1;
  root.add(printed);
  // bitki
  bake.put(
    clay('#E8E1D3', { rough: 0.7 }),
    new THREE.CylinderGeometry(0.03, 0.024, 0.05, 12),
    HW - 0.05,
    F + 0.025,
    ZB + 0.08,
  );
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    bake.put(
      clay('#3F7A4A'),
      new THREE.ConeGeometry(0.012, 0.12, 5),
      HW - 0.05 + Math.cos(a) * 0.012,
      F + 0.1,
      ZB + 0.08 + Math.sin(a) * 0.012,
      Math.sin(a) * 0.35,
      0,
      -Math.cos(a) * 0.35,
    );
  }
  // tavan lambası
  bake.put(mDark, new THREE.CylinderGeometry(0.002, 0.002, 0.05, 4), 0.1, TOP - 0.025, ZC);
  bake.put(clay(ORANGE), new THREE.SphereGeometry(0.04, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0.1, TOP - 0.07, ZC);
  const pend = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 6), bulbMat);
  pend.position.set(0.1, TOP - 0.075, ZC);
  root.add(pend);
  const pendH = halo(WARM, 0.22, 0.2);
  pendH.position.copy(pend.position);
  root.add(pendH);

  /* ---------- tepe: dev açık dergi ---------- */
  const MF = frame(V(-0.08, 1, 0.12), 0.95, new THREE.Vector3(0, 0, -1));
  bake.frame.copy(MF);
  bake.put(mDark, new THREE.CylinderGeometry(0.012, 0.016, 0.1, 8), 0, 0, 0.05, Math.PI / 2);
  bake.put(mDark, new THREE.BoxGeometry(0.1, 0.03, 0.01), 0, 0, 0.1);
  bake.frame.identity();
  const mag = new THREE.Group();
  place(mag, MF.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.11)));
  root.add(mag);
  mag.scale.setScalar(1.35);
  // omurga dikey; sayfalar iki yana açılır
  const spread = new THREE.Group();
  spread.rotation.x = Math.PI / 2 - 0.3; // dik durur, izleyiciye bakar, hafif geriye yaslanır
  spread.position.z = 0.17;
  mag.add(spread);
  const PW = 0.26;
  const PH = 0.34;
  const pageTex = (k: number) =>
    canvasTexture(256, 320, (x, w, h) => {
      x.fillStyle = '#FBF7EE';
      x.fillRect(0, 0, w, h);
      if (k % 2 === 0) {
        coverDraw(x, 14, 14, w - 28, h * 0.55, k + 3);
        x.fillStyle = INK;
        for (let i = 0; i < 8; i++) x.fillRect(14, h * 0.62 + i * 12, w - 28 - (i === 7 ? 60 : 0), 4);
      } else {
        x.fillStyle = INK;
        x.font = '900 34px Georgia, serif';
        x.fillText(['Learn', 'Build', 'Share', 'Grow'][Math.floor(k / 2) % 4], 14, 50);
        for (let i = 0; i < 16; i++) x.fillRect(14, 70 + i * 12, w - 28 - (i % 5 === 4 ? 70 : 0), 4);
        x.fillStyle = COVER_COLS[k % COVER_COLS.length];
        x.fillRect(14, h - 70, w - 28, 50);
      }
      x.fillStyle = 'rgba(0,0,0,0.25)';
      x.font = '12px system-ui';
      x.fillText(String(k + 1), k % 2 ? 14 : w - 30, h - 8);
    });
  const pTex = [0, 1, 2, 3, 4, 5].map(pageTex);
  const leftPage = new THREE.Mesh(
    new THREE.PlaneGeometry(PW, PH).translate(-PW / 2, 0, 0),
    new THREE.MeshStandardMaterial({ map: pTex[1], roughness: 0.7, side: THREE.DoubleSide }),
  );
  leftPage.rotation.y = -0.18;
  spread.add(leftPage);
  const rightPage = new THREE.Mesh(
    new THREE.PlaneGeometry(PW, PH).translate(PW / 2, 0, 0),
    new THREE.MeshStandardMaterial({ map: pTex[2], roughness: 0.7, side: THREE.DoubleSide }),
  );
  rightPage.rotation.y = 0.18;
  spread.add(rightPage);
  // çevrilen sayfa: ön yüz sağ sayfanın içeriği, arka yüz bir sonraki sol sayfa
  const turnG = new THREE.Group();
  spread.add(turnG);
  const turnFront = new THREE.Mesh(
    new THREE.PlaneGeometry(PW, PH, 8, 1).translate(PW / 2, 0, 0.001),
    new THREE.MeshStandardMaterial({ map: pTex[2], roughness: 0.7, side: THREE.FrontSide }),
  );
  const turnBack = new THREE.Mesh(
    new THREE.PlaneGeometry(PW, PH, 8, 1).translate(PW / 2, 0, 0.001),
    new THREE.MeshStandardMaterial({ map: pTex[3], roughness: 0.7, side: THREE.BackSide }),
  );
  turnG.add(turnFront, turnBack);
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, PH, 8), clay(PINK, { rough: 0.4 }));
  spread.add(spine);

  /* ---------- kapaklar halkası ---------- */
  const NC = 14;
  const ringG = new THREE.Group();
  ringG.rotation.set(0.3, 0, 0.16);
  root.add(ringG);
  const covers = Array.from({ length: NC }, (_, k) => {
    const m = new THREE.Mesh(
      coverGeo(k % 16, 0.13, 0.175),
      new THREE.MeshStandardMaterial({ map: coverAtlas, roughness: 0.35, side: THREE.DoubleSide }),
    );
    ringG.add(m);
    return m;
  });
  const sticker = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: canvasTexture(256, 256, (x, w, h) => {
        x.fillStyle = PINK;
        x.beginPath();
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2;
          const r = i % 2 ? w * 0.42 : w * 0.48;
          x.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r);
        }
        x.fill();
        x.fillStyle = '#FFFFFF';
        x.font = '900 46px system-ui';
        x.textAlign = 'center';
        x.fillText('YENİ', w / 2, h / 2 - 4);
        x.fillText('SAYI', w / 2, h / 2 + 42);
      }),
      transparent: true,
      depthWrite: false,
    }),
  );
  sticker.scale.setScalar(0.001);
  sticker.position.set(0.32, TOP + 0.18, PZ + 0.12);
  sticker.renderOrder = 4;
  root.add(sticker);

  bake.build(root);

  /* ================= durum ================= */
  const DUR = 4;
  const shot = new OneShot(DUR);
  let page = 0;
  let turnP = 0;
  let turnWait = 1.5;
  let printP = -1;
  const setPages = () => {
    const a = (page * 2) % 6;
    (leftPage.material as THREE.MeshStandardMaterial).map = pTex[(a + 1) % 6];
    (rightPage.material as THREE.MeshStandardMaterial).map = pTex[(a + 4) % 6];
    (turnFront.material as THREE.MeshStandardMaterial).map = pTex[(a + 2) % 6];
    (turnBack.material as THREE.MeshStandardMaterial).map = pTex[(a + 3) % 6];
    [leftPage, rightPage, turnFront, turnBack].forEach((m) => ((m.material as THREE.Material).needsUpdate = true));
  };
  setPages();

  const show = magazineShow(root, new THREE.Vector3().setFromMatrixPosition(MF));
  return {
    group,
    poke() {
      shot.start();
      printP = 0;
    },
    update(s) {
      const { dt, t, night, reduce } = s;
      const hv = s.hover;
      const rm = reduce ? 0.2 : 1;
      const p = shot.tick(dt);
      const poking = p >= 0;
      const tau = poking ? p * DUR : -1;
      const boost = poking ? smooth(0, 0.3, tau) * (1 - smooth(3, 4, tau)) : 0;

      // kepenk: boşta yarı açık (pencerenin üst üçte biri), tıklamada tamamen kalkar
      const shutH = (TOP - F) * (0.22 - boost * 0.2) + 0.002;
      shutter.scale.y = shutH;
      shutterTex.repeat.y = shutH * 6;

      // dev dergi: sayfa çevirme
      const speed = poking ? 4 : 1 + hv;
      if (turnWait > 0) turnWait -= dt * speed;
      else {
        turnP += dt * 0.9 * speed * (reduce ? 0.5 : 1);
        if (turnP >= 1) {
          turnP = 0;
          page++;
          setPages();
          turnWait = poking ? 0.05 : 2.5;
        }
      }
      const ang = 0.18 + (Math.PI - 0.36) * (0.5 - 0.5 * Math.cos(turnP * Math.PI));
      turnG.rotation.y = -ang;
      // sayfanın kıvrımı
      const pos = turnFront.geometry.getAttribute('position') as THREE.BufferAttribute;
      const bend = Math.sin(turnP * Math.PI) * 0.06;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        pos.setZ(i, 0.001 + bend * Math.sin((x / PW) * Math.PI * 0.9));
      }
      pos.needsUpdate = true;
      turnBack.geometry.setAttribute('position', pos);
      turnG.visible = turnWait <= 0 || turnP > 0;
      mag.rotation.z = Math.sin(t * 0.3) * 0.05 * rm;

      // kapak halkası: yelpaze
      covers.forEach((c, k) => {
        const a = (k / NC) * Math.PI * 2 + t * 0.06 * rm;
        const r = 1.34 + boost * 0.08 * Math.sin(k * 1.7);
        c.position.set(
          Math.cos(a) * r,
          Math.sin(t * 0.8 + k) * 0.02 + boost * Math.sin(k + tau * 3) * 0.06,
          Math.sin(a) * r,
        );
        c.rotation.set(0, -a + Math.PI / 2, 0);
        c.rotateX(-0.15 + boost * Math.sin(k * 2 + tau * 4) * 0.5);
        c.rotateY(0.3 + boost * 1.2);
      });

      // risograf: tıklamada yeni sayı basılıp tepsiye kayar
      if (printP >= 0) printP += dt / 2.2;
      if (printP > 1.6) printP = -1;
      const pp = printP < 0 ? 1 : Math.min(1, printP);
      printed.position.set(MX, F + 0.05 + 0.002, MZ + 0.0 + pp * 0.07);
      printed.visible = true;
      panelMat.color.set(printP >= 0 && printP < 1 ? (Math.sin(t * 16) > 0 ? '#FF9A5A' : '#7CE0B0') : '#7CE0B0');

      // etiket
      const st = poking ? smooth(1.0, 1.3, tau) * (1 - smooth(3.4, 3.9, tau)) : 0;
      sticker.scale.setScalar(0.001 + st * 0.2 * (1 + Math.sin(tau * 8) * 0.04));
      sticker.material.rotation = Math.sin(t * 2) * 0.1;

      // ışıklar
      bulbMat.color.set(WARM).multiplyScalar(0.7 + night * 0.3);
      (lampH.material as THREE.SpriteMaterial).opacity = 0.05 + night * 0.35;
      (pendH.material as THREE.SpriteMaterial).opacity = 0.05 + night * 0.3;
      lampC.m.opacity = 0.03 + night * 0.1;

      show(tau, s);
      bodyMotion(root, t, tau, rm, reduce, -0.25, 0.1);
    },
  };
}
