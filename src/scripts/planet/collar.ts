/** Tasma: son 53 hafta, her gün bir küp. Katkı arttıkça küp büyür ve parlar; beyaz küp verinin son günüdür. */
import {
  Color,
  InstancedBufferAttribute,
  InstancedMesh,
  Material,
  Matrix4,
  MeshPhysicalMaterial,
  Vector3,
  type WebGLProgramParametersWithUniforms,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Halo } from './halos';
import { BAND, TAU, TODAY_LON, WEEKS, boxRadius, dir, headify, normalAt, recentDays } from './shape';
import type { Day, Planet } from './types';

/** Her örnek (instance) kendi renginde, aGlow kadar ışır. */
export function glowing<M extends Material>(material: M): M {
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aGlow;\nvarying float vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vGlow;')
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow;',
      );
  };
  return material;
}

// katkı düzeyine göre (0-4) renk, yükseklik ve ışıma
const COLORS = ['#20312b', '#0f5a31', '#12853f', '#2fb950', '#56e86f'].map((c) => new Color(c));
const HEIGHTS = [0.02, 0.065, 0.1, 0.14, 0.18];
const GLOWS = [0, 0.3, 0.5, 0.7, 0.9];
const LAST_DAY = new Color('#ffffff');

export function makeCollar(planet: Planet): { mesh: InstancedMesh; days: Day[]; halos: Halo[] } {
  const days = recentDays(planet);
  const material = new MeshPhysicalMaterial({ roughness: 0.32, clearcoat: 0.45, clearcoatRoughness: 0.1 });
  const mesh = new InstancedMesh(new RoundedBoxGeometry(1, 1, 1, 2, 0.16), glowing(material), days.length);
  const glow = new Float32Array(days.length);
  const halos: Halo[] = [];

  days.forEach((d, i) => {
    const v = dir(BAND + (3 - d.weekday) * 0.071, TODAY_LON - (d.week / WEEKS) * TAU);
    const n = normalAt(v);
    const base = headify(v, 0.985);
    // son gün boş olsa da görünsün
    const h = d.today ? Math.max(HEIGHTS[d.level], 0.09) : HEIGHTS[d.level];
    const x = new Vector3(0, 1, 0).cross(n).normalize();
    const y = n.clone().cross(x);
    mesh.setMatrixAt(
      i,
      new Matrix4()
        .makeBasis(x.multiplyScalar(0.094 * boxRadius(v)), y.multiplyScalar(0.061), n.clone().multiplyScalar(h))
        .setPosition(base.clone().addScaledVector(n, h / 2)),
    );
    mesh.setColorAt(i, d.today ? LAST_DAY : COLORS[d.level]);
    glow[i] = d.today ? 1.1 : GLOWS[d.level];
    if (d.today || d.level > 1)
      halos.push({
        at: base.clone().addScaledVector(n, h + 0.03),
        normal: n,
        color: d.today ? new Color('#e6fff4') : COLORS[4],
        size: d.today ? 0.42 : 0.16 + 0.07 * d.level,
        strength: d.today ? 0.7 : 0.1 + 0.08 * d.level,
      });
  });
  mesh.geometry.setAttribute('aGlow', new InstancedBufferAttribute(glow, 1));
  return { mesh, days, halos };
}
