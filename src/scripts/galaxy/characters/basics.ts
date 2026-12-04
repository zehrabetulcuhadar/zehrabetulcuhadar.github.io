import * as THREE from 'three';
import { canvasTexture, clay, damp, ease, glow, OneShot, rbox, smooth, tube, type Character } from './kit';
import { basicsShow } from './shows';
import { Baker, cutSphere, extrude, fadeTexture, frame, halo, place, rng, roundRect, V } from './forge';

/**
 * Temeller: bilgisayarın içi gibi bir gezegen.
 * Gövde yeşil bir anakart: bakır yollar, lehim noktaları, küçük yongalar. Ön yüzü 80'lerin bej bilgisayar kasası;
 * kasanın ekran boşluğundan küçük bir çalışma odası görünür: tüplü monitörde terminal yazar, kara tahtada
 * mantık kapıları ve ikili sayılar, masada lamba, kitaplar, kupa. Ekranın altında 8 LED'lik bir bayt
 * yazmacı ikili sayar. Tepede soğutuculu bir CPU ve dönen fanı, yanda RAM kartları, altta kondansatörler,
 * gövdeye sarılan renkli bir şerit kablo ve üzerinde akan veri. Çevresinde ASCII yazan ikili bir şerit döner,
 * yörüngede bir disket.
 * Boşta: fan döner, sayaç sayar, terminal yazar, kablo veri taşır.
 * Üzerine gelince: her şey hızlanır, ekran ısınır.
 * Tıklayınca: yeniden başlatma: ışıklar söner, BIOS yazısı akar, LED'ler süpürür, fan kalkar, "Hello, world!".
 * Gece: ekran, lamba, LED'ler ve halkadaki yazı daha parlak.
 */

const PHOS = '#7CF0B4'; // fosfor yeşili
const WARM = '#FFD08A';
const CORAL = '#F2766B';

/* ------------------------------------------------------------------ dokular */

/** Anakart gövdesi: lehim maskesi, bakır yollar, vialar, yongalar, beyaz baskı. Aynı yerleşimden renk + kabartma. */
function pcbTexture(bump: boolean) {
  return canvasTexture(1024, 512, (x, w, h) => {
    const rnd = rng(11);
    x.fillStyle = bump ? '#7A7A7A' : '#14463D';
    x.fillRect(0, 0, w, h);
    if (!bump) {
      // maskenin hafif dalgalanması
      for (let i = 0; i < 260; i++) {
        x.fillStyle = `rgba(${rnd() > 0.5 ? '40,110,92' : '6,36,30'},${0.08 + rnd() * 0.1})`;
        x.beginPath();
        x.arc(rnd() * w, rnd() * h, 10 + rnd() * 40, 0, Math.PI * 2);
        x.fill();
      }
    }
    // yollar: 45 derece kırılan Manhattan çizgiler
    const trace = (lw: number) => {
      let px = rnd() * w;
      let py = 20 + rnd() * (h - 40);
      x.lineWidth = lw;
      x.beginPath();
      x.moveTo(px, py);
      const n = 2 + Math.floor(rnd() * 4);
      for (let k = 0; k < n; k++) {
        const len = 20 + rnd() * 90;
        const dir = Math.floor(rnd() * 4);
        if (dir === 0) px += len;
        else if (dir === 1) px -= len;
        else if (dir === 2) {
          px += len * 0.7;
          py += len * 0.7 * (rnd() > 0.5 ? 1 : -1);
        } else py += len * (rnd() > 0.5 ? 1 : -1);
        x.lineTo(px, py);
      }
      x.stroke();
      // uçlarda lehim noktası
      x.beginPath();
      x.arc(px, py, lw * 1.8, 0, Math.PI * 2);
      x.fill();
    };
    x.lineCap = 'round';
    x.lineJoin = 'round';
    x.strokeStyle = bump ? '#9A9A9A' : 'rgba(196,150,72,0.9)';
    x.fillStyle = bump ? '#B0B0B0' : '#D9B25C';
    for (let i = 0; i < 150; i++) trace(1.5 + rnd() * 2.2);
    // paralel veri yolu demetleri
    for (let b = 0; b < 9; b++) {
      const bx = rnd() * w;
      const by = 40 + rnd() * (h - 80);
      const len = 80 + rnd() * 140;
      const vert = rnd() > 0.5;
      for (let k = 0; k < 6; k++) {
        x.lineWidth = 2;
        x.beginPath();
        if (vert) {
          x.moveTo(bx + k * 6, by);
          x.lineTo(bx + k * 6, by + len);
        } else {
          x.moveTo(bx, by + k * 6);
          x.lineTo(bx + len, by + k * 6);
        }
        x.stroke();
      }
    }
    // vialar
    for (let i = 0; i < 320; i++) {
      const vx = rnd() * w;
      const vy = rnd() * h;
      x.fillStyle = bump ? '#A8A8A8' : '#C9A24E';
      x.beginPath();
      x.arc(vx, vy, 2.6, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = bump ? '#5A5A5A' : '#0B2A24';
      x.beginPath();
      x.arc(vx, vy, 1.1, 0, Math.PI * 2);
      x.fill();
    }
    // yongalar (SMD) ve dirençler
    for (let i = 0; i < 46; i++) {
      const cw = 22 + rnd() * 46;
      const chh = 16 + rnd() * 30;
      const cx = rnd() * (w - cw);
      const cy = 30 + rnd() * (h - 60 - chh);
      // bacaklar
      x.fillStyle = bump ? '#B8B8B8' : '#C8CCD2';
      const legs = Math.max(3, Math.floor(cw / 7));
      for (let k = 0; k < legs; k++) {
        const lx = cx + 4 + (k * (cw - 8)) / (legs - 1) - 1.2;
        x.fillRect(lx, cy - 4, 2.4, chh + 8);
      }
      x.fillStyle = bump ? '#E0E0E0' : '#17191C';
      x.fillRect(cx, cy, cw, chh);
      if (!bump) {
        x.fillStyle = 'rgba(255,255,255,0.08)';
        x.fillRect(cx, cy, cw, 2);
        x.fillStyle = 'rgba(255,255,255,0.35)';
        x.beginPath();
        x.arc(cx + 4, cy + 4, 1.5, 0, Math.PI * 2);
        x.fill();
      }
    }
    for (let i = 0; i < 90; i++) {
      const rx = rnd() * w;
      const ry = rnd() * h;
      const vert = rnd() > 0.5;
      x.fillStyle = bump ? '#C8C8C8' : rnd() > 0.5 ? '#2A2C30' : '#B9772F';
      if (vert) x.fillRect(rx, ry, 4, 9);
      else x.fillRect(rx, ry, 9, 4);
    }
    if (bump) return;
    // beyaz baskı: parça etiketleri
    x.fillStyle = 'rgba(236,240,232,0.75)';
    x.font = 'bold 9px monospace';
    const labels = ['U1', 'U7', 'C12', 'R33', 'J2', 'Q4', 'L1', 'D3', 'X1', 'BUS', 'GND', 'VCC', 'CLK', 'RST'];
    for (let i = 0; i < 60; i++)
      x.fillText(labels[Math.floor(rnd() * labels.length)], rnd() * w, 20 + rnd() * (h - 30));
    x.font = 'bold 12px monospace';
    x.fillText('ZERO-86 MAINBOARD REV.B', w * 0.12, h * 0.62);
    x.fillText('MADE BY CURIOSITY', w * 0.62, h * 0.82);
    // ağzın çevresinde bakır halka
    x.fillStyle = '#B98A3C';
    x.fillRect(0, 0, w, 7);
    x.fillStyle = 'rgba(0,0,0,0.3)';
    x.fillRect(0, 7, w, 3);
  });
}

/** Kara tahta: mantık kapıları, doğruluk tablosu, basamak değerleri, tebeşir tozu. */
function boardTexture() {
  return canvasTexture(512, 384, (x, w, h) => {
    const rnd = rng(5);
    x.fillStyle = '#23372F';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      x.fillStyle = `rgba(220,230,220,${0.02 + rnd() * 0.04})`;
      x.beginPath();
      x.ellipse(rnd() * w, rnd() * h, 20 + rnd() * 60, 6 + rnd() * 16, rnd() * 3, 0, Math.PI * 2);
      x.fill();
    }
    // ahşap çerçeve
    x.strokeStyle = '#7A5236';
    x.lineWidth = 14;
    x.strokeRect(7, 7, w - 14, h - 14);
    x.strokeStyle = 'rgba(0,0,0,0.3)';
    x.lineWidth = 2;
    x.strokeRect(14, 14, w - 28, h - 28);
    const chalk = 'rgba(240,240,232,0.88)';
    x.strokeStyle = chalk;
    x.fillStyle = chalk;
    x.lineWidth = 3;
    x.lineCap = 'round';
    // AND kapısı
    const gx = 40;
    const gy = 44;
    x.beginPath();
    x.moveTo(gx, gy);
    x.lineTo(gx + 34, gy);
    x.arc(gx + 34, gy + 26, 26, -Math.PI / 2, Math.PI / 2);
    x.lineTo(gx, gy + 52);
    x.closePath();
    x.stroke();
    x.beginPath();
    x.moveTo(gx - 22, gy + 14);
    x.lineTo(gx, gy + 14);
    x.moveTo(gx - 22, gy + 38);
    x.lineTo(gx, gy + 38);
    x.moveTo(gx + 60, gy + 26);
    x.lineTo(gx + 84, gy + 26);
    x.stroke();
    x.font = 'bold 18px "Comic Sans MS", cursive';
    x.fillText('AND', gx + 6, gy + 32);
    // OR kapısı
    const ox = 40;
    const oy = 128;
    x.beginPath();
    x.moveTo(ox, oy);
    x.quadraticCurveTo(ox + 40, oy, ox + 62, oy + 26);
    x.quadraticCurveTo(ox + 40, oy + 52, ox, oy + 52);
    x.quadraticCurveTo(ox + 16, oy + 26, ox, oy);
    x.stroke();
    x.beginPath();
    x.moveTo(ox - 22, oy + 14);
    x.lineTo(ox + 8, oy + 14);
    x.moveTo(ox - 22, oy + 38);
    x.lineTo(ox + 8, oy + 38);
    x.moveTo(ox + 62, oy + 26);
    x.lineTo(ox + 84, oy + 26);
    x.stroke();
    x.fillText('OR', ox + 14, oy + 32);
    // doğruluk tablosu
    x.font = 'bold 17px monospace';
    const tx = 168;
    const ty = 50;
    x.fillText('A B | A·B', tx, ty);
    x.beginPath();
    x.moveTo(tx, ty + 7);
    x.lineTo(tx + 96, ty + 7);
    x.stroke();
    const rows = ['0 0 |  0', '0 1 |  0', '1 0 |  0', '1 1 |  1'];
    rows.forEach((r, i) => x.fillText(r, tx, ty + 28 + i * 21));
    // sağ üst: 1 + 1 = 10
    x.font = 'bold 34px "Comic Sans MS", cursive';
    x.fillText('1 + 1 = 10', 300, 70);
    x.font = 'bold 15px monospace';
    x.fillText('(ikili)', 360, 92);
    // basamak değerleri
    x.font = 'bold 15px monospace';
    const pv = ['128', '64', '32', '16', '8', '4', '2', '1'];
    pv.forEach((v, i) => x.fillText(v, 40 + i * 54, 236));
    const bits = '01000001';
    x.font = 'bold 26px monospace';
    [...bits].forEach((b, i) => x.fillText(b, 46 + i * 54, 268));
    x.font = 'bold 20px "Comic Sans MS", cursive';
    x.fillText("= 65 = 'A'", 300, 300);
    // ok ve daire
    x.beginPath();
    x.ellipse(372, 140, 70, 34, -0.08, 0, Math.PI * 2);
    x.stroke();
    x.font = 'bold 16px monospace';
    x.fillText('1 bayt = 8 bit', 318, 146);
    // silgi izi
    x.fillStyle = 'rgba(220,230,220,0.07)';
    x.fillRect(190, 300, 90, 40);
  });
}

/** Ofis zemini: eskimiş karo, derz, iz. */
function floorTexture() {
  return canvasTexture(256, 160, (x, w, h) => {
    const rnd = rng(9);
    const s = 32;
    for (let j = 0; j < h / s; j++)
      for (let i = 0; i < w / s; i++) {
        const v = (i + j) % 2 ? 186 : 160;
        const k = rnd() * 14;
        x.fillStyle = `rgb(${v + k},${v - 4 + k},${v - 14 + k})`;
        x.fillRect(i * s, j * s, s, s);
      }
    x.strokeStyle = 'rgba(60,50,40,0.35)';
    x.lineWidth = 1.5;
    for (let i = 0; i <= w; i += s) {
      x.beginPath();
      x.moveTo(i, 0);
      x.lineTo(i, h);
      x.stroke();
    }
    for (let j = 0; j <= h; j += s) {
      x.beginPath();
      x.moveTo(0, j);
      x.lineTo(w, j);
      x.stroke();
    }
    for (let i = 0; i < 300; i++) {
      x.fillStyle = `rgba(60,50,40,${rnd() * 0.12})`;
      x.fillRect(rnd() * w, rnd() * h, 2, 2);
    }
  });
}

/** Yan duvar: açık gri sıva, ASCII tablosu afişi. */
function wallTexture(poster: boolean) {
  return canvasTexture(256, 256, (x, w, h) => {
    const rnd = rng(poster ? 21 : 22);
    x.fillStyle = '#C9C2B6';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) {
      x.fillStyle = `rgba(80,70,60,${rnd() * 0.06})`;
      x.fillRect(rnd() * w, rnd() * h, 3, 3);
    }
    // süpürgelik
    x.fillStyle = '#6E5440';
    x.fillRect(0, h - 18, w, 18);
    if (!poster) return;
    const px = 64;
    const py = 40;
    const pw = 128;
    const ph = 150;
    x.fillStyle = 'rgba(0,0,0,0.18)';
    x.fillRect(px + 4, py + 4, pw, ph);
    x.fillStyle = '#F4EFE2';
    x.fillRect(px, py, pw, ph);
    x.fillStyle = '#2C4A7A';
    x.fillRect(px, py, pw, 22);
    x.fillStyle = '#FFFFFF';
    x.font = 'bold 14px monospace';
    x.fillText('ASCII', px + 40, py + 16);
    x.fillStyle = '#333';
    x.font = '9px monospace';
    for (let r = 0; r < 12; r++) {
      const c = 65 + r;
      x.fillText(`${c} ${c.toString(2).padStart(8, '0')} ${String.fromCharCode(c)}`, px + 8, py + 36 + r * 9.6);
    }
    // raptiye
    x.fillStyle = CORAL;
    x.beginPath();
    x.arc(px + pw / 2, py + 4, 4, 0, Math.PI * 2);
    x.fill();
  });
}

/** Klavye üst yüzü: tuş ızgarası. */
function keysTexture() {
  return canvasTexture(256, 96, (x, w, h) => {
    x.fillStyle = '#B7AD98';
    x.fillRect(0, 0, w, h);
    const rows = [14, 14, 13, 12];
    rows.forEach((n, r) => {
      const kw = (w - 16) / 14.5;
      const off = r * kw * 0.25 + 8;
      for (let i = 0; i < n; i++) {
        x.fillStyle = '#5C5548';
        x.fillRect(off + i * kw + 1, 8 + r * 19 + 2, kw - 2, 16);
        x.fillStyle = i === n - 1 && r === 1 ? '#C9774A' : '#E6DFCF';
        x.fillRect(off + i * kw + 1, 8 + r * 19, kw - 3, 14);
      }
    });
    x.fillStyle = '#5C5548';
    x.fillRect(64, 86, 128, 9);
    x.fillStyle = '#E6DFCF';
    x.fillRect(64, 84, 127, 8);
  });
}

/** Kasa rozeti: gökkuşağı şeritli küçük marka plakası. */
function badgeTexture() {
  return canvasTexture(256, 64, (x, w, h) => {
    x.fillStyle = '#2B2A28';
    x.fillRect(0, 0, w, h);
    const cols = ['#5BC0A7', '#F7C548', '#F9A65A', '#F2766B', '#B79BF5'];
    cols.forEach((c, i) => {
      x.fillStyle = c;
      x.fillRect(14 + i * 10, 14, 7, 36);
    });
    x.fillStyle = '#EDE6D6';
    x.font = 'bold 28px "Courier New", monospace';
    x.textBaseline = 'middle';
    x.fillText('ZERO-86', 78, h / 2 + 2);
  });
}

/** LED sırasının altındaki basamak etiketleri. */
function bitLabelTexture() {
  return canvasTexture(512, 48, (x, w, h) => {
    x.fillStyle = 'rgba(0,0,0,0)';
    x.clearRect(0, 0, w, h);
    x.fillStyle = '#5A5246';
    x.font = 'bold 22px monospace';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    ['128', '64', '32', '16', '8', '4', '2', '1'].forEach((v, i) => x.fillText(v, ((i + 0.5) / 8) * w, h / 2));
  });
}

/** Etrafında dönen ikili şerit: "MERHABA" ASCII olarak. */
function ringTexture() {
  return canvasTexture(2048, 64, (x, w, h) => {
    x.clearRect(0, 0, w, h);
    const word = 'MERHABA DÜNYA · HELLO WORLD · ';
    const bytes = [...word].map((c) => (c.charCodeAt(0) & 255).toString(2).padStart(8, '0')).join(' ');
    x.fillStyle = '#FFFFFF';
    x.font = 'bold 30px "Courier New", monospace';
    x.textBaseline = 'middle';
    let px = 0;
    let i = 0;
    while (px < w) {
      const ch = bytes[i % bytes.length];
      x.globalAlpha = ch === ' ' ? 0 : ch === '1' ? 1 : 0.55;
      x.fillText(ch, px, h / 2 + 1);
      px += 18;
      i++;
    }
    x.globalAlpha = 1;
  });
}

/** Disket etiketi. */
function floppyLabel() {
  return canvasTexture(128, 96, (x, w, h) => {
    x.fillStyle = '#F7F2E6';
    x.fillRect(0, 0, w, h);
    x.fillStyle = CORAL;
    x.fillRect(0, 0, w, 12);
    x.strokeStyle = 'rgba(60,80,140,0.35)';
    for (let y = 30; y < h; y += 14) {
      x.beginPath();
      x.moveTo(6, y);
      x.lineTo(w - 6, y);
      x.stroke();
    }
    x.fillStyle = '#2C4A7A';
    x.font = 'bold 18px "Comic Sans MS", cursive';
    x.fillText('temeller', 10, 46);
    x.font = '14px "Comic Sans MS", cursive';
    x.fillText('v1 · yedek', 12, 74);
  });
}

/* ---------------------------------------------------------------- ekran */

const SW = 256;
const SH = 192;
const SCRIPT = ['ready.', '> 1 + 1', '10', "> 'A'", '01000001', '> 0.1 + 0.2', '0.30000000000000004', '> _'];
const BOOT = ['ZERO-86 BIOS v1.0', 'CPU ........ OK', 'RAM 640K ... OK', 'DISK ....... OK', 'loading temeller.sys'];

function drawScreen(
  x: CanvasRenderingContext2D,
  mode: 'term' | 'off' | 'boot' | 'hello',
  chars: number,
  blink: boolean,
  hot: number,
) {
  x.fillStyle = '#07130F';
  x.fillRect(0, 0, SW, SH);
  if (mode === 'off') {
    x.fillStyle = 'rgba(124,240,180,0.12)';
    x.fillRect(SW / 2 - 6, SH / 2 - 1, 12, 2);
    return;
  }
  const g = x.createRadialGradient(SW / 2, SH / 2, 20, SW / 2, SH / 2, SW * 0.7);
  g.addColorStop(0, `rgba(30,90,60,${0.35 + hot * 0.25})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, SW, SH);
  x.fillStyle = PHOS;
  x.shadowColor = PHOS;
  x.shadowBlur = 6;
  x.textBaseline = 'top';
  if (mode === 'hello') {
    x.font = 'bold 36px "Courier New", monospace';
    x.textAlign = 'center';
    x.fillText('Hello,', SW / 2, 46);
    x.fillText('world!', SW / 2, 88);
    x.font = 'bold 18px monospace';
    x.fillText('^_^', SW / 2, 140);
    x.textAlign = 'left';
  } else {
    const lines = mode === 'boot' ? BOOT : SCRIPT;
    x.font = 'bold 17px "Courier New", monospace';
    let left = chars;
    let y = 12;
    for (const ln of lines) {
      if (left <= 0) break;
      const s = ln.slice(0, left);
      left -= ln.length + 4; // satır sonu = kısa bir bekleme
      x.fillText(s, 12, y);
      if (left <= 0 && blink) x.fillRect(12 + x.measureText(s).width + 2, y + 1, 9, 16);
      y += 21;
    }
  }
  x.shadowBlur = 0;
  // tarama çizgileri
  x.fillStyle = 'rgba(0,0,0,0.22)';
  for (let y = 0; y < SH; y += 3) x.fillRect(0, y, SW, 1);
  // tüp kenar gölgesi
  const v = x.createRadialGradient(SW / 2, SH / 2, SW * 0.3, SW / 2, SH / 2, SW * 0.72);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.65)');
  x.fillStyle = v;
  x.fillRect(0, 0, SW, SH);
}

const scriptLen = SCRIPT.reduce((a, l) => a + l.length + 4, 0);
const bootLen = BOOT.reduce((a, l) => a + l.length + 4, 0);

/* ---------------------------------------------------------------- parçalar */

function fanBladeShape() {
  const s = new THREE.Shape();
  s.moveTo(0.012, -0.006);
  s.quadraticCurveTo(0.06, -0.02, 0.085, 0.004);
  s.quadraticCurveTo(0.07, 0.022, 0.014, 0.012);
  s.closePath();
  return s;
}

export default function create(): Character {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);

  /* ---------- malzemeler ---------- */
  const mBeige = clay('#D9CFB8', { rough: 0.7 });
  const mBeigeDk = clay('#B9AE95', { rough: 0.7 });
  const mBeigeLt = clay('#ECE5D3', { rough: 0.7 });
  const mDark = clay('#24272B');
  const mBlack = clay('#141518');
  const mGold = clay('#D4A84B', { rough: 0.45 });
  const mAlu = clay('#B8BEC6', { rough: 0.45 });
  const mAluDk = clay('#7F8791', { rough: 0.5 });
  const mPcb = clay('#1C5A4C');
  const mWood = clay('#8A5A3A');
  const mWoodDk = clay('#5E3D27');
  const mCoral = clay(CORAL);
  const mButter = clay('#F7C548');
  const mMint = clay('#4FC7B8');
  const mLilac = clay('#9A86D8');
  const mNavy = clay('#2C4A7A');
  const mCream = clay('#F2ECDD');
  const mLeaf = clay('#5E9E5A');
  const mPot = clay('#B4643E');
  const mCapBlue = clay('#2E3F7A');
  const mCapPurple = clay('#5B3F86');
  const mWall = clay('#BDB5A8');
  const mCeil = clay('#9E968A');
  const tex = (map: THREE.Texture, rough = 0.85) =>
    new THREE.MeshStandardMaterial({ map, roughness: rough, metalness: 0 });

  /* ---------- ölçüler ---------- */
  const R = 0.95;
  const PR = 0.7; // ön yüzün yarıçapı
  const PZ = Math.sqrt(R * R - PR * PR); // ~0.64
  const HW = 0.48; // ekran boşluğunun yarı genişliği
  const F = -0.34; // oda zemini
  const TOP = 0.32; // boşluğun üstü
  const ZB = 0.14; // arka duvar
  const DESK = -0.14; // masa üstü
  const bake = new Baker();

  /* ---------- gövde: anakart küre ---------- */
  const PDIR = new THREE.Vector3(0, 0, 1);
  const pcbBump = pcbTexture(true);
  pcbBump.colorSpace = THREE.NoColorSpace;
  const hullMat = new THREE.MeshStandardMaterial({
    map: pcbTexture(false),
    bumpMap: pcbBump,
    bumpScale: 1.4,
    roughness: 0.55,
    metalness: 0.05,
    emissive: '#0E3029',
    emissiveIntensity: 0.4,
  });
  root.add(new THREE.Mesh(cutSphere(R, PR, PDIR), hullMat));

  /* ---------- ön yüz: bej kasa, ekran boşluğu ---------- */
  const fs = new THREE.Shape();
  fs.absarc(0, 0, PR - 0.012, 0, Math.PI * 2, false);
  fs.holes.push(roundRect(new THREE.Path(), -HW, F, HW * 2, TOP - F, 0.035));
  bake.put(mBeige, extrude(fs, 0.05, 0.01, 56), 0, 0, PZ - 0.02);
  // kasa kenar bileziği ve gövdeye oturan yaka
  bake.put(mBeigeDk, new THREE.TorusGeometry(PR - 0.004, 0.03, 10, 72), 0, 0, PZ - 0.012);
  bake.put(mDark, new THREE.CylinderGeometry(PR + 0.004, PR + 0.004, 0.07, 64, 1, true), 0, 0, PZ - 0.05, Math.PI / 2);
  // ekran çerçevesi (tüp monitör gibi kalın, yuvarlak köşeli)
  const bez = new THREE.Shape();
  roundRect(bez, -HW - 0.04, F - 0.04, HW * 2 + 0.08, TOP - F + 0.08, 0.06);
  bez.holes.push(roundRect(new THREE.Path(), -HW, F, HW * 2, TOP - F, 0.035));
  bake.put(mBeigeDk, extrude(bez, 0.02, 0.008, 24), 0, 0, PZ + 0.02);
  // havalandırma yarıkları (sağ alt)
  for (let i = 0; i < 5; i++) bake.put(mDark, rbox(0.09, 0.008, 0.01, 0.004), 0.37, -0.42 - i * 0.022, PZ + 0.03);
  // disket sürücüsü yuvası (sol alt)
  bake.put(mBeigeDk, rbox(0.2, 0.05, 0.02, 0.008), 0, -0.565, PZ + 0.026);
  bake.put(mBlack, rbox(0.15, 0.008, 0.01, 0.003), 0, -0.565, PZ + 0.036);
  bake.put(mDark, rbox(0.025, 0.012, 0.01, 0.003), 0.085, -0.58, PZ + 0.036);
  // köşe vidaları
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2;
    bake.put(
      mAluDk,
      new THREE.CylinderGeometry(0.016, 0.016, 0.008, 14),
      Math.cos(a) * 0.6,
      Math.sin(a) * 0.6,
      PZ + 0.03,
      Math.PI / 2,
    );
    bake.put(mDark, rbox(0.022, 0.004, 0.004, 0.001), Math.cos(a) * 0.6, Math.sin(a) * 0.6, PZ + 0.035, 0, 0, a);
  }

  // rozet
  const badge = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.055), tex(badgeTexture(), 0.5));
  badge.position.set(0, TOP + 0.105, PZ + 0.032);
  root.add(badge);
  bake.put(mAlu, rbox(0.235, 0.068, 0.01, 0.006), 0, TOP + 0.105, PZ + 0.026);

  // çerçeveye yapışmış not kâğıdı
  const note = new THREE.Mesh(
    new THREE.PlaneGeometry(0.1, 0.1),
    tex(
      canvasTexture(128, 128, (x, w, h) => {
        x.fillStyle = '#F7D86A';
        x.fillRect(0, 0, w, h);
        x.fillStyle = 'rgba(0,0,0,0.08)';
        x.fillRect(0, 0, w, 18);
        x.fillStyle = '#3A3226';
        x.font = 'bold 20px "Comic Sans MS", cursive';
        x.fillText('her şey', 14, 52);
        x.fillText('0 ve 1', 18, 80);
        x.fillStyle = CORAL;
        x.fillText('♥', 92, 112);
      }),
      0.9,
    ),
  );
  note.position.set(HW + 0.02, TOP + 0.01, PZ + 0.047);
  note.rotation.z = -0.18;
  root.add(note);

  /* ---------- bayt yazmacı: 8 LED + etiketler ---------- */
  const LEDY = F - 0.1;
  const LEDX = (i: number) => (i - 3.5) * 0.06;
  bake.put(mDark, rbox(0.52, 0.07, 0.02, 0.012), 0, LEDY + 0.004, PZ + 0.026);
  for (let i = 0; i < 8; i++)
    bake.put(mAluDk, new THREE.CylinderGeometry(0.019, 0.019, 0.01, 16), LEDX(i), LEDY + 0.01, PZ + 0.036, Math.PI / 2);
  const ledGeo = new THREE.SphereGeometry(0.014, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2);
  const leds = new THREE.InstancedMesh(ledGeo, new THREE.MeshBasicMaterial({ color: '#FFFFFF' }), 8);
  const ledGlow = new THREE.InstancedMesh(
    new THREE.CircleGeometry(0.04, 20),
    new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      map: (halo('#fff', 1).material as THREE.SpriteMaterial).map,
    }),
    8,
  );
  {
    const d = new THREE.Object3D();
    for (let i = 0; i < 8; i++) {
      d.position.set(LEDX(i), LEDY + 0.01, PZ + 0.041);
      d.updateMatrix();
      leds.setMatrixAt(i, d.matrix);
      d.position.z += 0.012;
      d.updateMatrix();
      ledGlow.setMatrixAt(i, d.matrix);
    }
  }
  ledGlow.renderOrder = 3;
  root.add(leds, ledGlow);
  const lbl = new THREE.Mesh(
    new THREE.PlaneGeometry(0.48, 0.045),
    new THREE.MeshBasicMaterial({ map: bitLabelTexture(), transparent: true, depthWrite: false }),
  );
  lbl.position.set(0, LEDY - 0.05, PZ + 0.033);
  root.add(lbl);

  /* ---------- güç düğmesi ---------- */
  bake.put(mBeigeDk, new THREE.CylinderGeometry(0.045, 0.05, 0.02, 24), -0.37, -0.45, PZ + 0.02, Math.PI / 2);
  bake.put(mBeigeLt, new THREE.CylinderGeometry(0.032, 0.034, 0.03, 24), -0.37, -0.45, PZ + 0.03, Math.PI / 2);
  const pwrMat = new THREE.MeshBasicMaterial({ color: PHOS });
  const pwrRing = new THREE.Mesh(new THREE.TorusGeometry(0.039, 0.004, 6, 32), pwrMat);
  pwrRing.position.set(-0.37, -0.45, PZ + 0.034);
  root.add(pwrRing);
  const pwrHalo = halo(PHOS, 0.16, 0.4);
  pwrHalo.position.set(-0.37, -0.45, PZ + 0.05);
  root.add(pwrHalo);

  /* ---------- oda ---------- */
  const DEPTH = PZ - ZB;
  const ZC = (PZ + ZB) / 2;
  bake.put(tex(floorTexture()), new THREE.PlaneGeometry(HW * 2, DEPTH), 0, F, ZC, -Math.PI / 2);
  bake.put(tex(boardTexture(), 0.95), new THREE.PlaneGeometry(HW * 2, TOP - F), 0, (TOP + F) / 2, ZB);
  bake.put(tex(wallTexture(true)), new THREE.PlaneGeometry(DEPTH, TOP - F), -HW, (TOP + F) / 2, ZC, 0, Math.PI / 2);
  bake.put(tex(wallTexture(false)), new THREE.PlaneGeometry(DEPTH, TOP - F), HW, (TOP + F) / 2, ZC, 0, -Math.PI / 2);
  bake.put(mCeil, new THREE.PlaneGeometry(HW * 2, DEPTH), 0, TOP, ZC, Math.PI / 2);
  // tavan ışığı (floresan)
  bake.put(mBeigeLt, rbox(0.4, 0.014, 0.05, 0.006), 0, TOP - 0.008, ZC - 0.04);
  const tubeMat = new THREE.MeshBasicMaterial({ color: '#FFF6E6' });
  const ceilTube = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 8), tubeMat);
  ceilTube.rotation.z = Math.PI / 2;
  ceilTube.position.set(0, TOP - 0.02, ZC - 0.04);
  root.add(ceilTube);
  // tahta altı tebeşir rafı
  bake.put(mWood, rbox(0.5, 0.012, 0.03, 0.004), 0.06, 0.0, ZB + 0.015);
  bake.put(mCream, new THREE.CylinderGeometry(0.004, 0.004, 0.035, 6), 0.0, 0.01, ZB + 0.018, 0, 0, Math.PI / 2);
  bake.put(mCoral, new THREE.CylinderGeometry(0.004, 0.004, 0.03, 6), 0.06, 0.01, ZB + 0.02, 0, 0, Math.PI / 2);
  bake.put(mWoodDk, rbox(0.05, 0.016, 0.022, 0.004), 0.18, 0.012, ZB + 0.016);

  /* ---------- masa ---------- */
  const DZ = ZB + 0.16; // masa merkezi
  bake.put(mWood, rbox(0.64, 0.026, 0.27, 0.008), 0, DESK - 0.013, DZ);
  for (const [lx, lz] of [
    [-0.29, DZ - 0.11],
    [0.29, DZ - 0.11],
    [-0.29, DZ + 0.11],
    [0.29, DZ + 0.11],
  ])
    bake.put(mWoodDk, rbox(0.022, DESK - F - 0.026, 0.022, 0.005), lx, (DESK - 0.026 + F) / 2, lz);
  // çekmece
  bake.put(mWoodDk, rbox(0.18, 0.06, 0.2, 0.006), 0.2, DESK - 0.058, DZ);
  bake.put(mGold, rbox(0.04, 0.006, 0.008, 0.003), 0.2, DESK - 0.058, DZ + 0.104);

  /* ---------- bilgisayar: kasa + tüplü monitör + klavye ---------- */
  const CX = -0.03;
  const CZ = DZ - 0.02;
  bake.put(mBeige, rbox(0.3, 0.058, 0.2, 0.01), CX, DESK + 0.029, CZ);
  bake.put(mBeigeDk, rbox(0.1, 0.012, 0.006, 0.003), CX + 0.06, DESK + 0.03, CZ + 0.1);
  bake.put(mBlack, rbox(0.08, 0.004, 0.004, 0.001), CX + 0.06, DESK + 0.03, CZ + 0.104);
  const pcLed = new THREE.Mesh(new THREE.SphereGeometry(0.005, 8, 6), new THREE.MeshBasicMaterial({ color: PHOS }));
  pcLed.position.set(CX - 0.11, DESK + 0.03, CZ + 0.101);
  root.add(pcLed);
  const MY = DESK + 0.058 + 0.1;
  bake.put(mBeige, rbox(0.24, 0.2, 0.05, 0.022), CX, MY, CZ + 0.035);
  bake.put(mBeigeDk, rbox(0.18, 0.15, 0.12, 0.03), CX, MY + 0.005, CZ - 0.045);
  bake.put(mBeigeDk, rbox(0.1, 0.02, 0.08, 0.008), CX, DESK + 0.068, CZ + 0.0);
  bake.put(mBlack, rbox(0.2, 0.155, 0.01, 0.018), CX, MY + 0.008, CZ + 0.058);
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = SW;
  screenCanvas.height = SH;
  const sx = screenCanvas.getContext('2d')!;
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  const screenMat = new THREE.MeshBasicMaterial({ map: screenTex });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.184, 0.138), screenMat);
  screen.position.set(CX, MY + 0.008, CZ + 0.0645);
  root.add(screen);
  // ekranın masaya düşen yeşil ışığı
  const washMat = glow(PHOS, 0.2);
  washMat.map = (halo('#fff', 1).material as THREE.SpriteMaterial).map;
  const wash = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.24), washMat);
  wash.rotation.x = -Math.PI / 2;
  wash.position.set(CX, DESK + 0.002, CZ + 0.16);
  wash.renderOrder = 2;
  root.add(wash);
  const screenHalo = halo(PHOS, 0.42, 0.18);
  screenHalo.position.set(CX, MY + 0.008, CZ + 0.09);
  root.add(screenHalo);
  // klavye
  const kb = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.085), tex(keysTexture(), 0.7));
  kb.rotation.x = -Math.PI / 2 + 0.08;
  kb.position.set(CX + 0.01, DESK + 0.017, CZ + 0.155);
  root.add(kb);
  bake.put(mBeigeDk, rbox(0.262, 0.016, 0.095, 0.006), CX + 0.01, DESK + 0.008, CZ + 0.155, 0.08);
  // fare ve kablosu
  bake.put(
    mBeigeLt,
    new THREE.SphereGeometry(0.022, 14, 10),
    CX + 0.18,
    DESK + 0.006,
    CZ + 0.15,
    0,
    0,
    0,
    [0.8, 0.45, 1.1],
  );
  bake.put(
    mDark,
    tube(
      [
        new THREE.Vector3(CX + 0.18, DESK + 0.008, CZ + 0.125),
        new THREE.Vector3(CX + 0.19, DESK + 0.004, CZ + 0.07),
        new THREE.Vector3(CX + 0.14, DESK + 0.004, CZ - 0.02),
      ],
      0.0025,
      16,
      5,
    ),
  );

  /* ---------- masa üstü: lamba, kitaplar, kupa ---------- */
  const LX = -0.27;
  const LZ = DZ - 0.03;
  bake.put(mCoral, new THREE.CylinderGeometry(0.03, 0.036, 0.012, 20), LX, DESK + 0.006, LZ);
  const armA = new THREE.Vector3(LX, DESK + 0.012, LZ);
  const armB = new THREE.Vector3(LX + 0.02, DESK + 0.13, LZ - 0.03);
  const armC = new THREE.Vector3(LX + 0.09, DESK + 0.16, LZ + 0.02);
  bake.put(mCoral, tube([armA, armB], 0.0045, 4, 6));
  bake.put(mCoral, tube([armB, armC], 0.0045, 4, 6));
  bake.put(mAluDk, new THREE.SphereGeometry(0.009, 10, 8), armB.x, armB.y, armB.z);
  const shade = new THREE.Mesh(
    new THREE.ConeGeometry(0.04, 0.05, 20, 1, true),
    clay(CORAL, { side: THREE.DoubleSide }),
  );
  shade.position.copy(armC).add(new THREE.Vector3(0.012, -0.012, 0.01));
  shade.rotation.z = 0.5;
  root.add(shade);
  const bulbMat = new THREE.MeshBasicMaterial({ color: WARM });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), bulbMat);
  bulb.position.copy(shade.position).add(new THREE.Vector3(0.01, -0.018, 0));
  root.add(bulb);
  const lampHalo = halo(WARM, 0.26, 0.45);
  lampHalo.position.copy(bulb.position).add(new THREE.Vector3(0, -0.01, 0.02));
  root.add(lampHalo);
  const coneMat = glow(WARM, 0.18);
  coneMat.map = fadeTexture();
  coneMat.side = THREE.DoubleSide;
  const LCH = DESK + 0.135 - DESK;
  const lampCone = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.1, LCH, 20, 1, true), coneMat);
  lampCone.position.set(bulb.position.x + 0.03, DESK + LCH / 2, bulb.position.z);
  lampCone.rotation.z = 0.3;
  lampCone.renderOrder = 2;
  root.add(lampCone);
  // kitap yığını
  const books: [THREE.Material, number, number][] = [
    [mNavy, 0.15, 0.03],
    [mButter, 0.13, 0.026],
    [mMint, 0.14, 0.022],
    [mLilac, 0.12, 0.028],
  ];
  let by = DESK;
  books.forEach(([m, bw, bh], i) => {
    const ry = (i % 2 ? 1 : -1) * 0.12 + i * 0.05;
    bake.put(m, rbox(bw, bh, 0.1, 0.006), 0.21, by + bh / 2, DZ - 0.05, 0, ry);
    bake.put(mCream, rbox(bw - 0.012, bh - 0.008, 0.098, 0.002), 0.214, by + bh / 2, DZ - 0.05, 0, ry);
    by += bh;
  });
  // kupa
  bake.put(mCream, new THREE.CylinderGeometry(0.022, 0.02, 0.05, 18), 0.22, DESK + 0.025, DZ + 0.08);
  bake.put(mWoodDk, new THREE.CircleGeometry(0.019, 18), 0.22, DESK + 0.046, DZ + 0.08, -Math.PI / 2);
  bake.put(
    mCream,
    new THREE.TorusGeometry(0.013, 0.004, 6, 14, Math.PI),
    0.242,
    DESK + 0.026,
    DZ + 0.08,
    0,
    0,
    -Math.PI / 2,
  );
  bake.put(mCoral, rbox(0.004, 0.018, 0.02, 0.002), 0.199, DESK + 0.03, DZ + 0.08);
  // buhar
  const steam = new THREE.Group();
  steam.position.set(0.22, DESK + 0.055, DZ + 0.08);
  root.add(steam);
  const steamMat = new THREE.MeshBasicMaterial({
    color: '#FFFFFF',
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
  });
  const puffs = [0, 1, 2].map((k) => {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), steamMat);
    steam.add(p);
    return { p, k };
  });

  /* ---------- zemin: saksı, çöp kutusu, kasa altı kablo ---------- */
  bake.put(mPot, new THREE.CylinderGeometry(0.035, 0.028, 0.06, 18), -0.33, F + 0.03, ZB + 0.07);
  bake.put(mWoodDk, new THREE.CircleGeometry(0.032, 16), -0.33, F + 0.058, ZB + 0.07, -Math.PI / 2);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    bake.put(
      mLeaf,
      new THREE.SphereGeometry(0.03, 10, 6),
      -0.33 + Math.cos(a) * 0.02,
      F + 0.09 + (i % 3) * 0.018,
      ZB + 0.07 + Math.sin(a) * 0.02,
      0.3 * Math.sin(a),
      a,
      0.4 * Math.cos(a),
      [0.35, 1.1, 0.18],
    );
  }
  bake.put(mAluDk, new THREE.CylinderGeometry(0.03, 0.025, 0.07, 16, 1, true), 0.33, F + 0.035, ZB + 0.08);
  bake.put(mCream, new THREE.IcosahedronGeometry(0.016, 0), 0.33, F + 0.07, ZB + 0.08);
  bake.put(mCream, new THREE.IcosahedronGeometry(0.012, 0), 0.31, F + 0.006, ZB + 0.15);

  /* ---------- tepe: CPU + soğutucu + fan ---------- */
  const CPUF = frame(V(-0.18, 1, 0.08), R - 0.02, new THREE.Vector3(0, 0, -1));
  bake.frame.copy(CPUF);
  bake.put(mDark, rbox(0.46, 0.46, 0.05, 0.01), 0, 0, 0.02); // yuva
  bake.put(mGold, rbox(0.38, 0.38, 0.012, 0.004), 0, 0, 0.05);
  bake.put(mPcb, rbox(0.36, 0.36, 0.02, 0.004), 0, 0, 0.062);
  bake.put(mAlu, rbox(0.3, 0.3, 0.025, 0.006), 0, 0, 0.082); // ısı dağıtıcı
  bake.put(mAluDk, rbox(0.32, 0.32, 0.03, 0.006), 0, 0, 0.108); // soğutucu tabanı
  for (let i = 0; i < 11; i++) bake.put(mAlu, rbox(0.012, 0.32, 0.11, 0.003), -0.15 + i * 0.03, 0, 0.175);
  bake.put(mBlack, rbox(0.3, 0.3, 0.035, 0.03), 0, 0, 0.245); // fan kasası
  // tutma kolu
  bake.put(
    mAluDk,
    tube(
      [
        new THREE.Vector3(-0.2, -0.17, 0.03),
        new THREE.Vector3(-0.2, -0.17, 0.19),
        new THREE.Vector3(-0.17, -0.17, 0.25),
      ],
      0.008,
      8,
      6,
    ),
  );
  for (const [px, py] of [
    [-0.13, -0.13],
    [0.13, -0.13],
    [-0.13, 0.13],
    [0.13, 0.13],
  ])
    bake.put(mAlu, new THREE.CylinderGeometry(0.01, 0.01, 0.01, 10), px, py, 0.265, Math.PI / 2);
  const fan = new THREE.Group();
  place(fan, CPUF.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0, 0.266)));
  root.add(fan);
  const fanHole = new THREE.Mesh(new THREE.CircleGeometry(0.135, 40), mDark);
  fanHole.position.z = -0.004;
  fan.add(fanHole);
  const rotor = new THREE.Group();
  fan.add(rotor);
  const bladeGeo = new THREE.ExtrudeGeometry(fanBladeShape(), { depth: 0.006, bevelEnabled: false }).scale(1.5, 1.5, 1);
  const mBlade = clay('#3A3F47');
  for (let i = 0; i < 7; i++) {
    const b = new THREE.Mesh(bladeGeo, mBlade);
    b.rotation.z = (i / 7) * Math.PI * 2;
    b.rotation.y = 0.25;
    rotor.add(b);
  }
  const hubMat = new THREE.MeshStandardMaterial({
    map: canvasTexture(64, 64, (x) => {
      x.fillStyle = '#2B2F35';
      x.fillRect(0, 0, 64, 64);
      x.fillStyle = CORAL;
      x.beginPath();
      x.arc(32, 32, 26, 0, Math.PI * 2);
      x.fill();
      x.fillStyle = '#FFF4E6';
      x.font = 'bold 26px monospace';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText('Z', 32, 34);
    }),
    roughness: 0.6,
  });
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.014, 24), [mBlade, hubMat, mBlade]);
  hub.rotation.x = Math.PI / 2;
  hub.position.z = 0.006;
  rotor.add(hub);
  // fan ızgarası (statik, rotorun üstünde)
  const grill = new THREE.Group();
  fan.add(grill);
  for (const r of [0.06, 0.1, 0.13]) grill.add(new THREE.Mesh(new THREE.TorusGeometry(r, 0.003, 4, 40), mAluDk));
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(rbox(0.27, 0.006, 0.006, 0.002), mAluDk);
    s.rotation.z = (i / 4) * Math.PI;
    grill.add(s);
  }
  grill.position.z = 0.02;
  // fan LED halkası
  const fanRingMat = glow(CORAL, 0.55);
  const fanRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.006, 6, 48), fanRingMat);
  fanRing.position.z = 0.012;
  fan.add(fanRing);

  /* ---------- yan: RAM kartları ---------- */
  const ramMats: THREE.Object3D[] = [];
  const RAMDIR = V(1, 0.2, -0.05);
  const RAMF = frame(RAMDIR, R - 0.03, new THREE.Vector3(0, 0, -1));
  bake.frame.copy(RAMF);
  const ramChipTex = canvasTexture(256, 64, (x, w, h) => {
    x.fillStyle = '#1C5A4C';
    x.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) {
      x.fillStyle = '#16171A';
      x.fillRect(10 + i * 30, 10, 24, 30);
      x.fillStyle = 'rgba(255,255,255,0.3)';
      x.font = '7px monospace';
      x.fillText('4K', 15 + i * 30, 28);
    }
    x.fillStyle = '#D4A84B';
    for (let i = 0; i < 40; i++) x.fillRect(4 + i * 6.2, h - 12, 4, 12);
    x.fillStyle = '#F2ECDD';
    x.fillRect(150, 44, 80, 6);
  });
  const ramMat = new THREE.MeshStandardMaterial({ map: ramChipTex, roughness: 0.6 });
  for (let k = 0; k < 2; k++) {
    const dy = (k - 0.5) * 0.11;
    bake.put(mBlack, rbox(0.52, 0.035, 0.05, 0.008), 0, dy, 0.0);
    for (const sx2 of [-0.27, 0.27]) bake.put(mBeigeLt, rbox(0.03, 0.04, 0.06, 0.006), sx2, dy, 0.01);
    const stick = new THREE.Group();
    place(stick, RAMF.clone().multiply(new THREE.Matrix4().makeTranslation(0, dy, 0.09)));
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.012, 0.12), [mPcb, mPcb, mPcb, mPcb, mPcb, mPcb]);
    stick.add(board);
    const faceL = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.12), ramMat);
    faceL.rotation.set(Math.PI / 2, 0, 0);
    faceL.position.y = -0.0065;
    const faceR = faceL.clone();
    faceR.rotation.set(Math.PI / 2, 0, Math.PI, 'ZYX');
    faceR.position.y = 0.0065;
    stick.add(faceL, faceR);
    root.add(stick);
    ramMats.push(stick);
  }

  /* ---------- alt-sol: kondansatörler ---------- */
  const CAPF = frame(V(-0.85, -0.5, 0.25), R - 0.02);
  bake.frame.copy(CAPF);
  const caps: [number, number, number, THREE.Material][] = [
    [0, 0, 0.11, mCapBlue],
    [0.09, 0.04, 0.085, mCapPurple],
    [-0.07, 0.08, 0.075, mCapBlue],
    [0.03, -0.1, 0.065, mCapPurple],
    [-0.1, -0.06, 0.09, mCapBlue],
  ];
  for (const [cx, cy, ch, m] of caps) {
    const cr = 0.032 + ch * 0.12;
    bake.put(m, new THREE.CylinderGeometry(cr, cr, ch, 20), cx, cy, ch / 2 + 0.01, Math.PI / 2);
    bake.put(mAlu, new THREE.CylinderGeometry(cr * 0.96, cr * 0.96, 0.006, 20), cx, cy, ch + 0.012, Math.PI / 2);
    bake.put(mAluDk, rbox(cr * 1.5, 0.004, 0.003, 0.001), cx, cy, ch + 0.016);
    bake.put(mAluDk, rbox(0.004, cr * 1.5, 0.003, 0.001), cx, cy, ch + 0.016);
    bake.put(
      mCream,
      new THREE.CylinderGeometry(cr * 1.005, cr * 1.005, ch * 0.9, 20, 1, true, -0.3, 0.6),
      cx,
      cy,
      ch / 2 + 0.01,
      Math.PI / 2,
    );
  }
  // kristal osilatör
  const XF = frame(V(0.55, -0.75, 0.35), R - 0.01);
  bake.frame.copy(XF);
  bake.put(mAlu, rbox(0.12, 0.05, 0.04, 0.02), 0, 0, 0.02);
  bake.put(mDark, rbox(0.14, 0.06, 0.008, 0.004), 0, 0, 0.0);

  /* ---------- şerit kablo: gövdeye sarılır, üstünde veri akar ---------- */
  bake.frame.identity();
  const RIB = 1.0;
  const ribPts: THREE.Vector3[] = [];
  for (const d of [
    V(-0.62, -0.72, 0.32),
    V(-0.3, -0.9, 0.3),
    V(0.1, -0.95, 0.28),
    V(0.5, -0.8, 0.3),
    V(0.85, -0.45, 0.2),
    V(1, -0.12, 0.02),
  ])
    ribPts.push(d.multiplyScalar(RIB));
  const ribCurve = new THREE.CatmullRomCurve3(ribPts);
  const ribCols = [mCoral, mButter, mMint, mNavy, mCream, mLilac];
  const up = new THREE.Vector3();
  const tan = new THREE.Vector3();
  const side = new THREE.Vector3();
  ribCols.forEach((m, k) => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) {
      const u = i / 40;
      const p = ribCurve.getPoint(u);
      ribCurve.getTangent(u, tan);
      up.copy(p).normalize();
      side.crossVectors(tan, up).normalize();
      pts.push(p.clone().addScaledVector(side, (k - 2.5) * 0.013));
    }
    bake.put(m, tube(pts, 0.007, 60, 6));
  });
  // kablo uçlarındaki soketler
  for (const u of [0, 1]) {
    const p = ribCurve.getPoint(u);
    const m = frame(p.clone().normalize(), R + 0.01);
    bake.frame.copy(m);
    bake.put(mDark, rbox(0.11, 0.05, 0.05, 0.008), 0, 0, 0.0);
    bake.frame.identity();
  }
  const pulses = [0, 1, 2, 3].map((k) => {
    const s = halo(PHOS, 0.09, 0.9);
    root.add(s);
    return { s, k };
  });

  /* ---------- ikili şerit halkası + disket ---------- */
  const ring = new THREE.Group();
  ring.rotation.set(0.32, 0, -0.22);
  root.add(ring);
  const ringTex = ringTexture();
  ringTex.wrapS = THREE.RepeatWrapping;
  ringTex.repeat.set(2, 1);
  const RR = 1.32;
  const ringMat = new THREE.MeshBasicMaterial({
    map: ringTex,
    color: '#1F6E5E',
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const band = new THREE.Mesh(new THREE.CylinderGeometry(RR, RR, 0.075, 160, 1, true), ringMat);
  band.renderOrder = 2;
  ring.add(band);
  const bandBg = new THREE.Mesh(
    new THREE.CylinderGeometry(RR - 0.002, RR - 0.002, 0.075, 160, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#E9F3EE',
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  ring.add(bandBg);
  const edgeMat = clay('#D4A84B', { rough: 0.45 });
  for (const ey of [-0.042, 0.042]) {
    const e = new THREE.Mesh(new THREE.TorusGeometry(RR, 0.005, 5, 160), edgeMat);
    e.rotation.x = Math.PI / 2;
    e.position.y = ey;
    ring.add(e);
  }
  // disket
  const orbit = new THREE.Group();
  orbit.rotation.set(-0.35, 0, 0.3);
  root.add(orbit);
  const floppy = new THREE.Group();
  floppy.position.set(1.42, 0.1, 0);
  orbit.add(floppy);
  floppy.add(new THREE.Mesh(rbox(0.22, 0.22, 0.016, 0.01), clay('#2E3B5E')));
  const shutter = new THREE.Mesh(rbox(0.1, 0.075, 0.02, 0.004), mAlu);
  shutter.position.set(0.02, 0.075, 0);
  floppy.add(shutter);
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.11), tex(floppyLabel(), 0.8));
  fl.position.set(0, -0.04, 0.0085);
  floppy.add(fl);
  const fl2 = new THREE.Mesh(new THREE.PlaneGeometry(0.03, 0.05), mDark);
  fl2.position.set(0.04, 0.075, 0.0105);
  floppy.add(fl2);

  bake.build(root);

  /* ================= durum ================= */
  const DUR = 4;
  const YAW0 = -0.32;
  const shot = new OneShot(DUR);
  let fanA = 0;
  let fanV = 6;
  let count = 0;
  let countAcc = 0;
  let typeAcc = 0;
  let chars = 0;
  let holdT = 0;
  let lastKey = '';
  let prevMode = 'term';
  let ringOff = 0;
  let orbA = 0.4;
  let pulseT = 0;
  let screenAcc = 0;
  const ledCol = new THREE.Color();
  const onC = new THREE.Color('#FF6B5A');
  const offC = new THREE.Color('#3A2522');
  const glowOn = new THREE.Color('#FF6B5A');
  const black = new THREE.Color('#000000');
  const dayRing = new THREE.Color('#1F6E5E');
  const nightRing = new THREE.Color(PHOS);
  const ringCol = new THREE.Color();
  drawScreen(sx, 'term', 0, true, 0);
  screenTex.needsUpdate = true;

  const show = basicsShow(root);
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
      // yeniden başlatma evreleri: 0-0.45 kapalı, 0.45-1.6 BIOS, 1.6-3.2 merhaba
      const off = poking && tau < 0.45;
      const boot = poking && tau >= 0.45 && tau < 1.6;
      const hello = poking && tau >= 1.6 && tau < 3.2;
      const power = off ? 0 : poking && tau < 0.75 ? smooth(0.45, 0.75, tau) : 1;
      const boost = poking ? smooth(0.5, 1.0, tau) * (1 - smooth(2.6, 3.4, tau)) : 0;

      // ---- ekran ----
      let mode: 'term' | 'off' | 'boot' | 'hello' = 'term';
      if (off) mode = 'off';
      else if (boot) mode = 'boot';
      else if (hello) mode = 'hello';
      if (mode !== prevMode) {
        if (mode === 'term') {
          chars = 0;
          holdT = 0;
        }
        prevMode = mode;
      }
      if (mode === 'boot') {
        chars = Math.floor(((tau - 0.45) / 1.0) * bootLen);
      } else if (mode === 'term') {
        if (chars >= scriptLen) {
          holdT += dt;
          if (holdT > 2.2) {
            holdT = 0;
            chars = 0;
          }
        } else {
          typeAcc += dt * (11 + hv * 14) * (reduce ? 0.5 : 1);
          while (typeAcc > 1) {
            typeAcc -= 1;
            chars++;
          }
        }
      }
      screenAcc += dt;
      const blink = Math.floor(t * 2.2) % 2 === 0;
      const key = `${mode}|${mode === 'hello' ? 0 : chars}|${blink}|${Math.round(hv * 4)}`;
      if (key !== lastKey && screenAcc > 0.05) {
        drawScreen(sx, mode, chars, blink, hv);
        screenTex.needsUpdate = true;
        screenAcc = 0;
        lastKey = key;
      }
      const scrLv = power * (0.85 + hv * 0.15 + night * 0.1);
      screenMat.color.setScalar(scrLv);
      washMat.opacity = power * (0.12 + hv * 0.08 + night * 0.18);
      (screenHalo.material as THREE.SpriteMaterial).opacity = power * (0.1 + hv * 0.08 + night * 0.25);

      // ---- bayt yazmacı ----
      if (!poking) {
        countAcc += dt * (1.6 + hv * 5) * (reduce ? 0.3 : 1);
        while (countAcc > 1) {
          countAcc -= 1;
          count = (count + 1) & 255;
        }
      }
      for (let i = 0; i < 8; i++) {
        let on: number;
        if (off) on = 0;
        else if (boot)
          on =
            Math.abs((((tau - 0.45) * 9) % 14) - 7) - (7 - i) < 0.8 &&
            Math.abs((((tau - 0.45) * 9) % 14) - 7) - (7 - i) > -0.8
              ? 1
              : 0;
        else if (hello) on = Math.floor(tau * 5) % 2 ? 1 : 0.15;
        else on = (count >> (7 - i)) & 1;
        ledCol.copy(offC).lerp(onC, on);
        leds.setColorAt(i, ledCol);
        ledCol.copy(black).lerp(glowOn, on * (0.55 + night * 0.45));
        ledGlow.setColorAt(i, ledCol);
      }
      leds.instanceColor!.needsUpdate = true;
      ledGlow.instanceColor!.needsUpdate = true;

      // ---- güç düğmesi, lamba, tavan ----
      const pulse = 0.6 + 0.4 * Math.sin(t * 2.2);
      pwrMat.color.set(PHOS).multiplyScalar(off ? 0.15 : 0.6 + pulse * 0.4);
      (pwrHalo.material as THREE.SpriteMaterial).opacity = off ? 0 : (0.15 + night * 0.35) * pulse;
      const lampLv = power * (0.8 + night * 0.2);
      bulbMat.color.set(WARM).multiplyScalar(0.4 + lampLv * 0.6);
      (lampHalo.material as THREE.SpriteMaterial).opacity = lampLv * (0.3 + night * 0.4);
      coneMat.opacity = lampLv * (0.08 + night * 0.14 + hv * 0.04);
      tubeMat.color.set('#FFF6E6').multiplyScalar(0.35 + power * 0.65);
      (pcLed.material as THREE.MeshBasicMaterial).color.set(PHOS).multiplyScalar(off ? 0.1 : 1);

      // ---- fan ----
      const fanT = off ? 0.5 : 6 + hv * 9 + boost * 26;
      fanV = damp(fanV, fanT, off ? 1.5 : 2.5, dt);
      fanA += fanV * dt * rm;
      rotor.rotation.z = -fanA;
      fanRingMat.opacity = power * (0.3 + night * 0.4 + boost * 0.3) * (0.8 + 0.2 * Math.sin(t * 3));

      // ---- RAM kartları: tıklayınca hafifçe yuvasından kalkar ----
      ramMats.forEach((st, k) => {
        const pop =
          poking && !reduce ? ease.outBack(smooth(0.5 + k * 0.1, 0.8 + k * 0.1, tau)) * (1 - smooth(2.4, 2.9, tau)) : 0;
        st.position.copy(RAMDIR).multiplyScalar(R - 0.03 + pop * 0.04);
        // yerel x kayması korunur
        st.position.addScaledVector(new THREE.Vector3().setFromMatrixColumn(RAMF, 1), (k - 0.5) * 0.11);
        st.position.addScaledVector(RAMDIR, 0.09);
      });

      // ---- kablo üstünde veri ----
      pulseT += dt * (0.22 + hv * 0.3 + boost * 1.2) * rm;
      for (const { s: sp, k } of pulses) {
        const u = (pulseT + k / pulses.length) % 1;
        sp.position.copy(ribCurve.getPoint(u)).multiplyScalar(1.012);
        (sp.material as THREE.SpriteMaterial).opacity = power * Math.sin(u * Math.PI) * (0.08 + night * 0.9);
      }

      // ---- halka + disket ----
      ringOff += dt * (0.02 + hv * 0.03 + boost * 0.25) * rm;
      ringTex.offset.x = -ringOff;
      ringCol.copy(dayRing).lerp(nightRing, night);
      ringMat.color.copy(ringCol);
      ringMat.blending = night > 0.5 ? THREE.AdditiveBlending : THREE.NormalBlending;
      (bandBg.material as THREE.MeshBasicMaterial).opacity = 0.22 * (1 - night) + 0.06;
      orbA += dt * (0.35 + hv * 0.3 + boost * 2) * rm;
      orbit.rotation.y = orbA;
      floppy.rotation.set(Math.sin(t * 0.7) * 0.3, t * 0.5 * rm, Math.sin(t * 0.5) * 0.2);
      shutter.position.x = 0.02 - (poking ? Math.sin(Math.min(1, tau / 1.5) * Math.PI) * 0.045 : 0);

      // ---- buhar ----
      for (const { p: pf, k } of puffs) {
        const u = (t * 0.35 + k / 3) % 1;
        pf.position.set(Math.sin(u * 7 + k) * 0.008, u * 0.07, 0);
        pf.scale.setScalar(0.6 + u * 1.2);
      }
      steamMat.opacity = 0.3 * (1 - night * 0.4);

      // ---- gövde: süzülme, tıklamada zıplama ----
      const hop = poking ? ease.out(Math.sin(Math.min(1, Math.max(0, tau - 0.45) / 0.7) * Math.PI)) * 0.02 : 0;
      show(tau, s);
      root.position.set(0, Math.sin(t * 0.9) * 0.025 * rm + hop * rm, 0);
      root.rotation.y = YAW0 + Math.sin(t * 0.3) * 0.15 * rm;
      root.rotation.x = Math.sin(t * 0.55) * 0.025 * rm;
      const sq = poking && !reduce ? Math.sin(Math.min(1, Math.max(0, tau - 0.45) / 0.4) * Math.PI) * 0.012 : 0;
      root.scale.set(1 + sq, 1 - sq, 1 + sq);
    },
  };
}
