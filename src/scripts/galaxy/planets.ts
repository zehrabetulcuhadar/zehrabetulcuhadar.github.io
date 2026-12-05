import * as THREE from 'three';
import { CHARACTERS, CHARACTER_KEYS } from './characters';
import type { Character } from './characters/kit';
import { planetVertex, planetFragment, atmosphereFragment, ringVertex, ringFragment } from './shaders';
import { DOT } from './sky';

const SURFACES = { bands: 0, rocky: 1, swirl: 2, ice: 3, lava: 4 } as const;
export type Surface = keyof typeof SURFACES;

export interface PlanetOptions {
  key: string;
  name: string;
  color: string;
  surface: Surface;
  orbit: number;
  size: number;
  speed: number;
  phase: number;
  y?: number;
  ring?: boolean;
  posts?: string[];
  /** Kodla kurulmuş karakter (characters/ içindeki anahtar). Varsa küre yerine o görünür. */
  char?: string;
  /** Komşu gezegen: site.ts'teki `neighbors` kimliği. */
  nb?: string;
}

export interface PlanetBody {
  opts: PlanetOptions;
  pivot: THREE.Object3D;
  holder: THREE.Object3D;
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  atmosphere: THREE.Mesh;
  ring?: THREE.Mesh;
  orbitLine: THREE.Line;
  /** Yazı yıldızları: konum/ölçek taşıyan boş nesneler; çizimi tek bir InstancedMesh yapar (100 yazıda bile tek çizim çağrısı). */
  stars: THREE.Object3D[];
  starMesh?: THREE.InstancedMesh;
  spokes?: THREE.LineSegments;
  chain?: THREE.LineSegments;
  /** Yıldız haleleri (tek çizim) ve üzerine gelince gezegenden yıldızlara akan ışık kıvılcımları. */
  glow?: THREE.Points;
  sparks?: THREE.Points;
  sparkT: number;
  hover: number;
  label: HTMLElement;
  character?: Character;
  charWrap?: THREE.Object3D;
  charHover: number;
  /** Karakter sonradan kurulacaksa: kurar ve gezegeni görünür yapar (açılışta sayfa donmasın diye). */
  attach?: () => void;
  /** Karakterin belirme ilerlemesi (0 → 1): kurulunca küçükten büyüyerek gelir. */
  appear: number;
}

const LIGHT = new THREE.Vector3(-0.6, 0.8, 0.5);
/** Yazı yıldızı: içbükey kenarlı, dört kollu, kenarları pahlı ince bir ışıltı (✦). */
const starGeo = (() => {
  const s = new THREE.Shape();
  const R = 0.17;
  const r = 0.045;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 2;
    const rr = i % 2 ? r : i % 4 === 0 ? R : R * 0.78;
    const x = Math.cos(a) * rr;
    const y = Math.sin(a) * rr;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, {
    depth: 0.02,
    bevelEnabled: true,
    bevelSize: 0.018,
    bevelThickness: 0.022,
    bevelSegments: 1,
  });
  g.translate(0, 0, -0.01);
  g.computeVertexNormals();
  return g;
})();
const tmpM = new THREE.Matrix4();
const tmpS = new THREE.Vector3();

export function createPlanet(
  parent: THREE.Object3D,
  o: PlanetOptions,
  labelLayer: HTMLElement,
  defer = false,
): PlanetBody {
  const pivot = new THREE.Object3D();
  pivot.rotation.y = o.phase;
  parent.add(pivot);

  const holder = new THREE.Object3D();
  holder.position.set(o.orbit, o.y ?? 0, 0);
  pivot.add(holder);

  const color = new THREE.Color(o.color);
  const hsl = { h: 0, s: 0, l: 0 };
  color.getHSL(hsl);
  const shade = new THREE.Color().setHSL((hsl.h + 0.97) % 1, Math.min(1, hsl.s * 0.9), hsl.l * 0.62);

  const material = new THREE.ShaderMaterial({
    vertexShader: planetVertex,
    fragmentShader: planetFragment,
    uniforms: {
      uColor: { value: color },
      uShade: { value: shade },
      uLight: { value: LIGHT },
      uTime: { value: 0 },
      uSurface: { value: SURFACES[o.surface] },
      uNight: { value: 0 },
      uGlow: { value: 0 },
      uSeed: { value: Math.random() * 10 },
    },
  });
  // karakterli gezegende küre görünmez (yalnızca fareyle seçmek için durur): az parçalı olması yeter
  const plain = !(o.char && CHARACTER_KEYS.has(o.char));
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(o.size, plain ? 64 : 16, plain ? 64 : 12), material);
  mesh.rotation.z = 0.25;
  holder.add(mesh);

  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(o.size * 1.18, plain ? 48 : 12, plain ? 48 : 8),
    new THREE.ShaderMaterial({
      vertexShader: planetVertex,
      fragmentShader: atmosphereFragment,
      uniforms: { uColor: { value: color.clone().lerp(new THREE.Color('#ffffff'), 0.35) }, uStrength: { value: 0.6 } },
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
    }),
  );
  holder.add(atmosphere);

  let ring: THREE.Mesh | undefined;
  if (o.ring) {
    const inner = o.size * 1.45,
      outer = o.size * 2.3;
    ring = new THREE.Mesh(
      new THREE.RingGeometry(inner, outer, 128),
      new THREE.ShaderMaterial({
        vertexShader: ringVertex,
        fragmentShader: ringFragment,
        uniforms: {
          uColor: { value: color },
          uInner: { value: inner },
          uOuter: { value: outer },
          uOpacity: { value: 0.85 },
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    ring.rotation.x = Math.PI / 2.25;
    ring.rotation.y = 0.25;
    holder.add(ring);
  }

  // yörünge çizgisi (kesikli, kalem çizgisi gibi)
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 256; i++) {
    const a = (i / 256) * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(a) * o.orbit, o.y ?? 0, Math.sin(a) * o.orbit));
  }
  const orbitLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(pts),
    new THREE.LineDashedMaterial({ color: '#4a3a55', transparent: true, opacity: 0.3, dashSize: 0.32, gapSize: 0.22 }),
  );
  orbitLine.computeLineDistances();
  parent.add(orbitLine);

  // yazılar = gezegenin etrafındaki yıldızlar + üzerine gelince çizilen bağlantı çizgileri
  const stars: THREE.Object3D[] = [];
  let starMesh: THREE.InstancedMesh | undefined;
  let spokes: THREE.LineSegments | undefined;
  let chain: THREE.LineSegments | undefined;
  let glow: THREE.Points | undefined;
  let sparks: THREE.Points | undefined;
  if (o.posts?.length) {
    const n = o.posts.length;
    // Yazı sayısı arttıkça yıldızlar tek sıra halinde dışarı taşmaz: gezegenin etrafında
    // altın açıyla dizilen bir yıldız kuşağı oluşur. Kuşağın genişliği sınırlıdır, yıldızlar küçülür.
    const r0 = o.size * 2.3;
    const spread = Math.min(2.3, 0.62 * Math.sqrt(n));
    const k = n <= 8 ? 1 : Math.max(0.5, 1 - (n - 8) * 0.0075);
    starMesh = new THREE.InstancedMesh(
      starGeo,
      new THREE.MeshStandardMaterial({
        color: '#E3A93B',
        emissive: '#B8791C',
        emissiveIntensity: 0.45,
        metalness: 0.55,
        roughness: 0.28,
        flatShading: true,
        transparent: true,
      }),
      n,
    );
    starMesh.frustumCulled = false;
    holder.add(starMesh);
    for (let i = 0; i < n; i++) {
      const a = n <= 8 ? (i / n) * Math.PI * 2 + o.phase : i * 2.39996 + o.phase;
      const r = r0 + spread * Math.sqrt((i + 0.5) / n);
      const star = new THREE.Object3D();
      star.position.set(Math.cos(a) * r, o.size * (n <= 8 ? 0.6 : 0.42) * Math.sin(a * 1.7 + i), Math.sin(a) * r);
      star.userData.k = k * (0.85 + ((i * 7) % 5) * 0.075);
      holder.add(star);
      stars.push(star);
    }
    const mk = (c: THREE.ColorRepresentation) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3));
      const l = new THREE.LineSegments(
        g,
        new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false }),
      );
      holder.add(l);
      return l;
    };
    spokes = mk(o.color);
    chain = mk('#E3A93B');
    const pts = (count: number, size: number, color: string) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
      const p = new THREE.Points(
        g,
        new THREE.PointsMaterial({
          map: DOT,
          color,
          size,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      p.frustumCulled = false;
      holder.add(p);
      return p;
    };
    glow = pts(n, 0.9, '#FFC65C');
    sparks = pts(n, 0.35, '#FFF1C8');
  }

  const label = document.createElement('div');
  label.className = 'planet-label';
  label.textContent = o.name;
  label.style.setProperty('--c', o.color);
  labelLayer.appendChild(label);

  const body: PlanetBody = {
    opts: o,
    pivot,
    holder,
    mesh,
    material,
    atmosphere,
    ring,
    orbitLine,
    stars,
    starMesh,
    spokes,
    chain,
    glow,
    sparks,
    sparkT: 0,
    hover: 0,
    label,
    charHover: 0,
    appear: 1,
  };
  mesh.userData.body = body;

  // karakter: küre görünmez olur ama fareyle seçmek için yerinde (biraz büyütülmüş) kalır
  const attach = () => {
    body.attach = undefined;
    holder.visible = true;
    label.classList.remove('pending');
    const make = o.char ? CHARACTERS[o.char] : undefined;
    let character: Character | undefined;
    try {
      character = make?.();
    } catch (e) {
      console.error(`karakter kurulamadı: ${o.char}`, e); // bozuk bir karakter tüm galaksiyi düşürmesin
    }
    if (!character) return;
    // karakter kendi grubunu serbestçe oynatabilsin diye ölçek ayrı bir kapta
    const wrap = new THREE.Group();
    wrap.scale.setScalar(o.size);
    wrap.add(character.group);
    holder.add(wrap);
    body.character = character;
    body.charWrap = wrap;
    material.visible = false;
    mesh.scale.setScalar(1.35);
    atmosphere.visible = false;
    if (ring) ring.visible = false;
  };
  if (defer && o.char && CHARACTER_KEYS.has(o.char)) {
    // sonra kurulacak: o zamana kadar gezegen ve etiketi gizli kalır, kurulunca küçükten büyüyerek belirir
    holder.visible = false;
    label.classList.add('pending');
    body.appear = 0;
    body.attach = attach;
  } else attach();
  return body;
}

/** Üzerine gelince yıldızlar sırayla gezegene, sonra birbirine bağlanır. */
export function animateConnections(b: PlanetBody, target: number, dt: number, reduce: boolean) {
  if (!b.spokes || !b.chain) return;
  b.hover += (target - b.hover) * Math.min(1, dt * (target ? 3 : 5));
  if (reduce) b.hover = target;
  const h = b.hover,
    n = b.stars.length;
  b.sparkT += dt * (reduce ? 0 : 0.55);
  const sp = b.spokes.geometry.attributes.position as THREE.BufferAttribute;
  const ch = b.chain.geometry.attributes.position as THREE.BufferAttribute;
  for (let j = 0; j < n; j++) {
    const s = b.stars[j].position;
    const t = Math.min(1, Math.max(0, h * 1.7 - j * Math.min(0.12, 0.7 / n)));
    sp.setXYZ(j * 2, 0, 0, 0);
    sp.setXYZ(j * 2 + 1, s.x * t, s.y * t, s.z * t);
    const nx = b.stars[(j + 1) % n].position;
    const c = Math.min(1, Math.max(0, h * 2 - 1));
    ch.setXYZ(j * 2, s.x, s.y, s.z);
    ch.setXYZ(j * 2 + 1, s.x + (nx.x - s.x) * c, s.y + (nx.y - s.y) * c, s.z + (nx.z - s.z) * c);
    b.stars[j].scale.setScalar((1 + h * (n > 8 ? 0.5 : 1.1)) * (b.stars[j].userData.k as number));
  }
  sp.needsUpdate = true;
  ch.needsUpdate = true;
  (b.spokes.material as THREE.LineBasicMaterial).opacity = h * (n > 8 ? 0.28 : 0.9);
  (b.chain.material as THREE.LineBasicMaterial).opacity = n > 1 ? h * (n > 8 ? 0.14 : 0.5) : 0;
  b.material.uniforms.uGlow.value = h;
}

/**
 * Yıldızların konum/ölçek/dönüşünü tek çizim çağrılı kümeye aktarır (her karede).
 * Ayrıca: hafif bir pırıltı (ölçek nabzı), geceye göre güçlenen haleler ve üzerine gelince
 * gezegenden her yıldıza doğru akan küçük ışık kıvılcımları.
 */
export function syncStars(b: PlanetBody) {
  if (!b.starMesh) return;
  const t = performance.now() / 1000;
  const n = b.stars.length;
  const night = b.material.uniforms.uNight.value as number;
  let minK = Infinity;
  for (let j = 0; j < n; j++) {
    const st = b.stars[j];
    minK = Math.min(minK, st.scale.x / (st.userData.k as number));
    const tw = 1 + 0.07 * Math.sin(t * 2.1 + j * 1.7);
    st.updateMatrix();
    tmpS.copy(st.scale).multiplyScalar(tw);
    tmpM.compose(st.position, st.quaternion, tmpS);
    b.starMesh.setMatrixAt(j, tmpM);
  }
  b.starMesh.instanceMatrix.needsUpdate = true;
  const inspecting = minK < 0.75;
  if (b.glow) {
    const gp = b.glow.geometry.attributes.position as THREE.BufferAttribute;
    for (let j = 0; j < n; j++) gp.setXYZ(j, b.stars[j].position.x, b.stars[j].position.y, b.stars[j].position.z);
    gp.needsUpdate = true;
    const gm = b.glow.material as THREE.PointsMaterial;
    gm.opacity = (0.06 + night * 0.4) * (inspecting ? 0.5 : 1) * (0.85 + b.hover * 0.3);
    gm.size = (n > 8 ? 0.6 : 0.9) * (inspecting ? 0.6 : 1 + b.hover * 0.4);
  }
  if (b.sparks) {
    const sp = b.sparks.geometry.attributes.position as THREE.BufferAttribute;
    for (let j = 0; j < n; j++) {
      const s = b.stars[j].position;
      const u = (b.sparkT + j * 0.137) % 1;
      const e = u * u * (3 - 2 * u);
      sp.setXYZ(j, s.x * e, s.y * e, s.z * e);
    }
    sp.needsUpdate = true;
    const sm = b.sparks.material as THREE.PointsMaterial;
    sm.opacity = inspecting ? 0 : Math.max(0, b.hover * 1.4 - 0.4) * (0.35 + night * 0.55) * (n > 8 ? 0.6 : 1);
  }
}
