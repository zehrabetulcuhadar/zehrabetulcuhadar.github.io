import * as THREE from 'three';
import { canvasTexture, clay, OneShot, rbox, smooth, textTexture, type Character } from './kit';
import { englishShow } from './shows';
import { Baker, bodyMotion, frame, halo, lightCone, liveCanvas, place, puffs, rng, shell, texMat, V } from './forge';

/**
 * English: bir İngiliz kitapçı / çay evi gezegeni.
 * Gövde: eski bir sözlük sayfası; sütun sütun maddeler, kalın başlık kelimeler, okunuşlar, kırmızı
 * kalemle daire içine alınmış kelimeler.
 * Ön yüz: koyu yeşil, Viktorya dönemi bir dükkan cephesi; altın harfli tabela, çizgili tente,
 * beyaz kayıtlı vitrin camı, asılı bir kitap tabelası.
 * İçeride: kitap rafları, demlikli çay masası (buhar tüter), berjer koltuk, sarkıt lambalar ve
 * vitrine dönük "Word of the day" kara tahtası.
 * Dışarıda: tepede gerçek saati gösteren gotik bir saat kulesi, sağ yanda kırmızı telefon kulübesi
 * ve sokak lambası, yörüngede iki katlı kırmızı bir otobüs.
 * Tıklayınca: saat çalar (çan sallanır, kadranlar parlar, ses halkaları yayılır), tahtadaki kelime
 * değişir, vitrinden konuşma balonları yükselir, otobüs korna çalıp zıplar.
 */

const GREEN = '#1E4536';
const GOLD = '#D9B45A';
const RED = '#C8312B';
const CREAM = '#F1E8D4';
const WARM = '#FFD39A';

const WORDS: [string, string, string, string][] = [
  ['serendipity', '/ˌser.ənˈdɪp.ə.ti/', 'finding good things by chance', 'tesadüfen güzel bir şey bulmak'],
  ['resilient', '/rɪˈzɪl.i.ənt/', 'able to recover quickly', 'dirençli, çabuk toparlanan'],
  ['curious', '/ˈkjʊə.ri.əs/', 'eager to know or learn', 'meraklı'],
  ['wanderlust', '/ˈwɒn.də.lʌst/', 'a strong desire to travel', 'gezme tutkusu'],
  ['eloquent', '/ˈel.ə.kwənt/', 'fluent and persuasive', 'güzel konuşan, etkili'],
  ['ephemeral', '/ɪˈfem.ər.əl/', 'lasting a very short time', 'geçici, kısa ömürlü'],
];

function dictTexture() {
  return canvasTexture(1024, 512, (x, w, h) => {
    const rnd = rng(1888);
    x.fillStyle = '#EDE3CC';
    x.fillRect(0, 0, w, h);
    // kağıt lekeleri
    for (let i = 0; i < 60; i++) {
      x.fillStyle = `rgba(160,120,60,${rnd() * 0.06})`;
      x.beginPath();
      x.arc(rnd() * w, rnd() * h, 10 + rnd() * 60, 0, Math.PI * 2);
      x.fill();
    }
    const heads = [
      'abide',
      'brevity',
      'candid',
      'diligent',
      'earnest',
      'fathom',
      'gleam',
      'humble',
      'imply',
      'jovial',
      'keen',
      'lucid',
      'mellow',
      'nuance',
      'opine',
      'ponder',
      'quaint',
      'ravel',
      'savvy',
      'tenacity',
      'unveil',
      'vivid',
      'whim',
      'yearn',
      'zeal',
    ];
    const colW = w / 6;
    let hi = 0;
    for (let c = 0; c < 6; c++) {
      const cx = c * colW + 10;
      x.strokeStyle = 'rgba(90,70,40,0.25)';
      x.beginPath();
      x.moveTo(c * colW, 20);
      x.lineTo(c * colW, h - 20);
      x.stroke();
      let y = 30;
      while (y < h - 20) {
        if (rnd() > 0.55) {
          const word = heads[hi++ % heads.length];
          x.fillStyle = '#2E2418';
          x.font = 'bold 15px Georgia, serif';
          x.fillText(word, cx, y);
          const ww = x.measureText(word).width;
          x.font = 'italic 11px Georgia, serif';
          x.fillStyle = '#6B5638';
          x.fillText(rnd() > 0.5 ? '(n.)' : '(adj.)', cx + ww + 4, y);
          if (rnd() > 0.85) {
            x.strokeStyle = 'rgba(200,49,43,0.7)';
            x.lineWidth = 2;
            x.beginPath();
            x.ellipse(cx + ww / 2, y - 5, ww / 2 + 8, 12, -0.05, 0, Math.PI * 2);
            x.stroke();
          }
          y += 16;
        }
        // tanım satırları
        x.fillStyle = 'rgba(60,46,28,0.55)';
        const n = 1 + Math.floor(rnd() * 3);
        for (let i = 0; i < n; i++) {
          x.fillRect(cx, y - 6, colW * (0.55 + rnd() * 0.35), 3);
          y += 9;
        }
        y += 6;
      }
    }
    // sayfa numarası ve üst başlık
    x.fillStyle = '#5A4630';
    x.font = 'bold 14px Georgia, serif';
    x.fillText('ENGLISH · TÜRKÇE   —   p. 412', w / 2 - 110, 16);
  });
}

function drawBoard(
  x: CanvasRenderingContext2D,
  w: number,
  h: number,
  wd: [string, string, string, string],
  wipe: number,
) {
  x.fillStyle = '#26302B';
  x.fillRect(0, 0, w, h);
  const rnd = rng(3);
  for (let i = 0; i < 300; i++) {
    x.fillStyle = `rgba(255,255,255,${rnd() * 0.04})`;
    x.fillRect(rnd() * w, rnd() * h, 3, 1);
  }
  x.fillStyle = 'rgba(240,235,220,0.75)';
  x.font = 'italic 18px Georgia, serif';
  x.textAlign = 'center';
  x.fillText('Word of the day', w / 2, 30);
  x.fillStyle = '#F5F0E0';
  x.font = 'bold 34px Georgia, serif';
  x.fillText(wd[0], w / 2, 78);
  x.fillStyle = '#E8D9A8';
  x.font = '17px Georgia, serif';
  x.fillText(wd[1], w / 2, 102);
  x.fillStyle = 'rgba(240,235,220,0.85)';
  x.font = 'italic 16px Georgia, serif';
  x.fillText(wd[2], w / 2, 134);
  x.fillStyle = '#F2B8A8';
  x.font = '16px Georgia, serif';
  x.fillText(wd[3], w / 2, 160);
  x.textAlign = 'left';
  if (wipe > 0) {
    x.fillStyle = `rgba(38,48,43,${wipe})`;
    x.fillRect(0, 0, w, h);
  }
}

export default function create(): Character {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);
  const bake = new Baker();

  const mGreen = clay(GREEN, { rough: 0.45 });
  const mGold = clay(GOLD, { rough: 0.35, emissive: 0.15 });
  const mWhite = clay('#F2EEE4', { rough: 0.5 });
  const mWood = clay('#6B4428', { rough: 0.6 });
  const mWoodLt = clay('#9A6A42', { rough: 0.6 });
  const mDark = clay('#1E1A16');
  const mRed = clay(RED, { rough: 0.4 });
  const mStone = clay('#C9B99A', { rough: 0.8 });
  const mStoneDk = clay('#8F8068', { rough: 0.8 });

  const R = 0.95;
  const HW = 0.44;
  const F = -0.32;
  const TOP = 0.24;
  const ZB = 0.06;
  const hullMat = new THREE.MeshStandardMaterial({ map: dictTexture(), roughness: 0.85 });
  const S = shell(root, bake, {
    hw: HW,
    f: F,
    top: TOP,
    zb: ZB,
    hull: hullMat,
    facade: texMat(
      canvasTexture(256, 256, (x, w, h) => {
        x.fillStyle = GREEN;
        x.fillRect(0, 0, w, h);
        x.strokeStyle = 'rgba(0,0,0,0.25)';
        x.lineWidth = 2;
        for (let i = 0; i < w; i += 32) {
          x.beginPath();
          x.moveTo(i, 0);
          x.lineTo(i, h);
          x.stroke();
        }
        x.strokeStyle = 'rgba(255,255,255,0.05)';
        for (let i = 2; i < w; i += 32) {
          x.beginPath();
          x.moveTo(i, 0);
          x.lineTo(i, h);
          x.stroke();
        }
      }),
      0.45,
    ),
    facadeUV: 1.4,
    rim: mGold,
    collar: mDark,
    floor: texMat(
      canvasTexture(128, 128, (x, w, h) => {
        x.fillStyle = '#7A4E2E';
        x.fillRect(0, 0, w, h);
        x.strokeStyle = '#5E3A20';
        x.lineWidth = 2;
        for (let i = 0; i <= w; i += 16) {
          x.beginPath();
          x.moveTo(i, 0);
          x.lineTo(i, h);
          x.stroke();
        }
      }),
      0.7,
    ),
    back: texMat(
      canvasTexture(128, 128, (x, w, h) => {
        x.fillStyle = '#8A3A34';
        x.fillRect(0, 0, w, h);
        x.fillStyle = 'rgba(217,180,90,0.25)';
        for (let i = 8; i < w; i += 32)
          for (let j = 8; j < h; j += 32) {
            x.beginPath();
            x.arc(i, j, 3, 0, Math.PI * 2);
            x.fill();
          }
      }),
      0.8,
    ),
    left: clay('#7E3530', { rough: 0.8 }),
    ceil: clay('#EDE3CC', { rough: 0.8 }),
    corner: 0.02,
  });
  const { PZ, zc: ZC } = S;

  /* ---------- dükkan cephesi ---------- */
  // tabela
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.72, 0.1),
    texMat(
      canvasTexture(720, 100, (x, w, h) => {
        x.fillStyle = '#163428';
        x.fillRect(0, 0, w, h);
        x.strokeStyle = GOLD;
        x.lineWidth = 4;
        x.strokeRect(6, 6, w - 12, h - 12);
        x.fillStyle = GOLD;
        x.font = 'bold 46px Georgia, serif';
        x.textAlign = 'center';
        x.fillText('The Word Shop', w / 2, 62);
        x.font = 'italic 16px Georgia, serif';
        x.fillText('est. 2026', w / 2, 86);
      }),
      0.4,
    ),
  );
  sign.position.set(0, TOP + 0.2, PZ + 0.045);
  root.add(sign);
  bake.put(mDark, rbox(0.75, 0.125, 0.03, 0.008), 0, TOP + 0.2, PZ + 0.028);
  // tente (çizgili, eğik)
  const awTex = canvasTexture(256, 32, (x, w, h) => {
    for (let i = 0; i < w; i += 32) {
      x.fillStyle = (i / 32) % 2 ? CREAM : '#2E6A52';
      x.fillRect(i, 0, 32, h);
    }
  });
  const awning = new THREE.Mesh(
    new THREE.PlaneGeometry(HW * 2 + 0.1, 0.12),
    texMat(awTex, 0.8, { side: THREE.DoubleSide }),
  );
  awning.position.set(0, TOP + 0.075, PZ + 0.08);
  awning.rotation.x = -0.9;
  root.add(awning);
  const valance = new THREE.Mesh(
    new THREE.PlaneGeometry(HW * 2 + 0.1, 0.03),
    texMat(
      canvasTexture(256, 16, (x, w, h) => {
        for (let i = 0; i < w; i += 32) {
          x.fillStyle = (i / 32) % 2 ? CREAM : '#2E6A52';
          x.beginPath();
          x.moveTo(i, 0);
          x.lineTo(i + 32, 0);
          x.lineTo(i + 32, h * 0.5);
          x.arc(i + 16, h * 0.5, 16, 0, Math.PI);
          x.fill();
        }
      }),
      0.8,
      { transparent: true, alphaTest: 0.5, side: THREE.DoubleSide },
    ),
  );
  valance.position.set(0, TOP + 0.025, PZ + 0.13);
  root.add(valance);
  // vitrin kayıtları (beyaz) + pervazlar
  bake.put(mWhite, rbox(HW * 2 + 0.04, 0.025, 0.03, 0.006), 0, TOP + 0.005, PZ + 0.025);
  bake.put(mWhite, rbox(HW * 2 + 0.06, 0.035, 0.06, 0.008), 0, F - 0.01, PZ + 0.03);
  for (const sx of [-1, 1])
    bake.put(mGreen, rbox(0.05, TOP - F + 0.08, 0.05, 0.01), sx * (HW + 0.02), (TOP + F) / 2, PZ + 0.03);
  for (const sx of [-1, 1])
    bake.put(mGold, new THREE.SphereGeometry(0.016, 10, 8), sx * (HW + 0.02), TOP + 0.05, PZ + 0.05);
  for (let i = 1; i < 4; i++)
    bake.put(mWhite, new THREE.BoxGeometry(0.01, TOP - F, 0.012), -HW + (i * HW * 2) / 4, (TOP + F) / 2, PZ + 0.004);
  bake.put(mWhite, new THREE.BoxGeometry(HW * 2, 0.01, 0.012), 0, TOP - 0.1, PZ + 0.004);
  for (let i = 0; i < 8; i++)
    bake.put(mWhite, new THREE.BoxGeometry(0.006, 0.1, 0.01), -HW + (i + 0.5) * (HW / 4), TOP - 0.05, PZ + 0.004);
  // asılı kitap tabelası (sağ üst)
  bake.put(mDark, new THREE.BoxGeometry(0.14, 0.008, 0.008), HW + 0.12, TOP + 0.12, PZ + 0.04);
  const bookSign = new THREE.Group();
  bookSign.position.set(HW + 0.16, TOP + 0.115, PZ + 0.04);
  root.add(bookSign);
  const bs = new THREE.Mesh(rbox(0.1, 0.075, 0.012, 0.005), [
    mGold,
    mGold,
    mGold,
    mGold,
    texMat(textTexture('A–Z', { bg: '#163428', color: GOLD, font: 'bold 60px Georgia, serif' }), 0.4),
    mGold,
  ] as unknown as THREE.Material);
  bs.position.y = -0.05;
  bookSign.add(bs);
  // kapı önü saksıları
  for (const sx of [-1, 1]) {
    bake.put(mStoneDk, new THREE.CylinderGeometry(0.04, 0.032, 0.05, 14), sx * (HW + 0.06), F - 0.04, PZ + 0.05);
    bake.put(
      clay('#3F6B3A'),
      new THREE.SphereGeometry(0.045, 10, 8),
      sx * (HW + 0.06),
      F + 0.02,
      PZ + 0.05,
      0,
      0,
      0,
      [1, 1.2, 1],
    );
  }

  /* ---------- oda: raflar ---------- */
  const bookCols = ['#7A2E2A', '#2E4A6B', '#3E5E3A', '#B48A3C', '#5A3A5E', '#2A2A2A', '#8C5A2E', '#C8B89A'];
  const shelf = (x0: number, x1: number, z: number, rows: number, y0: number, seed: number, ry = 0) => {
    const rnd = rng(seed);
    const w = x1 - x0;
    const cx = (x0 + x1) / 2;
    const hgt = rows * 0.085;
    bake.put(mWood, new THREE.BoxGeometry(w, hgt, 0.05), cx, y0 + hgt / 2, z - 0.005, 0, ry);
    for (let r = 0; r < rows; r++) {
      const y = y0 + r * 0.085;
      bake.put(mWoodLt, new THREE.BoxGeometry(w, 0.008, 0.06), cx, y + 0.004, z + 0.005, 0, ry);
      let x = x0 + 0.01;
      while (x < x1 - 0.02) {
        const bw = 0.012 + rnd() * 0.012;
        const bh = 0.05 + rnd() * 0.022;
        bake.put(
          clay(bookCols[Math.floor(rnd() * bookCols.length)], { rough: 0.7 }),
          new THREE.BoxGeometry(bw, bh, 0.045),
          x + bw / 2,
          y + 0.008 + bh / 2,
          z + 0.01,
          0,
          ry,
          rnd() > 0.92 ? 0.25 : 0,
        );
        x += bw + 0.002;
      }
    }
  };
  shelf(-HW + 0.01, -0.1, ZB + 0.03, 6, F + 0.01, 31);
  shelf(0.12, HW - 0.01, ZB + 0.03, 6, F + 0.01, 32);

  /* ---------- çay masası ---------- */
  const TX = 0.02;
  const TZ = ZC + 0.04;
  const TY = F + 0.12;
  bake.put(mWood, new THREE.CylinderGeometry(0.075, 0.075, 0.01, 24), TX, TY, TZ);
  bake.put(mWhite, new THREE.CylinderGeometry(0.078, 0.078, 0.003, 24), TX, TY + 0.006, TZ);
  bake.put(mWood, new THREE.CylinderGeometry(0.008, 0.012, TY - F, 8), TX, (TY + F) / 2, TZ);
  bake.put(mWood, new THREE.CylinderGeometry(0.04, 0.045, 0.008, 16), TX, F + 0.004, TZ);
  // demlik
  const teapot = new THREE.Group();
  teapot.position.set(TX - 0.02, TY + 0.03, TZ - 0.01);
  root.add(teapot);
  const mPot = clay('#F4F0E6', { rough: 0.3 });
  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.03, 16, 12), mPot);
  pot.scale.set(1, 0.85, 1);
  teapot.add(pot);
  const lid = new THREE.Mesh(new THREE.SphereGeometry(0.012, 10, 8), mPot);
  lid.position.y = 0.027;
  teapot.add(lid);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.009, 0.035, 8), mPot);
  spout.position.set(0.034, 0.008, 0);
  spout.rotation.z = -0.9;
  teapot.add(spout);
  const handleP = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.004, 6, 14, Math.PI * 1.2), mPot);
  handleP.position.set(-0.032, 0.004, 0);
  handleP.rotation.z = Math.PI / 2 + 0.3;
  teapot.add(handleP);
  const potBand = new THREE.Mesh(new THREE.TorusGeometry(0.029, 0.002, 4, 24), clay('#2E4A8B'));
  potBand.rotation.x = Math.PI / 2;
  teapot.add(potBand);
  // fincanlar
  for (const [cx, cz] of [
    [0.035, 0.02],
    [0.005, 0.045],
  ]) {
    bake.put(mPot, new THREE.CylinderGeometry(0.016, 0.012, 0.018, 14), TX + cx, TY + 0.016, TZ + cz);
    bake.put(mPot, new THREE.CylinderGeometry(0.022, 0.022, 0.003, 14), TX + cx, TY + 0.008, TZ + cz);
    bake.put(clay('#8A4A1E'), new THREE.CircleGeometry(0.014, 12), TX + cx, TY + 0.024, TZ + cz, -Math.PI / 2);
  }
  const steam = puffs(root, 5, '#FFFFFF', 0.008);
  const steamTip = new THREE.Vector3(TX + 0.035, TY + 0.03, TZ + 0.02);
  // berjer koltuk (sol önde)
  const CX = -0.26;
  const CZ = ZC + 0.08;
  const mChair = clay('#3E5E4A', { rough: 0.8 });
  bake.put(mChair, rbox(0.13, 0.05, 0.12, 0.02), CX, F + 0.06, CZ);
  bake.put(mChair, rbox(0.13, 0.15, 0.035, 0.02), CX, F + 0.12, CZ - 0.055);
  bake.put(mChair, rbox(0.03, 0.08, 0.12, 0.015), CX - 0.07, F + 0.1, CZ);
  bake.put(mChair, rbox(0.03, 0.08, 0.12, 0.015), CX + 0.07, F + 0.1, CZ);
  for (const [lx, lz] of [
    [-0.055, -0.05],
    [0.055, -0.05],
    [-0.055, 0.05],
    [0.055, 0.05],
  ])
    bake.put(mWood, new THREE.CylinderGeometry(0.005, 0.004, 0.035, 6), CX + lx, F + 0.017, CZ + lz);
  bake.put(clay('#C9A15A', { rough: 0.8 }), rbox(0.06, 0.04, 0.02, 0.01), CX + 0.01, F + 0.105, CZ - 0.03, -0.2);
  // açık kitap koltukta
  bake.put(mWhite, new THREE.BoxGeometry(0.05, 0.004, 0.035), CX + 0.02, F + 0.088, CZ + 0.03, 0, 0.3, 0.1);

  /* ---------- "Word of the day" tahtası (vitrine dönük) ---------- */
  const boardC = liveCanvas(320, 180);
  const BX = 0.27;
  const BZ = PZ - 0.1;
  const board = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.1125), boardC.mat);
  board.position.set(BX, F + 0.15, BZ + 0.012);
  board.rotation.x = -0.12;
  root.add(board);
  bake.put(mWoodLt, rbox(0.215, 0.128, 0.012, 0.004), BX, F + 0.15, BZ + 0.004, -0.12);
  bake.put(mWoodLt, new THREE.CylinderGeometry(0.005, 0.005, 0.2, 6), BX - 0.09, F + 0.09, BZ - 0.01, -0.2);
  bake.put(mWoodLt, new THREE.CylinderGeometry(0.005, 0.005, 0.2, 6), BX + 0.09, F + 0.09, BZ - 0.01, -0.2);
  bake.put(mWoodLt, new THREE.CylinderGeometry(0.005, 0.005, 0.19, 6), BX, F + 0.09, BZ - 0.05, 0.35);

  /* ---------- sarkıt lambalar ---------- */
  const bulbMat = new THREE.MeshBasicMaterial({ color: WARM });
  const lamps: THREE.Sprite[] = [];
  for (const lx of [-0.18, 0.18]) {
    bake.put(mDark, new THREE.CylinderGeometry(0.002, 0.002, 0.06, 4), lx, TOP - 0.03, ZC);
    bake.put(mGold, new THREE.ConeGeometry(0.035, 0.03, 16, 1, true), lx, TOP - 0.07, ZC);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 6), bulbMat);
    b.position.set(lx, TOP - 0.08, ZC);
    root.add(b);
    const hl = halo(WARM, 0.22, 0.2);
    hl.position.copy(b.position);
    root.add(hl);
    lamps.push(hl);
  }
  const roomCone = lightCone(WARM, 0.03, 0.12, 0.2);
  roomCone.cone.position.set(0.18, TOP - 0.18, ZC);
  root.add(roomCone.cone);

  /* ---------- tepe: saat kulesi ---------- */
  const KF = frame(V(-0.1, 1, 0.06), 0.93).multiply(new THREE.Matrix4().makeScale(0.8, 0.8, 0.8));
  bake.frame.copy(KF);
  bake.put(mStoneDk, new THREE.BoxGeometry(0.16, 0.16, 0.06), 0, 0, 0.03);
  bake.put(mStone, new THREE.BoxGeometry(0.12, 0.12, 0.28), 0, 0, 0.2);
  for (let i = 0; i < 6; i++) bake.put(mStoneDk, new THREE.BoxGeometry(0.125, 0.125, 0.008), 0, 0, 0.08 + i * 0.045);
  // dikey nervürler
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    bake.put(mStoneDk, new THREE.BoxGeometry(0.014, 0.014, 0.42), sx * 0.062, sy * 0.062, 0.27);
  bake.put(mStone, new THREE.BoxGeometry(0.15, 0.15, 0.14), 0, 0, 0.41);
  bake.put(mStoneDk, new THREE.BoxGeometry(0.16, 0.16, 0.012), 0, 0, 0.345);
  bake.put(mStoneDk, new THREE.BoxGeometry(0.16, 0.16, 0.012), 0, 0, 0.48);
  // çan katı (kemerli açıklıklar yerine koyu nişler)
  bake.put(mStone, new THREE.BoxGeometry(0.12, 0.12, 0.08), 0, 0, 0.53);
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    bake.put(
      mDark,
      new THREE.BoxGeometry(0.05, 0.004, 0.06),
      Math.sin(a) * 0.0605,
      -Math.cos(a) * 0.0605,
      0.53,
      0,
      0,
      a,
    );
  }
  bake.put(
    new THREE.MeshStandardMaterial({ color: '#2F4A44', roughness: 0.5, metalness: 0.3 }),
    new THREE.ConeGeometry(0.095, 0.22, 4),
    0,
    0,
    0.68,
    Math.PI / 2,
    Math.PI / 4,
    0,
  );
  bake.put(mGold, new THREE.CylinderGeometry(0.003, 0.003, 0.06, 4), 0, 0, 0.81, Math.PI / 2);
  bake.put(mGold, new THREE.SphereGeometry(0.008, 8, 6), 0, 0, 0.8);
  bake.frame.identity();
  // kadranlar (4 yüz) + akrep/yelkovan
  const tower = new THREE.Group();
  place(tower, KF);
  root.add(tower);
  const faceTex = canvasTexture(128, 128, (x, w, h) => {
    x.fillStyle = '#F6EED6';
    x.beginPath();
    x.arc(w / 2, h / 2, w * 0.47, 0, Math.PI * 2);
    x.fill();
    x.strokeStyle = '#2A2218';
    x.lineWidth = 4;
    x.stroke();
    x.fillStyle = '#2A2218';
    x.font = 'bold 13px Georgia, serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    const rn = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    rn.forEach((r, i) => {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      x.fillText(r, w / 2 + Math.cos(a) * w * 0.36, h / 2 + Math.sin(a) * h * 0.36);
    });
  });
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    transparent: true,
    roughness: 0.6,
    emissive: '#FFE7A8',
    emissiveIntensity: 0,
  });
  const hands: { h: THREE.Mesh; m: THREE.Mesh }[] = [];
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    const g = new THREE.Group();
    g.position.set(Math.sin(a) * 0.0765, -Math.cos(a) * 0.0765, 0.41);
    // yüzey normali dışa (yatay), "yukarı" kule ekseni (+z)
    g.rotation.set(Math.PI / 2, 0, 0);
    g.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), a);
    tower.add(g);
    const fc = new THREE.Mesh(new THREE.CircleGeometry(0.058, 28), faceMat);
    g.add(fc);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.005, 6, 28), mGold);
    g.add(ring);
    const hh = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.03, 0.003).translate(0, 0.015, 0.003), mDark);
    const mm = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.045, 0.003).translate(0, 0.022, 0.005), mDark);
    g.add(hh, mm);
    hands.push({ h: hh, m: mm });
  }
  // çan
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.034, 0.045, 16, 1, true), mGold);
  const bellPivot = new THREE.Group();
  bellPivot.position.set(0, 0, 0.555);
  tower.add(bellPivot);
  bell.rotation.x = -Math.PI / 2;
  bell.position.z = -0.025;
  bellPivot.add(bell);
  // ses halkaları
  const chimeRings = [0, 1, 2].map(() => {
    const m = new THREE.MeshBasicMaterial({
      color: GOLD,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.004, 4, 48), m);
    r.position.z = 0.53;
    tower.add(r);
    return { r, m };
  });
  const faceH = halo('#FFE7A8', 0.3, 0);
  faceH.position.set(0, -0.09, 0.41);
  tower.add(faceH);

  /* ---------- sağ yan: telefon kulübesi + sokak lambası ---------- */
  const PF = frame(V(0.62, 0.88, 0.22), 0.92, new THREE.Vector3(0, 0, -1)).multiply(
    new THREE.Matrix4().makeScale(0.9, 0.9, 0.9),
  );
  bake.frame.copy(PF);
  bake.put(mStoneDk, new THREE.BoxGeometry(0.14, 0.14, 0.03), 0, 0, 0.015);
  bake.put(mRed, rbox(0.11, 0.11, 0.26, 0.008), 0, 0, 0.16);
  bake.put(mRed, rbox(0.125, 0.125, 0.025, 0.008), 0, 0, 0.3);
  bake.put(
    mRed,
    new THREE.CylinderGeometry(0.06, 0.06, 0.125, 16, 1, false, 0, Math.PI),
    0,
    0,
    0.313,
    0,
    0,
    Math.PI / 2,
  );
  bake.put(mRed, rbox(0.12, 0.12, 0.02, 0.006), 0, 0, 0.03);
  bake.frame.identity();
  // camlar (dört yüz, ızgaralı)
  const paneTex = canvasTexture(64, 128, (x, w, h) => {
    x.fillStyle = '#FFF2C8';
    x.fillRect(0, 0, w, h);
    x.fillStyle = RED;
    for (let i = 0; i <= 3; i++) x.fillRect((i * w) / 3 - 3, 0, 6, h);
    for (let j = 0; j <= 8; j++) x.fillRect(0, (j * h) / 8 - 3, w, 6);
  });
  const paneMat = new THREE.MeshStandardMaterial({
    map: paneTex,
    roughness: 0.3,
    emissive: '#FFD58A',
    emissiveMap: paneTex,
    emissiveIntensity: 0.1,
  });
  const box = new THREE.Group();
  place(box, PF);
  root.add(box);
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2;
    const pn = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.17), paneMat);
    pn.position.set(Math.cos(a) * 0.0565, Math.sin(a) * 0.0565, 0.15);
    pn.quaternion.setFromRotationMatrix(
      new THREE.Matrix4().lookAt(
        new THREE.Vector3(Math.cos(a), Math.sin(a), 0),
        new THREE.Vector3(),
        new THREE.Vector3(0, 0, 1),
      ),
    );
    box.add(pn);
  }
  const telSign = new THREE.Mesh(
    new THREE.PlaneGeometry(0.08, 0.018),
    new THREE.MeshBasicMaterial({
      map: textTexture('TELEPHONE', { bg: '#1A1A1A', color: '#F4F0E6', font: 'bold 40px system-ui', w: 256, h: 56 }),
    }),
  );
  telSign.position.set(0, -0.0626, 0.29);
  telSign.quaternion.setFromRotationMatrix(
    new THREE.Matrix4().lookAt(new THREE.Vector3(0, -1, 0), new THREE.Vector3(), new THREE.Vector3(0, 0, 1)),
  );
  box.add(telSign);
  // sokak lambası
  const LF = frame(V(-0.6, 0.86, 0.3), 0.93);
  bake.frame.copy(LF);
  bake.put(mDark, new THREE.CylinderGeometry(0.02, 0.025, 0.03, 10), 0, 0, 0.015, Math.PI / 2);
  bake.put(mDark, new THREE.CylinderGeometry(0.007, 0.009, 0.3, 8), 0, 0, 0.17, Math.PI / 2);
  bake.put(mDark, new THREE.ConeGeometry(0.03, 0.025, 6), 0, 0, 0.36, -Math.PI / 2);
  bake.put(mDark, new THREE.CylinderGeometry(0.018, 0.024, 0.008, 6), 0, 0, 0.31, Math.PI / 2);
  bake.frame.identity();
  const streetMat = new THREE.MeshBasicMaterial({ color: WARM });
  const streetBulb = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.016, 0.04, 6), streetMat);
  place(streetBulb, LF.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.33)));
  streetBulb.rotateX(Math.PI / 2);
  root.add(streetBulb);
  const streetH = halo(WARM, 0.3, 0);
  streetH.position.copy(new THREE.Vector3(0, 0, 0.33).applyMatrix4(LF));
  root.add(streetH);

  /* ---------- yörünge: iki katlı otobüs ---------- */
  const bus = new THREE.Group();
  root.add(bus);
  bus.scale.setScalar(1.4);
  const busBody = new THREE.Group();
  bus.add(busBody);
  const winTex = canvasTexture(256, 32, (x, w, h) => {
    x.fillStyle = '#F6E3A8';
    x.fillRect(0, 0, w, h);
    x.fillStyle = RED;
    for (let i = 0; i < w; i += 36) x.fillRect(i, 0, 5, h);
  });
  const winMat = new THREE.MeshStandardMaterial({
    map: winTex,
    emissive: '#FFD58A',
    emissiveMap: winTex,
    emissiveIntensity: 0.1,
    roughness: 0.3,
  });
  busBody.add(new THREE.Mesh(rbox(0.32, 0.17, 0.11, 0.025), mRed));
  for (const [y, hgt] of [
    [0.035, 0.04],
    [-0.035, 0.035],
  ]) {
    const wm = new THREE.Mesh(new THREE.BoxGeometry(0.29, hgt, 0.112), winMat);
    wm.position.y = y;
    busBody.add(wm);
  }
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.322, 0.008, 0.113), clay('#F4F0E6'));
  stripe.position.y = 0.0;
  busBody.add(stripe);
  const route = new THREE.Mesh(
    new THREE.PlaneGeometry(0.05, 0.018),
    new THREE.MeshBasicMaterial({
      map: textTexture('No. 26', { bg: '#1A1A1A', color: '#FFD58A', font: 'bold 34px system-ui', w: 128, h: 48 }),
    }),
  );
  route.position.set(0.1605, 0.068, 0);
  route.rotation.y = Math.PI / 2;
  busBody.add(route);
  for (const wx of [-0.1, 0.1])
    for (const wz of [-0.056, 0.056]) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.02, 14), mDark);
      wh.rotation.x = Math.PI / 2;
      wh.position.set(wx, -0.085, wz);
      busBody.add(wh);
    }
  for (const wz of [-0.035, 0.035]) {
    const hl = new THREE.Mesh(new THREE.CircleGeometry(0.009, 10), bulbMat);
    hl.position.set(0.161, -0.06, wz);
    hl.rotation.y = Math.PI / 2;
    busBody.add(hl);
  }

  /* ---------- konuşma balonları ---------- */
  const bubbleTex = (txt: string) =>
    canvasTexture(256, 128, (x, w, h) => {
      x.fillStyle = '#FFFFFF';
      x.strokeStyle = '#2A2218';
      x.lineWidth = 5;
      x.beginPath();
      x.roundRect(8, 8, w - 16, h - 40, 26);
      x.moveTo(60, h - 33);
      x.lineTo(46, h - 8);
      x.lineTo(90, h - 33);
      x.fill();
      x.stroke();
      x.fillStyle = '#2A2218';
      x.font = 'bold 40px Georgia, serif';
      x.textAlign = 'center';
      x.fillText(txt, w / 2, h / 2 - 2);
    });
  const bubbles = ['Hello!', 'Cheers!', 'Lovely!'].map((txt, k) => {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: bubbleTex(txt), transparent: true, depthWrite: false }),
    );
    sp.scale.set(0.001, 0.001, 1);
    sp.renderOrder = 4;
    root.add(sp);
    return { sp, x: [-0.35, 0.05, 0.42][k], delay: k * 0.35 };
  });

  bake.build(root);

  /* ================= durum ================= */
  const DUR = 4;
  const shot = new OneShot(DUR);
  let wordI = 0;
  let nextSwap = false;
  let boardAcc = 1;
  let busA = 0;
  const lastWipe = { v: -1 };

  const show = englishShow(root);
  return {
    group,
    poke() {
      shot.start();
      nextSwap = true;
    },
    update(s) {
      const { dt, t, night, reduce } = s;
      const hv = s.hover;
      const rm = reduce ? 0.2 : 1;
      const p = shot.tick(dt);
      const poking = p >= 0;
      const tau = poking ? p * DUR : -1;

      // gerçek saat
      const now = new Date();
      const hr = now.getHours() % 12;
      const mn = now.getMinutes() + now.getSeconds() / 60;
      hands.forEach(({ h, m }) => {
        h.rotation.z = -((hr + mn / 60) / 12) * Math.PI * 2;
        m.rotation.z = -(mn / 60) * Math.PI * 2;
      });
      // çan ve halkalar
      const chime = poking ? smooth(0, 0.2, tau) * (1 - smooth(2.6, 3.4, tau)) : 0;
      bellPivot.rotation.x = Math.sin((poking ? tau : t) * (poking ? 9 : 1.2)) * (poking ? 0.6 * chime : 0.05) * rm;
      chimeRings.forEach(({ r, m }, k) => {
        if (!poking) {
          m.opacity = 0;
          return;
        }
        const u = ((tau - k * 0.5) % 1.5) / 1.5;
        const on = tau - k * 0.5 > 0 && tau < 3.2 ? 1 : 0;
        r.scale.setScalar(0.6 + u * 3);
        m.opacity = on * (1 - u) * 0.8;
      });
      faceMat.emissiveIntensity = night * 0.55 + chime * 0.5;
      (faceH.material as THREE.SpriteMaterial).opacity = night * 0.35 + chime * 0.3;

      // kelime değişimi: silinir, yenisi yazılır
      let wipe = 0;
      if (poking) {
        wipe = smooth(0.2, 0.6, tau) * (1 - smooth(0.7, 1.1, tau));
        if (tau > 0.65 && nextSwap) {
          nextSwap = false;
          wordI = (wordI + 1) % WORDS.length;
        }
      }
      boardAcc += dt;
      if (boardAcc > 0.5 || Math.abs(wipe - lastWipe.v) > 0.02) {
        boardAcc = 0;
        lastWipe.v = wipe;
        drawBoard(boardC.x, boardC.w, boardC.h, WORDS[wordI], wipe);
        boardC.tex.needsUpdate = true;
      }
      boardC.mat.color.setScalar(0.85 + night * 0.15);

      // ışıklar
      bulbMat.color.set(WARM).multiplyScalar(0.7 + night * 0.3);
      lamps.forEach((l) => ((l.material as THREE.SpriteMaterial).opacity = 0.05 + night * 0.35));
      roomCone.m.opacity = 0.03 + night * 0.1;
      paneMat.emissiveIntensity = 0.08 + night * 0.6;
      winMat.emissiveIntensity = 0.1 + night * 0.6;
      streetMat.color.set(WARM).multiplyScalar(0.6 + night * 0.4);
      (streetH.material as THREE.SpriteMaterial).opacity = night * 0.5;

      // çay buharı
      steam.update(steamTip, t, 1 + hv, 0.12, 0.02);
      steam.mat.opacity = 0.5 + night * 0.2;
      teapot.rotation.z = poking ? Math.sin(smooth(0.3, 1.5, tau) * Math.PI) * -0.5 : 0;

      // kitap tabelası sallanır
      bookSign.rotation.x = Math.sin(t * 1.4) * 0.12 * rm + (poking ? Math.sin(tau * 8) * 0.2 * chime : 0);

      // otobüs
      busA += dt * (0.22 + hv * 0.15 + (poking ? smooth(0, 0.3, tau) * (1 - smooth(1.5, 2.5, tau)) * 0.5 : 0)) * rm;
      const bt = new THREE.Vector3(Math.cos(busA), 0, Math.sin(busA)).multiplyScalar(1.38);
      bus.position.set(bt.x, -0.58 + bt.z * 0.1, bt.z);
      bus.rotation.set(0, -busA - Math.PI / 2, 0);
      busBody.position.y =
        Math.abs(Math.sin(t * 6)) * 0.006 * rm +
        (poking ? Math.abs(Math.sin(tau * 10)) * 0.03 * (1 - smooth(0.6, 1.2, tau)) : 0);
      busBody.rotation.z = Math.sin(t * 3) * 0.02 * rm;

      // konuşma balonları
      bubbles.forEach((b) => {
        if (!poking) {
          b.sp.scale.set(0.001, 0.001, 1);
          return;
        }
        const k = tau - 0.8 - b.delay;
        const vis = smooth(0, 0.3, k) * (1 - smooth(2.2, 2.7, k));
        b.sp.scale.set(0.22 * vis + 0.001, 0.11 * vis + 0.001, 1);
        b.sp.position.set(b.x, TOP + 0.25 + Math.max(0, k) * 0.12, PZ + 0.25);
        (b.sp.material as THREE.SpriteMaterial).opacity = vis;
      });

      show(tau, s);
      bodyMotion(root, t, tau, rm, reduce, -0.25, 0.1);
    },
  };
}
