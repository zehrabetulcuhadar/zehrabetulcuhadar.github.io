/**
 * Tüy ve çimen, kabuk (shell) yöntemiyle: deri üst üste birçok kez, her seferinde biraz daha dışarıda çizilir;
 * her tel, ucuna doğru incelen bir noktadır. Her deri tek çizim komutudur (instancing), bu yüzden telefonda da akar.
 */
import { BufferGeometry, FrontSide, InstancedBufferGeometry, ShaderMaterial, Vector3, type IUniform } from 'three';

export type Uniforms = Record<string, IUniform>;

/** Tüyün ve göz kapağının ışığı: ana ışık, dolgu ve arkadan gelen iki yeşil-mavi kenar ışığı. */
export const LIGHTS = /* glsl */ `
uniform vec3 uKey, uFill, uRim, uRim2;
vec3 shade(vec3 albedo, vec3 n, vec3 v, float deep, float gloss) {
  float k = max(0., (dot(n, uKey) + .35) / 1.35), f = max(0., (dot(n, uFill) + .5) / 1.5);
  float edge = pow(1. - max(0., dot(n, v)), 2.2);
  vec3 light = vec3(1., .93, .82) * k * k * 1.75 + vec3(.62, .8, 1.) * f * .4 + vec3(.34, .46, .62) * .4;
  vec3 rim = vec3(.4, 1., .75) * max(0., dot(n, uRim) + .25) * 1.5 + vec3(.35, .8, 1.) * max(0., dot(n, uRim2) + .25) * 1.1;
  return albedo * light * deep + (albedo * .8 + .06) * rim * (edge * 1.5 + .15) * deep + gloss * k * vec3(1., .95, .88);
}`;

export const HASH = /* glsl */ `
vec4 hash(vec3 p) { vec4 q = fract(vec4(p.xyzx) * vec4(.1031, .1030, .0973, .1099)); q += dot(q, q.wzxy + 33.33); return fract((q.xxyz + q.yzzw) * q.zywx); }`;

const VERT = /* glsl */ `
uniform float uShells;
uniform float uLength;
uniform vec3 uWind;
uniform float uTime;
varying float vH, vFur, vGrass;
varying vec3 vN, vV;
#ifdef HEAD
  uniform samplerCube uGrow;
  varying vec3 vDir;
#else
  attribute vec2 _cell;
  attribute vec3 _flow;
  attribute float _len;
  varying vec2 vCell;
  varying vec3 vCol;
  attribute vec3 color;
  #ifdef TAIL
    varying float vAlong;
    attribute float _along;
    uniform vec3 uRoot;
    uniform float uWag;
    void wag(inout vec3 p, inout vec3 n, inout vec3 f) {
      float a = uWag * _along * _along;
      float c = cos(a), s = sin(a);
      mat2 r = mat2(c, s, -s, c);
      p.xy = r * (p.xy - uRoot.xy) + uRoot.xy;
      n.xy = r * n.xy;
      f.xy = r * f.xy;
    }
  #endif
#endif
void main() {
  vec3 p = position, n = normalize(normal), flow;
  float len;
  vH = 1. - float(gl_InstanceID) / uShells; // 1 tüyün ucu, 0 deri
  #ifdef HEAD
    vDir = normalize(position / vec3(1.08, .95, 1.));
    vec3 g = textureLod(uGrow, vDir, 0.).rgb;
    vFur = g.r;
    vGrass = g.g;
    vec3 nose = vec3(0., .035, .9994);
    flow = normalize(vDir - nose * dot(vDir, nose) + 1e-4) + vec3(0., -.25, 0.);
    flow -= n * dot(flow, n);
    float grass = step(vFur, vGrass);
    len = mix(vFur * .046, vGrass * .06, grass);
    flow = mix(flow, uWind * (sin(uTime * 1.3 + position.x * 5. + position.z * 4.) * .5 + .5), grass);
    p += n * len * vH * mix(.62, 1., grass) + flow * len * (mix(.72, .1, grass) * vH + .5 * vH * vH);
  #else
    vCell = _cell;
    vCol = color;
    flow = _flow;
    vFur = 1.;
    vGrass = 0.;
    len = uLength * _len;
    #ifdef TAIL
      vAlong = _along;
      wag(p, n, flow);
    #endif
    p += n * len * vH * .62 + flow * len * (.7 * vH + .3 * vH * vH);
  #endif
  vec4 w = modelMatrix * vec4(p, 1.);
  vN = normalize(mat3(modelMatrix) * (n + flow * .35 * vH));
  vV = normalize(cameraPosition - w.xyz);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const FRAG = /* glsl */ `
${LIGHTS}${HASH}
varying float vH, vFur, vGrass;
varying vec3 vN, vV;
#ifdef HEAD
  uniform samplerCube uColor;
  varying vec3 vDir;
  vec3 cube(vec3 d) { // küpün hangi yüzü ve o yüzdeki yeri (eşit açılarla)
    vec3 a = abs(d);
    vec3 r = a.x > a.y && a.x > a.z ? vec3(d.yz / a.x, d.x > 0. ? 1. : 2.) : a.y > a.z ? vec3(d.xz / a.y, d.y > 0. ? 3. : 4.) : vec3(d.xy / a.z, d.z > 0. ? 5. : 6.);
    r.xy = atan(r.xy) * 1.2732395;
    return r;
  }
#else
  varying vec2 vCell;
  varying vec3 vCol;
  #ifdef TAIL
    varying float vAlong;
  #endif
#endif
void main() {
  float grass = 0., have = 1.;
  vec3 q, col;
  #ifdef HEAD
    grass = step(vFur, vGrass);
    have = mix(vFur, vGrass, grass);
    if (have < .06) discard;
    vec3 c = cube(vDir);
    q = vec3(c.xy * mix(92., 62., grass), c.z * 7. + grass * 50.);
    col = textureCube(uColor, vDir).rgb;
  #else
    q = vec3(vCell * 118., 3.);
    col = vCol;
    #ifdef TAIL
      col = mix(col, vec3(.195, .235, .284), (.5 + .5 * sin(vAlong * 46.)) * .45);
      col = mix(col, vec3(.4, .44, .49), smoothstep(.84, .9, vAlong) * .85);
    #endif
  #endif
  vec3 id = vec3(floor(q.xy), q.z);
  vec4 r = hash(id + 7.);
  vec2 off = fract(q.xy) - .5 - (r.xy - .5) * .5;
  float tall = (.45 + .55 * r.z) * smoothstep(.05, .5, have), h = vH / tall;
  float wide = .52 * sqrt(max(0., 1. - h)) + .06, d = length(off), aa = fwidth(d) * .8;
  float a = 1. - smoothstep(wide - aa, wide + aa, d);
  if (vH > 0. && (h > 1. || a < .06)) discard;
  float tone = r.w;
  vec3 fur = col * (.56 + .66 * tone), green = mix(vec3(.018, .13, .02), vec3(.23, .55, .075), tone * .65 + .2 * vH);
  vec3 albedo = mix(fur, green, grass);
  float deep = mix(mix(.85, .3, smoothstep(.1, .5, have)), 1.12, pow(vH, mix(.75, .9, grass)));
  vec3 n = normalize(vN + vec3(off, 0.) * .5);
  gl_FragColor = vec4(shade(albedo, n, normalize(vV), deep, .05 * vH * (1. - grass) * tone), vH > 0. ? a : 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/** Deriyi `shells` kez çoğaltır; en dıştaki önce çizilir ki arkada kalan teller derinlik testinde erken elensin. */
export function layers(geometry: BufferGeometry, shells: number): InstancedBufferGeometry {
  const g = new InstancedBufferGeometry();
  g.index = geometry.index;
  for (const [name, attribute] of Object.entries(geometry.attributes)) g.setAttribute(name, attribute);
  g.instanceCount = shells;
  g.boundingSphere = geometry.boundingSphere;
  return g;
}

export function furMaterial(shared: Uniforms, uniforms: Uniforms = {}, defines: Record<string, string> = {}) {
  return new ShaderMaterial({
    vertexShader: VERT,
    fragmentShader: FRAG,
    defines,
    side: FrontSide,
    alphaToCoverage: true,
    uniforms: {
      ...shared,
      uShells: { value: 1 },
      uLength: { value: 0.045 },
      uWind: { value: new Vector3(0.35, 0, 0.2) },
      ...uniforms,
    },
  });
}
