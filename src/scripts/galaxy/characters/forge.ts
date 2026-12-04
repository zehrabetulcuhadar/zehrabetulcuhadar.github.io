import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { DOT } from '../sky';

/**
 * Detaylı ("dünya küre") gezegenler için ortak atölye araçları.
 * Gezegen = dokulu bir küre + ön yüzüne oyulmuş küçük bir oda (diorama) + dışında konuya ait parçalar.
 * Statik parçalar Baker ile malzeme başına tek çizim çağrısında birleşir; hareketli parçalar ayrı kalır.
 */

type Part = { g: THREE.BufferGeometry; m: THREE.Matrix4 };

/** Aynı malzemeli statik parçaları tek çizim çağrısında birleştirir; frame ile yerel koordinatlarda yerleştirir. */
export class Baker {
  bins = new Map<THREE.Material, Part[]>();
  frame = new THREE.Matrix4();
  private tmp = new THREE.Object3D();
  put(
    mat: THREE.Material,
    g: THREE.BufferGeometry,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
    s: number | [number, number, number] = 1,
  ) {
    const o = this.tmp;
    o.position.set(x, y, z);
    o.rotation.set(rx, ry, rz);
    if (typeof s === 'number') o.scale.setScalar(s);
    else o.scale.set(s[0], s[1], s[2]);
    o.updateMatrix();
    this.putM(mat, g, this.frame.clone().multiply(o.matrix));
  }
  putM(mat: THREE.Material, g: THREE.BufferGeometry, m: THREE.Matrix4) {
    let arr = this.bins.get(mat);
    if (!arr) this.bins.set(mat, (arr = []));
    arr.push({ g, m });
  }
  build(parent: THREE.Object3D) {
    for (const [mat, parts] of this.bins) {
      const gs = parts.map(({ g, m }) => {
        const x = g.index ? g.toNonIndexed() : g.clone();
        x.applyMatrix4(m);
        for (const k of Object.keys(x.attributes))
          if (k !== 'position' && k !== 'normal' && k !== 'uv') x.deleteAttribute(k);
        if (!x.attributes.uv)
          x.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(x.attributes.position.count * 2), 2));
        return x;
      });
      const merged = mergeGeometries(gs, false);
      if (merged) parent.add(new THREE.Mesh(merged, mat));
    }
    this.bins.clear();
  }
}

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).normalize();

/** Yüzey çerçevesi: z = dışa doğru normal, y = "yukarı" ipucuna yakın, konum = yön * r. */
export function frame(dir: THREE.Vector3, r: number, up = new THREE.Vector3(0, 1, 0)) {
  const z = dir.clone().normalize();
  let x = new THREE.Vector3().crossVectors(up, z);
  if (x.lengthSq() < 1e-4) x = new THREE.Vector3(1, 0, 0);
  x.normalize();
  const y = new THREE.Vector3().crossVectors(z, x);
  const m = new THREE.Matrix4().makeBasis(x, y, z);
  m.setPosition(z.clone().multiplyScalar(r));
  return m;
}

/** Bir nesneyi yüzey çerçevesine oturtur. */
export function place(o: THREE.Object3D, m: THREE.Matrix4) {
  m.decompose(o.position, o.quaternion, o.scale);
  return o;
}

/** Tekrarlanabilir rastgele (dokular her açılışta aynı çıksın). */
export function rng(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Kenarları pahlı, z'de ortalanmış ekstrüzyon. */
export const extrude = (s: THREE.Shape, depth: number, bevel = 0.006, curve = 10) =>
  new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: curve,
  }).translate(0, 0, -depth / 2);

/** Köşeleri yuvarlak dikdörtgen yol (Shape ya da Path'e çizer). */
export function roundRect<T extends THREE.Path>(p: T, x: number, y: number, w: number, h: number, r: number) {
  p.moveTo(x + r, y);
  p.lineTo(x + w - r, y);
  p.quadraticCurveTo(x + w, y, x + w, y + r);
  p.lineTo(x + w, y + h - r);
  p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  p.lineTo(x + r, y + h);
  p.quadraticCurveTo(x, y + h, x, y + h - r);
  p.lineTo(x, y + r);
  p.quadraticCurveTo(x, y, x + r, y);
  return p;
}

/** Işık halesi (toplamalı, derinlik yazmaz). */
export function halo(color: THREE.ColorRepresentation, size: number, opacity = 0.5) {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: DOT,
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  s.scale.setScalar(size);
  s.renderOrder = 3;
  return s;
}

/** Işık konisi için aşağı doğru sönen dikey degrade (u boyunca sabit). */
let fadeTex: THREE.Texture | null = null;
export function fadeTexture() {
  if (fadeTex) return fadeTex;
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 128;
  const x = c.getContext('2d')!;
  const g = x.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 4, 128);
  fadeTex = new THREE.CanvasTexture(c);
  return fadeTex;
}

/**
 * Önü oyulmuş küre gövdesi: kutbu `dir` yönüne bakan, `capR` yarıçaplı ağzı açık küre.
 * Dokunun üstü (canvas y=0) ağzın çevresi, altı arka kutuptur.
 */
export function cutSphere(R: number, capR: number, dir: THREE.Vector3, wSeg = 64, hSeg = 36) {
  const th0 = Math.asin(capR / R) - 0.02;
  const g = new THREE.SphereGeometry(R, wSeg, hSeg, 0, Math.PI * 2, th0, Math.PI - th0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize()));
  return g;
}

/** Ekstrüzyon/şekil geometrisinin uv'sini düzlemsel (x,y) olarak yeniden eşler. */
export function planarUV(g: THREE.BufferGeometry, size: number, ox = 0.5, oy = 0.5) {
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / size + ox, pos.getY(i) / size + oy);
  uv.needsUpdate = true;
  return g;
}

/** Dokulu mat malzeme. */
export const texMat = (map: THREE.Texture, rough = 0.85, o: THREE.MeshStandardMaterialParameters = {}) =>
  new THREE.MeshStandardMaterial({ map, roughness: rough, metalness: 0, ...o });

/** Her karede yeniden çizilebilen canvas ekran. */
export function liveCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d')!;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshBasicMaterial({ map: tex });
  return { x, tex, mat, w, h };
}

/** Tek çizimde birçok küçük ampul + haleleri (renkleri her karede ayarlanır). */
export function bulbs(parent: THREE.Object3D, pts: THREE.Vector3[], r = 0.009, haloSize = 0.06) {
  const n = pts.length;
  const core = new THREE.InstancedMesh(
    new THREE.SphereGeometry(r, 8, 6),
    new THREE.MeshBasicMaterial({ color: '#fff' }),
    n,
  );
  const hl = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(haloSize, haloSize),
    new THREE.MeshBasicMaterial({ map: DOT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    n,
  );
  hl.renderOrder = 3;
  const d = new THREE.Object3D();
  pts.forEach((p, i) => {
    d.position.copy(p);
    d.updateMatrix();
    core.setMatrixAt(i, d.matrix);
    d.position.z += r * 1.2;
    d.updateMatrix();
    hl.setMatrixAt(i, d.matrix);
  });
  parent.add(core, hl);
  const c = new THREE.Color();
  const k = new THREE.Color(0, 0, 0);
  const dim = new THREE.Color();
  return {
    core,
    hl,
    /** level 0..1, night 0..1 */
    set(i: number, color: THREE.Color, level: number, night: number) {
      dim.copy(color).multiplyScalar(0.25);
      c.copy(dim).lerp(color, level);
      core.setColorAt(i, c);
      c.copy(k).lerp(color, level * (0.12 + night * 0.88));
      hl.setColorAt(i, c);
    },
    commit() {
      core.instanceColor!.needsUpdate = true;
      hl.instanceColor!.needsUpdate = true;
    },
  };
}

/** Işık konisi (aşağı doğru söner). */
export function lightCone(color: THREE.ColorRepresentation, rTop: number, rBot: number, h: number) {
  const m = new THREE.MeshBasicMaterial({
    color,
    map: fadeTexture(),
    transparent: true,
    opacity: 0.15,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, 24, 1, true), m);
  cone.renderOrder = 2;
  return { cone, m };
}

/**
 * Standart gövde + oyuk oda iskeleti. Ön yüz z = PZ düzleminde PR yarıçaplı disk; oda [−hw,hw]×[f,top]×[zb,PZ].
 * hole verilirse kapı/pencere biçimi odur (varsayılan yuvarlak köşeli dikdörtgen).
 */
export interface ShellOpts {
  R?: number;
  PR?: number;
  hw: number;
  f: number;
  top: number;
  zb: number;
  hull: THREE.Material;
  facade: THREE.Material;
  rim: THREE.Material;
  collar: THREE.Material;
  floor: THREE.Material;
  back: THREE.Material;
  left: THREE.Material;
  right?: THREE.Material;
  ceil: THREE.Material;
  corner?: number;
  facadeUV?: number;
}
export function shell(root: THREE.Object3D, bake: Baker, o: ShellOpts) {
  const R = o.R ?? 0.95;
  const PR = o.PR ?? 0.7;
  const PZ = Math.sqrt(R * R - PR * PR);
  const { hw, f, top, zb } = o;
  root.add(new THREE.Mesh(cutSphere(R, PR, new THREE.Vector3(0, 0, 1)), o.hull));
  const fs = new THREE.Shape();
  fs.absarc(0, 0, PR - 0.012, 0, Math.PI * 2, false);
  fs.holes.push(roundRect(new THREE.Path(), -hw, f, hw * 2, top - f, o.corner ?? 0.03));
  const fg = extrude(fs, 0.05, 0.008, 56);
  if (o.facadeUV) planarUV(fg, o.facadeUV);
  bake.put(o.facade, fg, 0, 0, PZ - 0.02);
  bake.put(o.rim, new THREE.TorusGeometry(PR - 0.004, 0.026, 10, 72), 0, 0, PZ - 0.012);
  bake.put(
    o.collar,
    new THREE.CylinderGeometry(PR + 0.004, PR + 0.004, 0.07, 64, 1, true),
    0,
    0,
    PZ - 0.05,
    Math.PI / 2,
  );
  const depth = PZ - zb;
  const zc = (PZ + zb) / 2;
  bake.put(o.floor, new THREE.PlaneGeometry(hw * 2, depth), 0, f, zc, -Math.PI / 2);
  bake.put(o.back, new THREE.PlaneGeometry(hw * 2, top - f), 0, (top + f) / 2, zb);
  bake.put(o.left, new THREE.PlaneGeometry(depth, top - f), -hw, (top + f) / 2, zc, 0, Math.PI / 2);
  bake.put(o.right ?? o.left, new THREE.PlaneGeometry(depth, top - f), hw, (top + f) / 2, zc, 0, -Math.PI / 2);
  bake.put(o.ceil, new THREE.PlaneGeometry(hw * 2, depth), 0, top, zc, Math.PI / 2);
  return { R, PR, PZ, depth, zc };
}

/** Ortak gövde hareketi: süzülme, hafif sallanma, tıklamada zıplama + esneme. */
export function bodyMotion(
  root: THREE.Object3D,
  t: number,
  tau: number,
  rm: number,
  reduce: boolean,
  yaw0: number,
  hopAt = 0,
) {
  const k = tau >= hopAt ? tau - hopAt : -1;
  const hop = k >= 0 ? Math.sin(Math.min(1, k / 0.8) * Math.PI) * 0.02 : 0;
  root.position.set(0, Math.sin(t * 0.88) * 0.025 * rm + hop * rm, 0);
  root.rotation.y = yaw0 + Math.sin(t * 0.29) * 0.15 * rm;
  root.rotation.x = Math.sin(t * 0.52) * 0.025 * rm;
  const sq = k >= 0 && !reduce ? Math.sin(Math.min(1, k / 0.4) * Math.PI) * 0.012 : 0;
  root.scale.set(1 + sq, 1 - sq, 1 + sq);
}

/** Basit duman/buhar topakları: tip noktasından yükselir. */
export function puffs(parent: THREE.Object3D, n: number, color = '#C9CDD6', r = 0.03) {
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 1, transparent: true, opacity: 0.85 });
  const ms = Array.from({ length: n }, () => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat);
    parent.add(m);
    return m;
  });
  return {
    mat,
    update(tip: THREE.Vector3, t: number, speed: number, rise = 0.35, drift = -0.1) {
      ms.forEach((m, k) => {
        const u = (t * 0.18 * speed + k / n) % 1;
        m.position.copy(tip);
        m.position.y += u * rise;
        m.position.x += Math.sin(u * 6 + k) * 0.03 + u * drift;
        m.scale.setScalar(Math.max(0.001, (0.5 + u * 1.5) * Math.sin(Math.min(1, u * 1.3) * Math.PI)));
      });
    },
  };
}
