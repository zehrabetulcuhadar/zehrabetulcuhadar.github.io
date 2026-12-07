/**
 * Ana sayfanın gökyüzündeki gerçek yıldızları üretir: src/data/real-sky.ts
 *
 * Kaynak: d3-celestial projesinin veri dosyaları (Hipparcos kataloğundan türetilmiştir, BSD-3 lisanslı):
 *   https://github.com/ofrohn/d3-celestial/tree/master/data
 * Bu betik derlemenin parçası DEĞİLDİR; yalnızca veri yenilenmek istenirse elle çalıştırılır:
 *   node scripts/make-real-sky.mjs            (dosyaları internetten indirir)
 *   node scripts/make-real-sky.mjs <klasör>   (stars.6.json ve constellations.lines.json o klasörden okunur)
 *
 * Ne yapar:
 *  - Avcı'nın (Orion) kemerini merkez alan bir gökyüzü haritası çıkarır (eş uzaklıklı azimut izdüşümü:
 *    merkeze yakın takımyıldızların biçimi bozulmaz).
 *  - 5,3 kadirden parlak yıldızları alır: yer (x, y), parlaklık ve renk (B-V) birkaç bayta sıkıştırılır.
 *  - Açılışta çizgileri gösterilen takımyıldızların çizgilerini ve etiket yerlerini ekler.
 * Çıktı küçük bir metindir (base64); tarayıcıda Web Worker çözer (bkz. src/scripts/home/sky-core.ts).
 */
import { readFile, writeFile } from 'node:fs/promises';

const BASE = 'https://raw.githubusercontent.com/ofrohn/d3-celestial/master/data/';
const dir = process.argv[2];
const load = async (name) =>
  JSON.parse(dir ? await readFile(`${dir}/${name}`, 'utf8') : await (await fetch(BASE + name)).text());

const stars = (await load('stars.6.json')).features;
const lines = (await load('constellations.lines.json')).features;

/** Haritanın merkezi: Avcı'nın kemerinin ortası (Alnilam). */
const RA0 = (84.05 * Math.PI) / 180;
const DE0 = (-1.2 * Math.PI) / 180;
const MAG_LIMIT = 5.3;
/** Koordinat birimi: 1/5000 radyan (Int16'ya sığar). */
const UNIT = 5000;

/** Gök koordinatı (derece) → harita düzlemi (radyan; x doğuya, y kuzeye). */
function project(lon, lat, ra0 = RA0, de0 = DE0) {
  const DE0 = de0;
  let l = (lon * Math.PI) / 180 - ra0;
  l = ((((l + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
  const p = (lat * Math.PI) / 180;
  const cosc = Math.sin(DE0) * Math.sin(p) + Math.cos(DE0) * Math.cos(p) * Math.cos(l);
  const c = Math.acos(Math.max(-1, Math.min(1, cosc)));
  const k = c < 1e-9 ? 1 : c / Math.sin(c);
  return {
    x: k * Math.cos(p) * Math.sin(l),
    y: k * (Math.cos(DE0) * Math.sin(p) - Math.sin(DE0) * Math.cos(p) * Math.cos(l)),
    c,
  };
}

// sayfanın gösterebileceği en geniş pencere (çok geniş ekran ve telefon dahil)
const inWindow = ({ x, y, c }) => x >= -0.62 && x <= 2.6 && y >= -1.75 && y <= 0.66 && c < 2.9;

const picked = stars
  .map((f) => ({ ...project(...f.geometry.coordinates), mag: f.properties.mag, bv: Number(f.properties.bv) || 0.6 }))
  .filter((s) => s.mag <= MAG_LIMIT && inWindow(s))
  .sort((a, b) => a.mag - b.mag);

// yıldız başına 6 bayt: x, y (Int16), parlaklık ve renk (Uint8)
const buf = Buffer.alloc(picked.length * 6);
picked.forEach((s, i) => {
  buf.writeInt16LE(Math.round(s.x * UNIT), i * 6);
  buf.writeInt16LE(Math.round(s.y * UNIT), i * 6 + 2);
  buf.writeUInt8(Math.max(0, Math.min(255, Math.round((s.mag + 2) * 32))), i * 6 + 4);
  buf.writeUInt8(Math.max(0, Math.min(255, Math.round((s.bv + 0.4) * 100))), i * 6 + 5);
});

// çizgileri gösterilen takımyıldızlar ve adları
const SHOWN = {
  Ori: { tr: 'Avcı', en: 'Orion', at: 'below' },
  CMa: { tr: 'Büyük Köpek', en: 'Canis Major', at: 'below' },
  Lep: { tr: 'Tavşan', en: 'Lepus', at: 'below' },
  Tau: { tr: 'Boğa', en: 'Taurus', at: 'above' },
};
const figures = [];
for (const [id, name] of Object.entries(SHOWN)) {
  const f = lines.find((l) => l.id === id);
  const paths = f.geometry.coordinates.map((line) =>
    line.map(([lon, lat]) => {
      const p = project(lon, lat);
      return [Math.round(p.x * UNIT), Math.round(p.y * UNIT)];
    }),
  );
  const pts = paths.flat();
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const cx = Math.round((Math.min(...xs) + Math.max(...xs)) / 2);
  // etiket: şeklin altına, üstüne ya da doğu (sol) kenarına
  const label =
    name.at === 'below'
      ? [cx, Math.min(...ys), 0, 1]
      : name.at === 'above'
        ? [cx, Math.max(...ys), 0, -1]
        : [Math.max(...xs), Math.round((Math.min(...ys) + Math.max(...ys)) / 2), -1, 0];
  figures.push({ id, tr: name.tr, en: name.en, label, paths });
}

/*
  Ekranın öbür yanı: Yay (Sagittarius), Zehra'nın burcu. Gerçek gökte Avcı'nın yanında değildir (göğün karşı
  tarafındadır, yaz gecelerinde görünür); bu yüzden haritanın parçası olarak değil, kendi merkezine göre ayrı
  çizilir. Biçimi gerçektir. Köşeleri yıldız olarak da çizilir.
*/
const SGR = lines.find((l) => l.id === 'Sgr');
const sgrAll = SGR.geometry.coordinates.flat();
const sgrRa = ((sgrAll.reduce((a, [lon]) => a + ((lon + 360) % 360), 0) / sgrAll.length) * Math.PI) / 180;
const sgrDe = ((sgrAll.reduce((a, [, lat]) => a + lat, 0) / sgrAll.length) * Math.PI) / 180;
const inset = {
  id: 'Sgr',
  tr: 'Yay',
  en: 'Sagittarius',
  paths: SGR.geometry.coordinates.map((line) =>
    line.map(([lon, lat]) => {
      const p = project(lon, lat, sgrRa, sgrDe);
      return [Math.round(p.x * UNIT), Math.round(p.y * UNIT)];
    }),
  ),
};
{
  const ys = inset.paths.flat().map((p) => p[1]);
  const xs = inset.paths.flat().map((p) => p[0]);
  inset.label = [Math.round((Math.min(...xs) + Math.max(...xs)) / 2), Math.min(...ys), 0, 1];
}

// adı yazılan yıldızlar (çatıdaki kedi Bellatrix ve köpek Sirius adlarını bu ikisinden alır)
const NAMED = [
  ['Sirius', 101.2872, -16.7161, 1],
  ['Bellatrix', 81.2828, 6.3497, 1],
  ['Betelgeuse', 88.7929, 7.4071, 0],
  ['Rigel', 78.6345, -8.2016, 0],
  ['Aldebaran', 68.9802, 16.5093, 0],
].map(([name, lon, lat, pet]) => {
  const p = project(lon, lat);
  return { name, x: Math.round(p.x * UNIT), y: Math.round(p.y * UNIT), pet };
});

const out = `/**
 * ÜRETİLMİŞ DOSYA: elle düzenlenmez. Yenilemek için: node scripts/make-real-sky.mjs
 *
 * Ana sayfanın gökyüzündeki gerçek yıldızlar: Avcı (Orion) çevresindeki kış göğü.
 * ${picked.length} yıldız (5,3 kadirden parlak olanlar), Hipparcos kataloğundan (d3-celestial verisi, BSD-3).
 * Koordinatlar harita düzlemindedir: x doğuya, y kuzeye; birim 1/${UNIT} radyan; merkez Avcı'nın kemeri.
 * Yıldız başına 6 bayt: x, y (Int16), parlaklık ((kadir + 2) × 32) ve renk ((B-V + 0,4) × 100).
 */
export const SKY_UNIT = ${UNIT};
export const SKY_STARS =
  '${buf.toString('base64')}';

export interface SkyFigure {
  id: string;
  tr: string;
  en: string;
  /** etiketin yeri ve hangi yöne açılacağı: x, y, dx, dy */
  label: [number, number, number, number];
  paths: [number, number][][];
}
export const SKY_FIGURES: SkyFigure[] = ${JSON.stringify(figures)};

/** Yay (Sagittarius): haritadan ayrı, kendi merkezine göre çizilir; ekranın öbür yanında durur. */
export const SKY_INSET: SkyFigure = ${JSON.stringify(inset)};

/** Adı yazılan yıldızlar; pet: çatıdaki kedi ve köpeğe adını veren iki yıldız (daha belirgin yazılır). */
export const SKY_NAMED: { name: string; x: number; y: number; pet: number }[] = ${JSON.stringify(NAMED)};
`;
await writeFile(new URL('../src/data/real-sky.ts', import.meta.url), out);
console.log(`real-sky.ts: ${picked.length} yıldız, ${buf.length} bayt, ${figures.length} takımyıldız`);
