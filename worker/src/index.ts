/**
 * İletişim formunun sunucusu (Cloudflare Worker).
 *
 * Site GitHub Pages'te durduğu için kendi başına e-posta gönderemez. Form, mesajı buraya yollar; bu küçük
 * sunucu mesajı denetler ve geçerse Resend ile Zehra'nın e-postasına iletir. Gizli anahtarlar yalnızca burada
 * durur, tarayıcıya hiç gitmez.
 *
 * Bir mesajın geçtiği kapılar (sırayla, ilk takılanda durur):
 *  1. Kaynak: istek yalnızca sitenin kendi adresinden (ALLOWED_ORIGINS) gelebilir.
 *  2. Boyut ve biçim: en çok 16 KB; ad, e-posta ve mesaj sitedeki formla aynı kurallarla denetlenir.
 *  3. Bot tuzağı: insanların görmediği "botcheck" kutusu işaretliyse mesaj sessizce atılır.
 *  4. Cloudflare Turnstile: tarayıcıdan gelen doğrulama jetonu Cloudflare'e sorulur; jeton bu siteye ve
 *     "contact" eylemine ait değilse reddedilir.
 *  5. Sınır (Limiter): aynı kişiden dakikada 1, saatte 3, günde 5 mesaj; bütün siteden günde DAILY_CAP mesaj.
 *     Kişi, IP adresinin geri çevrilemez özetiyle (HMAC) tanınır; adresin kendisi saklanmaz, özetler 24 saatte silinir.
 *  6. Resend: mesaj düz metin e-posta olarak gönderilir; "yanıtla" deyince ziyaretçinin adresine gider.
 *
 * Mesajın içeriği hiçbir yerde saklanmaz ve kayıtlara yazılmaz.
 *
 * Yönetim paneli için günlük sayaçlar da burada tutulur: kaç mesaj gönderildi, kaçı engellendi, kaçı
 * gönderilemedi. Yalnızca sayılar; ad, e-posta, mesaj ya da IP yok. Panel bunları `GET /stats` ile okur
 * (STATS_TOKEN ister). 120 günden eski sayılar silinir.
 *
 * Ayarlar: wrangler.jsonc (vars) ve gizli değerler (TURNSTILE_SECRET, RESEND_API_KEY, MAIL_TO, STATS_TOKEN).
 * Yayın: worker/ klasöründe `npx wrangler deploy` (gizli değerler: `npx wrangler secret put AD`).
 */
import { DurableObject } from 'cloudflare:workers';

interface Env {
  LIMITER: DurableObjectNamespace<Limiter>;
  ALLOWED_ORIGINS: string;
  MAIL_FROM: string;
  DAILY_CAP: string;
  TURNSTILE_SECRET: string;
  RESEND_API_KEY: string;
  MAIL_TO: string;
  /** panelin okuduğu /stats ucu için ortak anahtar (gizli); yoksa uç kapalıdır */
  STATS_TOKEN?: string;
  /** yalnızca yerel deneme için (.dev.vars): Resend ve Turnstile yerine başka adresler */
  RESEND_URL?: string;
  TURNSTILE_URL?: string;
}

/** Sitedeki formla aynı kurallar (src/components/home/Contact.astro, src/scripts/home/form.ts). */
const RULES = { name: [1, 80], email: [3, 120], message: [10, 3000] } as const;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MAX_BYTES = 16 * 1024;
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
/** Kişi başı sınırlar: [süre, en çok] */
const PER_PERSON: [number, number][] = [
  [MINUTE, 1],
  [HOUR, 3],
  [DAY, 5],
];

/** Günlük sayaçların türleri: gönderildi, engellendi (bot, doğrulama, sınır), gönderilemedi. */
type Count = 'sent' | 'blocked' | 'failed';
interface StatDay {
  date: string;
  sent: number;
  blocked: number;
  failed: number;
}

type Fail = 'origin' | 'size' | 'invalid' | 'captcha' | 'wait' | 'limit' | 'busy' | 'send';
const STATUS: Record<Fail, number> = {
  origin: 403,
  size: 413,
  invalid: 400,
  captcha: 403,
  wait: 429,
  limit: 429,
  busy: 429,
  send: 502,
};

export default {
  async fetch(req, env): Promise<Response> {
    const origin = req.headers.get('Origin') ?? '';
    const allowed = env.ALLOWED_ORIGINS.split(',').map((s) => s.trim());
    const cors = allowed.includes(origin) ? corsHeaders(origin) : null;

    if (req.method === 'OPTIONS') return new Response(null, { status: cors ? 204 : 403, headers: cors ?? {} });
    if (req.method === 'GET' && new URL(req.url).pathname === '/stats') return stats(req, env);
    if (req.method !== 'POST') return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'POST' } });

    const reply = (body: { success: boolean; error?: Fail }, status = 200) =>
      Response.json(body, { status, headers: { ...cors, 'Cache-Control': 'no-store' } });
    const fail = (error: Fail) => reply({ success: false, error }, STATUS[error]);

    // 1. kaynak
    if (!cors) return fail('origin');

    // 2. boyut ve biçim
    const raw = await req.text();
    if (new TextEncoder().encode(raw).byteLength > MAX_BYTES) return fail('size');
    let data: Record<string, unknown>;
    try {
      data = JSON.parse(raw);
    } catch {
      return fail('invalid');
    }
    const name = clean(data.name, true);
    const email = clean(data.email, true);
    const message = clean(data.message, false);
    const lang = data.lang === 'en' ? 'en' : 'tr';
    const token = typeof data['cf-turnstile-response'] === 'string' ? data['cf-turnstile-response'] : '';
    if (
      !within(name, RULES.name) ||
      !within(email, RULES.email) ||
      !EMAIL.test(email) ||
      !within(message, RULES.message)
    )
      return fail('invalid');

    const limiter = env.LIMITER.get(env.LIMITER.idFromName('contact'));

    // 3. bot tuzağı: başarılı görünür, bot yakalandığını anlamaz
    if (data.botcheck) {
      await limiter.count('blocked');
      return reply({ success: true });
    }

    // 4. Turnstile
    const ip = req.headers.get('CF-Connecting-IP') ?? '';
    if (!token || !(await human(token, ip, allowed, env))) {
      await limiter.count('blocked');
      return fail('captcha');
    }

    // 5. sınır
    const who = await hmac(env.TURNSTILE_SECRET, ip || 'unknown');
    const verdict = await limiter.take(who, Number(env.DAILY_CAP) || 25);
    if (verdict !== 'ok') {
      await limiter.count('blocked');
      return fail(verdict);
    }

    // 6. e-posta
    const sent = await mail(env, { name, email, message, lang, origin });
    if (!sent) {
      // gönderilemeyen mesaj kişinin hakkından düşmesin
      await limiter.giveBack(who);
      await limiter.count('failed');
      return fail('send');
    }
    await limiter.count('sent');
    return reply({ success: true });
  },
} satisfies ExportedHandler<Env>;

/** Panel için günlük sayılar. Yalnızca doğru STATS_TOKEN ile; tarayıcıdan değil, panelin sunucusundan çağrılır. */
async function stats(req: Request, env: Env): Promise<Response> {
  const auth = req.headers.get('Authorization') ?? '';
  if (!env.STATS_TOKEN || !(await same(auth, `Bearer ${env.STATS_TOKEN}`)))
    return new Response('Unauthorized', { status: 401 });
  const days = Math.min(Math.max(Number(new URL(req.url).searchParams.get('days')) || 30, 1), 90);
  const limiter = env.LIMITER.get(env.LIMITER.idFromName('contact'));
  return Response.json({ days: await limiter.stats(days) }, { headers: { 'Cache-Control': 'no-store' } });
}

/** Sabit süreli karşılaştırma: anahtarı tahmin etmeye çalışana zaman farkı vermez. */
async function same(a: string, b: string): Promise<boolean> {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(a)),
    crypto.subtle.digest('SHA-256', enc.encode(b)),
  ]);
  const u = new Uint8Array(x);
  const v = new Uint8Array(y);
  let d = 0;
  for (let i = 0; i < u.length; i++) d |= u[i] ^ v[i];
  return d === 0;
}

function corsHeaders(origin: string): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Accept',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

/** Metni kırpar; tek satırlık alanlarda satır sonlarını kaldırır (e-posta başlığına satır eklenemesin). */
function clean(v: unknown, oneLine: boolean): string {
  if (typeof v !== 'string') return '';
  const s = v.replace(/\r\n?/g, '\n').trim();
  return oneLine ? s.replace(/\s+/g, ' ') : s;
}

function within(s: string, [min, max]: readonly [number, number]): boolean {
  const n = [...s].length;
  return n >= min && n <= max;
}

/** Turnstile jetonunu Cloudflare'e sorar: gerçek bir ziyaretçi mi, bu sitede mi, bu formda mı? */
async function human(token: string, ip: string, origins: string[], env: Env): Promise<boolean> {
  const secret = env.TURNSTILE_SECRET;
  const body = new FormData();
  body.append('secret', secret);
  body.append('response', token);
  if (ip) body.append('remoteip', ip);
  body.append('idempotency_key', crypto.randomUUID());
  try {
    const res = await fetch(env.TURNSTILE_URL || 'https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body,
    });
    const out = (await res.json()) as { success?: boolean; hostname?: string; action?: string };
    if (!out.success) return false;
    // Cloudflare'in deneme anahtarları hostname olarak "example.com" döndürür; onlarda bu denetim atlanır
    const hosts = origins.map((o) => new URL(o).hostname);
    const testing = secret.startsWith('1x0000000000000000000000000000000');
    return testing || (hosts.includes(out.hostname ?? '') && out.action === 'contact');
  } catch {
    return false;
  }
}

async function hmac(key: string, text: string): Promise<string> {
  const k = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(key),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(text));
  return btoa(String.fromCharCode(...new Uint8Array(sig)));
}

async function mail(
  env: Env,
  m: { name: string; email: string; message: string; lang: string; origin: string },
): Promise<boolean> {
  const when = new Date().toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' });
  const text = [
    m.message,
    '',
    '—',
    `${m.name} <${m.email}>`,
    `${when} (İstanbul) · ${m.origin} · ${m.lang.toUpperCase()}`,
    'Yanıtla dersen doğrudan bu kişiye gider.',
  ].join('\n');
  try {
    const res = await fetch(env.RESEND_URL || 'https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: env.MAIL_FROM,
        to: [env.MAIL_TO],
        reply_to: m.email,
        subject: `Siteden mesaj: ${m.name}`,
        text,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Sayaçlar. Tek bir örnek (idFromName('contact')) bütün istekleri sırayla işler; böylece aynı anda gelen
 * iki istek sınırı birlikte aşamaz. Veri: (kişi özeti, zaman) satırları; 24 saatten eskiler her istekte silinir.
 */
export class Limiter extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS hits (who TEXT NOT NULL, t INTEGER NOT NULL)');
    ctx.storage.sql.exec('CREATE INDEX IF NOT EXISTS hits_who ON hits (who, t)');
    ctx.storage.sql.exec(
      'CREATE TABLE IF NOT EXISTS daily (day TEXT PRIMARY KEY, sent INTEGER NOT NULL DEFAULT 0, blocked INTEGER NOT NULL DEFAULT 0, failed INTEGER NOT NULL DEFAULT 0)',
    );
  }

  take(who: string, dailyCap: number): 'ok' | 'wait' | 'limit' | 'busy' {
    const sql = this.ctx.storage.sql;
    const now = Date.now();
    sql.exec('DELETE FROM hits WHERE t < ?', now - DAY);
    const total = sql.exec<{ n: number }>('SELECT COUNT(*) AS n FROM hits').one().n;
    if (total >= dailyCap) return 'busy';
    for (const [span, max] of PER_PERSON) {
      const n = sql
        .exec<{ n: number }>('SELECT COUNT(*) AS n FROM hits WHERE who = ? AND t >= ?', who, now - span)
        .one().n;
      if (n >= max) return span === MINUTE ? 'wait' : 'limit';
    }
    sql.exec('INSERT INTO hits (who, t) VALUES (?, ?)', who, now);
    return 'ok';
  }

  /** Günlük sayaç: yalnızca sayı, kimin olduğu yok. 120 günden eskiler silinir. */
  count(kind: Count): void {
    // kind yalnızca üç sabit değerden biri olabilir (Count); SQL'e dışarıdan gelen metin girmez
    const col = ({ sent: 'sent', blocked: 'blocked', failed: 'failed' } as const)[kind];
    const sql = this.ctx.storage.sql;
    const day = new Date().toISOString().slice(0, 10);
    sql.exec(`INSERT INTO daily (day, ${col}) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET ${col} = ${col} + 1`, day);
    sql.exec('DELETE FROM daily WHERE day < ?', new Date(Date.now() - 120 * DAY).toISOString().slice(0, 10));
  }

  /** Son `days` günün sayıları (UTC günleri; hiç olay olmayan günler listede yer almaz). */
  stats(days: number): StatDay[] {
    const from = new Date(Date.now() - (days - 1) * DAY).toISOString().slice(0, 10);
    return this.ctx.storage.sql
      .exec<{
        date: string;
        sent: number;
        blocked: number;
        failed: number;
      }>('SELECT day AS date, sent, blocked, failed FROM daily WHERE day >= ? ORDER BY day', from)
      .toArray();
  }

  giveBack(who: string): void {
    this.ctx.storage.sql.exec(
      'DELETE FROM hits WHERE rowid = (SELECT rowid FROM hits WHERE who = ? ORDER BY t DESC LIMIT 1)',
      who,
    );
  }
}
