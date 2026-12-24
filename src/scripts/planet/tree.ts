/** Bu yılın ağacı: katkı yapılan her gün yapraklı bir dal. Sakin yıl fidan, yoğun yıl dolu bir taç olur. */
import {
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  TubeGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { glowing } from './collar';
import { TAU, headify, random } from './shape';
import type { Planet } from './types';

// tek yaprak: ortasından hafifçe katlı 11 nokta
// prettier-ignore
const LEAF = [
  0, 0, 0,  0.32, 0.3, 0.07,  0.36, 0.55, 0.08,  0.2, 0.82, 0.05,  0, 1.08, -0.03,  -0.2, 0.82, 0.05,
  -0.36, 0.55, 0.08,  -0.32, 0.3, 0.07,  0, 0.3, 0,  0, 0.55, 0,  0, 0.82, 0,
];
// prettier-ignore
const LEAF_FACES = [
  0, 1, 8,  1, 2, 9,  1, 9, 8,  2, 3, 10,  2, 10, 9,  3, 4, 10,
  0, 8, 7,  7, 8, 9,  7, 9, 6,  6, 9, 10,  6, 10, 5,  5, 10, 4,
];
// katkı düzeyine göre yaprağın rengi ve ışıması
const GREENS: [Color, number][] = [
  [new Color('#2f9e44'), 0.1],
  [new Color('#2f9e44'), 0.14],
  [new Color('#3fbf55'), 0.22],
  [new Color('#5fe070'), 0.4],
  [new Color('#8dff9a'), 0.7],
];

interface Leaf {
  at: Vector3;
  normal: Vector3;
  along: Vector3;
  size: number;
  level: number;
}

const V = (x: number, y: number, z: number) => new Vector3(x, y, z);
const curve = (from: Vector3, points: Vector3[], k: number) =>
  new CatmullRomCurve3(points.map((p) => p.multiplyScalar(k).add(from)));

export function makeTree(planet: Planet): { group: Group; foot: Vector3; height: number } {
  const year = planet.years[planet.years.length - 1];
  const r = random(year.year);
  const gauss = () => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(TAU * r());

  // her etkin gün bir dal; ağacın boyu ve ana dal sayısı buradan çıkar
  const twigs = year.days.filter(([count]) => count > 0).map(([, level]) => level);
  const active = twigs.length;
  const size = 0.68 + 0.32 * Math.min(1, (active / 150) ** 0.6);
  const height = 0.76 * size;
  const months = new Set(
    year.days.flatMap(([count], i) => (count > 0 ? [new Date(Date.UTC(year.year, 0, 1 + i)).getUTCMonth()] : [])),
  ).size;
  const branches = Math.max(5, Math.min(12, months + 3));
  // yılın ilk günlerinde de her dalda bir tomurcuk olsun
  while (twigs.length < branches) twigs.push(0);

  const wood: BufferGeometry[] = [];
  /** Eğri boyunca ucuna doğru incelen dal (gövdenin dibi biraz genişler). */
  const tube = (path: CatmullRomCurve3, segments: number, from: number, to: number, around: number) => {
    const g = new TubeGeometry(path, segments, 1, around);
    const pos = g.attributes.position;
    const p = V(0, 0, 0);
    for (let i = 0; i <= segments; i++) {
      const f = i / segments;
      const at = path.getPointAt(f);
      const radius = from + (to - from) * f + (around > 8 ? from * 0.9 * Math.exp(-f * 16) : 0);
      for (let j = 0; j <= around; j++) {
        const k = i * (around + 1) + j;
        p.fromBufferAttribute(pos, k).sub(at).multiplyScalar(radius).add(at);
        pos.setXYZ(k, p.x, p.y, p.z);
      }
    }
    wood.push(g);
    return path;
  };

  const foot = headify(V(0, 1, 0.04).normalize(), 1.02);
  const trunkPath = [V(0, -0.03, 0), V(0.03, 0.22, 0.02), V(-0.03, 0.5, -0.01), V(0.03, 0.8, 0.02), V(0, 1, 0)];
  const trunk = tube(curve(foot, trunkPath, height), 28, 0.062 * size, 0.0124 * size, 12);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU + 0.3;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const root = [V(0, 0.05, 0), V(0.07 * c, 0.01, 0.07 * s), V(0.16 * c, -0.035, 0.16 * s)];
    tube(curve(foot, root, size), 8, 0.026 * size, 0.005 * size, 6);
  }

  const leaves: Leaf[] = [];
  const most = Math.ceil(twigs.length / branches);
  for (let b = 0; b < branches; b++) {
    const mine = twigs.filter((_, i) => i % branches === b);
    const f = b / (branches - 1);
    // altın açıyla dönerek yükselen dallar; yukarıdakiler daha kısa ve dik
    const azimuth = b * 2.39996 + 0.5;
    const rise = 0.3 + 0.75 * f;
    const length = height * (0.7 - 0.24 * f) * (0.8 + (0.2 * mine.length) / most);
    const d = V(Math.cos(azimuth) * Math.cos(rise), Math.sin(rise), Math.sin(azimuth) * Math.cos(rise));
    const bend = [
      V(0, 0, 0),
      d
        .clone()
        .multiplyScalar(0.5)
        .add(V(0, 0.03, 0)),
      d.clone().add(V(0, 0.16, 0)),
    ];
    const branch = tube(curve(trunk.getPointAt(0.36 + 0.6 * f), bend, length), 12, 0.024 * size, 0.006 * size, 6);

    mine.forEach((level, j) => {
      const from = branch.getPointAt(Math.min(1, 0.35 + (0.65 * (j + 0.7)) / mine.length));
      const a = j * 2.4 + b;
      const td = d
        .clone()
        .multiplyScalar(0.7)
        .add(V(Math.cos(a), 0.55, Math.sin(a)).multiplyScalar(0.8))
        .normalize();
      const path = [V(0, 0, 0), td.clone().multiplyScalar(0.55), td.clone().add(V(0, 0.12, 0))];
      const twig = tube(curve(from, path, height * (0.14 + 0.1 * r())), 4, 0.007 * size ** 0.5, 0.0025, 4);
      // az günlü yılda dal başına daha çok yaprak: fidan çıplak kalmaz
      for (let q = Math.floor((20 + 6 * level) * (active > 60 ? 1 : 1.7)); q > 0; q--)
        leaves.push({
          at: twig.getPointAt(r() ** 0.7).add(V(gauss(), gauss(), gauss()).multiplyScalar(0.026)),
          normal: V(gauss() * 0.7, gauss() * 0.7 + 0.7, gauss() * 0.7 + 0.5).normalize(),
          along: td
            .clone()
            .add(V(gauss(), gauss(), gauss()).multiplyScalar(0.8))
            .normalize(),
          size: 0.043 * (0.75 + 0.5 * r()) * (0.8 + 0.2 / size),
          level: r() < 0.55 ? level : Math.max(1, level - 1),
        });
    });
  }

  const leaf = new BufferGeometry();
  leaf.setAttribute('position', new Float32BufferAttribute(LEAF, 3));
  leaf.setIndex(LEAF_FACES);
  leaf.computeVertexNormals();
  const crown = new InstancedMesh(
    leaf,
    glowing(new MeshStandardMaterial({ roughness: 0.5, side: DoubleSide })),
    leaves.length,
  );
  const glow = new Float32Array(leaves.length);
  leaves.forEach((l, i) => {
    const x = l.along.clone().cross(l.normal).normalize();
    const z = x.clone().cross(l.along);
    crown.setMatrixAt(
      i,
      new Matrix4()
        .makeBasis(x.multiplyScalar(l.size), l.along.multiplyScalar(l.size), z.multiplyScalar(l.size))
        .setPosition(l.at),
    );
    crown.setColorAt(i, GREENS[l.level][0]);
    glow[i] = GREENS[l.level][1] * (0.7 + 0.6 * r());
  });
  leaf.setAttribute('aGlow', new InstancedBufferAttribute(glow, 1));

  // ağaç dibinden sallansın diye grubun merkezi gövdenin dibindedir
  const parts = [
    new Mesh(mergeGeometries(wood), new MeshStandardMaterial({ color: '#8a6142', roughness: 0.85 })),
    crown,
  ];
  const group = new Group();
  group.position.copy(foot);
  for (const part of parts) {
    part.position.copy(foot).negate();
    group.add(part);
  }
  wood.forEach((g) => g.dispose());
  return { group, foot, height };
}
