import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * Uzaktaki (ekranda küçük görünen) parçalar için sadeleştirilmiş geometri (LOD).
 * meshoptimizer aynı köşe noktalarını kullanıp daha az üçgenli bir dizin üretir: renk, doku ve ışık aynı kalır.
 * Parça ekranda büyüdüğünde (yakınlaşınca, incelerken, teleskopta) asıl geometriye geri dönülür.
 */
export interface Lod {
  full: THREE.BufferGeometry;
  low: THREE.BufferGeometry;
  ver: number; // asıl geometrinin öznitelik sürümleri: kod geometriyi değiştirirse sade hâl bırakılır
}

const MIN_TRIS = 240;
let simp: typeof import('meshoptimizer/simplifier').MeshoptSimplifier | null = null;
let loading: Promise<void> | null = null;
export function loadSimplifier() {
  if (!loading)
    loading = import('meshoptimizer/simplifier')
      .then(async (m) => {
        await m.MeshoptSimplifier.ready;
        if (m.MeshoptSimplifier.supported !== false) simp = m.MeshoptSimplifier;
      })
      .catch(() => {});
  return loading;
}
export const simplifierReady = () => !!simp;

export const attrVersion = (g: THREE.BufferGeometry) => {
  let v = g.index ? g.index.version : 0;
  for (const k in g.attributes) v += (g.attributes[k] as THREE.BufferAttribute).version ?? 0;
  return v;
};

/** Bir parça için sade geometri üretir; uygun değilse ya da kazanç azsa null. */
export function makeLod(o: THREE.Object3D): Lod | null {
  const m = o as THREE.Mesh;
  if (!simp || !m.isMesh || (m as unknown as THREE.SkinnedMesh).isSkinnedMesh) return null;
  const mats = Array.isArray(m.material) ? m.material : [m.material];
  if (mats.some((x) => (x as THREE.MeshBasicMaterial).wireframe)) return null;
  const g = m.geometry;
  if (!g || g.groups.length > 1 || Object.keys(g.morphAttributes).length) return null;
  const pos = g.attributes.position as THREE.BufferAttribute;
  if (!pos || (pos as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute) return null;
  if (!(pos.array instanceof Float32Array) || pos.itemSize !== 3) return null;
  for (const k in g.attributes) {
    const a = g.attributes[k] as THREE.BufferAttribute;
    if ((a as unknown as THREE.InterleavedBufferAttribute).isInterleavedBufferAttribute) return null;
    if (a.usage === THREE.DynamicDrawUsage) return null;
  }
  const count = g.index ? g.index.count : pos.count;
  if (count / 3 < MIN_TRIS || g.drawRange.start !== 0 || g.drawRange.count < count) return null;
  const base = g.index ? g : mergeVertices(g, 1e-5);
  const p = base.attributes.position.array as Float32Array;
  const idx = new Uint32Array(base.index!.array);
  // hedef: dörtte bir üçgen; hata parçanın boyunun %1'i (ekranda yarım pikselden küçük kaldığı yerde kullanılır)
  const target = Math.max(36, Math.floor((idx.length * 0.25) / 3) * 3);
  const [out] = simp.simplify(idx, p, 3, target, 0.01, ['ErrorClamped']);
  if (out.length < 3 || out.length > count * 0.7) return null;
  const low = new THREE.BufferGeometry();
  for (const k in base.attributes) low.setAttribute(k, base.attributes[k]);
  low.setIndex(new THREE.BufferAttribute(out, 1));
  if (!g.boundingSphere) g.computeBoundingSphere();
  if (!g.boundingBox) g.computeBoundingBox();
  low.boundingSphere = g.boundingSphere!.clone();
  low.boundingBox = g.boundingBox!.clone();
  return { full: g, low, ver: attrVersion(g) };
}
