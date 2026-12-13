import * as THREE from 'three';
import { clay } from './characters/kit';

/** İz için kaç nokta tutulur ve noktalar kaç saniyede bir alınır (iz ~0.8 sn geriye uzanır). */
const TRAIL_N = 34;
const TRAIL_STEP = 0.024;

const trailVert = /* glsl */ `
  attribute float aAlpha;
  varying float vA;
  void main() {
    vA = aAlpha;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;
const trailFrag = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying float vA;
  void main() { gl_FragColor = vec4(uColor, vA * uOpacity); }`;

interface Meteor {
  g: THREE.Group;
  rock: THREE.Mesh;
  trail: THREE.Mesh;
  mat: THREE.ShaderMaterial;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  /** merkezin (güneş/ay kedi) kütle çekimi katsayısı ve çekirdeğe çok yaklaşınca sapmasın diye yumuşatma */
  gm: number;
  soft: number;
  hist: THREE.Vector3[];
  count: number;
  acc: number;
  t: number;
  life: number;
  out: number;
  seen: boolean;
  size: number;
  spin: THREE.Vector3;
}

/**
 * Arka planda ara sıra geçen kil meteorlar: yamuk bir kaya ve arkasında yumuşak, eğri bir iz.
 * Merkezdeki güneşin (gece ay kedinin) kütle çekimine göre uçarlar: düz girer, merkeze yaklaştıkça
 * hızlanıp yörüngeleri merkezin etrafında bükülür, sonra uzaklaşır (hiperbolik geçiş).
 */
export class Meteors {
  private pool: Meteor[] = [];
  private wait = 5;
  private c = new THREE.Vector3();
  private tmp = new THREE.Vector3();
  private tan = new THREE.Vector3();
  private side = new THREE.Vector3();
  private view = new THREE.Vector3();
  private ndc = new THREE.Vector3();

  constructor(private scene: THREE.Scene) {
    const tints = ['#D9B9A0', '#C9B4DA', '#E8C58C'];
    for (let i = 0; i < 3; i++) {
      const geo = new THREE.IcosahedronGeometry(1, 1);
      const p = geo.attributes.position as THREE.BufferAttribute;
      // köşeleri rastgele içeri-dışarı iterek yamuk bir kaya yap (aynı konumdaki köşeler aynı kalsın)
      const seen = new Map<string, number>();
      for (let k = 0; k < p.count; k++) {
        const key = `${p.getX(k).toFixed(3)},${p.getY(k).toFixed(3)},${p.getZ(k).toFixed(3)}`;
        let f = seen.get(key);
        if (f === undefined) {
          f = 0.72 + Math.random() * 0.5;
          seen.set(key, f);
        }
        p.setXYZ(k, p.getX(k) * f, p.getY(k) * f * 0.8, p.getZ(k) * f);
      }
      geo.computeVertexNormals();
      const rock = new THREE.Mesh(geo, clay(tints[i], { emissive: 0.2, rough: 0.95 }));

      // iz: kameraya dönük, baştan kuyruğa incelen ve sönen bir şerit (her karede geçmiş konumlardan kurulur)
      const tg = new THREE.BufferGeometry();
      tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL_N * 2 * 3), 3));
      tg.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array(TRAIL_N * 2), 1));
      const idx: number[] = [];
      for (let k = 0; k < TRAIL_N - 1; k++) {
        const a = k * 2;
        idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
      tg.setIndex(idx);
      const mat = new THREE.ShaderMaterial({
        uniforms: { uColor: { value: new THREE.Color('#FFE2B0') }, uOpacity: { value: 0 } },
        vertexShader: trailVert,
        fragmentShader: trailFrag,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const trail = new THREE.Mesh(tg, mat);
      trail.frustumCulled = false;
      trail.visible = false;
      rock.visible = false;
      const g = new THREE.Group();
      g.add(rock);
      scene.add(g, trail);
      this.pool.push({
        g,
        rock,
        trail,
        mat,
        pos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        gm: 0,
        soft: 1,
        hist: Array.from({ length: TRAIL_N }, () => new THREE.Vector3()),
        count: 0,
        acc: 0,
        t: -1,
        life: 12,
        out: 0,
        seen: false,
        size: 1,
        spin: new THREE.Vector3(),
      });
    }
  }

  private spawn(camera: THREE.PerspectiveCamera, center: THREE.Vector3) {
    const m = this.pool.find((x) => x.t < 0);
    if (!m) return;
    const fwd = new THREE.Vector3(),
      right = new THREE.Vector3(),
      up = new THREE.Vector3();
    camera.getWorldDirection(fwd);
    right.crossVectors(fwd, camera.up).normalize();
    up.crossVectors(right, fwd).normalize();

    // merkez ekranda (ya da ekranın hemen yanında) ise meteor onun derinliğinde geçer: bükülme açıkça görünür.
    this.ndc.copy(center).project(camera);
    const depth = this.tmp.copy(center).sub(camera.position).dot(fwd);
    const centerOnScreen = depth > 20 && Math.abs(this.ndc.x) < 1.15 && Math.abs(this.ndc.y) < 1.15;
    const d = centerOnScreen
      ? THREE.MathUtils.clamp(depth + (Math.random() - 0.5) * 16, 30, 150)
      : 70 + Math.random() * 45;
    const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * d;
    const halfW = halfH * camera.aspect;
    const dir = Math.random() < 0.5 ? 1 : -1;
    const base = camera.position.clone().addScaledVector(fwd, d);

    let y0: number;
    if (centerOnScreen) {
      // merkezin biraz üstünden ya da altından girer; çekim onu merkezin çevresinden dolandırır
      const cy = this.tmp.copy(center).sub(base).dot(up);
      const sgn = Math.random() < 0.5 ? 1 : -1;
      y0 = cy + sgn * halfH * (0.22 + Math.random() * 0.32);
    } else {
      y0 = halfH * (0.35 + Math.random() * 0.75) * (Math.random() < 0.8 ? 1 : -1);
    }
    m.pos
      .copy(base)
      .addScaledVector(right, -dir * (halfW + 6))
      .addScaledVector(up, y0);
    // ekranı yaklaşık 7-10 saniyede geçecek bir hız; hafif aşağı/yukarı eğimli ve biraz derine doğru
    const speed = (2 * halfW) / (7 + Math.random() * 3);
    m.vel
      .copy(right)
      .multiplyScalar(dir)
      .addScaledVector(up, (Math.random() - 0.5) * 0.35 - (y0 > 0 ? 0.12 : -0.12))
      .addScaledVector(fwd, (Math.random() - 0.5) * 0.25)
      .normalize()
      .multiplyScalar(speed);

    // çekim katsayısı: başlangıç doğrusunun merkeze en yakın uzaklığı b ise, sonsuzdan gelen bir cismin
    // sapma açısı δ için GM = tan(δ/2)·b·v². Merkez görünüyorsa belirgin (55-105°), değilse hafif (18-32°) bükülür.
    this.tmp.copy(center).sub(m.pos);
    const along = this.tmp.dot(m.vel) / speed;
    const b = Math.max(3, Math.sqrt(Math.max(0, this.tmp.lengthSq() - along * along)));
    const defl = THREE.MathUtils.degToRad(centerOnScreen ? 55 + Math.random() * 50 : 18 + Math.random() * 14);
    m.gm = Math.tan(defl / 2) * b * speed * speed;
    m.soft = b * 0.35;

    m.life = 16;
    m.t = 0;
    m.out = 0;
    m.seen = false;
    m.acc = 0;
    m.count = 1;
    m.hist[0].copy(m.pos);
    // eskiden hep 70-115 birim uzaktan geçerlerdi; merkezin derinliğinde (daha yakında) geçince ekranda aynı boyda kalsınlar
    m.size = (0.7 + Math.random() * 0.9) * THREE.MathUtils.clamp(d / 92, 0.3, 1);
    m.g.scale.setScalar(m.size);
    m.spin.set(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1);
    m.g.position.copy(m.pos);
    m.rock.visible = m.trail.visible = true;
  }

  /** Merkeze doğru ivme (yumuşatılmış ters kare). */
  private accel(m: Meteor, p: THREE.Vector3, out: THREE.Vector3) {
    out.copy(this.c).sub(p);
    const r2 = out.lengthSq() + m.soft * m.soft;
    return out.multiplyScalar(m.gm / (r2 * Math.sqrt(r2)));
  }

  private step(m: Meteor, dt: number) {
    // yarı örtük Euler, küçük alt adımlarla (yakın geçişte de kararlı)
    const n = Math.max(1, Math.ceil(dt / 0.008));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      this.accel(m, m.pos, this.tmp);
      m.vel.addScaledVector(this.tmp, h);
      m.pos.addScaledVector(m.vel, h);
    }
  }

  private buildTrail(m: Meteor, camera: THREE.PerspectiveCamera) {
    const pos = m.trail.geometry.attributes.position as THREE.BufferAttribute;
    const al = m.trail.geometry.attributes.aAlpha as THREE.BufferAttribute;
    const n = m.count;
    // hist[0] = en yeni (kayanın yeri), sonra geriye doğru
    m.hist[0].copy(m.pos);
    for (let i = 0; i < TRAIL_N; i++) {
      const k = Math.min(i, n - 1);
      const p = m.hist[k];
      const q = m.hist[Math.min(k + 1, n - 1)];
      const o = m.hist[Math.max(k - 1, 0)];
      this.tan.copy(o).sub(q);
      if (this.tan.lengthSq() < 1e-8) this.tan.copy(m.vel);
      this.view.copy(p).sub(camera.position);
      this.side.crossVectors(this.tan, this.view).normalize();
      const u = i / (TRAIL_N - 1);
      const w = (1 - u) * 0.62 * m.size + 0.02;
      pos.setXYZ(i * 2, p.x + this.side.x * w, p.y + this.side.y * w, p.z + this.side.z * w);
      pos.setXYZ(i * 2 + 1, p.x - this.side.x * w, p.y - this.side.y * w, p.z - this.side.z * w);
      const a = i < n ? Math.pow(1 - u, 1.6) : 0;
      al.setX(i * 2, a);
      al.setX(i * 2 + 1, a);
    }
    pos.needsUpdate = true;
    al.needsUpdate = true;
  }

  update(dt: number, camera: THREE.PerspectiveCamera, night: number, paused: boolean, center?: THREE.Vector3) {
    this.c.copy(center ?? this.c.set(0, 0, 0));
    if (!paused) {
      this.wait -= dt;
      if (this.wait <= 0) {
        this.spawn(camera, this.c);
        this.wait = 5 + Math.random() * 8;
      }
    }
    dt = Math.min(dt, 0.05);
    for (const m of this.pool) {
      if (m.t < 0) continue;
      m.t += dt;
      this.step(m, dt);
      // izin noktaları: sabit aralıklarla kaydır
      m.acc += dt;
      while (m.acc >= TRAIL_STEP) {
        m.acc -= TRAIL_STEP;
        for (let i = TRAIL_N - 1; i > 0; i--) m.hist[i].copy(m.hist[i - 1]);
        m.hist[0].copy(m.pos);
        m.count = Math.min(TRAIL_N, m.count + 1);
      }
      // ekrana girdi mi, sonra çıktı mı
      this.ndc.copy(m.pos).project(camera);
      const inside = this.ndc.z < 1 && Math.abs(this.ndc.x) < 1.08 && Math.abs(this.ndc.y) < 1.08;
      if (inside) m.seen = true;
      if (m.seen && !inside) m.out += dt;
      const done = m.t > m.life || m.out > 1.2 || (paused && m.t > 0.2 && !inside);
      if (done) {
        m.t = -1;
        m.rock.visible = m.trail.visible = false;
        continue;
      }
      m.g.position.copy(m.pos);
      m.rock.rotation.x += m.spin.x * dt * 1.6;
      m.rock.rotation.y += m.spin.y * dt * 1.6;
      m.rock.rotation.z += m.spin.z * dt * 1.6;
      this.buildTrail(m, camera);
      const fade = Math.min(1, m.t * 1.6) * Math.min(1, (m.life - m.t) * 1.5) * (1 - Math.min(1, m.out / 1.2));
      m.mat.uniforms.uOpacity.value = fade * (0.55 + night * 0.4);
      (m.mat.uniforms.uColor.value as THREE.Color).set(night > 0.5 ? '#FFE2B0' : '#F2A27A');
      const blend = night > 0.5 ? THREE.AdditiveBlending : THREE.NormalBlending;
      if (m.mat.blending !== blend) {
        m.mat.blending = blend;
        m.mat.needsUpdate = true;
      }
    }
  }
}
