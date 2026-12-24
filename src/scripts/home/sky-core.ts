/**
 * Ana sayfanın gökyüzü tuvali: gerçek yıldızlar, kayan yıldız ve mevsimin havada uçuşanları.
 *
 * Yıldızlar rastgele değildir: Avcı (Orion) çevresindeki kış göğünün gerçek yıldızlarıdır
 * (yerleri, parlaklıkları ve renkleri katalogdan gelir; bkz. src/data/real-sky.ts).
 * Açılışta Avcı, Büyük Köpek, Tavşan, ve Boğa'nın çizgileri ve adları da görünür;
 * aşağı inildikçe çizgiler silinir, yıldızlar kalır.
 *
 * Bu dosyada DOM yoktur. Aynı kod iki yerde çalışabilir:
 *  - Web Worker içinde, OffscreenCanvas üzerinde (varsayılan: çizim ana iş parçacığını hiç meşgul etmez),
 *  - OffscreenCanvas desteklemeyen tarayıcılarda doğrudan sayfada (yedek yol).
 * İki yol da aynı mesajları kullanır (bkz. SkyMsg); sayfa tarafı src/scripts/home/main.ts.
 *
 * Gökyüzünün rengi, güneş, bulutlar ve kuşlar CSS'tedir (components/home/SkyBackdrop.astro).
 */
import { SKY_FIGURES, SKY_INSET, SKY_NAMED, SKY_STARS, SKY_UNIT } from '../../data/real-sky';

export type SkyTheme = 'night' | 'dusk' | 'day';
/** Havada uçuşan şey mevsimden gelir (bkz. env.ts): kışın kar, ilkbaharda çiçek, sonbaharda yaprak; yazın gece ateş böceği, gündüz karahindiba tohumu. */
export type Air = 'none' | 'snow' | 'petals' | 'summer' | 'leaves';
type Ctx = OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;
type AnyCanvas = OffscreenCanvas | HTMLCanvasElement;
/** sol, üst, sağ, alt (piksel) */
export type Box = [number, number, number, number];

export type SkyMsg =
  | {
      type: 'init';
      canvas: AnyCanvas;
      w: number;
      h: number;
      dpr: number;
      theme: SkyTheme;
      air: Air;
      lang: 'tr' | 'en';
      reduced: boolean;
    }
  | { type: 'resize'; w: number; h: number; dpr: number }
  /** İmlecin ekrandaki yeri: yakınındaki yıldızlar dışarı açılır ve irileşir (mercek). x < 0: imleç yok */
  | { type: 'pointer'; x: number; y: number }
  /** Açılıştaki yazıların (ZBÇ, ad, satırlar) kapladığı kutular, sayfanın en üstüne göre: gök orada sakinleşir */
  | { type: 'quiet'; boxes: Box[] }
  /** y: kaydırma (piksel) · p: sayfanın neresindeyiz (0 en üst, 1 çatı) */
  | { type: 'scroll'; y: number; p: number }
  | { type: 'theme'; theme: SkyTheme }
  | { type: 'air'; air: Air }
  | { type: 'pause'; on: boolean };

const TAU = Math.PI * 2;
// yıldız renkleri (B-V): mavi-beyaz, beyaz, sarımsı beyaz, turuncu (Betelgeuse, Aldebaran)
const INK = ['203,218,255', '255,255,255', '255,245,230', '255,214,176'];
const LEAF = ['176,84,38', '201,122,44', '142,62,34', '190,146,62'];
const PETAL = ['255,214,224', '255,232,236', '250,196,212', '255,240,244'];

const easeOut = (u: number) => 1 - Math.pow(1 - u, 3.2);
const clamp01 = (u: number) => Math.max(0, Math.min(1, u));

/** base64 → bayt dizisi (Worker'da da çalışır). */
function bytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

/** Gökteki adlar da sitenin fontuyla yazılır (bkz. styles/fonts.css). Worker içinde font ayrıca yüklenir: sky.worker.ts */
/** imlecin çevresindeki merceğin yarıçapı (piksel) */
const LENS_R = 110;
const SKY_FONT = 'Texturina, Georgia, "Times New Roman", serif';

export class Sky {
  private ctx!: Ctx;
  private canvas!: AnyCanvas;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private theme: SkyTheme = 'night';
  private air: Air = 'none';
  private lang: 'tr' | 'en' = 'tr';
  private reduced = false;
  private paused = false;
  private scroll = 0;
  private quiet: Box[] = [];
  private progress = 0;
  private drawnScroll = 0;
  private vel = 0;
  private born = 0;
  // gerçek yıldızlar: harita düzlemindeki yer (x doğuya, y kuzeye), yarıçap, saydamlık, göz kırpma evresi ve hızı, renk
  private n = 0;
  private sx = new Float32Array(0);
  private sy = new Float32Array(0);
  private sr = new Float32Array(0);
  private sa = new Float32Array(0);
  private sp = new Float32Array(0);
  private st = new Float32Array(0);
  private sc = new Uint8Array(0);
  // haritanın ekrandaki yeri: merkez (Avcı'nın kemeri) ve ölçek (piksel / harita birimi)
  private ax = 0;
  private ay = 0;
  private scale = 1;
  // havada uçuşanlar: x, y (0..1), boyut, hız, salınım evresi, renk
  private pn = 0;
  private px = new Float32Array(0);
  private py = new Float32Array(0);
  private ps = new Float32Array(0);
  private pv = new Float32Array(0);
  private pp = new Float32Array(0);
  private pc = new Uint8Array(0);
  private airKind = '';
  private last = 0;
  private glow: AnyCanvas | null = null;
  private meteor = { on: false, x: 0, y: 0, dx: 0, dy: 0, t0: 0, life: 1, next: 0 };
  private raf: (cb: (t: number) => void) => void;
  private curX = -1;
  private curY = -1;
  private running = false;
  private needsFrame = true;

  constructor(private makeCanvas: (w: number, h: number) => AnyCanvas) {
    const g = globalThis as unknown as { requestAnimationFrame?: (cb: (t: number) => void) => number };
    this.raf = g.requestAnimationFrame
      ? (cb) => g.requestAnimationFrame!(cb)
      : (cb) => setTimeout(() => cb(performance.now()), 16);
    this.loadStars();
  }

  handle(m: SkyMsg) {
    switch (m.type) {
      case 'init':
        this.canvas = m.canvas;
        this.ctx = m.canvas.getContext('2d') as Ctx;
        this.theme = m.theme;
        this.air = m.air;
        this.lang = m.lang;
        this.reduced = m.reduced;
        this.born = performance.now();
        this.size(m.w, m.h, m.dpr);
        this.meteor.next = this.born + 6000;
        break;
      case 'resize':
        this.size(m.w, m.h, m.dpr);
        break;
      case 'pointer':
        this.curX = m.x;
        this.curY = m.y;
        break;
      case 'quiet':
        this.quiet = m.boxes;
        break;
      case 'scroll':
        this.scroll = m.y;
        this.progress = m.p;
        break;
      case 'theme':
        this.theme = m.theme;
        this.seedAir();
        break;
      case 'air':
        this.air = m.air;
        this.seedAir();
        break;
      case 'pause':
        this.paused = m.on;
        break;
    }
    this.needsFrame = true;
    this.kick();
  }

  /** Bir kare daha çizer (ör. yazı fontu sonradan yüklendiğinde adlar yeni fontla yazılsın). */
  refresh() {
    this.needsFrame = true;
    this.kick();
  }

  private kick() {
    if (this.running || !this.ctx) return;
    this.running = true;
    this.raf(this.frame);
  }

  /** Katalogdaki yıldızları çözer: yer, parlaklıktan yarıçap ve saydamlık, B-V'den renk. */
  private loadStars() {
    const raw = bytes(SKY_STARS);
    const view = new DataView(raw.buffer);
    const n = raw.length / 6;
    this.n = n;
    this.sx = new Float32Array(n);
    this.sy = new Float32Array(n);
    this.sr = new Float32Array(n);
    this.sa = new Float32Array(n);
    this.sp = new Float32Array(n);
    this.st = new Float32Array(n);
    this.sc = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      this.sx[i] = view.getInt16(i * 6, true);
      this.sy[i] = view.getInt16(i * 6 + 2, true);
      const mag = view.getUint8(i * 6 + 4) / 32 - 2;
      const bv = view.getUint8(i * 6 + 5) / 100 - 0.4;
      // parlak yıldız büyük ve belirgin, sönük yıldız küçük ve silik (en sönük: 5,3 kadir)
      const bright = Math.max(0, 5.3 - mag);
      this.sr[i] = 0.5 + bright * 0.31;
      this.sa[i] = 0.3 + (bright / 6.8) * 0.7;
      // göz kırpma: her yıldızın evresi ve hızı yerinden türetilir (her açılışta aynı)
      this.sp[i] = ((i * 2.399) % 1) * TAU;
      this.st[i] = 0.5 + ((i * 0.618) % 1) * 1.5;
      this.sc[i] = bv < 0 ? 0 : bv < 0.5 ? 1 : bv < 1 ? 2 : 3;
    }
  }

  private size(w: number, h: number, dpr: number) {
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    // Avcı, ortadaki ZBÇ'ye değmeyeceği yerde durur: yatay ekranda sağda (solda Yay durur, bkz. drawInset),
    // dikey ekranda yukarıda
    const portrait = h > w * 1.05;
    const perDegree = portrait ? h / 124 : Math.min(h / 75, w / 128);
    this.scale = (perDegree * 180) / Math.PI / SKY_UNIT;
    this.ax = w * (portrait ? 0.7 : 0.86);
    this.ay = h * (portrait ? 0.185 : 0.47);
    this.seedAir();
  }

  /** Mevsime ve gökyüzünün saatine göre havada ne uçuşacağını kurar. */
  private seedAir() {
    const kind =
      this.air === 'summer' ? (this.theme === 'day' ? 'seeds' : 'fireflies') : this.air === 'none' ? '' : this.air;
    if (kind === this.airKind && this.pn) return;
    this.airKind = kind;
    const r = Math.random;
    const area = (this.w * this.h) / 1e6;
    const pn =
      kind === 'snow'
        ? Math.round(Math.min(170, 56 + area * 80))
        : kind === 'fireflies'
          ? Math.round(Math.min(44, 16 + area * 16))
          : kind === ''
            ? 0
            : Math.round(Math.min(70, 24 + area * 28));
    this.pn = pn;
    this.px = new Float32Array(pn);
    this.py = new Float32Array(pn);
    this.ps = new Float32Array(pn);
    this.pv = new Float32Array(pn);
    this.pp = new Float32Array(pn);
    this.pc = new Uint8Array(pn);
    for (let i = 0; i < pn; i++) {
      this.px[i] = r();
      this.py[i] = r();
      const z = r();
      this.ps[i] = kind === 'snow' ? 0.9 + z * z * 2.8 : kind === 'fireflies' ? 1.4 + z * 1.5 : 5 + z * 6;
      this.pv[i] = kind === 'snow' ? 0.035 + z * 0.06 : kind === 'fireflies' ? 0.2 + z * 0.5 : 0.05 + z * 0.05;
      this.pp[i] = r() * TAU;
      this.pc[i] = Math.floor(r() * 4);
    }
  }

  private sprite(): AnyCanvas {
    if (this.glow) return this.glow;
    const c = this.makeCanvas(48, 48);
    const g = c.getContext('2d') as Ctx;
    const grad = g.createRadialGradient(24, 24, 0, 24, 24, 24);
    grad.addColorStop(0, 'rgba(255,255,255,0.55)');
    grad.addColorStop(0.25, 'rgba(255,255,255,0.16)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 48, 48);
    return (this.glow = c);
  }

  private frame = (now: number) => {
    this.running = false;
    if (this.paused) return;
    const { ctx, w, h, dpr } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const dt = Math.min(0.05, this.last ? (now - this.last) / 1000 : 0.016);
    this.last = now;
    const moving = this.drawStars(now);
    const figures = this.drawFigures(now);
    const meteor = this.drawMeteor(now);
    const air = this.drawAir(now, dt);
    // hareket azaltılmışsa yalnızca bir şey değiştiğinde (kaydırma, tema, boyut) yeniden çizilir
    if (!this.reduced || moving || figures || meteor || air || this.needsFrame) {
      this.needsFrame = false;
      this.running = true;
      this.raf(this.frame);
    }
  };

  /** Yıldızların görünürlüğü: gece tam; gün batımında ancak sayfanın sonuna doğru, güneş batarken; gündüz yok. */
  private starGain(): number {
    return this.theme === 'night' ? 1 : this.theme === 'dusk' ? clamp01((this.progress - 0.5) / 0.5) * 0.62 : 0;
  }

  /** Kaydırdıkça gök çok yavaş kayar: yıldızlar uzaktadır. */
  private lift(): number {
    return this.progress * this.h * 0.3;
  }

  private drawStars(now: number): boolean {
    const { ctx, w, h, ax, scale } = this;
    const t = now / 1000;
    // kaydırma hızı yumuşatılır: yıldızların kuyruğu bu hızla uzar
    const d = this.scroll - this.drawnScroll;
    this.drawnScroll = this.scroll;
    this.vel += (d - this.vel) * 0.28;
    if (Math.abs(this.vel) < 0.05) this.vel = 0;
    const vel = this.reduced ? 0 : Math.max(-90, Math.min(90, this.vel));
    const gain = this.starGain();
    if (gain <= 0) return vel !== 0;
    const dusk = this.theme === 'dusk';
    const ay = this.ay - this.lift();
    ctx.lineCap = 'round';
    const lens = this.curX >= 0 && !this.reduced;
    for (let i = 0; i < this.n; i++) {
      // doğu solda: gökyüzüne yerden bakıldığı gibi
      const x0 = ax - this.sx[i] * scale;
      if (x0 < -20 || x0 > w + 20) continue;
      let x = x0;
      let y = ay - this.sy[i] * scale;
      if (y < -40 || y > h + 40) continue;
      let r = this.sr[i];
      // mercek: imlece yakın yıldızlar dışarı itilir ve irileşir; etki kenara doğru yumuşakça söner
      if (lens) {
        const dx = x - this.curX;
        const dy = y - this.curY;
        const d2 = dx * dx + dy * dy;
        if (d2 < LENS_R * LENS_R && d2 > 0.01) {
          const d = Math.sqrt(d2);
          const k = (1 - d / LENS_R) ** 2;
          x += (dx / d) * k * 16;
          y += (dy / d) * k * 16;
          r *= 1 + k * 0.9;
        }
      }
      const tw = this.reduced ? 1 : 0.74 + 0.26 * Math.sin(t * this.st[i] + this.sp[i]);
      // gün batımında ufka yakın yıldızlar ışıkta kaybolur
      const horizon = dusk ? Math.max(0, 1 - Math.pow(Math.max(0, y / h), 1.6) * 1.25) : 1;
      const a = Math.min(1, this.sa[i] * tw * gain * horizon) * (this.inQuiet(x, y) ? 0.3 : 1);
      if (a < 0.02) continue;
      const ink = INK[this.sc[i]];
      const streak = vel * (0.12 + r * 0.16);
      if (Math.abs(streak) > 0.8) {
        ctx.strokeStyle = `rgba(${ink},${a * 0.8})`;
        ctx.lineWidth = r * 1.5;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + streak);
        ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(${ink},${a})`;
        if (r < 0.75) ctx.fillRect(x - r, y - r, r * 2, r * 2);
        else {
          ctx.beginPath();
          ctx.arc(x, y, r, 0, TAU);
          ctx.fill();
          if (r > 1.55) {
            ctx.globalAlpha = a;
            ctx.drawImage(this.sprite() as CanvasImageSource, x - r * 6, y - r * 6, r * 12, r * 12);
            ctx.globalAlpha = 1;
          }
        }
      }
    }
    return vel !== 0;
  }

  /**
   * Takımyıldız çizgileri ve adları: yalnızca açılışta. ZBÇ çizildikten sonra belirir,
   * aşağı inildikçe silinir (yazıların arkasında çizgi ve etiket kalmasın).
   */
  private drawFigures(now: number): boolean {
    const appear = this.reduced ? 1 : clamp01((now - this.born - 2400) / 1800);
    const fade = clamp01(1 - this.scroll / (this.h * 0.55));
    const a = this.theme === 'night' ? appear * fade : 0;
    if (a < 0.02) return appear < 1 && this.theme === 'night';
    const { ctx, ax, scale } = this;
    const ay = this.ay - this.lift();
    ctx.lineWidth = 1;
    ctx.lineJoin = 'round';
    // çizgiler ve adlar soluktur: açılışta bakılan şey ZBÇ'dir, gökyüzü onun arkasında durur
    ctx.strokeStyle = `rgba(255,255,255,${0.12 * a})`;
    ctx.beginPath();
    // yazıların üstünden geçen parçalar çizilmez (iki ucu da kutunun dışında olan parçalar çizilir)
    for (const f of SKY_FIGURES)
      for (const path of f.paths) {
        let was = false;
        path.forEach(([px, py]) => {
          const x = ax - px * scale;
          const y = ay - py * scale;
          const ok = !this.inQuiet(x, y, 14);
          if (ok && was) ctx.lineTo(x, y);
          else ctx.moveTo(x, y);
          was = ok;
        });
      }
    ctx.stroke();

    // adlar: küçük, aralıklı büyük harf (sayfadaki etiketlerle aynı dil)
    const spaced = ctx as Ctx & { letterSpacing?: string };
    ctx.textBaseline = 'middle';
    ctx.font = `500 10.5px ${SKY_FONT}`;
    if ('letterSpacing' in spaced) spaced.letterSpacing = '1.7px';
    ctx.fillStyle = `rgba(160,168,186,${0.5 * a})`;
    for (const f of SKY_FIGURES) {
      const [x, y, dx, dy] = f.label;
      const lx = ax - x * scale + dx * 12;
      const ly = ay - y * scale + (dy > 0 ? 20 : dy < 0 ? -16 : 0);
      if (this.inQuiet(lx, ly, 40)) continue;
      ctx.textAlign = dx < 0 ? 'right' : 'center';
      ctx.fillText(f[this.lang].toLocaleUpperCase(this.lang), lx, ly);
    }
    this.drawInset(a);
    ctx.textAlign = 'left';
    if ('letterSpacing' in spaced) spaced.letterSpacing = '0.4px';
    // dar ekranda adlar üst üste biner: yalnızca Bellatrix ve Sirius yazılır
    const roomy = scale * SKY_UNIT * (Math.PI / 180) > 7.5;
    for (const s of SKY_NAMED) {
      if (!s.pet && !roomy) continue;
      ctx.font = `${s.pet ? 500 : 400} ${s.pet ? 12.5 : 11.5}px ${SKY_FONT}`;
      ctx.fillStyle = s.pet ? `rgba(238,240,245,${0.62 * a})` : `rgba(160,168,186,${0.46 * a})`;
      const nx = ax - s.x * scale;
      const ny = ay - s.y * scale;
      if (this.inQuiet(nx + 30, ny, 6)) continue;
      ctx.fillText(s.name, nx + 10, ny + 1);
    }
    return appear < 1;
  }

  /**
   * Yay (Sagittarius), Zehra'nın burcu: ekranın sol yanında, Avcı'nın karşısında durur. Gerçek gökte de Avcı'nın
   * karşı tarafındadır; bu yüzden haritanın parçası değildir, kendi yerinde ayrı çizilir (biçimi gerçektir).
   * Yalnızca yanında yer olan geniş ekranlarda görünür.
   */
  private drawInset(a: number) {
    const { ctx, w, h } = this;
    if (w < 1000 || h > w * 1.05) return;
    const k = Math.min((h * 0.36) / 2488, (w * 0.15) / 2108);
    const cx = w * 0.115;
    const cy = h * 0.47 - this.lift();
    const at = ([px, py]: [number, number]): [number, number] => [cx - (px - 48) * k, cy - (py + 234) * k];
    ctx.beginPath();
    for (const path of SKY_INSET.paths)
      path.forEach((p, i) => {
        const [x, y] = at(p);
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      });
    ctx.stroke();
    // köşeler yıldızdır
    const seen = new Set<string>();
    ctx.fillStyle = `rgba(255,255,255,${0.75 * a})`;
    for (const path of SKY_INSET.paths)
      for (const p of path) {
        const key = p.join();
        if (seen.has(key)) continue;
        seen.add(key);
        const [x, y] = at(p);
        ctx.beginPath();
        ctx.arc(x, y, 1.25, 0, TAU);
        ctx.fill();
      }
    const [lx, ly] = at([SKY_INSET.label[0], SKY_INSET.label[1]]);
    // adı bir yazının altına denk geliyorsa yazılmaz (ikisi de okunmaz olur)
    if (this.inQuiet(lx, ly + 18, 10)) return;
    ctx.textAlign = 'center';
    ctx.fillStyle = `rgba(160,168,186,${0.5 * a})`;
    ctx.fillText(SKY_INSET[this.lang].toLocaleUpperCase(this.lang), lx, ly + 22);
  }

  /** Nokta, açılıştaki yazıların kutularından birinde mi? (Kutular sayfayla birlikte yukarı kayar.) */
  private inQuiet(x: number, y: number, pad = 0): boolean {
    const yy = y + this.scroll;
    return this.quiet.some((q) => x > q[0] - pad && x < q[2] + pad && yy > q[1] - pad && yy < q[3] + pad);
  }

  /** Arada bir kayan yıldız: ince, uzun kuyruklu, kısa ömürlü. Yalnızca gök karanlıkken. */
  private drawMeteor(now: number): boolean {
    const m = this.meteor;
    const gain = this.starGain();
    if (this.reduced || gain < 0.45) return false;
    if (!m.on) {
      if (now < m.next) return false;
      const dir = Math.random() < 0.5 ? -1 : 1;
      m.on = true;
      m.t0 = now;
      m.life = 900 + Math.random() * 500;
      m.x = this.w * (0.15 + Math.random() * 0.7);
      m.y = this.h * (0.05 + Math.random() * 0.3);
      const len = Math.min(this.w, this.h) * (0.35 + Math.random() * 0.25);
      const ang = (0.32 + Math.random() * 0.3) * (dir > 0 ? 1 : -1) + (dir > 0 ? 0 : Math.PI);
      m.dx = Math.cos(ang) * len;
      m.dy = Math.abs(Math.sin(ang)) * len;
    }
    const u = (now - m.t0) / m.life;
    if (u >= 1) {
      m.on = false;
      m.next = now + 9000 + Math.random() * 11000;
      return false;
    }
    const { ctx } = this;
    const head = easeOut(u);
    const tail = Math.max(0, head - 0.34 * (1 - u * 0.5));
    const x1 = m.x + m.dx * head;
    const y1 = m.y + m.dy * head;
    const x0 = m.x + m.dx * tail;
    const y0 = m.y + m.dy * tail;
    const fade = Math.sin(Math.PI * Math.min(1, u * 1.15)) * gain;
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(1, `rgba(255,255,255,${0.85 * fade})`);
    ctx.strokeStyle = g;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.fillStyle = `rgba(255,255,255,${fade})`;
    ctx.beginPath();
    ctx.arc(x1, y1, 1.2, 0, TAU);
    ctx.fill();
    return true;
  }

  /**
   * Mevsimin havada uçuşanları; gökyüzünün her saatinde görünür.
   * Kar yavaşça salınarak düşer; yapraklar ve çiçek yaprakları dönerek süzülür;
   * yaz gecesinde ateş böcekleri yanıp söner, yaz gündüzünde karahindiba tohumları yükselir.
   */
  private drawAir(now: number, dt: number): boolean {
    if (!this.pn || this.reduced) return false;
    const { ctx, w, h } = this;
    const t = now / 1000;
    const kind = this.airKind;
    const night = this.theme !== 'day';
    const span = h + 60;

    if (kind === 'fireflies') {
      // ekranın alt yarısında, yavaşça gezinen ve yanıp sönen sıcak ışıklar
      for (let i = 0; i < this.pn; i++) {
        const ph = this.pp[i];
        const x =
          (this.px[i] + 0.05 * Math.sin(t * 0.21 * this.pv[i] + ph)) * w + 26 * Math.sin(t * 0.7 * this.pv[i] + ph * 3);
        const y = (0.42 + this.py[i] * 0.56) * h + 18 * Math.cos(t * 0.9 * this.pv[i] + ph * 2);
        const blink = Math.pow(Math.max(0, Math.sin(t * (0.9 + this.pv[i]) + ph)), 3);
        if (blink < 0.03) continue;
        const s = this.ps[i];
        ctx.globalAlpha = blink * 0.9;
        ctx.drawImage(this.sprite() as CanvasImageSource, x - s * 7, y - s * 7, s * 14, s * 14);
        ctx.globalAlpha = 1;
        ctx.fillStyle = `rgba(226,255,170,${blink})`;
        ctx.beginPath();
        ctx.arc(x, y, s * 0.75, 0, TAU);
        ctx.fill();
      }
      return true;
    }

    const snow = kind === 'snow';
    const seeds = kind === 'seeds';
    const palette = kind === 'leaves' ? LEAF : PETAL;
    for (let i = 0; i < this.pn; i++) {
      const s = this.ps[i];
      // tohumlar yükselir, diğerleri düşer
      this.py[i] += this.pv[i] * dt * (seeds ? -0.5 : snow ? 1 : 0.8);
      if (this.py[i] > 1) {
        this.py[i] -= 1;
        this.px[i] = Math.random();
      } else if (this.py[i] < 0) {
        this.py[i] += 1;
        this.px[i] = Math.random();
      }
      const depth = snow ? s / 3.7 : s / 9;
      let y = (this.py[i] * span - this.scroll * (0.1 + depth * 0.35)) % span;
      if (y < 0) y += span;
      y -= 30;
      const sway = Math.sin(t * (0.5 + depth * 0.7) + this.pp[i]);
      const x = (this.px[i] * w + sway * (snow ? 14 : 34) + (snow ? 0 : t * 6 * depth)) % (w + 40);
      if (snow) {
        ctx.fillStyle = `rgba(255,255,255,${(night ? 0.42 : 0.55) + depth * 0.4})`;
        ctx.beginPath();
        ctx.arc(x, y, s / 2 + 0.3, 0, TAU);
        ctx.fill();
      } else if (seeds) {
        // karahindiba tohumu: ince bir sap ve ucunda küçük bir tüy yumağı
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(sway * 0.35);
        ctx.strokeStyle = 'rgba(255,255,255,0.75)';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(0, s * 0.9);
        ctx.lineTo(0, 0);
        for (let k = -2; k <= 2; k++) {
          ctx.moveTo(0, 0);
          ctx.lineTo(k * s * 0.22, -s * 0.5 + Math.abs(k) * s * 0.07);
        }
        ctx.stroke();
        ctx.restore();
      } else {
        const ink = palette[this.pc[i] % palette.length];
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(sway * 1.1 + this.pp[i]);
        ctx.scale(1, 0.45 + 0.4 * Math.abs(Math.cos(t * 0.9 + this.pp[i])));
        ctx.fillStyle = `rgba(${ink},${night ? 0.78 : 0.92})`;
        ctx.beginPath();
        // yaprak: iki yay arasında kalan badem biçimi
        ctx.moveTo(-s, 0);
        ctx.quadraticCurveTo(0, -s * 0.75, s, 0);
        ctx.quadraticCurveTo(0, s * 0.75, -s, 0);
        ctx.fill();
        ctx.restore();
      }
    }
    return true;
  }
}
