import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { canvasTexture, clay, OneShot, rbox, smooth, type Character } from './kit';
import { aiShow } from './shows';
import { Baker, bodyMotion, frame, halo, lightCone, liveCanvas, place, rng, shell, texMat, V } from './forge';

/**
 * AI: bir yapay zeka laboratuvarı gezegeni.
 * Gövde: koyu mor bir küre; üzerinde parlayan bir sinir ağı (düğümler, bağlantılar, katmanlar).
 * Ön yüz: beyaz seramik panel, hap biçimli pencere, mor ışık çerçevesi.
 * İçeride: ortada cam bir tankta dönen, parlayan bir sinir küresi; solda kelime kelime yanıt üreten
 * bir terminal (her token'ın olasılık çubuğuyla), arka duvarda dikkat (attention) ısı haritası,
 * sağda bir robot kol, tavanda halka lamba.
 * Dışarıda: tepede bacaklarını sallayan sade, vizörlü küçük bir robot; gezegenin çevresinde dönen
 * token kutucuklarından bir halka; yörüngede bir sensör küresi.
 * Tıklayınca: sinir ağında bir sinyal dalgası koşar, küre hızlanır, terminal yeni bir yanıt yazar,
 * robot kol selam verir, robotun vizöründe "düşünüyor" noktaları belirir.
 */

const VIOLET = '#9B7BFF';
const PINK = '#FF7AC6';
const CYAN = '#6FD8FF';
const WHITE = '#F4F2F8';

function netTexture(emit: boolean) {
  return canvasTexture(1024, 512, (x, w, h) => {
    const rnd = rng(404);
    x.fillStyle = emit ? '#000000' : '#1B1430';
    x.fillRect(0, 0, w, h);
    if (!emit) {
      for (let i = 0; i < 160; i++) {
        x.fillStyle = `rgba(${rnd() > 0.5 ? '70,40,120' : '20,12,40'},${0.25 + rnd() * 0.2})`;
        x.beginPath();
        x.arc(rnd() * w, rnd() * h, 20 + rnd() * 60, 0, Math.PI * 2);
        x.fill();
      }
    }
    // katmanlar: dikey sütunlar halinde düğümler
    const cols = 16;
    const nodes: [number, number][][] = [];
    for (let c = 0; c < cols; c++) {
      const n = 4 + Math.floor(rnd() * 4);
      const col: [number, number][] = [];
      for (let i = 0; i < n; i++)
        col.push([
          (c + 0.5) * (w / cols) + (rnd() - 0.5) * 14,
          h * 0.15 + ((i + 0.5) / n) * h * 0.7 + (rnd() - 0.5) * 20,
        ]);
      nodes.push(col);
    }
    for (let c = 0; c < cols; c++) {
      const a = nodes[c];
      const b = nodes[(c + 1) % cols];
      for (const p of a)
        for (const q of b) {
          if (rnd() > 0.55) continue;
          const wgt = rnd();
          x.strokeStyle =
            wgt > 0.7 ? `rgba(255,122,198,${emit ? 0.5 : 0.35})` : `rgba(155,123,255,${emit ? 0.3 : 0.22})`;
          x.lineWidth = 0.6 + wgt * 1.4;
          const qx = c === cols - 1 ? q[0] + w : q[0];
          x.beginPath();
          x.moveTo(p[0], p[1]);
          x.lineTo(qx, q[1]);
          x.stroke();
        }
    }
    for (const col of nodes)
      for (const [px, py] of col) {
        const r = 3 + rnd() * 3;
        x.fillStyle = emit ? 'rgba(255,255,255,0.9)' : '#C9B8FF';
        x.beginPath();
        x.arc(px, py, r, 0, Math.PI * 2);
        x.fill();
        x.strokeStyle = rnd() > 0.6 ? PINK : CYAN;
        x.lineWidth = 1.5;
        x.beginPath();
        x.arc(px, py, r + 3, 0, Math.PI * 2);
        x.stroke();
      }
  });
}

const REPLIES = [
  ['Merhaba', '!', ' Bugün', ' ne', ' öğren', 'elim', '?'],
  ['Bir', ' model', ',', ' bir', ' sonraki', ' token', "'ı", ' tahmin', ' eder', '.'],
  ['Kodu', ' ben', ' yazarım', ',', ' kararı', ' sen', ' verirsin', '.'],
];

function drawTerm(
  x: CanvasRenderingContext2D,
  w: number,
  h: number,
  reply: string[],
  n: number,
  t: number,
  probs: number[],
) {
  x.fillStyle = '#120E1E';
  x.fillRect(0, 0, w, h);
  x.fillStyle = '#2A2140';
  x.fillRect(0, 0, w, 22);
  x.fillStyle = '#B9A8F0';
  x.font = 'bold 13px monospace';
  x.fillText('zero-llm  ·  temp 0.7', 8, 15);
  x.font = '15px monospace';
  x.fillStyle = '#7F7499';
  x.fillText('> soru:', 8, 44);
  let px = 8;
  let py = 70;
  x.fillStyle = '#EDE6FF';
  for (let i = 0; i < n && i < reply.length; i++) {
    const tok = reply[i];
    const tw = x.measureText(tok).width;
    if (px + tw > w - 8) {
      px = 8;
      py += 22;
    }
    x.fillStyle = i === n - 1 ? PINK : '#EDE6FF';
    x.fillText(tok, px, py);
    px += tw;
  }
  if (Math.floor(t * 3) % 2 === 0) {
    x.fillStyle = VIOLET;
    x.fillRect(px + 2, py - 13, 8, 16);
  }
  // olasılık çubukları
  const by = h - 58;
  x.fillStyle = '#7F7499';
  x.font = '11px monospace';
  x.fillText('next token', 8, by - 6);
  probs.forEach((p, i) => {
    x.fillStyle = '#2A2140';
    x.fillRect(80, by + i * 13, w - 100, 9);
    x.fillStyle = i === 0 ? PINK : VIOLET;
    x.fillRect(80, by + i * 13, (w - 100) * p, 9);
    x.fillStyle = '#9A8FB5';
    x.fillText(['▁the', '▁bir', '▁ve', '▁ama'][i], 8, by + i * 13 + 9);
  });
}

function drawAttn(x: CanvasRenderingContext2D, w: number, h: number, t: number, pulse: number) {
  x.fillStyle = '#120E1E';
  x.fillRect(0, 0, w, h);
  const N = 10;
  const cs = (Math.min(w, h) - 24) / N;
  const ox = (w - cs * N) / 2;
  const oy = 16;
  for (let i = 0; i < N; i++)
    for (let j = 0; j <= i; j++) {
      const v =
        Math.max(0, Math.sin(i * 1.3 + j * 0.7 + t * 0.8) * 0.5 + 0.5 - (i - j) * 0.06) * (0.6 + pulse * 0.4) +
        (i === j ? 0.2 : 0);
      const r = Math.round(40 + v * 215);
      const g = Math.round(20 + v * 90);
      const b = Math.round(70 + v * 130);
      x.fillStyle = `rgb(${r},${g},${b})`;
      x.fillRect(ox + j * cs + 1, oy + i * cs + 1, cs - 2, cs - 2);
    }
  x.fillStyle = '#9A8FB5';
  x.font = '11px monospace';
  x.fillText('attention · head 3', ox, h - 4);
}

export default function create(): Character {
  const group = new THREE.Group();
  const root = new THREE.Group();
  group.add(root);
  const bake = new Baker();

  const mWhite = clay(WHITE, { rough: 0.35 });
  const mGrey = clay('#BDB8CC', { rough: 0.4 });
  const mDark = clay('#1A1626', { rough: 0.5 });
  const mVio = clay(VIOLET, { emissive: 0.6, rough: 0.3 });

  const R = 0.95;
  const HW = 0.5;
  const F = -0.34;
  const TOP = 0.34;
  const ZB = 0.06;
  const hullMat = new THREE.MeshStandardMaterial({
    map: netTexture(false),
    emissiveMap: netTexture(true),
    emissive: '#FFFFFF',
    emissiveIntensity: 0.4,
    roughness: 0.35,
    metalness: 0.15,
  });
  const S = shell(root, bake, {
    hw: HW,
    f: F,
    top: TOP,
    zb: ZB,
    hull: hullMat,
    facade: texMat(
      canvasTexture(256, 256, (x, w, h) => {
        const g = x.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, '#F6F4FA');
        g.addColorStop(1, '#DCD7E8');
        x.fillStyle = g;
        x.fillRect(0, 0, w, h);
      }),
      0.3,
    ),
    facadeUV: 1.4,
    rim: mVio,
    collar: mDark,
    floor: texMat(
      canvasTexture(128, 128, (x, w, h) => {
        x.fillStyle = '#D9D4E4';
        x.fillRect(0, 0, w, h);
        x.strokeStyle = '#C3BDD2';
        x.lineWidth = 2;
        x.strokeRect(1, 1, w - 2, h - 2);
      }),
      0.4,
    ),
    back: texMat(
      canvasTexture(64, 64, (x, w, h) => {
        x.fillStyle = '#E6E2EE';
        x.fillRect(0, 0, w, h);
      }),
      0.6,
    ),
    left: clay('#DCD7E6', { rough: 0.6 }),
    ceil: mWhite,
    corner: TOP,
  });
  const { PZ, zc: ZC } = S;

  /* ---------- ön yüz: ışık çerçevesi, logo, durum noktaları ---------- */
  const pill = new THREE.Shape();
  {
    const r = TOP + 0.03;
    const hw2 = HW + 0.03;
    pill.absarc(hw2 - r, 0, r, -Math.PI / 2, Math.PI / 2, false);
    pill.absarc(-hw2 + r, 0, r, Math.PI / 2, (Math.PI * 3) / 2, false);
    const inner = new THREE.Path();
    const r2 = TOP + 0.012;
    const hw3 = HW + 0.012;
    inner.absarc(hw3 - r2, 0, r2, -Math.PI / 2, Math.PI / 2, false);
    inner.absarc(-hw3 + r2, 0, r2, Math.PI / 2, (Math.PI * 3) / 2, false);
    pill.holes.push(inner);
  }
  const glowRing = new THREE.Mesh(new THREE.ShapeGeometry(pill, 32), new THREE.MeshBasicMaterial({ color: VIOLET }));
  glowRing.position.z = PZ + 0.032;
  root.add(glowRing);
  const logo = new THREE.Mesh(
    new THREE.PlaneGeometry(0.4, 0.08),
    new THREE.MeshBasicMaterial({
      transparent: true,
      map: canvasTexture(300, 60, (x, w, h) => {
        x.fillStyle = '#2A2140';
        x.font = '700 34px system-ui, sans-serif';
        x.textAlign = 'center';
        x.fillText('ZERO · AI', w / 2, h / 2 + 11);
      }),
    }),
  );
  logo.position.set(0, TOP + 0.13, PZ + 0.032);
  root.add(logo);
  const dots: THREE.MeshBasicMaterial[] = [];
  for (let i = 0; i < 5; i++) {
    const m = new THREE.MeshBasicMaterial({ color: VIOLET });
    const d = new THREE.Mesh(new THREE.CircleGeometry(0.012, 12), m);
    d.position.set(-0.08 + i * 0.04, F - 0.11, PZ + 0.032);
    root.add(d);
    dots.push(m);
  }

  /* ---------- tavan halka lambası ---------- */
  const ringLampMat = new THREE.MeshBasicMaterial({ color: '#EFE8FF' });
  const ringLamp = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.008, 6, 40), ringLampMat);
  ringLamp.rotation.x = Math.PI / 2;
  ringLamp.position.set(-0.05, TOP - 0.03, ZC);
  root.add(ringLamp);

  /* ---------- orta: cam tank + sinir küresi ---------- */
  const TX = -0.05;
  const TZ = ZC + 0.02;
  bake.put(mWhite, new THREE.CylinderGeometry(0.11, 0.12, 0.06, 32), TX, F + 0.03, TZ);
  bake.put(mVio, new THREE.TorusGeometry(0.105, 0.005, 6, 40), TX, F + 0.062, TZ, Math.PI / 2);
  bake.put(mWhite, new THREE.CylinderGeometry(0.11, 0.105, 0.03, 32), TX, F + 0.33, TZ);
  const tank = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.1, 0.24, 32, 1, true),
    new THREE.MeshStandardMaterial({
      color: '#E6DEFF',
      transparent: true,
      opacity: 0.18,
      roughness: 0.05,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  tank.position.set(TX, F + 0.18, TZ);
  tank.renderOrder = 2;
  root.add(tank);
  const brain = new THREE.Group();
  brain.position.set(TX, F + 0.18, TZ);
  root.add(brain);
  const ico = new THREE.IcosahedronGeometry(0.065, 1);
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(ico),
    new THREE.LineBasicMaterial({ color: VIOLET, transparent: true, opacity: 0.8 }),
  );
  brain.add(edges);
  const pos = ico.getAttribute('position');
  const uniq: THREE.Vector3[] = [];
  for (let i = 0; i < pos.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(pos, i);
    if (!uniq.some((u) => u.distanceToSquared(v) < 1e-6)) uniq.push(v);
  }
  const nodeMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.007, 8, 6),
    new THREE.MeshBasicMaterial({ color: '#fff' }),
    uniq.length,
  );
  {
    const d = new THREE.Object3D();
    uniq.forEach((u, i) => {
      d.position.copy(u);
      d.updateMatrix();
      nodeMesh.setMatrixAt(i, d.matrix);
    });
  }
  brain.add(nodeMesh);
  const coreMat = new THREE.MeshBasicMaterial({ color: PINK, transparent: true, opacity: 0.9 });
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.025, 16, 12), coreMat);
  brain.add(core);
  const brainH = halo(VIOLET, 0.35, 0.3);
  brainH.position.copy(brain.position);
  root.add(brainH);
  const tankCone = lightCone(VIOLET, 0.09, 0.09, 0.22);
  tankCone.cone.position.copy(brain.position);
  root.add(tankCone.cone);
  // tank tabanından kablolar
  for (const s of [-1, 1]) {
    const pts = [
      new THREE.Vector3(TX + s * 0.1, F + 0.01, TZ),
      new THREE.Vector3(TX + s * 0.2, F + 0.005, TZ - 0.05),
      new THREE.Vector3(TX + s * 0.26, F + 0.005, ZB + 0.04),
    ];
    bake.put(mDark, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.006, 6));
  }

  /* ---------- sol: terminal ---------- */
  const termC = liveCanvas(256, 240);
  const KX = -0.35;
  const KZ = ZB + 0.11;
  bake.put(mWhite, rbox(0.18, 0.012, 0.1, 0.004), KX, F + 0.13, KZ);
  bake.put(mGrey, rbox(0.16, 0.13 - 0.006, 0.08, 0.008), KX, F + 0.062, KZ - 0.005);
  bake.put(mDark, rbox(0.17, 0.155, 0.01, 0.006), KX, F + 0.24, KZ - 0.03, -0.12);
  bake.put(mGrey, rbox(0.01, 0.04, 0.01, 0.003), KX, F + 0.15, KZ - 0.035);
  const term = new THREE.Mesh(new THREE.PlaneGeometry(0.158, 0.145), termC.mat);
  term.position.set(KX, F + 0.24, KZ - 0.024);
  term.rotation.x = -0.12;
  root.add(term);
  bake.put(mGrey, rbox(0.12, 0.005, 0.035, 0.002), KX, F + 0.139, KZ + 0.025);

  /* ---------- arka duvar: attention haritası ---------- */
  const attnC = liveCanvas(192, 192);
  const attn = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), attnC.mat);
  attn.position.set(0.22, 0.06, ZB + 0.008);
  root.add(attn);
  bake.put(mDark, rbox(0.215, 0.215, 0.008, 0.006), 0.22, 0.06, ZB + 0.002);

  /* ---------- sağ: robot kol ---------- */
  const AX = 0.34;
  const AZ = ZC + 0.08;
  bake.put(mDark, new THREE.CylinderGeometry(0.045, 0.05, 0.03, 20), AX, F + 0.015, AZ);
  const armYaw = new THREE.Group();
  armYaw.position.set(AX, F + 0.03, AZ);
  root.add(armYaw);
  armYaw.add(new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.035, 0.04, 16).translate(0, 0.02, 0), mWhite));
  const sh = new THREE.Group();
  sh.position.y = 0.05;
  armYaw.add(sh);
  sh.add(new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 10), mVio));
  sh.add(new THREE.Mesh(rbox(0.03, 0.13, 0.03, 0.012).translate(0, 0.065, 0), mWhite));
  const el = new THREE.Group();
  el.position.y = 0.13;
  sh.add(el);
  el.add(new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), mVio));
  el.add(new THREE.Mesh(rbox(0.024, 0.1, 0.024, 0.01).translate(0, 0.05, 0), mWhite));
  const wr = new THREE.Group();
  wr.position.y = 0.1;
  el.add(wr);
  wr.add(new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 12), mDark));
  const fingA = new THREE.Mesh(rbox(0.006, 0.03, 0.012, 0.003).translate(0, 0.015, 0), mGrey);
  const fingB = fingA.clone();
  fingA.position.set(-0.008, 0.01, 0);
  fingB.position.set(0.008, 0.01, 0);
  wr.add(fingA, fingB);

  /* ---------- tepe: sade robot ---------- */
  const RF = frame(V(0.12, 1, 0.12), 0.95, new THREE.Vector3(0, 0, -1));
  const bot = new THREE.Group();
  place(bot, RF);
  root.add(bot);
  // robotu yüzeye oturt: yerel z = dışa, y = ileri; gövdeyi döndür ki "yukarı" z olsun
  const botBody = new THREE.Group();
  botBody.rotation.x = Math.PI / 2; // y(gövde yukarı) -> z(dışa)
  bot.add(botBody);
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.06, 8, 20), mWhite);
  torso.position.y = 0.12;
  botBody.add(torso);
  const head = new THREE.Group();
  head.position.y = 0.26;
  botBody.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.075, 24, 18), mWhite);
  skull.scale.set(1.15, 0.9, 1);
  head.add(skull);
  const visor = new THREE.Mesh(
    new THREE.SphereGeometry(0.0765, 24, 12, Math.PI * 0.18, Math.PI * 0.64, Math.PI * 0.32, Math.PI * 0.36),
    new THREE.MeshStandardMaterial({ color: '#141022', roughness: 0.15, metalness: 0.3 }),
  );
  visor.scale.set(1.15, 0.9, 1);
  head.add(visor);
  const faceC = liveCanvas(128, 48);
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(0.13, 0.049),
    new THREE.MeshBasicMaterial({ map: faceC.tex, transparent: true, depthWrite: false }),
  );
  face.position.set(0, 0, 0.081);
  head.add(face);
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.05, 4), mGrey);
  ant.position.y = 0.09;
  head.add(ant);
  const antTipMat = new THREE.MeshBasicMaterial({ color: PINK });
  const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.01, 10, 8), antTipMat);
  antTip.position.y = 0.118;
  head.add(antTip);
  const antH = halo(PINK, 0.1, 0);
  antH.position.y = 0.118;
  head.add(antH);
  const legs: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(s * 0.035, 0.06, 0.04);
    botBody.add(hip);
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.016, 0.06, 4, 10).translate(0, -0.04, 0), mGrey);
    hip.add(leg);
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), mWhite);
    foot.scale.set(1, 0.7, 1.3);
    foot.position.set(0, -0.085, 0.008);
    hip.add(foot);
    hip.rotation.x = -1.3;
    legs.push(hip);
  }
  const arms: THREE.Group[] = [];
  for (const s of [-1, 1]) {
    const shd = new THREE.Group();
    shd.position.set(s * 0.08, 0.15, 0);
    botBody.add(shd);
    shd.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.06, 4, 10).translate(0, -0.04, 0), mGrey));
    shd.rotation.z = s * 0.25;
    arms.push(shd);
  }

  /* ---------- token halkası (tek parça, döner) ---------- */
  const TOKENS = [
    '▁the',
    'ze',
    'ro',
    '▁learns',
    '▁AI',
    '▁kod',
    'lar',
    '▁model',
    '▁ve',
    '▁sen',
    '▁token',
    'ize',
    '▁data',
    '▁bir',
    '▁soru',
    '▁?',
    '▁yeni',
    '▁fikir',
    '▁öğren',
    '!',
  ];
  const NTk = TOKENS.length;
  const atlas = canvasTexture(512, 512, (x) => {
    const cell = 128;
    TOKENS.forEach((tk, i) => {
      const cx = (i % 4) * cell;
      const cy = Math.floor(i / 4) * (512 / 5);
      x.fillStyle = i % 3 === 0 ? '#2A1F48' : i % 3 === 1 ? '#3B2468' : '#1F2A48';
      x.fillRect(cx + 2, cy + 2, cell - 4, 512 / 5 - 4);
      x.strokeStyle = i % 3 === 1 ? PINK : VIOLET;
      x.lineWidth = 4;
      x.strokeRect(cx + 4, cy + 4, cell - 8, 512 / 5 - 8);
      x.fillStyle = '#F2ECFF';
      x.font = 'bold 30px monospace';
      x.textAlign = 'center';
      x.fillText(tk, cx + cell / 2, cy + 512 / 10 + 10);
    });
  });
  const tokParts: THREE.BufferGeometry[] = [];
  const ringRad = 1.34;
  TOKENS.forEach((_, i) => {
    const g = new THREE.BoxGeometry(0.16, 0.08, 0.012);
    const uv = g.getAttribute('uv');
    const u0 = (i % 4) / 4;
    const v0 = 1 - (Math.floor(i / 4) + 1) / 5;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, u0 + uv.getX(k) * 0.25, v0 + uv.getY(k) * 0.2);
    const a = (i / NTk) * Math.PI * 2;
    const m = new THREE.Matrix4().lookAt(
      new THREE.Vector3(Math.cos(a), 0, Math.sin(a)),
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 1, 0),
    );
    m.setPosition(Math.cos(a) * ringRad, 0, Math.sin(a) * ringRad);
    g.applyMatrix4(m);
    tokParts.push(g);
  });
  const tokGeo = mergeGeometries(tokParts, false)!;
  const ringG = new THREE.Group();
  ringG.rotation.set(0.3, 0, 0.18);
  root.add(ringG);
  const tokMat = new THREE.MeshStandardMaterial({
    map: atlas,
    emissiveMap: atlas,
    emissive: '#FFFFFF',
    emissiveIntensity: 0.35,
    roughness: 0.4,
  });
  const tokRing = new THREE.Mesh(tokGeo, tokMat);
  ringG.add(tokRing);
  const track = new THREE.Mesh(
    new THREE.TorusGeometry(ringRad, 0.004, 4, 128),
    new THREE.MeshBasicMaterial({ color: VIOLET, transparent: true, opacity: 0.5 }),
  );
  track.rotation.x = Math.PI / 2;
  ringG.add(track);
  const spark = halo(PINK, 0.2, 0.5);
  ringG.add(spark);

  /* ---------- yörünge: sensör küresi ---------- */
  const orb = new THREE.Group();
  root.add(orb);
  orb.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 14), mWhite));
  const lensMat = new THREE.MeshBasicMaterial({ color: CYAN });
  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.022, 20), lensMat);
  lens.position.z = 0.059;
  orb.add(lens);
  const lensRing = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.006, 6, 24), mDark);
  lensRing.position.z = 0.056;
  orb.add(lensRing);
  const orbH = halo(CYAN, 0.12, 0.3);
  orbH.position.z = 0.065;
  orb.add(orbH);
  const orbRing = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.004, 4, 40), mVio);
  orbRing.rotation.x = 1.2;
  orb.add(orbRing);

  bake.build(root);

  /* ================= durum ================= */
  const DUR = 4;
  const shot = new OneShot(DUR);
  let replyI = 0;
  let nTok = REPLIES[0].length;
  let tokAcc = 0;
  let termAcc = 1;
  let attnAcc = 1;
  let faceAcc = 1;
  let brainA = 0;
  let ringA = 0;
  let idleGen = 0;
  const probs = [0.62, 0.21, 0.1, 0.07];
  const tmp = new THREE.Vector3();
  const nodeC = new THREE.Color();
  const cV = new THREE.Color(VIOLET);
  const cP = new THREE.Color(PINK);
  const cW = new THREE.Color('#FFFFFF');

  const show = aiShow(root);
  return {
    group,
    poke() {
      shot.start();
      replyI = (replyI + 1) % REPLIES.length;
      nTok = 0;
      tokAcc = 0;
    },
    update(s) {
      const { dt, t, night, reduce } = s;
      const hv = s.hover;
      const rm = reduce ? 0.2 : 1;
      const p = shot.tick(dt);
      const poking = p >= 0;
      const tau = poking ? p * DUR : -1;
      const boost = poking ? smooth(0, 0.4, tau) * (1 - smooth(3.0, 4.0, tau)) : 0;
      const speed = 1 + hv * 0.8 + boost * 2;

      // token üretimi
      const reply = REPLIES[replyI];
      if (poking || nTok < reply.length) {
        tokAcc += dt;
        if (tokAcc > (poking ? 0.22 : 0.4) && nTok < reply.length) {
          tokAcc = 0;
          nTok++;
          for (let i = 0; i < 4; i++) probs[i] = Math.random();
          probs.sort((a, b) => b - a);
          const sum = probs.reduce((a, b) => a + b, 0);
          for (let i = 0; i < 4; i++) probs[i] /= sum;
        }
      } else {
        idleGen += dt * speed;
        if (idleGen > 9) {
          idleGen = 0;
          replyI = (replyI + 1) % REPLIES.length;
          nTok = 0;
        }
      }
      termAcc += dt;
      if (termAcc > 0.1) {
        termAcc = 0;
        drawTerm(termC.x, termC.w, termC.h, REPLIES[replyI], nTok, t, probs);
        termC.tex.needsUpdate = true;
      }
      attnAcc += dt;
      if (attnAcc > 0.15) {
        attnAcc = 0;
        drawAttn(attnC.x, attnC.w, attnC.h, t * speed, boost);
        attnC.tex.needsUpdate = true;
      }
      termC.mat.color.setScalar(0.85 + night * 0.15);
      attnC.mat.color.setScalar(0.85 + night * 0.15);

      // sinir küresi
      brainA += dt * (0.4 + hv * 0.6 + boost * 4) * rm;
      brain.rotation.set(brainA * 0.4, brainA, 0);
      core.scale.setScalar(1 + Math.sin(t * 3) * 0.12 + boost * 0.4);
      coreMat.opacity = 0.6 + night * 0.3 + boost * 0.1;
      uniq.forEach((u, i) => {
        const k = Math.sin(t * 4 * speed + u.x * 40 + u.y * 30) * 0.5 + 0.5;
        nodeC
          .copy(cV)
          .lerp(cP, k)
          .lerp(cW, boost * 0.5);
        nodeMesh.setColorAt(i, nodeC);
      });
      nodeMesh.instanceColor!.needsUpdate = true;
      (brainH.material as THREE.SpriteMaterial).opacity = 0.08 + night * 0.35 + boost * 0.3;
      tankCone.m.opacity = 0.03 + night * 0.08 + boost * 0.08;
      ringLampMat.color.set('#EFE8FF').multiplyScalar(0.7 + night * 0.3);

      // gövde sinir ağı: sinyal dalgası
      hullMat.emissiveIntensity =
        0.55 + night * 0.35 + (poking ? Math.max(0, Math.sin(tau * 6)) * boost * 0.5 : 0) + hv * 0.1;
      glowRing.material.color
        .copy(cV)
        .lerp(cP, boost * (0.5 + 0.5 * Math.sin(t * 8)))
        .multiplyScalar(0.75 + night * 0.25);
      dots.forEach((m, i) => {
        const on = poking
          ? Math.floor(tau * 6) % 5 === i
            ? 1
            : 0.25
          : 0.35 + 0.65 * (Math.sin(t * 2 - i * 0.7) * 0.5 + 0.5);
        m.color.copy(cV).multiplyScalar(0.3 + on * 0.7);
      });

      // robot kol: boşta yavaş arama, tıklamada selam
      const wave = poking ? smooth(0.2, 0.7, tau) * (1 - smooth(2.6, 3.4, tau)) : 0;
      armYaw.rotation.y = Math.sin(t * 0.5 * rm) * 0.6 * (1 - wave) + wave * 0.6;
      sh.rotation.z = 0.5 + Math.sin(t * 0.7 * rm) * 0.15 - wave * 0.4;
      el.rotation.z = -1.1 + Math.sin(t * 0.9 * rm) * 0.2 + wave * (0.8 + Math.sin(tau * 10) * 0.3);
      wr.rotation.y = t * 0.8 * rm;
      const grip = 0.5 + 0.5 * Math.sin(t * 1.5);
      fingA.position.x = -0.005 - grip * 0.005;
      fingB.position.x = 0.005 + grip * 0.005;

      // tepedeki robot
      legs.forEach((l, k) => (l.rotation.x = -1.3 + Math.sin(t * 2.4 * rm + k * Math.PI) * 0.25 * rm));
      arms.forEach((a, k) => (a.rotation.x = Math.sin(t * 1.2 + k) * 0.1 * rm - (poking && k === 1 ? wave * 2.2 : 0)));
      head.rotation.y = Math.sin(t * 0.4) * 0.5 * rm + (poking ? Math.sin(tau * 3) * 0.3 * boost : 0);
      head.rotation.z = Math.sin(t * 0.6) * 0.08 * rm;
      faceAcc += dt;
      if (faceAcc > 0.08) {
        faceAcc = 0;
        const x = faceC.x;
        x.clearRect(0, 0, 128, 48);
        const blink = Math.sin(t * 0.9) > 0.97;
        if (poking && tau < 2.6) {
          for (let i = 0; i < 3; i++) {
            x.fillStyle = Math.floor(tau * 5) % 3 === i ? PINK : '#6E5AAE';
            x.beginPath();
            x.arc(40 + i * 24, 24, 7, 0, Math.PI * 2);
            x.fill();
          }
        } else {
          x.fillStyle = CYAN;
          x.shadowColor = CYAN;
          x.shadowBlur = 8;
          const eh = blink ? 3 : 14;
          x.fillRect(28, 24 - eh / 2, 22, eh);
          x.fillRect(78, 24 - eh / 2, 22, eh);
          x.shadowBlur = 0;
        }
        faceC.tex.needsUpdate = true;
      }
      antTipMat.color.set(PINK).multiplyScalar(0.5 + 0.5 * Math.sin(t * 3));
      (antH.material as THREE.SpriteMaterial).opacity = (0.05 + night * 0.4) * (0.5 + 0.5 * Math.sin(t * 3));

      // token halkası
      ringA += dt * (0.08 + hv * 0.08 + boost * 0.6) * rm;
      tokRing.rotation.y = -ringA;
      tokMat.emissiveIntensity = 0.25 + night * 0.35 + boost * 0.3;
      const sa = -t * 0.9;
      spark.position.set(Math.cos(sa) * ringRad, 0, Math.sin(sa) * ringRad);
      (spark.material as THREE.SpriteMaterial).opacity = 0.1 + night * 0.4 + boost * 0.3;

      // sensör küresi
      const oa = t * 0.3 * rm + 1.5;
      orb.position.set(Math.cos(oa) * 1.2, 0.55 + Math.sin(t * 0.9) * 0.06, Math.sin(oa) * 1.2);
      if (s.camera) {
        tmp.copy(s.camera.position);
        orb.lookAt(tmp);
      }
      orbRing.rotation.z = t * 1.5 * rm;
      lensMat.color.set(CYAN).lerp(cP, boost);
      (orbH.material as THREE.SpriteMaterial).opacity = 0.1 + night * 0.4;

      show(tau, s);
      bodyMotion(root, t, tau, rm, reduce, -0.25, 0.1);
    },
  };
}
