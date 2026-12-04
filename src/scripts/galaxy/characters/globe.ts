import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { clamp01, damp, ease, OneShot, rbox, smooth, type Character, type CharacterState } from './kit';
import { DOT } from '../sky';

/**
 * Harita Dünyası (komşu galaksi): komşu sitenin konsepti olan haritalar ve coğrafi veri.
 * Pastel kil değil, onun sitesindeki gibi uzayda dönen bir Dünya: elle çizilmiş kıtalar, eş yükselti çizgileri,
 * dağ sırtları, nehirler, kayan bulutlar, yumuşak gece-gündüz çizgisi ve karanlık yüzde şehir ışıkları.
 * Üstünde mor enlem-boylam ağı, 40.77°N 29.94°E noktasında bir konum iğnesi ve yayılan halkalar var.
 * Büyük çember rotalarında uçaklar, gemiler ve bir kamyon süzülür; arkalarında sönen izler kalır
 * (kara ve deniz araçlarının önünde "ham GPS noktası" zıplar, araç ise aradaki yolu yumuşakça tamamlar).
 * Çevrede harita arayüzü parçaları yüzer: yakınlaştırma düğmeleri, ölçek çubuğu, pusula, katman düğmesi,
 * ekranın ortasındaki noktanın koordinatını gösteren okuma kutusu ve dünyayı saran bir koordinat şeridi.
 * Küçük bir uydu tarama ışınıyla yüzeyi gezer.
 * Üzerine gelince ağ parlar, parçalar açılır. Tıklanınca dünya iğneyi öne getirir, iğne zıplayarak iner,
 * halkalar yayılır ve iğnenin çevresinde harita karoları "yüklenir".
 */

const VIOLET = '#8B7CF6';
const VIOLET_HOT = '#C9BFFF';
const PIN = { lat: 40.77, lon: 29.94 };
const R = 0.92;
const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
const TAU = Math.PI * 2;

/** three.js küre UV'siyle birebir: enlem/boylamdan yüzey noktası. */
function llToVec(lat: number, lon: number, r: number, out = new THREE.Vector3()) {
  const phi = ((lon + 180) / 360) * TAU;
  const la = THREE.MathUtils.degToRad(lat);
  return out.set(-Math.cos(phi) * Math.cos(la) * r, Math.sin(la) * r, Math.sin(phi) * Math.cos(la) * r);
}
/** Tersi: küre üzerindeki yönden enlem/boylam. */
function vecToLL(v: THREE.Vector3): [number, number] {
  const lat = THREE.MathUtils.radToDeg(Math.asin(THREE.MathUtils.clamp(v.y / v.length(), -1, 1)));
  let lon = THREE.MathUtils.radToDeg(Math.atan2(v.z, -v.x)) - 180;
  if (lon < -180) lon += 360;
  return [lat, lon];
}

/** Tohumlu rastgele: bulutlar ve şehirler her açılışta aynı çıkar. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const fmtLL = (lat: number, lon: number) =>
  `${Math.abs(lat).toFixed(2)}°${lat >= 0 ? 'N' : 'S'} ${Math.abs(lon).toFixed(2)}°${lon >= 0 ? 'E' : 'W'}`;

/* =====================================================================================
 * Kıtalar: elle sadeleştirilmiş kıyı çizgileri (boylam, enlem çiftleri). Çizerken köşeler yuvarlatılır.
 * ===================================================================================== */
// prettier-ignore
const LAND: number[][] = [
  // Kuzey Amerika
  [-168,66,-162,70,-156,71,-141,70,-128,70,-115,68,-108,68,-95,70,-88,68,-82,69,-81,64,-87,64,-94,59,-90,57,-82,55,-80,51,-79,55,-77,60,-78,62,-72,62,-65,59,-62,57,-56,52,-60,50,-66,50,-65,47,-61,46,-66,44,-70,43,-71,41,-74,40,-76,36,-78,34,-81,31,-80,26,-82,26,-83,30,-88,30,-90,29,-94,29,-97,27,-98,22,-96,19,-94,18,-91,19,-90,21,-87,21,-88,16,-84,15,-83,11,-80,9,-77,8,-79,7,-83,8,-86,11,-88,13,-92,14,-96,16,-102,18,-106,22,-109,26,-113,31,-114.5,31.5,-111,25,-110,23,-112.5,26,-115.5,30,-117,32.5,-120,34.5,-122,37,-124,40,-124,46,-123,49,-127,51,-131,55,-135,58,-140,60,-146,61,-152,59,-158,57,-164,55,-160,58,-164,60,-166,63,-162,64,-166,65.5],
  // Grönland, Baffin, Ellesmere, Victoria
  [-73,78,-66,81,-45,83,-25,83,-18,80,-20,75,-22,71,-28,68,-36,66,-42,62,-44,60,-48,61,-52,65,-54,69,-58,75,-68,76],
  [-80,73,-72,71,-66,67,-62,66,-65,62,-72,64,-78,66,-84,70,-88,73],
  [-90,77,-78,77,-64,82,-75,83,-90,81],
  [-117,71,-105,69,-101,72,-110,73.5,-117,73],
  // Güney Amerika
  [-77,8,-72,12,-68,11.5,-63,10.5,-60,8.5,-56,6,-51,4.5,-50,0,-44,-2.5,-39,-3.5,-35,-5.5,-35,-9,-38,-13,-39,-18,-41,-22,-45,-24,-48,-26,-49,-29,-52,-33,-56,-35,-57,-37,-62,-39,-64,-41,-65,-45,-68,-50,-68.5,-53,-66,-55,-71,-54.5,-74,-51,-75,-46,-73,-40,-73,-36,-71,-30,-70,-24,-70,-18,-75,-15,-79,-8,-81,-5,-80,-2,-80,1,-78,3,-77.5,6],
  // Afrika, Madagaskar
  [-17,15,-17,21,-13,27,-10,30,-6,35.5,-2,35.5,3,37,10,37.5,11,34,15,32.5,20,31,21,33,25,32,30,31.5,34,31,34,28,36,22,38,17,42.5,11.5,44,11,51,12,50,8,47,3,42,-2,40,-6,40,-11,40.5,-15,36,-19,35,-24,32.5,-27,30,-31,26,-34,20,-35,18,-33,16,-28,12,-18,13.5,-12,12,-6,9,-1,9.5,4,6,4.5,3,6.5,-3,5,-8,4.5,-12,7.5,-15,11],
  [44,-25,47,-25,50,-16,49,-12,47,-15,44,-17,43.5,-22],
  // Avrasya
  [-9,37,-9.5,43,-2,43.5,-1.5,46,-4.5,48.5,1,50,4,52,8,54,8.5,57,10.5,57.5,10,54.5,14,54,19,54.5,21,57,24,59,30,60,23,60,21.5,63,25,65.5,22,65.8,17.5,62,18,59.5,16,56.5,13,55.5,11,59,7,58,5,61,10.5,64.5,14,67.5,19,70,26,71,32,70,41,67.5,40,64.5,44,66,44,68.5,54,68.5,60,69,68,68.5,68,72,73,72.5,80,73,88,75.5,100,77.5,108,77,113,74,125,73.5,130,71,140,72.5,150,71,160,70,170,70,180,68.5,188,66,190,65,182,64.5,179,62.5,171,60,163,59.5,162,55,158,51.5,156,52,156,57,160,60.5,155,59.5,143,59,135,54.5,141,53,140,48,135,43.5,130,42.5,127.5,39.5,129,35.5,126.5,34.5,126,37.5,124.5,40,121,40.5,118,39,122.5,37,119.5,35,122,31,120,27,116,23,110,21,108.5,21.5,106,19,109,13,107,10.5,105,9,103,11,100.5,13.5,99.5,10,103.5,2,101,2.5,98,8.5,98,15.5,94.5,17,92,21.5,89,22,86.5,20,82,16.5,80,13,78,8,76,10,73,17,72.5,21,70,21,67,25,62,25,57,26,54,26.5,50,30,48,29.5,51,25,54,24,56.5,26,59.5,22.5,55,17.5,48,14,43.5,13,42,17,39,21.5,36,27,34.5,31.5,36,36,30.5,36.5,27,37,26.5,40,24,41,22.5,37,21,39,19.5,41.5,14,45,12.5,44,18,40,16,38,15.5,40,12,42,8.5,44,3.5,43,0,39.5,-2,37,-5.5,36],
  // Britanya, İrlanda, İzlanda, Svalbard, Novaya Zemlya
  [-5.5,50,1,51,1.5,53,-1,55,-2,57.5,-3,58.7,-6,58,-5,55,-3,54,-4.5,53,-5,51.7],
  [-10,52,-6,52,-5.5,54.5,-8,55.3,-10,54],
  [-24,65.5,-21,63.5,-14,64.5,-14,66,-18,66.5,-22,66.3],
  [12,78,20,80.3,27,80,22,77.5,16,76.8],
  [52,71,56,73.5,62,76,68,77,60,74.5,56,71],
  // Japonya, Tayvan, Filipinler, Endonezya, Yeni Gine, Sri Lanka
  [130,31.5,131.5,33.5,135.5,34,140,35.5,141.5,38,141.5,41,140,41,139.5,38.5,136.5,37,132.5,35.5,130.5,34],
  [140,42,143,42.2,145.5,43.5,143.5,44.5,141.5,45.3,141,43],
  [120.2,23,121,22,122,25,121,25.2],
  [120,14,121.5,18.5,122.5,17,124,13,126,9,126,6.5,122,7,123.5,10.5,121,13],
  [109,1.5,111,-3,116,-4,118,1,117,6.5,115,5,111.5,3],
  [95.5,5.5,98,4,104,-2,106,-5.5,102,-4.5,98.5,0],
  [105.5,-6.5,110,-6.5,114.5,-7.5,114,-8.5,108,-7.8],
  [119.5,-5,120,0.5,124.5,1.2,121.5,-1,123,-4.5,121,-3],
  [131,-1,135,-3.5,138,-1.8,144,-4,147.5,-6.5,150,-10.3,146,-8.5,141,-9,138,-8,134,-4.2,132,-3],
  [80,9.5,81.8,7.5,81,6,80,6.5],
  // Avustralya, Tazmanya, Yeni Zelanda
  [114,-22,113.5,-26,115,-31,115.5,-34.5,119,-34.5,124,-33,129,-31.7,134,-32.5,137.5,-35,140,-37.8,144,-38.5,147,-38.2,150,-37,151.5,-33,153.5,-28,153,-25,149.5,-22,146,-19,145.5,-15,143,-13,142.5,-11,141.5,-13.5,140.5,-17.5,136.5,-15.5,136.5,-12,132,-11.3,130,-13,129,-15,125.5,-14,122,-17,119,-20],
  [145,-41,148,-41,148,-43.3,146,-43.5],
  [173,-35,175.5,-37,178,-38,177,-39.5,175,-41.5,174.5,-39],
  [172.5,-40.8,174,-42,171,-45.5,168.5,-46.5,166.5,-45.8,169,-43.5],
  // Küba, Hispanyola
  [-85,22,-80,23,-75,20.5,-74.5,20,-78,20.3,-82,22],
  [-74.3,18.5,-72,19.8,-68.5,18.8,-71,17.8],
  // Antarktika (dikiş görünmesin diye iki yana taşar)
  [-200,-77,-180,-78,-160,-77,-150,-76,-135,-74.5,-120,-74,-105,-73,-95,-72.5,-80,-73,-70,-70,-63,-65,-58,-63.5,-60,-68,-62,-74,-50,-78,-35,-78,-25,-74.5,-12,-71.5,0,-70,15,-69.5,30,-69,40,-67.5,52,-66,62,-67.5,72,-69,80,-67,95,-66,110,-66,125,-66.5,140,-67,152,-68.5,165,-70.5,170,-73,166,-78,180,-78,200,-77,200,-96,-200,-96],
];
// prettier-ignore
const LAKES: number[][] = [
  [28,42,31,41.2,36,41.2,41,41.5,39.5,44,37,45.5,33.5,45,31,46.5,28.5,44.5], // Karadeniz
  [47,45,51,46.5,53,44,52,41.5,54,39,53,37,50,37.5,49,40.5,47.5,43], // Hazar
  [-92,47,-85,48.5,-84,46,-88,46.5], // Büyük Göller
  [-87.5,42,-86,45.5,-82,45.5,-80,44,-83,43],
  [32,0.5,34,-0.5,33,-2.5,31.8,-1.5], // Victoria
];
// prettier-ignore
const RANGES: number[][] = [
  [-150,62,-135,60,-125,54,-117,48,-112,43,-107,38,-105,33], [-107,29,-103,23,-99,19], [-84,34,-79,38,-74,42],
  [-73,9,-77,2,-78,-5,-75,-12,-70,-17,-68,-24,-70,-33,-71,-42,-73,-50],
  [6,45,10,46.8,15,47], [-1.5,42.8,2.5,42.5], [7,60,13,65,19,68.5], [-8,31,-2,34,8,35.5],
  [30,38.5,38,39.5,44,42.5,48,41], [45,37,50,32.5,55,29], [59,66,59,58,58,52],
  [71,36.5,77,33.5,83,29.5,90,28,97,28.5], [70,41,78,42.5,87,43.5], [85,50,92,48,100,51],
  [112,57,128,62,142,65,160,66], [38,12,37,5,35,-3,34,-10], [27,-31,30,-27], [146,-18,149,-25,151,-31,148,-37],
];
// prettier-ignore
const RIVERS: number[][] = [
  [-74,-5,-67,-3.5,-60,-3.2,-55,-2.3,-50.5,-0.8], [32.5,2,31.5,10,33,16,31,22,32.5,26,31.2,30.8],
  [-94,46,-91,41,-90,35,-90.5,30], [26,-8,25,0,19,1,16,-3,12.8,-5.8], [92,33.5,100,28,106,30,113,30,121,31.5],
  [36,57,45,56,49,52,45,48.5,48,46], [84,50,78,57,69,62,70,67], [92,52,90,60,86,68,83,71.5],
  [108,54,118,60,128,63,127,71], [10,48,17,48,20,45,26,44,29,45.2], [78,30,82,26,88,25,90,22.5],
  [-10,10,-3,16.5,3,13,6.5,5.5], [-48,-17,-54,-24,-59,-29,-58.5,-34], [147,-36,142,-34.5,139.5,-35.5],
];
/** Bitki örtüsü lekeleri: boylam, enlem, yarıçap x/y (derece), renk, opaklık. */
// prettier-ignore
const BIOMES: [number, number, number, number, string, number][] = [
  // kuzey ormanları
  [-100,56,36,7,'#3E7A52',0.6], [95,60,52,7,'#3E7A52',0.6], [18,63,8,5,'#3E7A52',0.5],
  // gür yeşil
  [-62,-4,20,13,'#2E8B57',0.9], [22,-1,13,9,'#2E8B57',0.9], [104,14,14,14,'#2E8B57',0.8], [115,0,22,9,'#2E8B57',0.9],
  [79,19,9,11,'#4E9A58',0.65], [112,26,11,7,'#3F9458',0.7], [-88,15,10,7,'#2E8B57',0.8], [-47,-21,9,9,'#3F9458',0.7],
  [38,-14,9,10,'#4E9A58',0.5], [47,-19,4,7,'#3F9458',0.7], [150,-28,5,12,'#4E9A58',0.75], [-83,33,9,6,'#4E9A58',0.6],
  [-6,7,12,4,'#2E8B57',0.8], [141,-5,10,4,'#2E8B57',0.9], [138,37,6,6,'#4E9A58',0.6], [12,49,18,8,'#5FA463',0.5],
  [-124,50,5,9,'#3E7A52',0.6],
  // çöller
  [8,23,30,9,'#E3C78D',0.95], [46,23,10,9,'#E3C78D',0.9], [57,32,8,5,'#DCC08A',0.7], [63,43,12,5,'#D8C08C',0.6],
  [95,41,18,5,'#DDBF86',0.8], [71,27,3,3,'#E3C78D',0.6], [132,-25,15,8,'#E0B27A',0.9], [19,-23,8,7,'#E0BE84',0.8],
  [-110,31,9,7,'#DDBF86',0.75], [-70,-23,2.5,8,'#DDBF86',0.8], [-68,-45,3.5,7,'#CDBB8C',0.6], [47,7,5,6,'#E0BE84',0.7],
  // yaylalar
  [88,33,12,4.5,'#B89B6E',0.8], [-68,-18,3,6,'#B89B6E',0.6], [-110,42,5,8,'#A99A6C',0.4], [39,9,4,4,'#A99A6C',0.4],
  // buz
  [-41,73,13,11,'#F2F6FB',1], [-90,77,22,6,'#F2F6FB',0.85], [18,79,10,3,'#F2F6FB',1], [60,75,8,4,'#F2F6FB',0.9],
  [100,76,25,3,'#E8EEF5',0.6],
];
/** Büyük şehirler: boylam, enlem, parlaklık. */
// prettier-ignore
const CITIES: number[] = [
  -74,40.7,1, -118.2,34,1, -87.6,41.9,.8, -95.4,29.8,.7, -80.2,25.8,.6, -79.4,43.7,.7, -99.1,19.4,1, -122.4,37.8,.7,
  -122.3,47.6,.5, -74.1,4.7,.7, -77,-12,.7, -70.7,-33.5,.6, -58.4,-34.6,.9, -46.6,-23.5,1, -43.2,-22.9,.8,
  -.1,51.5,1, 2.35,48.85,1, -3.7,40.4,.8, 13.4,52.5,.8, 12.5,41.9,.7, 37.6,55.75,1, 29,41,1, 31.2,30,1, 3.4,6.5,.9,
  15.3,-4.3,.6, 28,-26.2,.8, 36.8,-1.3,.6, 18.4,-33.9,.5, 51.4,35.7,.8, 44.4,33.3,.6, 46.7,24.7,.6, 55.3,25.2,.7,
  67,24.9,.8, 72.9,19.1,1, 77.2,28.6,1, 88.4,22.6,.8, 90.4,23.8,.8, 77.6,13,.7, 100.5,13.75,.8, 103.8,1.35,.7,
  106.8,-6.2,.9, 121,14.6,.8, 114.2,22.3,.9, 121.5,31.2,1, 116.4,39.9,1, 127,37.5,1, 139.7,35.7,1, 135.5,34.7,.8,
  106.5,29.5,.7, 151.2,-33.9,.8, 145,-37.8,.7, 115.9,-32,.4, 174.8,-36.8,.4, 83,55,.4, 69.2,41.3,.5, 30.5,50.45,.6,
  18,59.3,.5, -9.1,38.7,.5, -7.6,33.6,.5, 38.7,9,.5, -.2,5.6,.5, -66.9,10.5,.5, -105,39.7,.4, -84.4,33.75,.6, 32.85,39.93,.6,
];
/** Yerleşimin yoğun olduğu bölgeler: boylam aralığı, enlem aralığı, nokta sayısı. */
// prettier-ignore
const REGIONS: number[][] = [
  [-9,30,37,58,150], [-98,-70,28,46,130], [-124,-115,32,48,30], [70,90,9,30,150], [103,122,22,41,170],
  [126,141,33,40,40], [96,122,-8,20,70], [30,58,24,40,50], [30,33,22,31,25], [-15,12,5,14,50], [25,40,-30,5,40],
  [-55,-36,-30,-4,60], [-80,-62,-15,11,30], [-105,-85,14,24,35], [30,90,50,58,50], [140,153,-38,-25,25],
];

const hexA = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};

/**
 * Dünya dokuları, bir kez çizilir (1024×512, piksel piksel döngü yok, hepsi vektör çizim):
 *  - day: okyanus, kıta sahanlığı, kıtalar, bitki örtüsü, eş yükselti çizgileri, dağlar, nehirler
 *  - data: R = şehir ışıkları, G = su maskesi, B = bulutlar
 */
function paintEarth() {
  const W = 1024,
    H = 512,
    K = W / 360;
  const X = (lon: number) => (lon + 180) * K,
    Y = (lat: number) => (90 - lat) * K;
  const poly = (path: Path2D, ll: number[]) => {
    const n = ll.length / 2;
    for (const dx of [-W, 0, W]) {
      const px = (i: number) => X(ll[(i % n) * 2]) + dx,
        py = (i: number) => Y(ll[(i % n) * 2 + 1]);
      path.moveTo((px(n - 1) + px(0)) / 2, (py(n - 1) + py(0)) / 2);
      for (let i = 0; i < n; i++) path.quadraticCurveTo(px(i), py(i), (px(i) + px(i + 1)) / 2, (py(i) + py(i + 1)) / 2);
      path.closePath();
    }
  };
  const land = new Path2D(),
    lakes = new Path2D();
  LAND.forEach((p) => poly(land, p));
  LAKES.forEach((p) => poly(lakes, p));
  const canvas = () => {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    return c;
  };

  // kıyıya paralel halkalar: denizde derinlik, karada eş yükselti çizgisi olarak kullanılır
  const ringC = canvas();
  {
    const x = ringC.getContext('2d')!;
    x.lineJoin = 'round';
    x.strokeStyle = '#fff';
    for (const d of [19, 12.5, 6.5]) {
      x.globalCompositeOperation = 'source-over';
      x.lineWidth = 2 * d + 1.8;
      x.stroke(land);
      x.globalCompositeOperation = 'destination-out';
      x.lineWidth = 2 * d - 1.8;
      x.stroke(land);
    }
  }

  /* ---------- gündüz haritası ---------- */
  const rnd = rng(7);
  const dayC = canvas();
  const x = dayC.getContext('2d')!;
  x.lineJoin = x.lineCap = 'round';
  const sea = x.createLinearGradient(0, 0, 0, H);
  sea.addColorStop(0, '#1B2F78');
  sea.addColorStop(0.22, '#122A78');
  sea.addColorStop(0.5, '#1A4AA8');
  sea.addColorStop(0.78, '#122A78');
  sea.addColorStop(1, '#1B2F78');
  x.fillStyle = sea;
  x.fillRect(0, 0, W, H);
  const blob = (lon: number, lat: number, rx: number, ry: number, color: string, a: number) => {
    for (const dx of [-W, 0, W]) {
      if (X(lon) + dx + rx * K < 0 || X(lon) + dx - rx * K > W) continue;
      x.save();
      x.translate(X(lon) + dx, Y(lat));
      x.scale(rx * K, ry * K);
      const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, hexA(color, a));
      g.addColorStop(0.55, hexA(color, a * 0.78));
      g.addColorStop(1, hexA(color, 0));
      x.fillStyle = g;
      x.beginPath();
      x.arc(0, 0, 1, 0, TAU);
      x.fill();
      x.restore();
    }
  };
  // okyanusta açık ve koyu havzalar
  blob(-150, 5, 45, 22, '#2C63C4', 0.35);
  blob(-30, 8, 22, 26, '#2C63C4', 0.3);
  blob(75, -12, 28, 18, '#2C63C4', 0.32);
  blob(-120, -42, 40, 14, '#0B1C5C', 0.4);
  blob(160, 38, 30, 12, '#0B1C5C', 0.35);
  blob(-40, 42, 18, 10, '#0B1C5C', 0.3);
  // kıta sahanlığı: kıyıya yaklaştıkça açılan turkuaz
  for (const [w, a] of [
    [34, 0.1],
    [20, 0.14],
    [10, 0.24],
  ]) {
    x.lineWidth = w;
    x.strokeStyle = `rgba(86,170,245,${a})`;
    x.stroke(land);
  }
  x.globalAlpha = 0.16;
  x.drawImage(ringC, 0, 0);
  x.globalAlpha = 1;

  // kara: enleme göre iklim kuşakları
  const g = x.createLinearGradient(0, 0, 0, H);
  const stops: [number, string][] = [
    [90, '#EDF2F7'],
    [76, '#CDD8D2'],
    [67, '#93AD8E'],
    [56, '#4F8B5C'],
    [43, '#74AA60'],
    [31, '#BDB36C'],
    [22, '#DBC084'],
    [12, '#A1B762'],
    [0, '#409659'],
    [-12, '#93B45E'],
    [-24, '#D4B87E'],
    [-35, '#82B165'],
    [-50, '#719C6C'],
    [-62, '#CDD8D2'],
    [-68, '#F1F5F9'],
    [-90, '#FFFFFF'],
  ];
  stops.forEach(([lat, c]) => g.addColorStop((90 - lat) / 180, c));
  x.fillStyle = g;
  x.fill(land);
  x.save();
  x.clip(land);
  BIOMES.forEach((b) => blob(...b));
  // eş yükselti çizgileri
  x.globalAlpha = 0.3;
  x.drawImage(ringC, 0, 0);
  x.globalAlpha = 1;
  // nehirler ve dağlar için çoklu çizgi
  const line = (ll: number[]) => {
    for (const dx of [-W, 0, W]) {
      x.beginPath();
      for (let i = 0; i < ll.length; i += 2) {
        if (i === 0) x.moveTo(X(ll[i]) + dx, Y(ll[i + 1]));
        else x.lineTo(X(ll[i]) + dx, Y(ll[i + 1]));
      }
      x.stroke();
    }
  };
  // dağ sırtları: eski haritalardaki gibi yan yana küçük tepeler (sol yüzü aydınlık, sağ yüzü gölgeli)
  x.strokeStyle = 'rgba(120,98,66,0.28)';
  x.lineWidth = 6;
  RANGES.forEach(line);
  const peaks: [number, number, number][] = [];
  for (const ll of RANGES)
    for (let i = 0; i + 3 < ll.length; i += 2) {
      const ax = X(ll[i]),
        ay = Y(ll[i + 1]),
        bx = X(ll[i + 2]),
        by = Y(ll[i + 3]);
      const n = Math.max(1, Math.round(Math.hypot(bx - ax, by - ay) / 5.5));
      for (let k = 0; k < n; k++) {
        const u = (k + rnd() * 0.5) / n;
        peaks.push([
          ax + (bx - ax) * u + (rnd() - 0.5) * 2.5,
          ay + (by - ay) * u + (rnd() - 0.5) * 2.5,
          2.5 + rnd() * 1.5,
        ]);
      }
    }
  peaks.sort((a, b) => a[1] - b[1]);
  for (const [px, py, sz] of peaks) {
    x.fillStyle = 'rgba(128,104,74,0.9)';
    x.beginPath();
    x.moveTo(px, py - sz * 1.15);
    x.lineTo(px + sz, py + sz * 0.5);
    x.lineTo(px, py + sz * 0.5);
    x.fill();
    x.fillStyle = '#FCF7E8';
    x.beginPath();
    x.moveTo(px, py - sz * 1.15);
    x.lineTo(px - sz * 0.9, py + sz * 0.5);
    x.lineTo(px, py + sz * 0.5);
    x.fill();
  }
  // nehirler
  x.strokeStyle = 'rgba(120,190,255,0.9)';
  x.lineWidth = 1.5;
  RIVERS.forEach((r) => line(r));
  x.restore();
  // göller ve iç denizler
  x.fillStyle = '#1C49A6';
  x.fill(lakes);
  // kıyı çizgisi
  x.strokeStyle = 'rgba(232,244,255,0.6)';
  x.lineWidth = 1.3;
  x.stroke(land);
  x.stroke(lakes);
  // kuzey kutbu deniz buzu
  for (let i = 0; i < 46; i++)
    blob(-180 + i * 8 + rnd() * 5, 86 + rnd() * 3, 7 + rnd() * 4, 4 + rnd() * 3.5, '#EEF3FA', 0.9);
  // kâğıt dokusu: seyrek, çok hafif benekler
  for (let i = 0; i < 2600; i++) {
    x.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,30,0.06)';
    x.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2, 1 + rnd() * 2);
  }

  /* ---------- veri dokusu: R şehir ışıkları, G su, B bulut ---------- */
  const dataC = canvas();
  const d = dataC.getContext('2d')!;
  d.fillStyle = '#00FF00';
  d.fillRect(0, 0, W, H);
  d.fillStyle = '#000';
  d.fill(land);
  d.fillStyle = '#00FF00';
  d.fill(lakes);
  d.globalCompositeOperation = 'lighter';
  const dot = (px: number, py: number, r: number, color: string, a: number) => {
    for (const dx of [-W, 0, W]) {
      if (px + dx + r < 0 || px + dx - r > W) continue;
      const gr = d.createRadialGradient(px + dx, py, 0, px + dx, py, r);
      gr.addColorStop(0, hexA(color, a));
      gr.addColorStop(1, hexA(color, 0));
      d.fillStyle = gr;
      d.beginPath();
      d.arc(px + dx, py, r, 0, TAU);
      d.fill();
    }
  };
  const gauss = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
  for (let i = 0; i < CITIES.length; i += 3) {
    const cx = X(CITIES[i]),
      cy = Y(CITIES[i + 1]),
      w = CITIES[i + 2];
    dot(cx, cy, 2.6 + w * 2.6, '#FF0000', 0.95);
    // şehrin çevresine saçılan banliyöler
    for (let k = 0; k < 5 + w * 9; k++) {
      const px = cx + gauss() * 9,
        py = cy + gauss() * 7;
      if (d.isPointInPath(land, px, py)) dot(px, py, 1.4 + rnd() * 1.3, '#FF0000', 0.5 + rnd() * 0.4);
    }
  }
  for (const [l0, l1, a0, a1, n] of REGIONS)
    for (let k = 0; k < n; k++) {
      const px = X(l0 + rnd() * (l1 - l0)),
        py = Y(a0 + rnd() * (a1 - a0));
      if (d.isPointInPath(land, px, py) && !d.isPointInPath(lakes, px, py))
        dot(px, py, 1.3 + rnd() * 1.4, '#FF0000', 0.35 + rnd() * 0.5);
    }
  // bulutlar: kuşaklar halinde yumuşak pofuduk kümeler ve birkaç sarmal fırtına
  for (let c = 0; c < 80; c++) {
    const r = rnd();
    const lat = r < 0.28 ? 5 + gauss() * 7 : r < 0.62 ? 48 + gauss() * 10 : r < 0.9 ? -50 + gauss() * 9 : gauss() * 32;
    const cx = rnd() * W,
      cy = Y(lat),
      len = 26 + rnd() * 70,
      slope = (rnd() - 0.5) * 0.5;
    const n = 10 + Math.floor(rnd() * 18);
    for (let k = 0; k < n; k++) {
      const ox = (rnd() - 0.5) * len;
      dot(cx + ox, cy + gauss() * len * 0.13 + slope * ox, 5 + rnd() * 9, '#0000FF', 0.34);
    }
  }
  for (let c = 0; c < 6; c++) {
    const cx = rnd() * W,
      cy = Y((c % 2 ? -1 : 1) * (34 + rnd() * 20)),
      dir = c % 2 ? -1 : 1;
    for (let k = 0; k < 46; k++) {
      const a = k * 0.3 * dir + c,
        rr = 3 + k * 0.95;
      dot(cx + Math.cos(a) * rr * 1.25, cy + Math.sin(a) * rr, 4 + rnd() * 4 + k * 0.06, '#0000FF', 0.36);
    }
  }

  const day = new THREE.CanvasTexture(dayC);
  day.colorSpace = THREE.SRGBColorSpace;
  const data = new THREE.CanvasTexture(dataC);
  data.colorSpace = THREE.NoColorSpace;
  for (const t of [day, data]) {
    t.wrapS = THREE.RepeatWrapping;
    t.anisotropy = 4;
  }
  return { day, data };
}

/* =====================================================================================
 * Dünya yüzeyi: tek çizim çağrısında yüzey, bulutlar, şehir ışıkları, mor ağ, iğne halkaları,
 * karo ızgarası ve uydu tarama izi. Işık bakış uzayında sabit (sol üst ön), böylece gece çizgisi hep görünür.
 * ===================================================================================== */
const EARTH_VERT = /* glsl */ `
  varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vO;
  void main(){
    vUv = uv; vO = normalize(position);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }`;
const EARTH_FRAG = /* glsl */ `
  uniform sampler2D uDay; uniform sampler2D uData;
  uniform float uTime, uNight, uGlow, uCloud, uTile, uTileR, uRip, uRipK, uRipR, uScanK;
  uniform vec3 uPin, uScan, uViolet, uHot;
  varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vO;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  // ekran pikseline göre sabit kalınlıkta, kenarı yumuşak ızgara çizgisi
  float gl(float c, float st, float px){
    float w = fwidth(c);
    float d = abs(fract(c / st - 0.5) - 0.5) * st;
    return 1.0 - smoothstep(px * w * 0.5, px * w * 0.5 + w, d);
  }
  void main(){
    vec3 N = normalize(vN), V = normalize(vV), O = normalize(vO);
    vec3 L = normalize(vec3(-0.74, 0.5, 0.45));
    float nl = dot(N, L);
    float day = smoothstep(-0.32 + uNight * 0.5, 0.38 + uNight * 0.5, nl);
    vec3 base = texture2D(uDay, vUv).rgb;
    vec3 data = texture2D(uData, vUv).rgb;
    vec2 cuv = vec2(vUv.x + uCloud, vUv.y);
    float cl = smoothstep(0.26, 0.6, texture2D(uData, cuv).b);
    float sh = smoothstep(0.26, 0.6, texture2D(uData, cuv + vec2(0.007, 0.009)).b);

    // yüzey: gündüz aydınlık, gece koyu lacivert
    float lit = mix(0.07, 1.0, day) * (0.82 + 0.34 * max(nl, 0.0)) * (1.0 - uNight * 0.18);
    vec3 col = base * lit * (1.0 - 0.34 * sh * day);
    col += base * vec3(0.03, 0.045, 0.13) * (1.0 - day);
    // denizde güneş parıltısı
    float spec = pow(max(dot(N, normalize(L + V)), 0.0), 42.0);
    col += vec3(0.75, 0.86, 1.0) * spec * data.g * 0.55 * day * (1.0 - cl);
    // şehir ışıkları: yalnızca karanlık yüzde, hafifçe kırpışır
    float tw = 0.72 + 0.28 * sin(uTime * 2.6 + hash(floor(vUv * vec2(340.0, 170.0))) * 40.0);
    col += vec3(1.0, 0.74, 0.36) * data.r * (1.0 - day) * (1.0 - cl * 0.75) * tw * (1.25 + uNight * 1.1);
    // bulutlar
    vec3 cc = mix(vec3(0.10, 0.13, 0.27), vec3(1.0), day * (0.82 + 0.18 * max(nl, 0.0)));
    col = mix(col, cc, cl * 0.9);

    // mor enlem-boylam ağı
    float lon = vUv.x * 360.0, lat = vUv.y * 180.0 - 90.0;
    float pol = 1.0 - smoothstep(70.0, 84.0, abs(lat));
    float g = max(gl(lon, 15.0, 0.9) * pol, gl(lat, 15.0, 0.9));
    float major = max(gl(lon, 90.0, 1.8) * pol, gl(lat, 90.0, 1.8));
    float wl = fwidth(lat);
    float trop = (1.0 - smoothstep(wl * 0.7, wl * 1.7, abs(abs(lat) - 23.44))) * step(0.5, fract(lon / 3.0));
    float shimmer = 0.78 + 0.22 * sin(lon * 0.105 - uTime * 1.4);
    float gk = 0.42 + uGlow * 0.3 + uNight * 0.15;
    vec3 gc = mix(uViolet, uHot, 0.1 + uGlow * 0.3);
    float ga = clamp((g * 0.55 + major * 0.55 + trop * 0.6) * gk * shimmer, 0.0, 1.0);
    col = mix(col, gc, ga * 0.7) + gc * ga * 0.3;

    // iğnenin çevresi: ev noktası, yayılan halkalar
    float d = acos(clamp(dot(O, uPin), -1.0, 1.0));
    col += uHot * exp(-d * d * 700.0) * 0.9;
    float rings = 0.0;
    for (int i = 0; i < 3; i++) {
      float ph = fract(uRip + float(i) / 3.0);
      rings += (1.0 - smoothstep(0.0, 0.009 + ph * 0.012, abs(d - ph * uRipR))) * (1.0 - ph);
    }
    col += uHot * rings * uRipK;

    // tıklayınca: iğneden dışa doğru yüklenen harita karoları (yakında daha ince)
    float e1 = max(gl(lon, 7.5, 1.3) * pol, gl(lat, 7.5, 1.3));
    float e2 = max(gl(lon, 3.75, 1.3) * pol, gl(lat, 3.75, 1.3));
    float near = 1.0 - step(uTileR * 0.45, d);
    float s = mix(7.5, 3.75, near);
    float h = hash(floor(vec2(lon, lat) / s) + s);
    float app = smoothstep(0.0, 0.06, uTileR - d - h * 0.22);
    float fade = (1.0 - smoothstep(0.55, 1.0, uTile)) * step(0.001, uTile);
    float flick = 0.5 + 0.5 * sin(uTime * 14.0 + h * 30.0);
    col += uHot * (mix(e1, e2, near) * 0.8 + 0.07 + 0.2 * h * flick) * app * fade;
    col += uHot * (1.0 - smoothstep(0.0, 0.035, abs(d - uTileR))) * fade * 1.1;

    // uydunun tarama izi
    float ds = acos(clamp(dot(O, uScan), -1.0, 1.0));
    float foot = 1.0 - smoothstep(0.155, 0.175, ds);
    float scan = 0.5 + 0.5 * sin(ds * 210.0 - uTime * 9.0);
    col += uViolet * (foot * (0.16 + 0.3 * scan) + (1.0 - smoothstep(0.0, 0.012, abs(ds - 0.165))) * 0.9) * uScanK;

    // atmosfer: kenarda mavi-mor ince ışık
    float fres = pow(1.0 - max(dot(N, V), 0.0), 2.6);
    col += vec3(0.36, 0.5, 1.0) * fres * (0.3 + 0.75 * day + uGlow * 0.35);
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }`;

/* ---------- rotalardaki izler: tek ağ, her rota için baş konumu uniform ---------- */
const NR = 8;
const TRAIL_VERT = /* glsl */ `
  attribute float aR; attribute float aS; attribute vec3 aC;
  uniform float uHead[${NR}];
  varying vec2 vUv; varying float vD; varying float vS; varying vec3 vC;
  void main(){
    vUv = uv; vS = aS; vC = aC; vD = uHead[int(aR + 0.5)] - uv.x;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;
const TRAIL_FRAG = /* glsl */ `
  uniform float uK;
  varying vec2 vUv; varying float vD; varying float vS; varying vec3 vC;
  void main(){
    float across = 1.0 - smoothstep(0.45, 1.0, abs(vUv.y));
    float dash = step(0.5, fract(vS)) * (0.26 + uK * 0.3);
    float trail = (vD > 0.0 && vD < 0.26) ? pow(1.0 - vD / 0.26, 1.5) : 0.0;
    float ends = smoothstep(0.0, 0.03, vUv.x) * (1.0 - smoothstep(0.97, 1.0, vUv.x));
    float a = max(dash, trail) * across * ends;
    gl_FragColor = vec4(mix(vC, vec3(1.0), trail * 0.55), a);
    #include <colorspace_fragment>
  }`;

/* ---------- küçük parçaları tek ağda birleştirmek için: köşe renkli parça ---------- */
const tmpC = new THREE.Color();
function part(g: THREE.BufferGeometry, color: string, m?: THREE.Matrix4) {
  const x = g.index ? g.toNonIndexed() : g.clone();
  if (m) x.applyMatrix4(m);
  for (const k of Object.keys(x.attributes)) if (k !== 'position' && k !== 'normal') x.deleteAttribute(k);
  tmpC.set(color);
  const n = x.attributes.position.count;
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([tmpC.r, tmpC.g, tmpC.b], i * 3);
  x.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return x;
}
const tmpO = new THREE.Object3D();
function T(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s: number | [number, number, number] = 1) {
  tmpO.position.set(x, y, z);
  tmpO.rotation.set(rx, ry, rz);
  if (typeof s === 'number') tmpO.scale.setScalar(s);
  else tmpO.scale.set(s[0], s[1], s[2]);
  tmpO.updateMatrix();
  return tmpO.matrix.clone();
}

/** Uçak: burnu +Z, sırtı +Y. */
function planeGeo() {
  const W = '#F6F4FF',
    HP = Math.PI / 2;
  const ps = [
    part(new THREE.CapsuleGeometry(0.014, 0.078, 4, 12), W, T(0, 0, 0, HP)),
    part(new THREE.SphereGeometry(0.0122, 10, 8), '#1D2452', T(0, 0.006, 0.036, 0, 0, 0, [1, 0.8, 1.5])), // kokpit camı
    part(rbox(0.004, 0.03, 0.024, 0.002, 1), VIOLET, T(0, 0.02, -0.044, -0.4)), // dikey kuyruk
    part(rbox(0.05, 0.004, 0.016, 0.002, 1), W, T(0, 0.003, -0.047)),
    part(new THREE.SphereGeometry(0.006, 8, 6), VIOLET, T(0, 0, -0.054, 0, 0, 0, [1, 1, 1.6])),
  ];
  for (const sx of [-1, 1]) {
    ps.push(
      part(rbox(0.068, 0.0045, 0.027, 0.002, 1), W, T(sx * 0.04, -0.002, -0.004, 0, -sx * 0.36, sx * 0.05)),
      part(rbox(0.012, 0.006, 0.02, 0.002, 1), VIOLET, T(sx * 0.074, 0.001, -0.017, 0, -sx * 0.36, sx * 0.05)), // kanat ucu
      part(new THREE.CylinderGeometry(0.0062, 0.0055, 0.022, 10), VIOLET, T(sx * 0.032, -0.01, 0.006, HP)), // motor
      part(new THREE.CylinderGeometry(0.0045, 0.0045, 0.003, 10), '#1D2452', T(sx * 0.032, -0.01, 0.0175, HP)),
    );
  }
  return mergeGeometries(ps, false)!;
}

/** Yük gemisi: pruvası +Z, tabanı y=0. */
function shipGeo() {
  const s = new THREE.Shape();
  s.moveTo(-0.017, -0.05);
  s.lineTo(0.017, -0.05);
  s.lineTo(0.021, 0.022);
  s.quadraticCurveTo(0.014, 0.05, 0, 0.062);
  s.quadraticCurveTo(-0.014, 0.05, -0.021, 0.022);
  s.closePath();
  const hull = (depth: number) =>
    new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 5 }).rotateX(Math.PI / 2);
  const ps = [
    part(hull(0.008), '#E0566B', T(0, 0.008, 0, 0, 0, 0, [0.93, 1, 0.97])), // su hattı
    part(hull(0.012), '#1B2A66', T(0, 0.02, 0)),
    part(hull(0.002), '#F6F4FF', T(0, 0.0215, 0, 0, 0, 0, [0.86, 1, 0.92])), // güverte
    part(rbox(0.028, 0.02, 0.016, 0.003, 1), '#F6F4FF', T(0, 0.031, -0.036)), // köprü
    part(rbox(0.03, 0.005, 0.004, 0.001, 1), '#1D2452', T(0, 0.035, -0.0275)),
    part(new THREE.CylinderGeometry(0.0045, 0.0055, 0.016, 10), VIOLET, T(0, 0.047, -0.039)), // baca
    part(new THREE.CylinderGeometry(0.0047, 0.0047, 0.003, 10), '#F6F4FF', T(0, 0.051, -0.039)),
  ];
  const cols = [VIOLET, '#5DD6C0', '#F7C548', '#F2766B', '#6CC5EE', '#F6F4FF'];
  let k = 0;
  for (let i = 0; i < 3; i++)
    for (const sx of [-1, 1]) {
      ps.push(part(rbox(0.013, 0.011, 0.019, 0.002, 1), cols[k % 6], T(sx * 0.0075, 0.028, -0.014 + i * 0.022)));
      if (i < 2)
        ps.push(
          part(rbox(0.013, 0.01, 0.019, 0.002, 1), cols[(k + 3) % 6], T(sx * 0.0075, 0.0385, -0.014 + i * 0.022)),
        );
      k++;
    }
  return mergeGeometries(ps, false)!;
}

/** Kamyon: önü +Z, tekerlekleri y=0'a basar. */
function truckGeo() {
  const ps = [
    part(rbox(0.03, 0.03, 0.056, 0.004, 2), '#F6F4FF', T(0, 0.026, -0.014)), // kasa
    part(rbox(0.031, 0.006, 0.057, 0.002, 1), VIOLET, T(0, 0.022, -0.014)), // kasadaki şerit
    part(rbox(0.028, 0.025, 0.02, 0.005, 2), VIOLET, T(0, 0.021, 0.028)), // kabin
    part(rbox(0.024, 0.01, 0.004, 0.002, 1), '#1D2452', T(0, 0.027, 0.0375)), // ön cam
    part(rbox(0.026, 0.004, 0.004, 0.001, 1), '#F7C548', T(0, 0.012, 0.0385)), // farlar
    part(rbox(0.024, 0.005, 0.08, 0.002, 1), '#2A2A44', T(0, 0.009, -0.004)), // şasi
  ];
  for (const sx of [-1, 1])
    for (const z of [0.027, -0.012, -0.03])
      ps.push(
        part(
          new THREE.CylinderGeometry(0.0075, 0.0075, 0.006, 12),
          '#1A1A2E',
          T(sx * 0.0145, 0.0075, z, 0, 0, Math.PI / 2),
        ),
      );
  return mergeGeometries(ps, false)!;
}

/** Uydu: -Y dünyaya bakar, güneş panelleri X ekseninde. */
function satelliteGeo() {
  const HP = Math.PI / 2;
  const ps = [
    part(rbox(0.085, 0.095, 0.085, 0.014, 2), '#EBC66E', T()), // gövde: altın folyo
    part(rbox(0.089, 0.018, 0.089, 0.006, 1), '#C7963A', T(0, 0.018, 0)),
    part(rbox(0.089, 0.01, 0.089, 0.004, 1), '#C7963A', T(0, -0.022, 0)),
    part(rbox(0.03, 0.03, 0.004, 0.003, 1), '#F6F4FF', T(0, 0, 0.0435)), // kapak
    part(new THREE.CylinderGeometry(0.014, 0.05, 0.03, 20), '#F6F4FF', T(0, -0.062, 0)), // çanak
    part(new THREE.CylinderGeometry(0.044, 0.044, 0.003, 20), '#C9CEE8', T(0, -0.0775, 0)),
    part(new THREE.CylinderGeometry(0.0025, 0.0025, 0.03, 6), '#C9CEE8', T(0, -0.09, 0)),
    part(new THREE.CylinderGeometry(0.003, 0.003, 0.07, 6), '#C9CEE8', T(0.026, 0.08, -0.024)), // anten
    part(new THREE.SphereGeometry(0.008, 10, 8), '#F2766B', T(0.026, 0.117, -0.024)),
    part(new THREE.CylinderGeometry(0.012, 0.016, 0.014, 12), '#8A8FB0', T(-0.02, 0.054, 0.016)),
  ];
  for (const sx of [-1, 1]) {
    ps.push(
      part(new THREE.CylinderGeometry(0.004, 0.004, 0.05, 6), '#C9CEE8', T(sx * 0.066, 0, 0, 0, 0, HP)),
      part(rbox(0.17, 0.006, 0.082, 0.003, 1), '#27348F', T(sx * 0.175, 0, 0, 0.45)),
      part(rbox(0.174, 0.008, 0.004, 0.001, 1), '#8E9CF5', T(sx * 0.175, 0, 0, 0.45)),
    );
    for (let i = -1; i <= 1; i++)
      ps.push(part(rbox(0.004, 0.008, 0.084, 0.001, 1), '#8E9CF5', T(sx * (0.175 + i * 0.043), 0, 0, 0.45)));
    for (const e of [-1, 1])
      ps.push(part(rbox(0.004, 0.009, 0.086, 0.001, 1), '#C9CEE8', T(sx * (0.175 + e * 0.085), 0, 0, 0.45)));
  }
  return mergeGeometries(ps, false)!;
}

/** Konum iğnesi: ucu y=0'da damla gövde, beyaz kuşak, dipte halka. */
function pinGeo() {
  const h = 0.25,
    r = 0.074;
  const pts = [new THREE.Vector2(0.0006, 0)];
  const p0 = Math.acos(r / h);
  for (let i = 0; i <= 16; i++) {
    const p = p0 + (Math.PI - p0) * (i / 16);
    pts.push(new THREE.Vector2(Math.max(0.0006, r * Math.sin(p)), h - r * Math.cos(p)));
  }
  return mergeGeometries(
    [
      part(new THREE.LatheGeometry(pts, 28), VIOLET),
      part(new THREE.SphereGeometry(r * 1.035, 28, 12), '#FFFFFF', T(0, h, 0, 0, 0, 0, [1, 0.3, 1])),
      part(new THREE.SphereGeometry(0.03, 14, 10), '#FFFFFF', T(0, h + r * 0.86, 0, 0, 0, 0, [1, 0.5, 1])),
      part(new THREE.TorusGeometry(0.05, 0.007, 8, 28), VIOLET_HOT, T(0, 0.004, 0, Math.PI / 2)),
    ],
    false,
  )!;
}

/* ---------- harita arayüzü parçaları: koyu cam üstüne mor çerçeve ---------- */
function makeChip(cw: number, ch: number, width: number) {
  const c = document.createElement('canvas');
  c.width = cw;
  c.height = ch;
  const x = c.getContext('2d')!;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(width, (width * ch) / cw, 1);
  sprite.renderOrder = 6;
  return { x, tex, mat, sprite, w: cw, h: ch, sx: width, sy: (width * ch) / cw };
}
type Chip = ReturnType<typeof makeChip>;
function panel(x: CanvasRenderingContext2D, w: number, h: number, r = 18) {
  x.clearRect(0, 0, w, h);
  x.beginPath();
  x.roundRect(4, 4, w - 8, h - 8, r);
  x.fillStyle = 'rgba(14,11,36,0.92)';
  x.fill();
  x.lineWidth = 3;
  x.strokeStyle = 'rgba(139,124,246,0.95)';
  x.stroke();
  x.beginPath();
  x.roundRect(9.5, 9.5, w - 19, h - 19, Math.max(2, r - 5));
  x.lineWidth = 1;
  x.strokeStyle = 'rgba(255,255,255,0.09)';
  x.stroke();
}

export default function create(): Character {
  const group = new THREE.Group();
  const bob = new THREE.Group();
  group.add(bob);
  const tilt = new THREE.Group(); // eksen eğikliği; tıklayınca öne doğru hafifçe eğilir
  tilt.rotation.z = 0.3;
  bob.add(tilt);
  const earth = new THREE.Group(); // dönen dünya: yüzey, iğne, rotalar birlikte döner
  tilt.add(earth);

  const pinDir = llToVec(PIN.lat, PIN.lon, 1);
  const faceAngle = 0.25 - Math.atan2(pinDir.x, pinDir.z); // iğneyi öne getiren açı (eksen eğikliği payıyla)
  earth.rotation.y = faceAngle - 0.6;

  /* ---------- yüzey ---------- */
  const tex = paintEarth();
  const U = {
    uDay: { value: tex.day },
    uData: { value: tex.data },
    uTime: { value: 0 },
    uNight: { value: 0 },
    uGlow: { value: 0 },
    uCloud: { value: 0 },
    uTile: { value: 0 },
    uTileR: { value: 0 },
    uRip: { value: 0 },
    uRipK: { value: 0.6 },
    uRipR: { value: 0.17 },
    uScanK: { value: 1 },
    uPin: { value: pinDir.clone() },
    uScan: { value: new THREE.Vector3(0, 1, 0) },
    uViolet: { value: new THREE.Color(VIOLET) },
    uHot: { value: new THREE.Color(VIOLET_HOT) },
  };
  earth.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(R, 72, 48),
      new THREE.ShaderMaterial({ uniforms: U, vertexShader: EARTH_VERT, fragmentShader: EARTH_FRAG }),
    ),
  );

  /* ---------- atmosfer halesi: kameraya dönük yumuşak halka ---------- */
  const HALO = 1.36;
  const haloTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d')!;
    const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
    const e = 1 / HALO;
    g.addColorStop(0, 'rgba(120,150,255,0)');
    g.addColorStop(e - 0.05, 'rgba(120,150,255,0)');
    g.addColorStop(e - 0.005, 'rgba(150,170,255,0.95)');
    g.addColorStop(e + 0.05, 'rgba(128,128,250,0.42)');
    g.addColorStop(e + 0.14, 'rgba(139,124,246,0.14)');
    g.addColorStop(1, 'rgba(139,124,246,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const haloMat = new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, opacity: 0.8 });
  const halo = new THREE.Sprite(haloMat);
  halo.scale.setScalar(2 * R * HALO);
  halo.renderOrder = 1;
  bob.add(halo);

  /* ---------- küçük parçaların ortak malzemesi (köşe renkli) ---------- */
  const craft = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.5,
    metalness: 0.05,
    emissive: '#2B2658',
    emissiveIntensity: 0.55,
  });
  const gloss = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.28,
    metalness: 0.1,
    emissive: '#5A4AD8',
    emissiveIntensity: 0.4,
  });

  /* ---------- konum iğnesi ---------- */
  const pinHolder = new THREE.Group();
  pinHolder.position.copy(pinDir).multiplyScalar(R);
  pinHolder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pinDir);
  earth.add(pinHolder);
  const pin = new THREE.Mesh(pinGeo(), gloss);
  pinHolder.add(pin);
  // iğnenin üstünde açılan koordinat baloncuğu
  const callout = makeChip(330, 104, 0.6);
  {
    const x = callout.x;
    x.beginPath();
    x.roundRect(4, 4, 322, 72, 18);
    x.moveTo(148, 76);
    x.lineTo(165, 100);
    x.lineTo(182, 76);
    x.fillStyle = 'rgba(14,11,36,0.94)';
    x.fill();
    x.lineWidth = 3;
    x.strokeStyle = VIOLET;
    x.stroke();
    x.fillStyle = 'rgba(14,11,36,1)';
    x.fillRect(150, 70, 30, 8);
    x.fillStyle = '#F4F1FF';
    x.font = `700 29px ${MONO}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(fmtLL(PIN.lat, PIN.lon), 165, 41);
  }
  callout.sprite.center.set(0.5, 0);
  callout.sprite.position.y = 0.33;
  callout.sprite.renderOrder = 7;
  pinHolder.add(callout.sprite);

  /* ---------- rotalar ve araçlar ---------- */
  type Kind = 'plane' | 'ship' | 'truck';
  const defs: { kind: Kind; from: [number, number]; to: [number, number]; arc: number; speed: number }[] = [
    { kind: 'plane', from: [PIN.lon, PIN.lat], to: [-74, 40.7], arc: 0.15, speed: 0.085 },
    { kind: 'plane', from: [139.7, 35.7], to: [PIN.lon, PIN.lat], arc: 0.15, speed: 0.075 },
    { kind: 'plane', from: [151.2, -33.9], to: [-118.2, 34], arc: 0.17, speed: 0.07 },
    { kind: 'plane', from: [-46.6, -23.5], to: [28, -26.2], arc: 0.13, speed: 0.09 },
    { kind: 'ship', from: [-9.6, 38.6], to: [-42.5, -23.2], arc: 0, speed: 0.05 },
    { kind: 'ship', from: [18.2, -34.6], to: [115.4, -32.6], arc: 0, speed: 0.045 },
    { kind: 'ship', from: [-78, -12.5], to: [174.5, -37.3], arc: 0, speed: 0.04 },
    { kind: 'truck', from: [PIN.lon, PIN.lat], to: [77.2, 28.6], arc: 0, speed: 0.06 },
  ];
  const kindGeo = { plane: planeGeo(), ship: shipGeo(), truck: truckGeo() };
  const kindSize = { plane: 1.5, ship: 1.45, truck: 1.5 };
  const kindColor = { plane: VIOLET_HOT, ship: '#BFE6FF', truck: '#FFD27A' };
  const fixTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d')!;
    x.strokeStyle = '#fff';
    x.lineWidth = 5;
    x.beginPath();
    x.arc(32, 32, 24, 0, TAU);
    x.stroke();
    x.fillStyle = '#fff';
    x.beginPath();
    x.arc(32, 32, 6, 0, TAU);
    x.fill();
    return new THREE.CanvasTexture(c);
  })();
  const routes = defs.map((d, i) => {
    const a = llToVec(d.from[1], d.from[0], 1),
      b = llToVec(d.to[1], d.to[0], 1);
    const om = a.angleTo(b);
    const mesh = new THREE.Mesh(kindGeo[d.kind], craft);
    earth.add(mesh);
    let fix: THREE.Sprite | null = null;
    if (d.kind !== 'plane') {
      fix = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: fixTex, color: kindColor[d.kind], transparent: true, depthWrite: false }),
      );
      fix.renderOrder = 4;
      earth.add(fix);
    }
    return { ...d, a, b, om, base: d.kind === 'plane' ? 0.035 : 0.005, mesh, fix, u: (i * 0.37 + 0.15) % 1 };
  });
  type Route = (typeof routes)[number];
  const routePoint = (r: Route, u: number, out: THREE.Vector3) => {
    const s = Math.sin(r.om);
    out
      .copy(r.a)
      .multiplyScalar(Math.sin((1 - u) * r.om) / s)
      .addScaledVector(r.b, Math.sin(u * r.om) / s);
    return out.multiplyScalar(R * (1 + r.base + r.arc * Math.sin(u * Math.PI)));
  };
  // izler: bütün rotalar tek şerit ağında
  const trailU = { uHead: { value: routes.map((r) => r.u) }, uK: { value: 0 } };
  {
    const pos: number[] = [],
      uv: number[] = [],
      aR: number[] = [],
      aS: number[] = [],
      aC: number[] = [],
      idx: number[] = [];
    const p = new THREE.Vector3(),
      q = new THREE.Vector3(),
      side = new THREE.Vector3(),
      c = new THREE.Color();
    const SEG = 72;
    routes.forEach((r, ri) => {
      const hw = r.kind === 'plane' ? 0.007 : r.kind === 'ship' ? 0.01 : 0.006;
      const lift = r.kind === 'plane' ? 0 : -0.0015; // yüzeydeki izler aracın hemen altında kalsın
      c.set(kindColor[r.kind]);
      const start = pos.length / 3;
      for (let i = 0; i <= SEG; i++) {
        const u = i / SEG;
        routePoint(r, u, p);
        routePoint(r, Math.min(1, u + 0.004), q).sub(routePoint(r, Math.max(0, u - 0.004), side));
        side.copy(q).cross(p).normalize().multiplyScalar(hw);
        p.multiplyScalar(1 + lift);
        for (const sg of [-1, 1]) {
          pos.push(p.x + side.x * sg, p.y + side.y * sg, p.z + side.z * sg);
          uv.push(u, sg);
          aR.push(ri);
          aS.push((u * r.om * R) / 0.05);
          aC.push(c.r, c.g, c.b);
        }
        if (i < SEG) {
          const k = start + i * 2;
          idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
        }
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('aR', new THREE.Float32BufferAttribute(aR, 1));
    g.setAttribute('aS', new THREE.Float32BufferAttribute(aS, 1));
    g.setAttribute('aC', new THREE.Float32BufferAttribute(aC, 3));
    g.setIndex(idx);
    const trails = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        uniforms: trailU,
        vertexShader: TRAIL_VERT,
        fragmentShader: TRAIL_FRAG,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    trails.renderOrder = 2;
    earth.add(trails);
  }
  // rota uçlarında küçük durak noktaları
  {
    const ends: number[] = [];
    const p = new THREE.Vector3();
    routes.forEach((r) => {
      for (const u of [0, 1]) {
        routePoint(r, u, p);
        ends.push(p.x, p.y, p.z);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(ends, 3));
    const pts = new THREE.Points(
      g,
      new THREE.PointsMaterial({ map: DOT, color: '#FFFFFF', size: 0.07, transparent: true, depthWrite: false }),
    );
    pts.renderOrder = 3;
    earth.add(pts);
  }

  /* ---------- uydu ve tarama ışını ---------- */
  const ORBIT = 1.5;
  const satOrbit = new THREE.Group();
  satOrbit.rotation.set(0.72, 0, 0.36);
  bob.add(satOrbit);
  const satPivot = new THREE.Group();
  satOrbit.add(satPivot);
  const sat = new THREE.Group();
  sat.position.x = ORBIT;
  sat.rotation.z = -Math.PI / 2;
  satPivot.add(sat);
  sat.add(new THREE.Mesh(satelliteGeo(), craft));
  const ledMat = new THREE.MeshBasicMaterial({ color: VIOLET_HOT });
  const led = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), ledMat);
  led.position.set(0, -0.106, 0);
  sat.add(led);
  const BEAM = ORBIT - R * 0.985 - 0.1;
  const beamU = { uTime: { value: 0 }, uK: { value: 1 }, uColor: { value: new THREE.Color(VIOLET) } };
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(0.155, BEAM, 28, 1, true).translate(0, -BEAM / 2 - 0.1, 0),
    new THREE.ShaderMaterial({
      uniforms: beamU,
      vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform float uTime, uK; uniform vec3 uColor; varying vec2 vUv;
        void main(){
          float band = step(0.5, fract(vUv.y * 9.0 + uTime * 1.6));
          float a = (0.1 + 0.16 * band) * (0.35 + 0.65 * (1.0 - vUv.y)) * uK;
          gl_FragColor = vec4(uColor, a);
          #include <colorspace_fragment>
        }`,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  beam.renderOrder = 5;
  sat.add(beam);

  /* ---------- dünyayı saran koordinat şeridi ---------- */
  const band = new THREE.Group();
  band.rotation.set(0.3, 0, -0.1);
  bob.add(band);
  const bandTex = (() => {
    const w = 2048,
      h = 48;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d')!;
    x.fillStyle = 'rgba(14,11,36,0.86)';
    x.fillRect(0, 0, w, h);
    x.fillStyle = VIOLET;
    x.fillRect(0, 0, w, 3);
    x.fillRect(0, h - 3, w, 3);
    // alt kenarda cetvel çentikleri
    for (let i = 0; i < w; i += 16) x.fillRect(i, h - (i % 64 === 0 ? 11 : 7), 2, i % 64 === 0 ? 8 : 4);
    const mx = (PIN.lon * 20037508.34) / 180,
      my = Math.log(Math.tan(Math.PI / 4 + THREE.MathUtils.degToRad(PIN.lat) / 2)) * 6378137;
    const n = 64;
    const tx = Math.floor(((PIN.lon + 180) / 360) * n),
      ty = Math.floor(((1 - my / 20037508.34) / 2) * n);
    const items = [
      fmtLL(PIN.lat, PIN.lon),
      'EPSG:3857',
      `x ${mx.toFixed(0)} y ${my.toFixed(0)}`,
      'WGS84',
      `UTM ${Math.floor((PIN.lon + 180) / 6) + 1}T`,
      'EPSG:4326',
      `z/x/y 6/${tx}/${ty}`,
      'lat/lng',
      'WebMercator',
      `Δt 16 ms`,
    ];
    x.font = `600 25px ${MONO}`;
    x.textBaseline = 'middle';
    const total = items.reduce((s, t) => s + x.measureText(t).width, 0);
    const gap = (w - total) / items.length;
    let px = gap / 2;
    items.forEach((t, i) => {
      x.fillStyle = i === 0 ? '#FFFFFF' : i % 2 ? VIOLET_HOT : '#A99CFF';
      x.fillText(t, px, h / 2 - 2);
      px += x.measureText(t).width + gap;
      x.fillStyle = VIOLET;
      x.save();
      x.translate(px - gap / 2, h / 2 - 2);
      x.rotate(Math.PI / 4);
      x.fillRect(-4, -4, 8, 8);
      x.restore();
    });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    t.repeat.x = 2;
    t.anisotropy = 8;
    return t;
  })();
  const bandMat = new THREE.MeshBasicMaterial({ map: bandTex, transparent: true, depthWrite: false, opacity: 0.92 });
  const bandMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.27, 1.27, 0.088, 96, 1, true), bandMat);
  bandMesh.renderOrder = 3;
  band.add(bandMesh);

  /* ---------- yüzen arayüz parçaları ---------- */
  const hud = new THREE.Group();
  bob.add(hud);
  const chips: { c: Chip; base: THREE.Vector3; ph: number }[] = [];
  const place = (c: Chip, x: number, y: number, z: number) => {
    c.sprite.position.set(x, y, z);
    hud.add(c.sprite);
    chips.push({ c, base: new THREE.Vector3(x, y, z), ph: chips.length * 1.7 });
    return c;
  };
  const text = (x: CanvasRenderingContext2D, s: string, px: number, py: number, font: string, color: string) => {
    x.font = font;
    x.fillStyle = color;
    x.textAlign = 'left';
    x.textBaseline = 'middle';
    x.fillText(s, px, py);
  };

  // yakınlaştırma düğmeleri
  const zoomChip = place(makeChip(92, 176, 0.2), 1.47, 0.5, 0.2);
  const drawZoom = (pressed: boolean) => {
    const { x, w, h } = zoomChip;
    panel(x, w, h, 20);
    if (pressed) {
      x.beginPath();
      x.roundRect(8, 8, w - 16, h / 2 - 10, [15, 15, 3, 3]);
      x.fillStyle = VIOLET;
      x.fill();
    }
    x.strokeStyle = 'rgba(139,124,246,0.7)';
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(18, h / 2);
    x.lineTo(w - 18, h / 2);
    x.stroke();
    x.lineCap = 'round';
    x.lineWidth = 7;
    x.strokeStyle = pressed ? '#14102E' : '#F4F1FF';
    x.beginPath();
    x.moveTo(30, 47);
    x.lineTo(62, 47);
    x.moveTo(46, 31);
    x.lineTo(46, 63);
    x.stroke();
    x.strokeStyle = '#F4F1FF';
    x.beginPath();
    x.moveTo(30, 130);
    x.lineTo(62, 130);
    x.stroke();
    zoomChip.tex.needsUpdate = true;
  };
  drawZoom(false);

  // katman düğmesi: üst üste üç yaprak, etkin olan parlak
  const layerChip = place(makeChip(112, 112, 0.24), -1.47, 0.46, 0.2);
  const drawLayers = (active: number) => {
    const { x, w, h } = layerChip;
    panel(x, w, h, 20);
    for (let i = 2; i >= 0; i--) {
      const cy = 40 + i * 16;
      x.beginPath();
      x.moveTo(56, cy - 14);
      x.lineTo(88, cy);
      x.lineTo(56, cy + 14);
      x.lineTo(24, cy);
      x.closePath();
      x.fillStyle = i === active ? VIOLET_HOT : 'rgba(40,33,92,0.96)';
      x.fill();
      x.lineWidth = 3;
      x.lineJoin = 'round';
      x.strokeStyle = i === active ? '#FFFFFF' : VIOLET;
      x.stroke();
    }
    layerChip.tex.needsUpdate = true;
  };
  drawLayers(0);

  // pusula: kuzeyi dünyanın ekranındaki kuzey yönünü gösterir
  const compass = place(makeChip(168, 168, 0.4), -1.06, 1.12, 0.15);
  {
    const { x } = compass;
    x.translate(84, 84);
    x.beginPath();
    x.arc(0, 0, 76, 0, TAU);
    x.fillStyle = 'rgba(14,11,36,0.92)';
    x.fill();
    x.lineWidth = 3.5;
    x.strokeStyle = VIOLET;
    x.stroke();
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * TAU,
        big = i % 8 === 0,
        mid = i % 4 === 0;
      x.lineWidth = big ? 3 : 1.6;
      x.strokeStyle = big ? '#F4F1FF' : 'rgba(169,156,255,0.8)';
      x.beginPath();
      x.moveTo(Math.sin(a) * 70, -Math.cos(a) * 70);
      x.lineTo(Math.sin(a) * (big ? 58 : mid ? 62 : 65), -Math.cos(a) * (big ? 58 : mid ? 62 : 65));
      x.stroke();
    }
    const arm = (a: number, len: number, wd: number, c1: string, c2: string) => {
      x.save();
      x.rotate(a);
      x.beginPath();
      x.moveTo(0, -len);
      x.lineTo(-wd, 0);
      x.lineTo(0, 0);
      x.closePath();
      x.fillStyle = c1;
      x.fill();
      x.beginPath();
      x.moveTo(0, -len);
      x.lineTo(wd, 0);
      x.lineTo(0, 0);
      x.closePath();
      x.fillStyle = c2;
      x.fill();
      x.restore();
    };
    for (let i = 0; i < 4; i++) arm(Math.PI / 4 + (i * Math.PI) / 2, 30, 8, '#5E50C8', '#3D3391');
    arm(Math.PI / 2, 44, 10, '#C8CCE8', '#8E93B8');
    arm(-Math.PI / 2, 44, 10, '#C8CCE8', '#8E93B8');
    arm(Math.PI, 46, 11, '#F4F1FF', '#B9BDDC');
    arm(0, 52, 12, '#C9BFFF', VIOLET);
    x.beginPath();
    x.arc(0, 0, 5.5, 0, TAU);
    x.fillStyle = '#14102E';
    x.fill();
    x.lineWidth = 2;
    x.strokeStyle = '#FFFFFF';
    x.stroke();
    x.fillStyle = '#FFFFFF';
    x.font = `800 21px ${MONO}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText('N', 0, -42);
    compass.tex.needsUpdate = true;
  }

  // izdüşüm kutusu: sırayla EPSG kodları ve o anki UTM dilimi
  const projChip = place(makeChip(300, 88, 0.6), 1.0, 1.16, 0.15);
  const drawProj = (label: string) => {
    const { x, w, h } = projChip;
    panel(x, w, h);
    x.strokeStyle = VIOLET_HOT;
    x.lineWidth = 2.5;
    x.beginPath();
    x.arc(46, 44, 19, 0, TAU);
    x.moveTo(27, 44);
    x.lineTo(65, 44);
    x.stroke();
    x.beginPath();
    x.ellipse(46, 44, 8, 19, 0, 0, TAU);
    x.stroke();
    text(x, label, 80, 46, `700 30px ${MONO}`, '#F4F1FF');
    projChip.tex.needsUpdate = true;
  };
  drawProj('EPSG:3857');

  // koordinat okuması: ekranın ortasındaki noktanın enlem/boylamı
  const readChip = place(makeChip(408, 124, 0.8), 0.98, -1.17, 0.3);
  const drawRead = (lat: number, lon: number, z: number) => {
    const { x, w, h } = readChip;
    panel(x, w, h, 20);
    x.strokeStyle = VIOLET_HOT;
    x.lineWidth = 2.5;
    x.beginPath();
    x.arc(48, 62, 15, 0, TAU);
    x.moveTo(48, 36);
    x.lineTo(48, 52);
    x.moveTo(48, 72);
    x.lineTo(48, 88);
    x.moveTo(22, 62);
    x.lineTo(38, 62);
    x.moveTo(58, 62);
    x.lineTo(74, 62);
    x.stroke();
    x.fillStyle = '#FFFFFF';
    x.beginPath();
    x.arc(48, 62, 3.5, 0, TAU);
    x.fill();
    text(x, fmtLL(lat, lon), 90, 46, `700 30px ${MONO}`, '#F4F1FF');
    text(x, `EPSG:4326 · zoom ${z}`, 90, 86, `600 22px ${MONO}`, '#A99CFF');
    readChip.tex.needsUpdate = true;
  };
  drawRead(PIN.lat, PIN.lon, 3);

  // ölçek çubuğu
  const scaleChip = place(makeChip(300, 92, 0.6), -1.04, -1.13, 0.3);
  const drawScale = (zoomed: boolean) => {
    const { x, w, h } = scaleChip;
    panel(x, w, h);
    text(x, '0', 26, 32, `600 22px ${MONO}`, '#A99CFF');
    x.textAlign = 'right';
    x.font = `700 23px ${MONO}`;
    x.fillStyle = '#F4F1FF';
    x.fillText(zoomed ? '250 km' : '2000 km', w - 26, 32);
    const x0 = 26,
      x1 = zoomed ? w - 80 : w - 26,
      n = 4;
    for (let i = 0; i < n; i++) {
      x.fillStyle = i % 2 ? VIOLET : '#F4F1FF';
      x.fillRect(x0 + ((x1 - x0) * i) / n, 54, (x1 - x0) / n, 10);
    }
    x.fillStyle = '#F4F1FF';
    x.fillRect(x0 - 1, 48, 3, 22);
    x.fillRect(x1 - 1, 48, 3, 22);
    scaleChip.tex.needsUpdate = true;
  };
  drawScale(false);

  /* ---------- durum ---------- */
  const shot = new OneShot(2.8);
  const SPIN = 0.22,
    LAND_P = 0.27;
  let spinFrom = 0,
    spinTo = 0,
    omega = 0.14;
  let glowK = 0,
    cK = 0,
    nod = 0,
    ripK = 0.6,
    ripR = 0.17,
    cloud = 0,
    satA = 2.4,
    compassA = 0;
  let readT = 0,
    projT = 2.5,
    projI = 0,
    layer = 0;
  let zoomOn = false,
    scaleOn = false;
  let cLat = PIN.lat,
    cLon = PIN.lon;
  const v1 = new THREE.Vector3(),
    v2 = new THREE.Vector3(),
    v3 = new THREE.Vector3(),
    v4 = new THREE.Vector3();
  const m4 = new THREE.Matrix4();

  return {
    group,
    poke() {
      shot.start();
      // iğneyi en kısa yoldan öne getir; zaten öndeyse bir tam tur at
      const cur = earth.rotation.y;
      let target = faceAngle + Math.round((cur - faceAngle) / TAU) * TAU;
      if (Math.abs(target - cur) < 0.8) target += TAU;
      spinFrom = cur;
      spinTo = target;
      layer = (layer + 1) % 3;
      drawLayers(layer);
    },
    update(s: CharacterState) {
      const { dt, t, hover, night, reduce } = s;
      const p = shot.tick(dt);
      const poking = p >= 0;
      const lively = poking && !reduce;
      const rm = reduce ? 0.12 : 1;
      const boost = poking ? smooth(0, 0.08, p) * (1 - smooth(0.55, 1, p)) : 0;
      const landed = poking && p >= LAND_P;
      glowK = damp(glowK, Math.max(hover, boost), 6, dt);

      /* ---- dünya: döner; tıklayınca iğneyi öne getirir, sonra yavaşça yeniden hızlanır ---- */
      if (lively && p < SPIN) {
        earth.rotation.y = spinFrom + (spinTo - spinFrom) * ease.inOut(p / SPIN);
        omega = 0;
      } else {
        omega = damp(omega, (0.14 + hover * 0.1) * rm, poking ? 0.6 : 1.5, dt);
        earth.rotation.y += omega * dt;
      }
      nod = damp(nod, lively ? 0.38 * smooth(0, 0.18, p) * (1 - smooth(0.72, 1, p)) : hover * 0.05, 8, dt);
      tilt.rotation.x = nod;
      const punch = lively ? 0.06 * Math.sin(Math.PI * smooth(LAND_P - 0.03, 0.85, p)) : 0;
      const hit = lively && landed && p < LAND_P + 0.09 ? Math.sin(((p - LAND_P) / 0.09) * Math.PI) * 0.035 : 0;
      earth.scale.set(1 + punch + hit * 0.5, 1 + punch - hit, 1 + punch + hit * 0.5);
      halo.scale.setScalar(2 * R * HALO * (1 + punch));
      bob.position.y = Math.sin(t * 0.8 + 1.3) * 0.025 * rm;

      /* ---- iğne: boşta hafifçe süzülür; tıklayınca havalanır, düşer, zıplar ---- */
      let py = reduce ? 0.006 : 0.014 + Math.sin(t * 2.2) * 0.012;
      let sq = 1;
      if (lively) {
        if (p < 0.08) py = ease.out(p / 0.08) * 0.48;
        else if (p < 0.2) py = 0.48 + Math.sin((p - 0.08) * 70) * 0.012;
        else if (p < LAND_P) py = 0.48 * (1 - Math.pow((p - 0.2) / (LAND_P - 0.2), 2));
        else if (p < 0.6) {
          const q = (p - LAND_P) / (0.6 - LAND_P);
          py = Math.abs(Math.sin(q * Math.PI * 3)) * 0.15 * (1 - q) * (1 - q);
          if (q < 0.1) sq = 1 - Math.sin((q / 0.1) * Math.PI) * 0.32;
        } else py = 0.004;
      }
      pin.position.y = py;
      pin.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
      pin.rotation.y = lively && p < LAND_P ? p * 26 : 0;
      cK = damp(cK, hover > 0.5 || (landed && p < 0.92) ? 1 : 0, 10, dt);
      const cs = cK * (1 + 0.18 * Math.sin(cK * Math.PI));
      callout.sprite.scale.set(callout.sx * cs, callout.sy * cs, 1);
      callout.sprite.position.y = 0.36 + py;
      callout.sprite.visible = cK > 0.02;

      /* ---- yüzey ---- */
      cloud += dt * 0.0045 * (reduce ? 0.2 : 1);
      U.uTime.value = reduce ? 0 : t;
      U.uNight.value = night;
      U.uGlow.value = glowK;
      U.uCloud.value = cloud;
      const burst = landed && p < 0.8;
      ripK = damp(ripK, burst ? 1.6 : 0.6 + hover * 0.35, 8, dt);
      ripR = damp(ripR, burst ? 0.62 : 0.17 + hover * 0.05, burst ? 14 : 4, dt);
      U.uRip.value = burst ? (p - LAND_P) * 5 : reduce ? 0.35 : t * 0.42;
      U.uRipK.value = ripK;
      U.uRipR.value = ripR;
      const tile = lively && landed ? clamp01((p - LAND_P) / 0.55) : 0;
      U.uTile.value = tile;
      U.uTileR.value = 0.9 * ease.out(tile);

      /* ---- araçlar: rotada yumuşakça ilerler, arkalarında iz kalır ---- */
      const rate = (1 + hover * 0.8 + boost * 2.2) * rm;
      trailU.uK.value = glowK;
      for (let i = 0; i < routes.length; i++) {
        const r = routes[i];
        r.u = (r.u + dt * r.speed * rate) % 1;
        trailU.uHead.value[i] = r.u;
        routePoint(r, r.u, v1);
        routePoint(r, Math.min(1, r.u + 0.006), v2).sub(routePoint(r, Math.max(0, r.u - 0.006), v3));
        v2.normalize(); // ileri
        v3.copy(v1).normalize(); // yukarı
        v4.crossVectors(v3, v2).normalize(); // sağ
        v3.crossVectors(v2, v4);
        r.mesh.quaternion.setFromRotationMatrix(m4.makeBasis(v4, v3, v2));
        if (r.kind === 'ship' && !reduce) r.mesh.rotateZ(Math.sin(t * 2.1 + i) * 0.09);
        if (r.kind === 'plane' && !reduce) r.mesh.rotateZ(Math.sin(t * 0.9 + i * 2) * 0.16);
        r.mesh.position.copy(v1);
        const env = smooth(0, 0.05, r.u) * (1 - smooth(0.95, 1, r.u));
        r.mesh.scale.setScalar(Math.max(0.0001, kindSize[r.kind] * ease.outBack(env)));
        if (r.fix) {
          // ham konum noktası: adım adım atlar, araç ise ona doğru kayarak gider
          const K = 9;
          const age = (r.u * K) % 1;
          routePoint(r, Math.min(1, (Math.floor(r.u * K) + 1) / K), v1);
          r.fix.position.copy(v1).multiplyScalar(1.012);
          r.fix.scale.setScalar(0.035 + 0.06 * ease.out(age));
          (r.fix.material as THREE.SpriteMaterial).opacity = (1 - age) * 0.95 * env;
        }
      }

      /* ---- uydu ---- */
      satA += dt * 0.32 * (1 + hover * 0.5 + boost * 2.5) * rm;
      satPivot.rotation.y = satA;
      sat.rotation.x = Math.sin(t * 0.7) * 0.12 * rm;
      sat.getWorldPosition(v1);
      earth.worldToLocal(v1).normalize();
      U.uScan.value.copy(v1);
      const flick = reduce ? 0.9 : 0.8 + 0.2 * Math.sin(t * 11);
      U.uScanK.value = flick * (0.75 + glowK * 0.5);
      beamU.uTime.value = reduce ? 0 : t;
      beamU.uK.value = flick * (0.9 + glowK * 0.6 + night * 0.3);
      ledMat.color.set(Math.sin(t * 5) > 0.3 || reduce ? '#FFFFFF' : VIOLET);

      /* ---- koordinat şeridi ve hale ---- */
      bandMesh.rotation.y -= dt * (0.11 + hover * 0.12 + boost * 0.8) * rm;
      band.rotation.x = 0.3 + Math.sin(t * 0.5) * 0.025 * rm;
      bandMat.opacity = 0.84 + glowK * 0.16;
      haloMat.opacity = 0.62 + night * 0.25 + glowK * 0.13;

      /* ---- arayüz parçaları: hafifçe süzülür, üzerine gelince açılır ve netleşir ---- */
      const spread = 1 + glowK * 0.06;
      for (const c of chips) {
        c.c.sprite.position.set(
          c.base.x * spread + Math.sin(t * 0.7 + c.ph) * 0.012 * rm,
          c.base.y * spread + Math.sin(t * 0.9 + c.ph * 1.3) * 0.022 * rm,
          c.base.z,
        );
        c.c.mat.opacity = 0.88 + glowK * 0.12;
      }
      // pusula: dünyanın kuzey ekseninin ekrandaki yönü
      v1.set(0, 1, 0).transformDirection(earth.matrixWorld).transformDirection(s.camera.matrixWorldInverse);
      const north = Math.atan2(-v1.x, v1.y);
      const wob = lively ? (1 - ease.outElastic(Math.min(1, p / 0.6))) * TAU * 1.5 : Math.sin(t * 1.3) * 0.05 * rm;
      compassA = damp(compassA, north, 5, dt);
      compass.mat.rotation = compassA + wob;
      // yakınlaştırma düğmesi ve ölçek: tıklayınca "+" basılır, ölçek küçülür
      const zOn = poking && p > 0.2 && p < 0.5;
      if (zOn !== zoomOn) drawZoom((zoomOn = zOn));
      const zs = zOn ? 1 + Math.sin(((p - 0.2) / 0.3) * Math.PI) * 0.16 : 1;
      zoomChip.sprite.scale.set(zoomChip.sx * zs, zoomChip.sy * zs, 1);
      const sOn = landed && p < 0.9;
      if (sOn !== scaleOn) {
        drawScale((scaleOn = sOn));
        readT = 0;
      }
      // okuma kutusu: kameranın baktığı yüzey noktası
      readT -= dt;
      if (readT <= 0) {
        readT = reduce ? 1.5 : 0.14;
        earth.worldToLocal(v1.copy(s.camera.position));
        [cLat, cLon] = vecToLL(v1);
        drawRead(cLat, cLon, sOn ? 6 : 3);
      }
      projT -= dt;
      if (projT <= 0) {
        projT = reduce ? 6 : 2.2;
        projI = (projI + 1) % 4;
        const utm = `UTM ${Math.min(60, Math.floor((cLon + 180) / 6) + 1)}${cLat >= 0 ? 'N' : 'S'}`;
        drawProj(['EPSG:3857', 'WGS 84', utm, 'EPSG:4326'][projI]);
      }
    },
  };
}
