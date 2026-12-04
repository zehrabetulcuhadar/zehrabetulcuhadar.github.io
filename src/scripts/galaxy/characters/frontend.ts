import * as THREE from 'three';
import { canvasTexture, clay, ease, OneShot, rbox, smooth, tube, type Character } from './kit';
import { frontendShow } from './shows';
import { Baker, bodyMotion, frame, halo, place, rng, shell, texMat, V } from './forge';

/**
 * Frontend: tarayıcı penceresi gibi bir gezegen.
 * Gövde: koyu cam üzerinde bir tasarım sistemi panosu: kartlar, düğmeler, anahtarlar, 8 piksellik ızgara.
 * Ön yüz: sekmeli, adres çubuklu bir tarayıcı çerçevesi; görünüm alanının içinde sayfa katman katman
 * 3B duruyor: üst menü, görselli bir kahraman kartı, üç kart, büyük bir eylem düğmesi, anahtar ve kaydırıcı.
 * Küçük bir imleç sayfada gezip düğmeye tıklar. Dışarıda: tepede yelpaze gibi açılmış renk kartelası,
 * yörüngede aynı sayfayı gösteren bir telefon ve tablet, bir de bezier kalem yolu.
 * Boşta: imleç gezinir, kaydırıcı oynar, kartlar hafifçe süzülür.
 * Üzerine gelince: imleç düğmenin üstüne gelir, düğme parlar, kartlar kalkar.
 * Tıklayınca: sayfa "responsive" olur: bileşenler mobil düzene dizilir, sonra masaüstüne döner;
 * kartela açılıp kapanır, telefon ve tablet döner.
 */

const CORAL = '#F2766B';
const MINT = '#4FC7B8';
const BUTTER = '#F7C548';
const VIOLET = '#7C6CF2';
const INK = '#1E2233';

function boardTexture(bump: boolean) {
  return canvasTexture(1024, 512, (x, w, h) => {
    const rnd = rng(91);
    x.fillStyle = bump ? '#808080' : '#171B2B';
    x.fillRect(0, 0, w, h);
    if (!bump) {
      x.strokeStyle = 'rgba(124,140,242,0.12)';
      x.lineWidth = 1;
      for (let i = 0; i < w; i += 16) {
        x.beginPath();
        x.moveTo(i, 0);
        x.lineTo(i, h);
        x.stroke();
      }
      for (let j = 0; j < h; j += 16) {
        x.beginPath();
        x.moveTo(0, j);
        x.lineTo(w, j);
        x.stroke();
      }
    }
    const rr = (px: number, py: number, pw: number, ph: number, r: number) => {
      x.beginPath();
      x.moveTo(px + r, py);
      x.arcTo(px + pw, py, px + pw, py + ph, r);
      x.arcTo(px + pw, py + ph, px, py + ph, r);
      x.arcTo(px, py + ph, px, py, r);
      x.arcTo(px, py, px + pw, py, r);
      x.closePath();
    };
    const acc = [CORAL, MINT, BUTTER, VIOLET, '#6CC5EE'];
    const drawAll = () => {
      for (let i = 0; i < 45; i++) {
        const kind = rnd();
        const px = Math.floor((rnd() * w) / 16) * 16;
        const py = 24 + Math.floor((rnd() * (h - 60)) / 16) * 16;
        if (kind < 0.35) {
          // kart
          const pw = 96 + Math.floor(rnd() * 3) * 32;
          const ph = 64 + Math.floor(rnd() * 3) * 16;
          rr(px, py, pw, ph, 8);
          x.fillStyle = bump ? '#B0B0B0' : '#232942';
          x.fill();
          if (!bump) {
            x.strokeStyle = 'rgba(255,255,255,0.08)';
            x.stroke();
            x.fillStyle = acc[Math.floor(rnd() * acc.length)];
            x.globalAlpha = 0.85;
            rr(px + 8, py + 8, pw - 16, ph * 0.4, 5);
            x.fill();
            x.globalAlpha = 1;
            x.fillStyle = 'rgba(255,255,255,0.5)';
            x.fillRect(px + 8, py + ph * 0.55, pw * 0.6, 5);
            x.fillStyle = 'rgba(255,255,255,0.25)';
            x.fillRect(px + 8, py + ph * 0.55 + 10, pw * 0.4, 4);
          }
        } else if (kind < 0.6) {
          // düğme
          const pw = 48 + Math.floor(rnd() * 3) * 16;
          rr(px, py, pw, 20, 10);
          x.fillStyle = bump ? '#C0C0C0' : acc[Math.floor(rnd() * acc.length)];
          x.fill();
          if (!bump) {
            x.fillStyle = 'rgba(30,34,51,0.75)';
            x.fillRect(px + 12, py + 8, pw - 24, 4);
          }
        } else if (kind < 0.75) {
          // anahtar
          rr(px, py, 36, 18, 9);
          x.fillStyle = bump ? '#B8B8B8' : rnd() > 0.5 ? MINT : '#3A4060';
          x.fill();
          x.fillStyle = bump ? '#E0E0E0' : '#F5F5FA';
          x.beginPath();
          x.arc(px + (rnd() > 0.5 ? 27 : 9), py + 9, 7, 0, Math.PI * 2);
          x.fill();
        } else if (kind < 0.88) {
          // simge kutusu
          rr(px, py, 28, 28, 7);
          x.fillStyle = bump ? '#B0B0B0' : '#2C3352';
          x.fill();
          if (!bump) {
            x.strokeStyle = acc[Math.floor(rnd() * acc.length)];
            x.lineWidth = 2.5;
            x.beginPath();
            const k = Math.floor(rnd() * 3);
            if (k === 0) x.arc(px + 14, py + 14, 7, 0, Math.PI * 2);
            else if (k === 1) {
              x.moveTo(px + 8, py + 15);
              x.lineTo(px + 12, py + 19);
              x.lineTo(px + 20, py + 9);
            } else {
              x.moveTo(px + 8, py + 9);
              x.lineTo(px + 20, py + 9);
              x.moveTo(px + 8, py + 14);
              x.lineTo(px + 20, py + 14);
              x.moveTo(px + 8, py + 19);
              x.lineTo(px + 16, py + 19);
            }
            x.stroke();
          }
        } else if (!bump) {
          // tipografi örneği
          x.fillStyle = 'rgba(255,255,255,0.7)';
          x.font = '600 22px system-ui, sans-serif';
          x.fillText('Aa', px, py + 20);
          x.fillStyle = 'rgba(255,255,255,0.35)';
          x.font = '10px system-ui, sans-serif';
          x.fillText('16 / 24', px + 30, py + 18);
        }
      }
    };
    for (const [qx, qy] of [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ]) {
      x.save();
      x.translate((qx * w) / 2, (qy * h) / 2);
      x.scale(0.5, 0.5);
      drawAll();
      x.restore();
    }
    if (!bump) {
      x.fillStyle = '#0E1120';
      x.fillRect(0, 0, w, 8);
    }
  });
}

/** Tarayıcı çerçevesi: sekmeler + adres çubuğu (cephenin üst bandı). */
function chromeTexture() {
  return canvasTexture(512, 96, (x, w, h) => {
    x.fillStyle = '#DCDDE6';
    x.fillRect(0, 0, w, h);
    ['#FF5F57', '#FEBC2E', '#28C840'].forEach((c, i) => {
      x.fillStyle = c;
      x.beginPath();
      x.arc(22 + i * 22, 24, 7, 0, Math.PI * 2);
      x.fill();
    });
    const tab = (tx: number, tw: number, active: boolean, label: string) => {
      x.fillStyle = active ? '#F6F6FA' : '#C9CBD6';
      x.beginPath();
      x.moveTo(tx, 40);
      x.lineTo(tx + 10, 8);
      x.lineTo(tx + tw - 10, 8);
      x.lineTo(tx + tw, 40);
      x.fill();
      x.fillStyle = active ? INK : '#5A5E70';
      x.font = '600 14px system-ui, sans-serif';
      x.fillText(label, tx + 22, 30);
    };
    tab(96, 150, true, 'zero · frontend');
    tab(236, 120, false, 'design-system');
    x.fillStyle = '#F6F6FA';
    x.fillRect(0, 40, w, h - 40);
    x.fillStyle = '#E6E7EE';
    x.beginPath();
    x.roundRect(70, 52, w - 140, 30, 15);
    x.fill();
    x.fillStyle = '#5A5E70';
    x.font = '15px system-ui, sans-serif';
    x.fillText('🔒  zerolearns.dev', 88, 72);
    x.strokeStyle = '#5A5E70';
    x.lineWidth = 2.5;
    x.beginPath();
    x.moveTo(26, 67);
    x.lineTo(18, 67);
    x.moveTo(22, 62);
    x.lineTo(17, 67);
    x.lineTo(22, 72);
    x.stroke();
  });
}

function pageBack() {
  return canvasTexture(256, 192, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#F6F4FB');
    g.addColorStop(1, '#ECEAF6');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(124,108,242,0.12)';
    for (let i = 0; i < w; i += 16) {
      x.beginPath();
      x.moveTo(i, 0);
      x.lineTo(i, h);
      x.stroke();
    }
    // 12 sütunlu yerleşim ızgarası
    x.fillStyle = 'rgba(242,118,107,0.06)';
    for (let c = 0; c < 12; c++) x.fillRect(10 + c * 20, 0, 14, h);
  });
}

function heroTexture() {
  return canvasTexture(256, 128, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#7C6CF2');
    g.addColorStop(1, '#F2766B');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(255,255,255,0.9)';
    x.font = '700 26px system-ui, sans-serif';
    x.fillText('Learn by building.', 18, 52);
    x.fillStyle = 'rgba(255,255,255,0.7)';
    x.fillRect(18, 66, 150, 6);
    x.fillRect(18, 78, 110, 6);
    x.fillStyle = 'rgba(255,255,255,0.25)';
    x.beginPath();
    x.moveTo(170, 120);
    x.lineTo(205, 70);
    x.lineTo(225, 95);
    x.lineTo(240, 80);
    x.lineTo(256, 120);
    x.fill();
    x.beginPath();
    x.arc(225, 45, 10, 0, Math.PI * 2);
    x.fill();
  });
}

function cardTexture(c: string, i: number) {
  return canvasTexture(128, 128, (x, w, h) => {
    x.fillStyle = '#FFFFFF';
    x.fillRect(0, 0, w, h);
    x.fillStyle = c;
    x.fillRect(0, 0, w, 56);
    x.fillStyle = 'rgba(255,255,255,0.6)';
    x.beginPath();
    if (i === 0) x.arc(64, 28, 14, 0, Math.PI * 2);
    else if (i === 1) x.rect(50, 14, 28, 28);
    else {
      x.moveTo(64, 12);
      x.lineTo(80, 42);
      x.lineTo(48, 42);
    }
    x.fill();
    x.fillStyle = INK;
    x.fillRect(12, 70, 80, 8);
    x.fillStyle = '#9AA0B8';
    x.fillRect(12, 86, 100, 5);
    x.fillRect(12, 96, 70, 5);
  });
}

function navTexture() {
  return canvasTexture(256, 32, (x, w, h) => {
    x.fillStyle = '#FFFFFF';
    x.fillRect(0, 0, w, h);
    x.fillStyle = VIOLET;
    x.beginPath();
    x.arc(16, 16, 8, 0, Math.PI * 2);
    x.fill();
    x.fillStyle = INK;
    x.font = '700 13px system-ui, sans-serif';
    x.fillText('zero', 30, 21);
    x.fillStyle = '#5A5E70';
    x.font = '11px system-ui, sans-serif';
    ['Yazılar', 'Konular', 'Hakkında'].forEach((t, i) => x.fillText(t, 120 + i * 46, 20));
  });
}

function ctaTexture() {
  return canvasTexture(128, 40, (x, w, h) => {
    x.fillStyle = CORAL;
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#FFFFFF';
    x.font = '700 18px system-ui, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText('Keşfet →', w / 2, h / 2 + 1);
  });
}

function devicePage() {
  return canvasTexture(96, 160, (x, w, h) => {
    x.fillStyle = '#F6F4FB';
    x.fillRect(0, 0, w, h);
    x.fillStyle = '#FFFFFF';
    x.fillRect(0, 0, w, 16);
    x.fillStyle = VIOLET;
    x.beginPath();
    x.arc(10, 8, 4, 0, Math.PI * 2);
    x.fill();
    const g = x.createLinearGradient(0, 20, w, 70);
    g.addColorStop(0, VIOLET);
    g.addColorStop(1, CORAL);
    x.fillStyle = g;
    x.fillRect(6, 22, w - 12, 46);
    [CORAL, MINT, BUTTER].forEach((c, i) => {
      x.fillStyle = '#FFFFFF';
      x.fillRect(6, 74 + i * 26, w - 12, 22);
      x.fillStyle = c;
      x.fillRect(6, 74 + i * 26, 22, 22);
    });
  });
}

function cursorGeo() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.lineTo(0, -0.1);
  s.lineTo(0.025, -0.077);
  s.lineTo(0.042, -0.115);
  s.lineTo(0.056, -0.108);
  s.lineTo(0.04, -0.072);
  s.lineTo(0.072, -0.07);
  s.lineTo(0, 0);
  return new THREE.ExtrudeGeometry(s, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.003,
    bevelSize: 0.003,
    bevelSegments: 2,
  });
}

export default function create(): Character {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);
  const bake = new Baker();

  const mChrome = clay('#D2D4DE', { rough: 0.5 });
  const mChromeDk = clay('#A9ACBA', { rough: 0.5 });
  const mInk = clay(INK);
  const mWhite = clay('#FFFFFF', { rough: 0.6 });
  const mCoral = clay(CORAL);
  const mMint = clay(MINT);
  const mViolet = clay(VIOLET);
  const mButter = clay(BUTTER);
  const mAlu = clay('#C9CED6', { rough: 0.4 });

  const bBump = boardTexture(true);
  bBump.colorSpace = THREE.NoColorSpace;
  const HW = 0.47;
  const F = -0.36;
  const TOP = 0.2;
  const ZB = 0.14;
  const mPage = texMat(pageBack(), 0.9);
  const S = shell(root, bake, {
    hw: HW,
    f: F,
    top: TOP,
    zb: ZB,
    hull: new THREE.MeshStandardMaterial({
      map: boardTexture(false),
      bumpMap: bBump,
      bumpScale: 0.8,
      roughness: 0.45,
      metalness: 0.1,
      emissive: '#1A2040',
      emissiveIntensity: 0.45,
    }),
    facade: texMat(
      canvasTexture(256, 256, (x, w, h) => {
        x.fillStyle = '#262B40';
        x.fillRect(0, 0, w, h);
        x.fillStyle = 'rgba(124,140,242,0.18)';
        for (let j = 8; j < h; j += 16) for (let i = 8; i < w; i += 16) x.fillRect(i, j, 2, 2);
      }),
      0.5,
    ),
    facadeUV: 0.7,
    rim: mViolet,
    collar: mInk,
    floor: mPage,
    back: mPage,
    left: mPage,
    ceil: mPage,
    corner: 0.02,
  });
  const { PZ, zc: ZC } = S;

  /* ---------- tarayıcı çerçevesi ---------- */
  const chrome = new THREE.Mesh(new THREE.PlaneGeometry(HW * 2 + 0.04, 0.17), texMat(chromeTexture(), 0.6));
  chrome.position.set(0, TOP + 0.09, PZ + 0.032);
  root.add(chrome);
  bake.put(mChromeDk, rbox(HW * 2 + 0.06, 0.19, 0.012, 0.02), 0, TOP + 0.09, PZ + 0.024);
  bake.put(mChromeDk, rbox(HW * 2 + 0.06, 0.02, 0.012, 0.006), 0, F - 0.01, PZ + 0.024);
  for (const sx of [-1, 1])
    bake.put(mChromeDk, rbox(0.02, TOP - F + 0.02, 0.012, 0.006), sx * (HW + 0.02), (TOP + F) / 2, PZ + 0.024);
  // kaydırma çubuğu
  bake.put(clay('#C2C4D0'), rbox(0.014, TOP - F - 0.04, 0.008, 0.007), HW - 0.012, (TOP + F) / 2, PZ - 0.02);
  const thumb = new THREE.Mesh(rbox(0.012, 0.12, 0.012, 0.006), mChromeDk);
  root.add(thumb);
  // alt durum çubuğu: renk noktaları
  const status = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.05),
    texMat(
      canvasTexture(512, 52, (x, w, h) => {
        x.fillStyle = '#D2D4DE';
        x.fillRect(0, 0, w, h);
        [CORAL, BUTTER, MINT, VIOLET, '#6CC5EE', INK].forEach((c, i) => {
          x.fillStyle = c;
          x.beginPath();
          x.roundRect(10 + i * 50, 10, 40, 32, 8);
          x.fill();
        });
        x.fillStyle = '#5A5E70';
        x.font = '600 18px monospace';
        x.fillText('--radius: 12px', 320, 32);
      }),
      0.6,
    ),
  );
  status.position.set(0, F - 0.1, PZ + 0.032);
  root.add(status);

  /* ---------- sayfa bileşenleri (3B katmanlar) ---------- */
  type Comp = {
    m: THREE.Object3D;
    desk: THREE.Vector3;
    mob: THREE.Vector3;
    ds: THREE.Vector3;
    ms: THREE.Vector3;
    lift: number;
  };
  const comps: Comp[] = [];
  const add = (
    m: THREE.Object3D,
    desk: [number, number, number],
    mob: [number, number, number],
    ds = [1, 1, 1],
    ms = [1, 1, 1],
    lift = 0,
  ) => {
    root.add(m);
    comps.push({
      m,
      desk: new THREE.Vector3(...desk),
      mob: new THREE.Vector3(...mob),
      ds: new THREE.Vector3(...ds),
      ms: new THREE.Vector3(...ms),
      lift,
    });
  };
  const slab = (w: number, h: number, map: THREE.Texture, depth = 0.014) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(rbox(w, h, depth, Math.min(0.012, h / 3)), mWhite));
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.006, h - 0.006), texMat(map, 0.6));
    face.position.z = depth / 2 + 0.0008;
    g.add(face);
    return g;
  };
  const Z1 = ZB + 0.06;
  const Z2 = ZB + 0.12;
  const Z3 = ZB + 0.19;
  // masaüstü düzeni (x, y, z) / mobil düzen
  add(slab(HW * 2 - 0.08, 0.045, navTexture()), [0, TOP - 0.05, Z1], [0, TOP - 0.05, Z1], [1, 1, 1], [0.42, 1, 1]);
  add(slab(0.44, 0.22, heroTexture(), 0.02), [-0.16, 0.0, Z2], [0, 0.03, Z2], [1, 1, 1], [0.8, 0.7, 1], 1);
  const cols = [CORAL, MINT, BUTTER];
  for (let i = 0; i < 3; i++)
    add(
      slab(0.14, 0.15, cardTexture(cols[i], i), 0.016),
      [-0.29 + i * 0.165, -0.22, Z2 + 0.02],
      [0, -0.13 - i * 0.075, Z2 + 0.02 + i * 0.005],
      [1, 1, 1],
      [2.3, 0.42, 1],
      1,
    );
  const cta = slab(0.16, 0.05, ctaTexture(), 0.03);
  add(cta, [0.25, 0.04, Z3], [0, -0.075 + 0.17, Z3], [1, 1, 1], [1.1, 1, 1], 1);
  // anahtar ve kaydırıcı
  const toggle = new THREE.Group();
  toggle.add(new THREE.Mesh(rbox(0.07, 0.034, 0.016, 0.017), mMint));
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.014, 14, 10), mWhite);
  knob.position.z = 0.01;
  toggle.add(knob);
  add(toggle, [0.22, -0.06, Z3], [0.12, -0.33, Z3], [1, 1, 1], [0.8, 0.8, 1]);
  const slider = new THREE.Group();
  slider.add(new THREE.Mesh(rbox(0.16, 0.008, 0.008, 0.004), mChromeDk));
  const fill = new THREE.Mesh(rbox(1, 0.009, 0.009, 0.004), mViolet);
  slider.add(fill);
  const sKnob = new THREE.Mesh(new THREE.SphereGeometry(0.014, 14, 10), mViolet);
  slider.add(sKnob);
  add(slider, [0.27, -0.13, Z3], [-0.08, -0.33, Z3], [1, 1, 1], [0.7, 1, 1]);
  // iç imleç
  const cursorG = cursorGeo();
  const miniCursor = new THREE.Mesh(cursorG, mInk);
  miniCursor.scale.setScalar(0.55);
  root.add(miniCursor);
  const ripple = new THREE.Mesh(
    new THREE.RingGeometry(0.02, 0.026, 28),
    new THREE.MeshBasicMaterial({ color: CORAL, transparent: true, opacity: 0, depthWrite: false }),
  );
  root.add(ripple);
  const ctaHalo = halo(CORAL, 0.3, 0);
  root.add(ctaHalo);
  const pageGlow = halo('#E8E4FF', 0.9, 0.12);
  pageGlow.position.set(0, (TOP + F) / 2, PZ);
  root.add(pageGlow);

  /* ---------- tepe: renk kartelası ---------- */
  const SWF = frame(V(0.15, 1, -0.05), 0.93, new THREE.Vector3(0, 0, -1));
  bake.frame.copy(SWF);
  bake.put(mInk, new THREE.CylinderGeometry(0.05, 0.06, 0.03, 18), 0, 0, 0.015, Math.PI / 2);
  bake.frame.identity();
  const fan = new THREE.Group();
  place(
    fan,
    SWF.clone()
      .multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.04))
      .multiply(new THREE.Matrix4().makeRotationX(-Math.PI / 2)),
  );
  fan.scale.setScalar(1.4);
  root.add(fan);
  const swatchCols = [CORAL, '#F9A65A', BUTTER, '#8FD694', MINT, '#6CC5EE', VIOLET, '#F28AC0'];
  const swatches = swatchCols.map((c, i) => {
    const piv = new THREE.Group();
    fan.add(piv);
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.28, 0.004), [
      mWhite,
      mWhite,
      mWhite,
      mWhite,
      texMat(
        canvasTexture(32, 128, (x, w, h) => {
          x.fillStyle = '#FFFFFF';
          x.fillRect(0, 0, w, h);
          x.fillStyle = c;
          x.fillRect(0, 0, w, h * 0.78);
          x.fillStyle = INK;
          x.fillRect(4, h * 0.84, 18, 3);
          x.fillRect(4, h * 0.9, 12, 3);
        }),
        0.6,
      ),
      mWhite,
    ]);
    card.position.y = 0.12;
    piv.add(card);
    piv.position.z = i * 0.0045;
    return piv;
  });
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 10), mAlu);
  pin.rotation.x = Math.PI / 2;
  pin.position.z = 0.018;
  fan.add(pin);

  /* ---------- yörünge: telefon, tablet, bezier yolu, büyük imleç ---------- */
  const orbit = new THREE.Group();
  orbit.rotation.set(0.3, 0, -0.2);
  root.add(orbit);
  const devTex = devicePage();
  const device = (w: number, h: number) => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(rbox(w, h, 0.012, 0.014), mInk));
    const scr = new THREE.Mesh(
      new THREE.PlaneGeometry(w - 0.014, h - 0.02),
      new THREE.MeshBasicMaterial({ map: devTex }),
    );
    scr.position.z = 0.0065;
    g.add(scr);
    orbit.add(g);
    return { g, scr };
  };
  const phone = device(0.09, 0.17);
  const tablet = device(0.16, 0.21);
  // bezier kalem yolu: halka üstünde tutamaçlı çapa noktaları
  const pathRing = new THREE.Group();
  pathRing.rotation.set(-0.5, 0, 0.35);
  root.add(pathRing);
  const curvePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    const r = 1.28 + Math.sin(a * 3) * 0.06;
    curvePts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a * 2) * 0.05, Math.sin(a) * r));
  }
  pathRing.add(new THREE.Mesh(tube(curvePts, 0.004, 200, 4, true), clay(VIOLET, { emissive: 0.3 })));
  for (let k = 0; k < 6; k++) {
    const i = Math.round((k / 6) * 64);
    const p = curvePts[i];
    const sq = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.03), mWhite);
    sq.position.copy(p);
    pathRing.add(sq);
    const tg = curvePts[(i + 2) % 64]
      .clone()
      .sub(curvePts[(i + 62) % 64])
      .normalize();
    for (const s of [-1, 1]) {
      const hp = p.clone().addScaledVector(tg, s * 0.09);
      pathRing.add(new THREE.Mesh(tube([p, hp], 0.002, 2, 3), mViolet));
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 6), mViolet);
      dot.position.copy(hp);
      pathRing.add(dot);
    }
  }
  const bigCursor = new THREE.Mesh(cursorG, clay('#FFFFFF', { rough: 0.5 }));
  bigCursor.scale.setScalar(1.6);
  const bigCursorEdge = new THREE.Mesh(cursorG, mInk);
  bigCursorEdge.scale.set(1.75, 1.75, 1.2);
  bigCursorEdge.position.set(-0.004, 0.006, -0.008);
  const bigC = new THREE.Group();
  bigC.add(bigCursor, bigCursorEdge);
  root.add(bigC);

  bake.build(root);

  /* ================= durum ================= */
  const DUR = 4;
  const shot = new OneShot(DUR);
  let orbA = 0.6;
  let resp = 0;
  let clickT = -1;
  let nextClick = 2.5;
  const ctaPos = new THREE.Vector3();
  const curPos = new THREE.Vector3(0, -0.1, Z3 + 0.04);
  const target = new THREE.Vector3();
  const tmp = new THREE.Vector3();

  const show = frontendShow(root);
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

      // responsive geçiş
      const respT = poking && tau > 0.2 && tau < 2.6 ? 1 : 0;
      resp += (respT - resp) * Math.min(1, dt * (reduce ? 20 : 4));
      const k = ease.inOut(Math.min(1, Math.max(0, resp)));
      comps.forEach((c, i) => {
        tmp.copy(c.desk).lerp(c.mob, k);
        const bob = Math.sin(t * 0.8 + i * 1.3) * 0.004 * rm;
        tmp.y += bob;
        tmp.z += c.lift * hv * 0.02;
        c.m.position.copy(tmp);
        c.m.scale.set(THREE.MathUtils.lerp(c.ds.x, c.ms.x, k), THREE.MathUtils.lerp(c.ds.y, c.ms.y, k), 1);
      });
      ctaPos.copy(cta.position);
      thumb.position.set(HW - 0.012, TOP - 0.1 - k * 0.25 + Math.sin(t * 0.4) * 0.02 * rm, PZ - 0.014);

      // kaydırıcı + anahtar
      const sv = 0.5 + 0.4 * Math.sin(t * 0.7);
      sKnob.position.x = -0.08 + sv * 0.16;
      fill.scale.x = Math.max(0.001, sv * 0.16);
      fill.position.x = -0.08 + (sv * 0.16) / 2;
      const on = Math.sin(t * 0.45) > 0 || poking;
      knob.position.x += ((on ? 0.018 : -0.018) - knob.position.x) * Math.min(1, dt * 8);

      // iç imleç: gezinir, düğmeye tıklar
      if (clickT < 0) {
        nextClick -= dt;
        if (nextClick < 0 || (hv > 0.6 && nextClick < 1.5)) {
          clickT = 0;
          nextClick = 3 + Math.random() * 2;
        }
      } else {
        clickT += dt;
        if (clickT > 1.4) clickT = -1;
      }
      const goCta = hv > 0.3 || clickT >= 0;
      if (goCta) target.set(ctaPos.x + 0.02, ctaPos.y - 0.005, ctaPos.z + 0.03);
      else target.set(Math.sin(t * 0.5) * 0.25, Math.sin(t * 0.8) * 0.12 - 0.02, Z3 + 0.04);
      curPos.lerp(target, Math.min(1, dt * 3));
      miniCursor.position.copy(curPos);
      const press = clickT > 0.5 && clickT < 0.75 ? 1 : 0;
      cta.position.z = ctaPos.z - press * 0.012;
      const rp = clickT > 0.6 ? (clickT - 0.6) / 0.8 : -1;
      ripple.position.set(ctaPos.x, ctaPos.y, ctaPos.z + 0.02);
      ripple.scale.setScalar(rp >= 0 ? 1 + rp * 3 : 1);
      (ripple.material as THREE.MeshBasicMaterial).opacity = rp >= 0 && rp < 1 ? 1 - rp : 0;
      ctaHalo.position.set(ctaPos.x, ctaPos.y, ctaPos.z + 0.03);
      (ctaHalo.material as THREE.SpriteMaterial).opacity =
        (hv * 0.25 + press * 0.4 + boost * 0.2) * (0.4 + night * 0.6);
      (pageGlow.material as THREE.SpriteMaterial).opacity = 0.04 + night * 0.16;

      // kartela
      const spread =
        0.35 +
        0.08 * Math.sin(t * 0.6) +
        hv * 0.15 +
        (poking && !reduce ? Math.sin(Math.min(1, tau / 3) * Math.PI) * 0.6 : 0);
      swatches.forEach((sw, i) => (sw.rotation.z = (i - (swatches.length - 1) / 2) * spread * 0.32));
      fan.rotation.y = Math.sin(t * 0.3) * 0.2 * rm;

      // cihazlar + yol + büyük imleç
      orbA += dt * (0.3 + hv * 0.2 + boost * 1.2) * rm;
      const R1 = 1.38;
      phone.g.position.set(Math.cos(orbA) * R1, 0.05 + Math.sin(orbA * 2) * 0.04, -Math.sin(orbA) * R1);
      phone.g.rotation.set(0, orbA + Math.PI / 2 + (poking ? tau * 2 : 0), 0.1);
      tablet.g.position.set(
        Math.cos(orbA + Math.PI) * (R1 + 0.06),
        -0.04 + Math.sin(orbA * 2 + 1) * 0.04,
        -Math.sin(orbA + Math.PI) * (R1 + 0.06),
      );
      tablet.g.rotation.set(0, orbA + Math.PI * 1.5 + (poking ? -tau * 2 : 0), -0.1);
      const sc = 0.85 + night * 0.15;
      (phone.scr.material as THREE.MeshBasicMaterial).color.setScalar(sc);
      (tablet.scr.material as THREE.MeshBasicMaterial).color.setScalar(sc);
      pathRing.rotation.y = t * 0.08 * rm;
      const ca = orbA * 0.7 + 2;
      bigC.position.set(Math.cos(ca) * 1.25, 0.45 + Math.sin(t * 0.9) * 0.05, -Math.sin(ca) * 0.9 + 0.3);
      bigC.rotation.set(0.2, ca * 0.3 - 0.4, 0.35 + Math.sin(t * 1.2) * 0.1);

      show(tau, s);
      bodyMotion(root, t, tau, rm, reduce, -0.3);
    },
  };
}
