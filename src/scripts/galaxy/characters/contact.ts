import * as THREE from 'three';
import { canvasTexture, clay, glow, OneShot, rbox, smooth, tube, type Character } from './kit';
import { contactShow } from './shows';
import { Baker, bodyMotion, frame, halo, lightCone, place, rng, shell, texMat, V } from './forge';

/**
 * Bana ulaşın: bir postane gezegeni.
 * Gövde, uçak postası zarfı gibi: krem kâğıt, kırmızı-lacivert çapraz şeritler, pullar, damgalar.
 * Ön yüz: kırmızı boyalı postane cephesi, üstte saati, içeride pirinç parmaklıklı gişe, harf göz dolabı,
 * terazide koli, sicimli paketler, kadranı yanan telsiz, posta çantası.
 * Dışarıda: yanda direğinde bayraklı posta kutusu, tepede ikaz ışıklı anten ve yayılan sinyal halkaları,
 * gövdeye dolanan pnömatik boru, yörüngede kâğıt uçaklar; arada biri ayrılıp posta kutusuna dalar.
 * Boşta: anten yanıp söner, saat işler, uçaklar döner, telsiz kadranı dalgalanır.
 * Üzerine gelince: sinyal halkaları sıklaşır, gişe lambası yanar.
 * Tıklayınca: posta kutusunun kapağı açılır, zarflar fışkırıp bir tur atar ve geri döner, bayrak kalkar, saat döner.
 */

const RED = '#A8322B';
const NAVY = '#24376B';
const SIGNAL = '#FF5A4A';

function envelopeTexture(bump: boolean) {
  return canvasTexture(1024, 512, (x, w, h) => {
    const rnd = rng(71);
    x.fillStyle = bump ? '#808080' : '#EFE6D2';
    x.fillRect(0, 0, w, h);
    if (!bump)
      for (let i = 0; i < 1200; i++) {
        x.fillStyle = `rgba(150,120,80,${rnd() * 0.06})`;
        x.fillRect(rnd() * w, rnd() * h, 2, 2);
      }
    // çapraz uçak postası şeritleri (ağız çevresinde ve ekvatorda)
    const band = (y0: number, hh: number) => {
      x.save();
      x.beginPath();
      x.rect(0, y0, w, hh);
      x.clip();
      for (let i = -hh; i < w + hh; i += 40) {
        x.fillStyle = bump ? '#9A9A9A' : (i / 40) % 2 ? NAVY : RED;
        x.beginPath();
        x.moveTo(i, y0);
        x.lineTo(i + 20, y0);
        x.lineTo(i + 20 + hh, y0 + hh);
        x.lineTo(i + hh, y0 + hh);
        x.fill();
      }
      x.restore();
    };
    band(10, 20);
    band(300, 16);
    if (bump) return;
    // adres satırları (el yazısı gibi)
    x.strokeStyle = 'rgba(40,50,90,0.55)';
    x.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const ax = rnd() * w;
      const ay = 60 + rnd() * 220;
      for (let l = 0; l < 3; l++) {
        x.beginPath();
        x.moveTo(ax, ay + l * 14);
        for (let k = 0; k < 10; k++) x.lineTo(ax + k * 9, ay + l * 14 + Math.sin(k * 1.7 + i) * 2.5);
        x.stroke();
      }
    }
    // pullar
    const motifs = ['star', 'mount', 'planet', 'wave'];
    for (let i = 0; i < 22; i++) {
      const sx = rnd() * (w - 60);
      const sy = 40 + rnd() * (h - 100);
      const sw = 36 + rnd() * 14;
      const sh = sw * 1.2;
      x.fillStyle = '#FBF7EE';
      x.fillRect(sx - 4, sy - 4, sw + 8, sh + 8);
      x.fillStyle = '#EFE6D2';
      for (let k = 0; k < sw + 8; k += 6) {
        x.beginPath();
        x.arc(sx - 4 + k, sy - 4, 2, 0, Math.PI * 2);
        x.arc(sx - 4 + k, sy + sh + 4, 2, 0, Math.PI * 2);
        x.fill();
      }
      const bg = ['#2F6B8A', '#B4643E', '#5A7A3A', '#7A3A5E', '#C9A24E'][Math.floor(rnd() * 5)];
      x.fillStyle = bg;
      x.fillRect(sx, sy, sw, sh);
      x.fillStyle = 'rgba(255,248,230,0.9)';
      const m = motifs[Math.floor(rnd() * motifs.length)];
      x.beginPath();
      if (m === 'star') {
        for (let k = 0; k < 10; k++) {
          const r = k % 2 ? 6 : 14;
          const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
          x.lineTo(sx + sw / 2 + Math.cos(a) * r, sy + sh / 2 + Math.sin(a) * r);
        }
      } else if (m === 'mount') {
        x.moveTo(sx + 4, sy + sh - 6);
        x.lineTo(sx + sw * 0.4, sy + sh * 0.35);
        x.lineTo(sx + sw * 0.6, sy + sh * 0.55);
        x.lineTo(sx + sw * 0.75, sy + sh * 0.4);
        x.lineTo(sx + sw - 4, sy + sh - 6);
      } else if (m === 'planet') {
        x.arc(sx + sw / 2, sy + sh / 2, 10, 0, Math.PI * 2);
      } else {
        x.rect(sx + 6, sy + sh / 2 - 3, sw - 12, 6);
      }
      x.fill();
      if (m === 'planet') {
        x.strokeStyle = 'rgba(255,248,230,0.9)';
        x.lineWidth = 2;
        x.beginPath();
        x.ellipse(sx + sw / 2, sy + sh / 2, 17, 5, -0.3, 0, Math.PI * 2);
        x.stroke();
      }
      // damga
      if (rnd() > 0.35) {
        x.strokeStyle = 'rgba(30,30,40,0.55)';
        x.lineWidth = 2;
        x.beginPath();
        x.arc(sx + sw, sy + sh * 0.3, 18, 0, Math.PI * 2);
        x.stroke();
        for (let k = 0; k < 4; k++) {
          x.beginPath();
          x.moveTo(sx + sw + 18, sy + sh * 0.3 - 9 + k * 6);
          for (let q = 0; q < 8; q++) x.lineTo(sx + sw + 18 + q * 7, sy + sh * 0.3 - 9 + k * 6 + Math.sin(q) * 3);
          x.stroke();
        }
      }
    }
  });
}

function facadeTexture() {
  return canvasTexture(512, 512, (x, w, h) => {
    const rnd = rng(72);
    x.fillStyle = '#8E2A24';
    x.fillRect(0, 0, w, h);
    // dikey ahşap lambri
    for (let i = 0; i < w; i += 28) {
      x.fillStyle = `rgba(0,0,0,${0.08 + rnd() * 0.08})`;
      x.fillRect(i, 0, 2, h);
      x.fillStyle = 'rgba(255,255,255,0.05)';
      x.fillRect(i + 2, 0, 2, h);
    }
    for (let i = 0; i < 400; i++) {
      x.fillStyle = `rgba(60,10,8,${rnd() * 0.15})`;
      x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 6);
    }
  });
}

function pigeonholes() {
  return canvasTexture(320, 256, (x, w, h) => {
    const rnd = rng(73);
    x.fillStyle = '#4A2E1A';
    x.fillRect(0, 0, w, h);
    const cols = 8;
    const rows = 5;
    const cw = (w - 20) / cols;
    const rh = (h - 90) / rows;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const px = 10 + c * cw;
        const py = 10 + r * rh;
        x.fillStyle = '#22140A';
        x.fillRect(px + 2, py + 2, cw - 4, rh - 4);
        const n = Math.floor(rnd() * 4);
        for (let k = 0; k < n; k++) {
          x.fillStyle = ['#EFE6D2', '#E4D6B8', '#F5EEDC', '#D9C9A6'][k];
          x.fillRect(px + 4 + k * 2, py + rh - 6 - (8 + rnd() * 10), cw - 10 - k * 2, 8 + rnd() * 10);
          if (rnd() > 0.7) {
            x.fillStyle = RED;
            x.fillRect(px + cw - 12, py + rh - 18, 5, 5);
          }
        }
        x.fillStyle = '#C9A55A';
        x.fillRect(px + cw / 2 - 5, py + rh - 3, 10, 3);
      }
    // alt kısım: ilan panosu
    x.fillStyle = '#B88A5A';
    x.fillRect(10, h - 72, w - 20, 62);
    const notes = ['#F5EEDC', '#F7D86A', '#BFD8E8', '#F2B6A8'];
    for (let i = 0; i < 7; i++) {
      x.save();
      x.translate(24 + i * 42, h - 60 + (i % 2) * 6);
      x.rotate((rnd() - 0.5) * 0.2);
      x.fillStyle = notes[i % 4];
      x.fillRect(0, 0, 32, 38);
      x.fillStyle = 'rgba(40,40,60,0.5)';
      for (let l = 0; l < 4; l++) x.fillRect(4, 8 + l * 7, 24 - (l % 2) * 8, 2);
      x.fillStyle = RED;
      x.beginPath();
      x.arc(16, 3, 2.5, 0, Math.PI * 2);
      x.fill();
      x.restore();
    }
  });
}

function tiles() {
  return canvasTexture(256, 160, (x, w, h) => {
    const s = 20;
    for (let j = 0; j < h; j += s)
      for (let i = 0; i < w; i += s) {
        x.fillStyle = ((i + j) / s) % 2 ? '#2E2A2A' : '#D9CFBD';
        x.fillRect(i, j, s, s);
      }
  });
}

function plain(c: string, stripe?: string) {
  return canvasTexture(128, 128, (x, w, h) => {
    x.fillStyle = c;
    x.fillRect(0, 0, w, h);
    if (stripe) {
      x.fillStyle = stripe;
      x.fillRect(0, h - 40, w, 40);
      x.fillStyle = 'rgba(0,0,0,0.25)';
      x.fillRect(0, h - 40, w, 2);
    }
  });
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
  const bake = new Baker();

  const mRed = clay(RED);
  const mRedDk = clay('#7A2420');
  const mNavy = clay(NAVY);
  const mBrass = clay('#C9A55A', { rough: 0.4 });
  const mWood = clay('#6B4628');
  const mWoodDk = clay('#3E2716');
  const mCream = clay('#EFE6D2');
  const mKraft = clay('#B88A5A');
  const mString = clay('#E4D6B8');
  const mIron = clay('#2A2C30');
  const mSteel = clay('#9AA0A8', { rough: 0.45 });
  const mCanvas = clay('#8A7A5A');
  const mGreen = clay('#3E5E4A');

  const envBump = envelopeTexture(true);
  envBump.colorSpace = THREE.NoColorSpace;
  const HW = 0.46;
  const F = -0.34;
  const TOP = 0.26;
  const ZB = 0.13;
  const S = shell(root, bake, {
    hw: HW,
    f: F,
    top: TOP,
    zb: ZB,
    hull: new THREE.MeshStandardMaterial({
      map: envelopeTexture(false),
      bumpMap: envBump,
      bumpScale: 0.8,
      roughness: 0.85,
      emissive: '#3A3020',
      emissiveIntensity: 0.18,
    }),
    facade: texMat(facadeTexture(), 0.6),
    facadeUV: 1.4,
    rim: mBrass,
    collar: mRedDk,
    floor: texMat(tiles(), 0.6),
    back: texMat(pigeonholes(), 0.85),
    left: texMat(plain('#D9CFBD', '#3E5E4A'), 0.9),
    ceil: mWoodDk,
  });
  const { PZ, zc: ZC } = S;

  /* ---------- cephe: altın yazılı alınlık, saat, kapı pervazı ---------- */
  const header = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.07),
    texMat(
      canvasTexture(512, 72, (x, w, h) => {
        x.fillStyle = '#1F1A18';
        x.fillRect(0, 0, w, h);
        x.strokeStyle = '#C9A55A';
        x.lineWidth = 3;
        x.strokeRect(5, 5, w - 10, h - 10);
        x.fillStyle = '#E2C27A';
        x.font = '600 34px Georgia, serif';
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.fillText('POSTA  ·  POST', w / 2, h / 2 + 2);
      }),
      0.5,
    ),
  );
  header.position.set(0, TOP + 0.075, PZ + 0.036);
  root.add(header);
  bake.put(mBrass, rbox(0.52, 0.085, 0.012, 0.004), 0, TOP + 0.075, PZ + 0.028);
  // pervaz
  for (const [w, h, x0, y0] of [
    [HW * 2 + 0.06, 0.025, 0, TOP + 0.012],
    [0.025, TOP - F, -HW - 0.012, (TOP + F) / 2],
    [0.025, TOP - F, HW + 0.012, (TOP + F) / 2],
  ])
    bake.put(mRedDk, rbox(w, h, 0.03, 0.006), x0, y0, PZ + 0.024);
  // basamak
  bake.put(clay('#9A9088'), rbox(HW * 2 + 0.1, 0.03, 0.08, 0.008), 0, F - 0.03, PZ + 0.03);
  // saat
  const CLK = new THREE.Vector3(0, TOP + 0.21, PZ + 0.03);
  bake.put(mBrass, new THREE.CylinderGeometry(0.075, 0.075, 0.02, 32), CLK.x, CLK.y, CLK.z, Math.PI / 2);
  const face = new THREE.Mesh(
    new THREE.CircleGeometry(0.064, 32),
    texMat(
      canvasTexture(128, 128, (x, w, h) => {
        x.fillStyle = '#F5EEDC';
        x.fillRect(0, 0, w, h);
        x.fillStyle = '#2A2420';
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          x.save();
          x.translate(64 + Math.sin(a) * 52, 64 - Math.cos(a) * 52);
          x.rotate(a);
          x.fillRect(-1.5, -5, 3, i % 3 ? 7 : 11);
          x.restore();
        }
      }),
      0.6,
    ),
  );
  face.position.set(CLK.x, CLK.y, CLK.z + 0.0105);
  root.add(face);
  const hands = [0.045, 0.03].map((len, i) => {
    const piv = new THREE.Group();
    piv.position.set(CLK.x, CLK.y, CLK.z + 0.013 + i * 0.002);
    const hm = new THREE.Mesh(rbox(0.005 - i * 0.001, len, 0.002, 0.001), mIron);
    hm.position.y = len / 2 - 0.006;
    piv.add(hm);
    root.add(piv);
    return piv;
  });
  // cephe lambaları
  const facadeLamps = [-1, 1].map((sx) => {
    const lx = sx * (HW + 0.11);
    bake.put(mIron, rbox(0.012, 0.012, 0.06, 0.003), lx, TOP - 0.02, PZ + 0.05);
    bake.put(mNavy, new THREE.ConeGeometry(0.04, 0.035, 18, 1, true), lx, TOP - 0.03, PZ + 0.08);
    const h = halo('#FFE2A0', 0.3, 0.3);
    h.position.set(lx, TOP - 0.06, PZ + 0.1);
    root.add(h);
    return h;
  });

  /* ---------- içeride: gişe, terazi, paketler, telsiz, çanta ---------- */
  const CY = F + 0.15;
  const CZ = ZC + 0.08;
  bake.put(mWood, rbox(HW * 2 - 0.02, 0.15, 0.08, 0.008), 0, F + 0.075, CZ);
  bake.put(mWoodDk, rbox(HW * 2, 0.016, 0.1, 0.004), 0, CY + 0.008, CZ);
  for (let i = 0; i < 4; i++)
    bake.put(mWoodDk, rbox(0.17, 0.09, 0.006, 0.008), -0.31 + i * 0.205, F + 0.07, CZ + 0.041);
  // gişe camı ve parmaklık (orta)
  bake.put(mBrass, rbox(0.2, 0.012, 0.012, 0.003), -0.1, CY + 0.17, CZ - 0.01);
  for (let i = 0; i < 9; i++)
    bake.put(mBrass, new THREE.CylinderGeometry(0.0025, 0.0025, 0.15, 5), -0.19 + i * 0.0225, CY + 0.09, CZ - 0.01);
  bake.put(mBrass, rbox(0.2, 0.012, 0.012, 0.003), -0.1, CY + 0.015, CZ - 0.01);
  // terazi + koli
  bake.put(mSteel, rbox(0.06, 0.012, 0.05, 0.004), 0.12, CY + 0.022, CZ);
  bake.put(mSteel, new THREE.CylinderGeometry(0.03, 0.03, 0.004, 20), 0.12, CY + 0.05, CZ);
  bake.put(mSteel, new THREE.CylinderGeometry(0.004, 0.004, 0.025, 6), 0.12, CY + 0.037, CZ);
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.014, 16), mCream);
  dial.position.set(0.12, CY + 0.022, CZ + 0.026);
  root.add(dial);
  bake.put(mKraft, rbox(0.05, 0.04, 0.04, 0.004), 0.12, CY + 0.072, CZ);
  bake.put(mString, rbox(0.052, 0.042, 0.004, 0.001), 0.12, CY + 0.072, CZ);
  bake.put(mString, rbox(0.004, 0.042, 0.042, 0.001), 0.12, CY + 0.072, CZ);
  // zarf yığını, mühür, damga ıstampası
  for (let i = 0; i < 4; i++)
    bake.put(
      i % 2 ? mCream : clay('#E4D6B8'),
      rbox(0.06, 0.004, 0.04, 0.001),
      0.27,
      CY + 0.018 + i * 0.004,
      CZ + 0.01,
      0,
      i * 0.25,
    );
  bake.put(mWoodDk, new THREE.CylinderGeometry(0.008, 0.01, 0.03, 10), 0.34, CY + 0.03, CZ - 0.01);
  bake.put(mIron, new THREE.CylinderGeometry(0.013, 0.013, 0.008, 12), 0.34, CY + 0.012, CZ - 0.01);
  // arka: sicimli koli yığını
  [
    [-0.36, 0.08, 0.08, 0.06],
    [-0.36, 0.06, 0.06, 0.05],
    [-0.3, 0.07, 0.07, 0.06],
  ].reduce((y, [px, w, hh, d], i) => {
    const yy = i === 2 ? F + hh / 2 : y + hh / 2;
    bake.put(mKraft, rbox(w, hh, d, 0.005), px, yy, ZB + 0.06 + i * 0.01, 0, i * 0.2);
    bake.put(mString, rbox(w + 0.002, 0.004, d + 0.002, 0.001), px, yy, ZB + 0.06 + i * 0.01, 0, i * 0.2);
    return i === 2 ? y : yy + hh / 2;
  }, F);
  // telsiz (arka sağ, rafta)
  bake.put(mWood, rbox(0.14, 0.012, 0.07, 0.003), 0.3, F + 0.27, ZB + 0.04);
  bake.put(mWoodDk, rbox(0.12, 0.07, 0.06, 0.01), 0.3, F + 0.31, ZB + 0.04);
  const radioDial = liveDial();
  radioDial.mesh.position.set(0.28, F + 0.315, ZB + 0.071);
  root.add(radioDial.mesh);
  bake.put(mBrass, new THREE.CylinderGeometry(0.008, 0.008, 0.01, 12), 0.34, F + 0.3, ZB + 0.074, Math.PI / 2);
  bake.put(mBrass, new THREE.CylinderGeometry(0.008, 0.008, 0.01, 12), 0.34, F + 0.325, ZB + 0.074, Math.PI / 2);
  // yerde posta çantası
  bake.put(mCanvas, new THREE.SphereGeometry(0.06, 14, 10), 0.36, F + 0.05, ZC + 0.18, 0, 0, 0, [1, 0.85, 0.7]);
  bake.put(mWoodDk, rbox(0.11, 0.012, 0.004, 0.002), 0.36, F + 0.07, ZC + 0.22);
  // sarkıt lamba
  bake.put(mIron, new THREE.CylinderGeometry(0.002, 0.002, 0.08, 4), 0.0, TOP - 0.04, ZC);
  bake.put(mGreen, new THREE.ConeGeometry(0.055, 0.04, 20, 1, true), 0.0, TOP - 0.09, ZC);
  const lampH = halo('#FFE2A0', 0.32, 0.35);
  lampH.position.set(0, TOP - 0.11, ZC + 0.02);
  root.add(lampH);
  const lampC = lightCone('#FFE2A0', 0.04, 0.22, TOP - 0.11 - CY);
  lampC.cone.position.set(0, (TOP - 0.11 + CY) / 2, ZC);
  root.add(lampC.cone);

  /* ---------- posta kutusu (sağ yanda, direğinde) ---------- */
  const MBF = frame(V(1, -0.15, 0.25), 0.94);
  bake.frame.copy(MBF);
  bake.put(mIron, new THREE.CylinderGeometry(0.018, 0.022, 0.24, 10), 0, 0, 0.14, Math.PI / 2);
  bake.put(mIron, rbox(0.08, 0.08, 0.02, 0.006), 0, 0, 0.01);
  bake.frame.identity();
  const mailbox = new THREE.Group();
  place(mailbox, MBF.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.32)));
  mailbox.scale.setScalar(1.5);
  root.add(mailbox);
  // kutu: kanonik eksenler: uzun eksen +Z (kapak öne bakar), çatı +Y; sonra kola göre döndürülür
  const boxBody = new THREE.Group();
  boxBody.rotation.y = -Math.PI / 2;
  mailbox.add(boxBody);
  const lower = new THREE.Mesh(rbox(0.12, 0.06, 0.22, 0.008), mNavy);
  boxBody.add(lower);
  const roof = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.22, 24, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2),
    mNavy,
  );
  roof.position.y = 0.03;
  boxBody.add(roof);
  const doorShape = new THREE.Shape();
  doorShape.moveTo(-0.06, 0);
  doorShape.lineTo(0.06, 0);
  doorShape.lineTo(0.06, 0.06);
  doorShape.absarc(0, 0.06, 0.06, 0, Math.PI, false);
  doorShape.lineTo(-0.06, 0);
  const door = new THREE.Group();
  door.position.set(0, -0.03, 0.111);
  boxBody.add(door);
  const doorM = new THREE.Mesh(new THREE.ShapeGeometry(doorShape, 16), clay('#2E4580', { side: THREE.DoubleSide }));
  door.add(doorM);
  const handle = new THREE.Mesh(rbox(0.03, 0.008, 0.01, 0.003), mBrass);
  handle.position.set(0, 0.1, 0.005);
  door.add(handle);
  const flagPiv = new THREE.Group();
  flagPiv.position.set(0.064, 0.0, -0.04);
  boxBody.add(flagPiv);
  const flagStem = new THREE.Mesh(rbox(0.006, 0.006, 0.1, 0.002), mRed);
  flagStem.position.z = -0.05;
  const flagPlate = new THREE.Mesh(rbox(0.006, 0.035, 0.04, 0.002), mRed);
  flagPlate.position.set(0, 0.012, -0.09);
  flagPiv.add(flagStem, flagPlate);
  const mbLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(0.1, 0.035),
    texMat(
      canvasTexture(128, 44, (x, w, h) => {
        x.fillStyle = NAVY;
        x.fillRect(0, 0, w, h);
        x.fillStyle = '#E2C27A';
        x.font = '600 22px Georgia, serif';
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.fillText('MAIL', w / 2, h / 2 + 1);
      }),
      0.5,
    ),
  );
  mbLabel.rotation.y = Math.PI / 2;
  mbLabel.position.set(0.0605, 0.0, 0.02);
  boxBody.add(mbLabel);

  /* ---------- tepe: anten ve sinyal halkaları ---------- */
  const ANTF = frame(V(-0.2, 1, -0.1), 0.94);
  bake.frame.copy(ANTF);
  bake.put(mIron, new THREE.CylinderGeometry(0.07, 0.09, 0.04, 20), 0, 0, 0.02, Math.PI / 2);
  // kafes direk
  const H = 0.42;
  for (const a of [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3]) {
    const p0 = new THREE.Vector3(Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.04);
    const p1 = new THREE.Vector3(Math.cos(a) * 0.01, Math.sin(a) * 0.01, H);
    bake.put(mSteel, tube([p0, p1], 0.0035, 2, 4));
  }
  for (let k = 0; k < 6; k++) {
    const z = 0.06 + k * 0.06;
    const r = 0.05 - (z / H) * 0.04;
    bake.put(mSteel, new THREE.TorusGeometry(r, 0.0025, 4, 3), 0, 0, z);
  }
  bake.put(mSteel, rbox(0.12, 0.004, 0.004, 0.001), 0, 0, H - 0.08);
  bake.put(mSteel, rbox(0.08, 0.004, 0.004, 0.001), 0, 0, H - 0.04);
  bake.frame.identity();
  const tip = new THREE.Vector3().setFromMatrixPosition(
    ANTF.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, H + 0.01)),
  );
  const beaconMat = new THREE.MeshBasicMaterial({ color: SIGNAL });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), beaconMat);
  beacon.position.copy(tip);
  root.add(beacon);
  const beaconH = halo(SIGNAL, 0.16, 0.5);
  beaconH.position.copy(tip);
  root.add(beaconH);
  const waves = [0, 1, 2].map(() => {
    const m = glow('#FFB0A0', 0.5);
    m.side = THREE.DoubleSide;
    const r = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 4, 48), m);
    place(r, ANTF.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, H + 0.01)));
    root.add(r);
    return { r, m };
  });

  /* ---------- pnömatik boru ---------- */
  {
    const pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 12; k++) {
      const u = k / 12;
      const a = -0.6 - u * 2.4;
      const yy = -0.2 + Math.sin(u * Math.PI) * -0.35;
      pts.push(new THREE.Vector3(Math.cos(a), yy, Math.sin(a)).normalize().multiplyScalar(1.0));
    }
    bake.put(mBrass, tube(pts, 0.018, 60, 8));
    for (let k = 1; k < 12; k += 2) {
      const m = frame(pts[k].clone().normalize(), 0.96);
      bake.frame.copy(m);
      bake.put(mIron, rbox(0.03, 0.03, 0.05, 0.004), 0, 0, 0.02);
      bake.frame.identity();
    }
  }

  /* ---------- yörünge: kâğıt uçaklar + fışkıran zarflar ---------- */
  const orbit = new THREE.Group();
  orbit.rotation.set(0.25, 0, 0.15);
  root.add(orbit);
  const paper = new THREE.MeshStandardMaterial({ color: '#F4EFE4', roughness: 0.9, side: THREE.DoubleSide });
  const pg = planeGeo();
  const planes = [0, 1, 2].map((k) => {
    const m = new THREE.Mesh(pg, paper);
    m.scale.setScalar(1.15);
    root.add(m);
    return { m, k };
  });
  const LETTERS = 10;
  const envMat = new THREE.MeshStandardMaterial({
    map: canvasTexture(64, 44, (x, w, h) => {
      x.fillStyle = '#F5EEDC';
      x.fillRect(0, 0, w, h);
      x.strokeStyle = 'rgba(120,100,70,0.6)';
      x.lineWidth = 2;
      x.beginPath();
      x.moveTo(0, 0);
      x.lineTo(w / 2, h * 0.55);
      x.lineTo(w, 0);
      x.stroke();
      x.fillStyle = RED;
      x.fillRect(w - 14, 5, 9, 11);
    }),
    roughness: 0.9,
    side: THREE.DoubleSide,
  });
  const letters = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.07, 0.048), envMat, LETTERS);
  root.add(letters);

  bake.build(root);

  /* ================= durum ================= */
  const DUR = 4;
  const shot = new OneShot(DUR);
  let orbA = 0.3;
  let waveT = 0;
  let deliverT = -1;
  let nextDeliver = 4;
  let doorOpen = 0;
  let flag = 0;
  const dd = new THREE.Object3D();
  const slotWorld = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  const mbPos = new THREE.Vector3().setFromMatrixPosition(
    MBF.clone().multiply(new THREE.Matrix4().makeTranslation(-0.18, 0.045, 0.32)),
  );
  const now = new Date();
  let clockSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

  const show = contactShow(root, mbPos);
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
      const boost = poking ? smooth(0, 0.4, tau) * (1 - smooth(2.8, 3.6, tau)) : 0;

      // saat
      clockSec += dt * (1 + boost * 2400);
      hands[0].rotation.z = (-((clockSec / 3600) % 12) / 12) * Math.PI * 2;
      hands[1].rotation.z = (-((clockSec / 60) % 60) / 60) * Math.PI * 2;

      // anten ve sinyal
      const blink = Math.sin(t * 3.2) > 0.4 ? 1 : 0.25;
      beaconMat.color.set(SIGNAL).multiplyScalar(0.4 + blink * 0.6);
      (beaconH.material as THREE.SpriteMaterial).opacity = blink * (0.2 + night * 0.6);
      waveT += dt * (0.45 + hv * 0.5 + boost * 1.5) * rm;
      waves.forEach(({ r, m }, k) => {
        const u = (waveT + k / 3) % 1;
        r.scale.setScalar(0.03 + u * 0.32);
        m.opacity = (1 - u) * (0.18 + night * 0.4 + boost * 0.3);
      });

      // ışıklar
      (lampH.material as THREE.SpriteMaterial).opacity = 0.15 + hv * 0.15 + night * 0.4;
      lampC.m.opacity = 0.05 + hv * 0.04 + night * 0.1;
      facadeLamps.forEach((h) => ((h.material as THREE.SpriteMaterial).opacity = 0.04 + night * 0.45));
      radioDial.update(t, night, hv + boost);

      // teslimat: arada bir uçak kutuya dalar
      if (!poking && deliverT < 0) {
        nextDeliver -= dt;
        if (nextDeliver < 0 && !reduce) {
          deliverT = 0;
          nextDeliver = 7 + Math.random() * 5;
        }
      }
      if (deliverT >= 0) {
        deliverT += dt;
        if (deliverT > 2.4) deliverT = -1;
      }
      orbA += dt * (0.35 + hv * 0.25 + boost * 1.4) * rm;
      planes.forEach(({ m, k }) => {
        const a = orbA + (k * Math.PI * 2) / 3;
        const r = 1.36 + (k % 2) * 0.06;
        tmp.set(Math.cos(a) * r, Math.sin(a * 2 + k) * 0.07, -Math.sin(a) * r).applyEuler(orbit.rotation);
        if (k === 0 && deliverT >= 0) {
          const u = smooth(0, 1.0, deliverT);
          const back = smooth(1.4, 2.4, deliverT);
          slotWorld.copy(mbPos);
          tmp.lerp(slotWorld, u * (1 - back));
          m.scale.setScalar(1.15 * (1 - u * 0.7 * (1 - back)));
        } else m.scale.setScalar(1.15);
        m.position.copy(tmp);
        m.lookAt(tmp.x - Math.sin(a), tmp.y, tmp.z - Math.cos(a));
      });

      // kutu kapağı ve bayrak
      const delivering = deliverT >= 0 && deliverT < 1.5;
      const doorT = poking && tau < 3.0 ? 1 : delivering && deliverT > 0.5 && deliverT < 1.2 ? 0.6 : 0;
      doorOpen += (doorT - doorOpen) * Math.min(1, dt * 8);
      door.rotation.x = doorOpen * 1.6;
      const flagT = poking || (deliverT > 1.0 && deliverT < 2.4) ? 1 : 0;
      flag += (flagT - flag) * Math.min(1, dt * 5);
      flagPiv.rotation.x = flag * 1.5;
      const gulp = delivering ? Math.sin(smooth(0.9, 1.3, deliverT) * Math.PI) * 0.06 : 0;
      boxBody.scale.set(1 + gulp, 1 - gulp * 0.5, 1 + gulp);

      // fışkıran zarflar
      for (let i = 0; i < LETTERS; i++) {
        let vis = 0;
        if (poking) {
          const u = smooth(0.25 + i * 0.04, 1.2 + i * 0.04, tau);
          const ret = smooth(2.2, 3.2, tau);
          vis = u * (1 - ret);
          const a = (i / LETTERS) * Math.PI * 2 + tau * 1.2;
          const r = 0.25 + vis * 0.5;
          dd.position
            .copy(mbPos)
            .add(
              new THREE.Vector3(
                Math.cos(a) * r * 0.6,
                Math.sin(a) * r * 0.5 + vis * 0.15,
                Math.sin(a * 0.7) * r * 0.4,
              ).multiplyScalar(vis),
            );
          dd.rotation.set(t * 2 + i, t * 1.4 + i, 0);
        }
        dd.scale.setScalar(Math.max(0.001, vis));
        dd.updateMatrix();
        letters.setMatrixAt(i, dd.matrix);
      }
      letters.instanceMatrix.needsUpdate = true;

      show(tau, s);
      bodyMotion(root, t, tau, rm, reduce, -0.32);
    },
  };
}

/** Telsiz kadranı: yeşil ışıklı, dalgalanan ibre. */
function liveDial() {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 48;
  const x = c.getContext('2d')!;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.035), mat);
  let last = -1;
  return {
    mesh,
    update(t: number, night: number, act: number) {
      const step = Math.floor(t * 8);
      if (step === last) return;
      last = step;
      const g = x.createLinearGradient(0, 0, 0, 48);
      g.addColorStop(0, '#2A3A20');
      g.addColorStop(1, '#4A6A30');
      x.fillStyle = g;
      x.fillRect(0, 0, 96, 48);
      x.fillStyle = 'rgba(220,255,180,0.8)';
      for (let i = 0; i < 12; i++) x.fillRect(6 + i * 7.5, 32, 1.5, i % 3 ? 5 : 9);
      const nx = 48 + Math.sin(t * (0.6 + act)) * 34;
      x.fillStyle = '#FF6B4A';
      x.fillRect(nx, 6, 2, 36);
      mat.color.setScalar(0.7 + night * 0.3);
      tex.needsUpdate = true;
    },
  };
}
