/**
 * Işık haleleri. Işık yalnızca renge eklenir, tuvalin saydamlığına dokunulmaz: arkadaki gökyüzü görünmeye devam eder.
 * Bu yüzden ekran sonrası parlama (bloom) yerine her ışığın çevresine yumuşak bir nokta çizilir.
 */
import {
  BufferGeometry,
  Color,
  CustomBlending,
  DstAlphaFactor,
  Float32BufferAttribute,
  Mesh,
  OneFactor,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  Vector3,
  ZeroFactor,
  type IUniform,
} from 'three';

export interface Halo {
  at: Vector3;
  /** verilirse hale yalnızca bu yön bize bakarken görünür (gezegenin arkasındaki küpler ışımaz) */
  normal?: Vector3;
  color: Color;
  size: number;
  strength: number;
}

const LIGHT_ONLY = {
  blending: CustomBlending,
  blendSrc: OneFactor,
  blendDst: OneFactor,
  blendSrcAlpha: ZeroFactor,
  blendDstAlpha: OneFactor,
  depthWrite: false,
  transparent: true,
} as const;

const VERT = /* glsl */ `
attribute float aSize, aPower;
attribute vec3 aColor, aNormal;
uniform float uScale;
varying vec3 vColor;
varying float vPower;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.);
  vec3 v = normalize(cameraPosition - w.xyz);
  float facing = length(aNormal) > 0. ? smoothstep(-.1, .5, dot(normalize(mat3(modelMatrix) * aNormal), v)) : 1.;
  vColor = aColor;
  vPower = aPower * facing;
  vec4 m = viewMatrix * w;
  gl_Position = projectionMatrix * m;
  gl_PointSize = min(512., aSize * uScale / -m.z);
}`;

const FRAG = /* glsl */ `
varying vec3 vColor;
varying float vPower;
void main() {
  float a = max(0., 1. - length(gl_PointCoord - .5) * 2.);
  gl_FragColor = vec4(vColor * vPower * (a * a * a + .5 * a * a * a * a * a * a), 1.);
}`;

export type Halos = Points<BufferGeometry, ShaderMaterial>;

export function makeHalos(list: Halo[]): Halos {
  const g = new BufferGeometry();
  const put = (name: string, size: number, of: (h: Halo) => number[]) =>
    g.setAttribute(name, new Float32BufferAttribute(list.flatMap(of), size));
  put('position', 3, (h) => h.at.toArray());
  put('aNormal', 3, (h) => (h.normal ?? new Vector3()).toArray());
  put('aColor', 3, (h) => h.color.toArray());
  put('aSize', 1, (h) => [h.size]);
  put('aPower', 1, (h) => [h.strength]);
  const points = new Points(
    g,
    new ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uScale: { value: 1 } }, ...LIGHT_ONLY }),
  );
  points.frustumCulled = false;
  points.renderOrder = 5;
  return points;
}

/** Gezegenin çevresindeki ince hava ışığı: hep kameraya dönük tek bir düzlem. */
export function makeAir(uTime: IUniform): Mesh {
  const mesh = new Mesh(
    new PlaneGeometry(5.2, 4.7),
    new ShaderMaterial({
      ...LIGHT_ONLY,
      uniforms: { uTime },
      vertexShader: /* glsl */ `
varying vec2 vP;
void main() {
  vP = uv * 2. - 1.;
  vec4 m = viewMatrix * modelMatrix * vec4(0., -.05, 0., 1.);
  m.xy += position.xy;
  gl_Position = projectionMatrix * m;
}`,
      fragmentShader: /* glsl */ `
varying vec2 vP;
uniform float uTime;
void main() {
  float a = max(0., 1. - length(vP));
  gl_FragColor = vec4(vec3(.1, .75, .6) * a * a * (.42 + .1 * sin(uTime * .8)), 1.);
}`,
    }),
  );
  mesh.renderOrder = -1;
  mesh.frustumCulled = false;
  return mesh;
}

/**
 * Tüyün saydamlığını kapatır. Tellerin kenarı yumuşasın diye tüy yarı saydam yazılır (alphaToCoverage) ve tuvalin
 * o noktaları da yarı saydam kalır: gündüz göğü tüyün içinden beyaz benekler gibi sızar. Bu tek çizim, dolu olan her
 * noktanın saydamlığını dört kez ikiye katlayıp tam doluya çıkarır; boş noktalara ve renklere dokunmaz.
 */
export function makeSolid(): Mesh {
  const g = new BufferGeometry();
  // ekranı kaplayan üçgen, dört kez üst üste
  const cover = [-1, -1, 0, 3, -1, 0, -1, 3, 0];
  g.setAttribute('position', new Float32BufferAttribute([...cover, ...cover, ...cover, ...cover], 3));
  const mesh = new Mesh(
    g,
    new ShaderMaterial({
      ...LIGHT_ONLY,
      blendSrc: ZeroFactor,
      blendSrcAlpha: DstAlphaFactor,
      depthTest: false,
      vertexShader: 'void main() { gl_Position = vec4(position, 1.); }',
      fragmentShader: 'void main() { gl_FragColor = vec4(1.); }',
    }),
  );
  mesh.frustumCulled = false;
  // dolu parçalardan sonra, ışıklardan önce
  mesh.renderOrder = -2;
  return mesh;
}
