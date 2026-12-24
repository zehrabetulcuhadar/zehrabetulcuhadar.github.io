/**
 * Commit gezegeni: modeli yükler, tüyle kaplar, planet.json'daki veriyi üstüne kurar ve hareket ettirir.
 *
 * Model (public/planet/planet.glb, color.webp, grow.webp, places.json) Blender'daki asıl gezegenden dışa aktarıldı;
 * tasma, ağaç, uydular, kelebekler ve ateş böcekleri burada veriden kurulur. Tuval saydamdır, arkada sitenin göğü durur.
 */
import {
  BufferGeometry,
  Color,
  CubeTexture,
  DirectionalLight,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  LinearFilter,
  LinearMipmapLinearFilter,
  Material,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PMREMGenerator,
  PerspectiveCamera,
  Quaternion,
  Raycaster,
  SRGBColorSpace,
  Scene,
  Spherical,
  Vector2,
  Vector3,
  WebGLRenderer,
  type InstancedBufferGeometry,
  type ShaderMaterial,
} from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'meshoptimizer/decoder';
import { makeCollar } from './collar';
import { makeEyes } from './eyes';
import { furMaterial, layers } from './fur';
import { makeAir, makeHalos, makeSolid } from './halos';
import { makeButterflies, makeFireflies, makeRings, makeSatellites } from './orbiters';
import { random } from './shape';
import { makeTree } from './tree';
import type { Day, Planet } from './types';

/** İmlecin altındaki şey: tasmanın bir günü ya da bir uydu (depo). x, y tuvalin sol üstünden piksel. */
export type Pointed = ({ day: Day } | { repo: Planet['repos'][number] }) & { x: number; y: number };

export interface PlanetView {
  /** Gezegenin çevresinde döner (radyan). */
  turn(by: number): void;
  /** 1'den küçük yaklaştırır, büyük uzaklaştırır. */
  zoom(by: number): void;
  dispose(): void;
}

interface Options {
  canvas: HTMLCanvasElement;
  planet: Promise<Planet>;
  /** model dosyalarının adresi, sonunda / ile */
  base: string;
  /** hareketi azalt: gezegen durur, yalnızca çevirince yeniden çizilir */
  calm: boolean;
  onPoint(what: Pointed | null): void;
  /** ekran kartı bağlantısı koptu: tuval artık boş */
  onLost(): void;
}

interface Places {
  bushes: number[][];
  eyes: number[][];
  eyeNormals: number[][];
  tailRoot: [number, number, number];
}

/** Işıklar kamerayla birlikte gezegenin çevresinde döner: her yanı iyi aydınlık görünür. [yer, renk, güç] */
const LIGHTS: Record<'uKey' | 'uFill' | 'uRim' | 'uRim2', [[number, number, number], string, number]> = {
  uKey: [[-4.2, 5.2, 5], '#fff6ea', 2.6],
  uFill: [[4.5, 1.2, 6], '#cfe6ff', 0.7],
  uRim: [[4.2, 2.8, -4.6], '#a8ffe0', 2.2],
  uRim2: [[-4.6, -0.6, -4], '#a0e6ff', 1.6],
};
const HOME = new Vector3(1.07, 1, 7);
const UP = new Vector3(0, 1, 0);

/** Alt alta altı kare yüz taşıyan resimden küp harita. */
async function loadCube(url: string, color: boolean): Promise<CubeTexture> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  const strip = await createImageBitmap(await res.blob(), { colorSpaceConversion: 'none' });
  const n = strip.width;
  const faces = Array.from({ length: 6 }, (_, i) => {
    const c = document.createElement('canvas');
    c.width = c.height = n;
    c.getContext('2d')!.drawImage(strip, 0, -i * n);
    return c;
  });
  strip.close();
  const t = new CubeTexture(faces);
  t.flipY = false;
  if (color) t.colorSpace = SRGBColorSpace;
  t.minFilter = color ? LinearMipmapLinearFilter : LinearFilter;
  t.generateMipmaps = color;
  t.needsUpdate = true;
  return t;
}

/** Sıkıştırılmış model verisini gezegenin kendi uzayında düz sayılara açar: gölgelendiriciler ek matris istemez. */
function plain(mesh: Mesh): BufferGeometry {
  const g = mesh.geometry;
  for (const [name, a] of Object.entries(g.attributes)) {
    const n = name === 'color' ? 3 : a.itemSize;
    const flat = new Float32Array(a.count * n);
    for (let i = 0; i < a.count; i++) for (let j = 0; j < n; j++) flat[i * n + j] = a.getComponent(i, j);
    g.setAttribute(name, new Float32BufferAttribute(flat, n));
  }
  mesh.updateWorldMatrix(true, false);
  return g.applyMatrix4(mesh.matrixWorld);
}

/** Modelin parçaları adlarına göre (body, ear, tail, nose, mouth, liner, whisker, satellite). */
function partsOf(root: Group): Record<string, Mesh[]> {
  const found: Record<string, Mesh[]> = {};
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    if (!(o instanceof Mesh)) return;
    // birden çok malzemeli parça bir grup olarak gelir: adı grubundadır
    const owner = o.parent && o.parent !== root && o.parent.name && o.parent.children.length > 1 ? o.parent : o;
    (found[owner.name.split(/[._\d]/)[0]] ??= []).push(o);
  });
  return found;
}

export async function createPlanetView({
  canvas,
  planet: data,
  base,
  calm,
  onPoint,
  onLost,
}: Options): Promise<PlanetView> {
  const phone = matchMedia('(pointer: coarse)').matches;
  const shells = phone ? 14 : 24;
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.75 : 2));

  const [gltf, places, uColor, uGrow, planet] = await Promise.all([
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${base}planet.glb`),
    fetch(`${base}places.json`).then((r) => r.json() as Promise<Places>),
    loadCube(`${base}color.webp`, true),
    loadCube(`${base}grow.webp`, false),
    data,
  ]).catch((e) => {
    renderer.dispose();
    throw e;
  });

  /* ---------- sahne ve ışık ---------- */

  const scene = new Scene();
  const camera = new PerspectiveCamera(31, 1, 0.1, 60);
  const world = new Group();
  scene.add(world);
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = pmrem.fromScene(room, 0.04);
  scene.environment = environment.texture;
  scene.environmentIntensity = 0.22;
  room.dispose();
  pmrem.dispose();

  const rig = new Group();
  scene.add(rig);
  rig.add(new HemisphereLight('#7c9cc4', '#1d3a30', 0.9));
  const shared = {
    uTime: { value: 0 },
    uKey: { value: new Vector3() },
    uFill: { value: new Vector3() },
    uRim: { value: new Vector3() },
    uRim2: { value: new Vector3() },
  };
  const lights = Object.keys(LIGHTS) as (keyof typeof LIGHTS)[];
  for (const k of lights) {
    const [at, color, power] = LIGHTS[k];
    const light = new DirectionalLight(color, power);
    light.position.set(...at);
    rig.add(light, light.target);
  }

  /* ---------- model ---------- */

  const found = partsOf(gltf.scene);
  const add = <G extends BufferGeometry, M extends Material>(geometry: G, material: M) => {
    const mesh = new Mesh(geometry, material);
    world.add(mesh);
    return mesh;
  };
  /** [tüylü parça, kabuk payı]: yavaş cihazda kabuk sayısı hepsinde birlikte iner */
  const coats: [Mesh<InstancedBufferGeometry, ShaderMaterial>, number][] = [];
  const coat = (geometry: BufferGeometry, material: ShaderMaterial, share: number) => {
    const mesh = add(layers(geometry, shells), material);
    mesh.frustumCulled = false;
    coats.push([mesh, share]);
    return mesh;
  };
  const dress = (n: number) =>
    coats.forEach(([mesh, share]) => {
      const count = Math.max(6, Math.round(n * share));
      mesh.geometry.instanceCount = count;
      mesh.material.uniforms.uShells.value = count;
    });

  const head = plain(found.body[0]);
  coat(head, furMaterial({ ...shared, uColor: { value: uColor }, uGrow: { value: uGrow } }, {}, { HEAD: '' }), 1);
  // tüyün altındaki deri; ırmaklar ve göller burada parlar
  const skin = add(head, new MeshStandardMaterial({ roughness: 0.85, envMapIntensity: 0.3 }));
  skin.material.onBeforeCompile = (s) => {
    s.uniforms.uColor = { value: uColor };
    s.uniforms.uGrow = { value: uGrow };
    s.uniforms.uTime = shared.uTime;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vDir;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDir = position / vec3(1.08, .95, 1.);');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vDir;
uniform samplerCube uColor, uGrow;
uniform float uTime;
float gWater;`,
      )
      .replace(
        '#include <map_fragment>',
        `vec3 grow = textureCube(uGrow, vDir).rgb;
gWater = grow.b;
diffuseColor.rgb = textureCube(uColor, vDir).rgb * mix(1., .55, max(grow.r, grow.g));`,
      )
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .12, gWater);')
      .replace(
        '#include <emissivemap_fragment>',
        `vec3 wd = normalize(vDir) * 34.;
float wave = sin(wd.x + wd.y * 1.7 + uTime * 2.) * sin(wd.y * 1.3 - wd.z + uTime * 1.4);
totalEmissiveRadiance += diffuseColor.rgb * gWater * (.75 + .3 * wave);`,
      );
  };
  for (const ear of found.ear) coat(plain(ear), furMaterial(shared, { uLength: { value: 0.05 } }), 0.7);
  const uWag = { value: 0 };
  const tail = { uWag, uRoot: { value: new Vector3(...places.tailRoot) }, uLength: { value: 0.052 } };
  coat(plain(found.tail[0]), furMaterial(shared, tail, { TAIL: '' }), 0.7);
  dress(shells);

  const dark = new MeshStandardMaterial({ color: '#0a0c0f', roughness: 0.5 });
  const looks: Record<string, Material> = {
    nose: new MeshPhysicalMaterial({ color: '#f58aa8', roughness: 0.3, clearcoat: 0.6 }),
    mouth: dark,
    liner: dark,
    whisker: new MeshStandardMaterial({
      color: '#eef4f8',
      roughness: 0.3,
      emissive: '#eef4f8',
      emissiveIntensity: 0.35,
    }),
  };
  for (const [name, material] of Object.entries(looks)) for (const o of found[name] ?? []) add(plain(o), material);
  const eyes = makeEyes(places, shared);
  world.add(...eyes.meshes);

  // çalılar: yamru yumru tek bir topun kopyaları
  const lump = new IcosahedronGeometry(1, 3);
  const lumps = lump.attributes.position;
  const v = new Vector3();
  for (let i = 0; i < lumps.count; i++) {
    v.fromBufferAttribute(lumps, i);
    v.multiplyScalar(1 + 0.13 * Math.sin(v.x * 5 + 1) * Math.sin(v.y * 6) + 0.1 * Math.sin(v.z * 9 + v.x * 7));
    lumps.setXYZ(i, v.x, v.y, v.z);
  }
  lump.computeVertexNormals();
  const bushes = new InstancedMesh(lump, new MeshStandardMaterial({ roughness: 0.8 }), places.bushes.length);
  const rb = random(3);
  const greens = ['#2f7d33', '#3f9a3d', '#58b047'].map((c) => new Color(c));
  places.bushes.forEach(([x, y, z, nx, ny, nz, s], i) => {
    const q = new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), new Vector3(nx, ny, nz));
    const size = new Vector3(s, s, s * (0.9 + 0.5 * rb()));
    bushes.setMatrixAt(i, new Matrix4().compose(new Vector3(x, y, z), q, size));
    bushes.setColorAt(i, greens[i % 3]);
  });
  world.add(bushes);

  /* ---------- veri ---------- */

  const { stats } = planet;
  const r = random(planet.years[planet.years.length - 1].year);
  const collar = makeCollar(planet);
  const tree = makeTree(planet);
  world.add(collar.mesh, tree.group);
  const crown = tree.foot.clone().add(new Vector3(0, tree.height * 0.72, 0));
  const crownGlow = { at: crown, color: new Color('#2fd96a'), size: 1.5 * tree.height + 0.5, strength: 0.13 };
  const halos = makeHalos([...collar.halos, crownGlow]);
  world.add(halos, makeAir(shared.uTime), makeSolid());
  const moveRings = makeRings(world, r);
  const satelliteParts = (found.satellite ?? []).map((o) => ({
    geometry: plain(o),
    material: o.material as MeshStandardMaterial,
  }));
  const satellites = makeSatellites(world, planet, satelliteParts);
  const moveButterflies = makeButterflies(world, Math.min(8, stats.streaks5), crown, tree.height);
  const fireflies = makeFireflies(Math.min(16, Math.ceil(stats.last7 / 3)), crown, tree.height, r);
  if (fireflies) world.add(fireflies);

  /* ---------- kamera ---------- */

  // tekerlek sayfayı kaydırır; yakınlaştırmak için Ctrl + tekerlek (dokunmatik yüzeyde iki parmak) ya da düğmeler.
  // Bu dinleyici OrbitControls'tan önce eklenmelidir ki tekerleği ondan önce durdurabilsin.
  const wheel = (e: WheelEvent) => {
    if (!e.ctrlKey && !e.metaKey) e.stopImmediatePropagation();
  };
  canvas.addEventListener('wheel', wheel);
  const controls = new OrbitControls(camera, canvas);
  // parmakla yana çekmek gezegeni çevirir, aşağı yukarı çekmek sayfayı kaydırır
  canvas.style.touchAction = 'pan-y';
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.minDistance = 3.4;
  controls.minPolarAngle = 0.35;
  controls.maxPolarAngle = 2.2;
  controls.rotateSpeed = 0.7;
  controls.target.set(0.05, 0.12 + 0.5 * Math.max(0, tree.height - 0.5), 0);

  let placed = false;
  function resize() {
    const w = canvas.clientWidth || 1;
    const h = canvas.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // gezegen tuvalin değil kabının içine sığdırılır: tuval, uydular kesilmesin diye yanlara taşabilir
    const frame = (canvas.parentElement?.clientWidth || w) / h;
    // dar kapta ve ağaç uzadıkça kamera geri çekilir: hiçbir şey kesilmez
    const fit = Math.max(1 + 0.5 * Math.max(0, tree.height - 0.6), 1.04 / frame);
    controls.maxDistance = 9 * fit;
    if (!placed) camera.position.copy(HOME).multiplyScalar(fit).add(controls.target);
    placed = true;
    camera.updateProjectionMatrix();
    const scale = renderer.domElement.height / 2 / Math.tan((camera.fov * Math.PI) / 360);
    halos.material.uniforms.uScale.value = scale;
    if (fireflies) fireflies.material.uniforms.uScale.value = scale;
  }
  resize();

  /* ---------- hareket ---------- */

  let time = 1;
  let awakeUntil = 0;
  let shut = 0;
  const pointer = new Vector2();
  const look = new Vector2();
  const yaw = new Quaternion();

  function pose(t: number, dt: number) {
    shared.uTime.value = t;
    const asleep = stats.asleep && t > awakeUntil;
    uWag.value = Math.sin(t * (asleep ? 0.7 : 1.37)) * (asleep ? 0.05 : 0.3);
    tree.group.rotation.z = Math.sin(t * 0.9) * 0.022;
    tree.group.rotation.x = Math.sin(t * 0.7 + 1) * 0.012;
    // nefes
    world.scale.y = 1 + Math.sin(t * (asleep ? 0.9 : 1.26)) * (asleep ? 0.007 : 0.0035);
    world.position.y = Math.sin(t * 0.6) * 0.02;

    // göz kırpma: 6,5 saniyede bir kez, ardından iki kez üst üste
    const beat = t % 6.5;
    const blink = Math.max(...[3, 6, 6.28].map((at) => Math.max(0, 1 - Math.abs(beat - at) / 0.09)));
    const target = asleep ? 1 : Math.min(1, blink * 1.4);
    // uykuya dalarken ve uyanırken göz kapağı yavaş iner kalkar, kırparken hemen
    shut += (target - shut) * (asleep || shut > blink + 0.5 ? Math.min(1, dt * 9) : 1);
    eyes.uniforms.uShut.value = shut;
    eyes.uniforms.uGlow.value = asleep ? 1 : 0;
    eyes.uniforms.uLook.value.lerp(look.set(pointer.x * 0.2, pointer.y * 0.16), Math.min(1, dt * 6));

    moveRings(t);
    satellites.move(t);
    moveButterflies(t);
    if (fireflies) fireflies.position.y = Math.sin(t * 0.5) * 0.03;

    const { x, z } = v.copy(camera.position).sub(controls.target);
    yaw.setFromAxisAngle(UP, Math.atan2(x, z) - 0.153);
    rig.quaternion.copy(yaw);
    for (const k of lights)
      shared[k].value
        .set(...LIGHTS[k][0])
        .normalize()
        .applyQuaternion(yaw);
  }

  /* ---------- imlecin altındaki gün ya da depo ---------- */

  const ray = new Raycaster();
  let moved = false;
  /** imleç gezegenin üstünde mi (düğmelerin ya da yazıların üstündeyken ipucu çıkmaz) */
  let over = false;
  const aim = (e: PointerEvent) => {
    const b = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2);
    // gözler ekranın her yerindeki imleci izler ama yuvalarından taşmaz
    pointer.clampScalar(-1.6, 1.6);
    // çevirirken ipucu çıkmaz; parmağın ya da düğmenin ilk değdiği an sayılır
    over = e.target === canvas && (e.type === 'pointerdown' || !e.buttons);
    moved = true;
    if (calm) queue();
  };
  const poke = (e: PointerEvent) => {
    awakeUntil = time + 6;
    aim(e);
  };
  const leave = (e: PointerEvent) => {
    // parmak kalkınca da gelir: dokunulan günün ipucu ekranda kalsın
    if (e.pointerType === 'touch') return;
    over = false;
    onPoint(null);
  };

  function point() {
    moved = false;
    if (!over) return onPoint(null);
    const x = ((pointer.x + 1) / 2) * canvas.clientWidth;
    const y = ((1 - pointer.y) / 2) * canvas.clientHeight;
    ray.setFromCamera(pointer, camera);
    const hit = ray.intersectObjects([collar.mesh, skin])[0];
    // uydular küçük: çevrelerindeki görünmez bir topa bakılır; gezegenin arkasındaysa sayılmaz
    for (const { group, repo } of satellites.list) {
      group.getWorldPosition(v);
      if (ray.ray.distanceToPoint(v) < 0.2 && (!hit || v.distanceTo(camera.position) < hit.distance))
        return onPoint({ repo, x, y });
    }
    const day = hit?.object === collar.mesh ? collar.days[hit.instanceId ?? -1] : undefined;
    onPoint(day && !day.future ? { day, x, y } : null);
  }

  /* ---------- çizim döngüsü ---------- */

  function draw(dt: number) {
    controls.update(dt);
    pose(time, dt);
    renderer.render(scene, camera);
    if (moved) point();
  }

  /*
    Yavaş cihaz: kareler ortalama 24 ms'den uzun sürüyorsa sırayla tüy katmanı ve çözünürlük azaltılır,
    akıcı olana kadar en çok dört adım.
  */
  let level = 0;
  let spent = 0;
  let frames = 0;
  function ease(ms: number) {
    frames++;
    spent += ms;
    if (frames < 45 && spent < 2500) return;
    const mean = spent / frames;
    frames = spent = 0;
    if (mean < 24 || level > 3) return;
    level++;
    if (level % 2) dress(Math.round(shells * (level > 1 ? 0.45 : 0.65)));
    else {
      renderer.setPixelRatio(Math.max(0.8, renderer.getPixelRatio() * 0.75));
      resize();
    }
  }

  let raf = 0;
  let last = 0;
  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    const ms = now - last;
    last = now;
    // sekme arkadayken geçen süre yavaşlık sayılmaz
    if (ms < 2000) ease(ms);
    const dt = Math.min(0.05, ms / 1000);
    time += dt;
    draw(dt);
  }
  const stop = () => cancelAnimationFrame(raf);

  // hareketi azalt: yalnızca bir şey değişince tek kare çizilir
  let queued = 0;
  const queue = () => {
    queued ||= requestAnimationFrame(() => {
      queued = 0;
      draw(1);
    });
  };

  // ekranda değilken çizilmez
  const seen = new IntersectionObserver(([e]) => {
    stop();
    if (!e.isIntersecting) return;
    if (calm) return queue();
    last = performance.now();
    raf = requestAnimationFrame(frame);
  });
  const watch = new ResizeObserver(() => {
    resize();
    // boyut değişince tuval temizlenir: sıradaki kareyi beklemeden çizilir ki göz kırpma gibi boşluk görünmesin
    draw(0);
  });
  const lost = () => {
    stop();
    onLost();
  };

  draw(1);
  seen.observe(canvas);
  watch.observe(canvas);
  if (calm) controls.addEventListener('change', queue);
  addEventListener('pointermove', aim, { passive: true });
  canvas.addEventListener('pointerdown', poke);
  canvas.addEventListener('pointerleave', leave);
  canvas.addEventListener('webglcontextlost', lost);

  /* ---------- düğmeler ---------- */

  const at = new Spherical();
  /** Kamerayı hedefe yumuşakça götürür (dönme açısı ya da uzaklık). */
  let glide = 0;
  function move(theta: number, scale: number) {
    cancelAnimationFrame(glide);
    at.setFromVector3(v.copy(camera.position).sub(controls.target));
    const from = { theta: at.theta, radius: at.radius };
    const to = Math.min(controls.maxDistance, Math.max(controls.minDistance, from.radius * scale));
    const start = performance.now();
    const step = (now: number) => {
      const f = calm ? 1 : Math.min(1, (now - start) / 450);
      const k = 1 - (1 - f) ** 3;
      at.setFromVector3(v.copy(camera.position).sub(controls.target));
      at.theta = from.theta + theta * k;
      at.radius = from.radius + (to - from.radius) * k;
      camera.position.setFromSpherical(at).add(controls.target);
      if (f < 1) glide = requestAnimationFrame(step);
      else if (calm) queue();
    };
    glide = requestAnimationFrame(step);
  }

  return {
    turn: (by) => move(by, 1),
    zoom: (by) => move(0, by),
    dispose() {
      stop();
      cancelAnimationFrame(glide);
      cancelAnimationFrame(queued);
      seen.disconnect();
      watch.disconnect();
      removeEventListener('pointermove', aim);
      controls.dispose();
      scene.traverse((o) => {
        if (!('geometry' in o)) return;
        const mesh = o as Mesh;
        mesh.geometry.dispose();
        [mesh.material].flat().forEach((m) => m.dispose());
      });
      environment.dispose();
      uColor.dispose();
      uGrow.dispose();
      renderer.dispose();
    },
  };
}
