/**
 * Kedi başının biçimi, tasmanın yeri ve halkalar. Model Blender'da aynı formüllerle yapıldı
 * (planedaro/commit-planet, render/shape.py); burada yalnızca veriye bağlı parçaların (tasma, ağaç, halka)
 * modelin üstüne tam oturması için gereken kadarı var. Biri değişirse diğeri de değişmelidir.
 */
import { Vector3 } from 'three';
import type { Day, Planet } from './types';

export const TAU = Math.PI * 2;
/** tasmanın enlemi, hafta sayısı ve bugünün boylamı (yüzün hemen sağı) */
export const BAND = -0.47;
export const WEEKS = 53;
export const TODAY_LON = 0.5;
export const RINGS = [1.53, 1.67, 1.79];
/** başın en, boy, derinlik oranı ve köşeliliği (2 küre, büyüdükçe kutu) */
export const HEAD = [1.08, 0.95, 1.0] as const;
const POWER = 2.6;

export const dir = (lat: number, lon: number) =>
  new Vector3(Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon));

export const boxRadius = (v: Vector3) =>
  (Math.abs(v.x) ** POWER + Math.abs(v.y) ** POWER + Math.abs(v.z) ** POWER) ** (-1 / POWER);

/** Birim yöndeki noktayı başın yüzeyine taşır (e: 1 yüzey, 1'den büyükse dışarısı). */
export function headify(v: Vector3, e = 1): Vector3 {
  const r = boxRadius(v) * e;
  return new Vector3(v.x * HEAD[0] * r, v.y * HEAD[1] * r, v.z * HEAD[2] * r);
}

/** Yüzeyin o yöndeki normali. */
export function normalAt(v: Vector3, h = 0.004): Vector3 {
  const side = Math.abs(v.y) < 0.9 ? new Vector3(0, 1, 0) : new Vector3(1, 0, 0);
  const a = new Vector3().crossVectors(v, side).normalize();
  const b = new Vector3().crossVectors(v, a);
  const p = (t: Vector3, k: number) => headify(v.clone().addScaledVector(t, k).normalize());
  const n = p(a, h)
    .sub(p(a, -h))
    .cross(p(b, h).sub(p(b, -h)))
    .normalize();
  return n.dot(v) < 0 ? n.negate() : n;
}

/** Eğik halkanın a açısındaki noktası. */
export function ringPoint(radius: number, a: number, out = new Vector3()): Vector3 {
  const x = Math.cos(a) * radius;
  const z = Math.sin(a) * radius;
  const y = -z * Math.sin(0.2);
  const c = Math.cos(0.1);
  const s = Math.sin(0.1);
  return out.set(x * c - y * s, x * s + y * c - 0.5, z * Math.cos(0.2));
}

/** Son 53 hafta, yıl sınırından bağımsız (ocakta tasma boş kalmaz). */
export function recentDays(planet: Planet): Day[] {
  const DAY = 864e5;
  const known = new Map<number, [number, number]>();
  for (const y of planet.years) y.days.forEach((d, i) => known.set(Date.UTC(y.year, 0, 1) + i * DAY, d));
  const today = Date.parse(`${planet.today}T00:00:00Z`);
  const dow = new Date(today).getUTCDay();
  const out: Day[] = [];
  for (let week = WEEKS - 1; week >= 0; week--)
    for (let weekday = 0; weekday < 7; weekday++) {
      const back = week * 7 + dow - weekday;
      const date = today - back * DAY;
      const [count, level] = (back >= 0 && known.get(date)) || [0, 0];
      out.push({
        weekday,
        week,
        count,
        level,
        date: new Date(date).toISOString().slice(0, 10),
        today: back === 0,
        future: back < 0,
      });
    }
  return out;
}

/** Tohumlu rastgele sayı: ağaç her açılışta aynı büyür (yıl değişince değişir). */
export function random(seed: number): () => number {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
