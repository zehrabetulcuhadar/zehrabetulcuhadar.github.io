/**
 * Ana sayfaya (/ ve /en/), yönetim kapısına ve commit gezegenine İçerik Güvenlik Politikası (CSP) ekleyen küçük Astro eklentisi.
 *
 * Neden: GitHub Pages'te sunucu başlığı ayarlanamaz; politika sayfanın içine <meta> olarak yazılır.
 * Politika, sayfanın yalnızca kendi betiklerini çalıştırmasına ve yalnızca gerekli yerlere bağlanmasına izin verir.
 * Böylece sayfaya bir şekilde sızan yabancı bir betik (XSS) çalışamaz, form başka bir adrese gönderilemez.
 *
 * Nasıl: derleme bittiğinde hazır HTML okunur, sayfanın içindeki her betiğin özeti (SHA-256) alınır ve
 * izin listesine yazılır. Sayfadaki bir betik değişirse özet de kendiliğinden değişir; elle bakım gerekmez.
 *
 * Ana sayfaya, yönetim kapısına (/gate/, /en/gate/; aynı iskelet, aynı izinler), commit gezegenine, atölyeye ve
 * "Neyi nasıl yaptım" sayfasına (/colophon/, /en/colophon/; ana sayfayla aynı izinler) uygulanır:
 * galaksi ve yazı sayfaları Spotify gibi dış kaynaklar kullanır, onların politikası ayrı düşünülmelidir.
 * (Astro'nun kendi `security.csp` ayarı bütün siteye uygulandığı için kullanılmadı.)
 * `frame-ancestors` ve `X-Frame-Options` <meta> ile verilemez; onlar için sunucu başlığı gerekir.
 */
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const INLINE = /<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g;
// iletişim formunun bot doğrulaması: Turnstile betiği ve çerçevesi bu adresten gelir
const TURNSTILE = 'https://challenges.cloudflare.com';
// ziyaretçi sayımı (components/Analytics.astro): Cloudflare Web Analytics betiği buradan gelir, sayımı şuraya yollar
const INSIGHTS_SCRIPT = 'https://static.cloudflareinsights.com';
const INSIGHTS_BEACON = 'https://cloudflareinsights.com';
/*
  Commit gezegeni (/planet/, /en/planet/) iki ek izin ister: güncel planet.json GitHub'dan okunur ve
  modelin sıkıştırmasını açan küçük WebAssembly kodu çalışır ('wasm-unsafe-eval' yalnızca WebAssembly'ye izin verir, eval'e değil).
*/
const PLANET_PAGES = ['planet/index.html', 'en/planet/index.html'];
const PLANET_DATA = 'https://raw.githubusercontent.com';
/*
  Atölye (/workshop/, /en/workshop/; Planedaro) hiçbir dış kökene bağlanmaz; yalnızca iki ek izni vardır:
  boyama worker'ı dosyanın içinden blob: adresiyle başlar, kart ve gezegen önizlemeleri blob: resimlerdir.
*/
const WORKSHOP_PAGES = ['workshop/index.html', 'en/workshop/index.html'];

/**
 * @param {{ pages?: string[], form?: string }} [options]
 *   form: iletişim formunun gönderildiği sunucunun adresi (PUBLIC_CONTACT_ENDPOINT). Boşsa form yoktur:
 *   politika hiçbir dış adrese izin vermez.
 * @returns {import('astro').AstroIntegration}
 */
export default function homeCsp({
  pages = [
    'index.html',
    'en/index.html',
    'gate/index.html',
    'en/gate/index.html',
    'colophon/index.html',
    'en/colophon/index.html',
    ...PLANET_PAGES,
    ...WORKSHOP_PAGES,
  ],
  form = '',
} = {}) {
  const formOrigin = form ? new URL(form).origin : '';
  return {
    name: 'home-csp',
    hooks: {
      'astro:build:done': async ({ dir, logger }) => {
        for (const page of pages) {
          const planet = PLANET_PAGES.includes(page);
          const workshop = WORKSHOP_PAGES.includes(page);
          const file = fileURLToPath(new URL(page, dir));
          const html = await readFile(file, 'utf8');
          const hashes = new Set();
          for (const [, attrs, code] of html.matchAll(INLINE)) {
            // JSON-LD çalıştırılmaz, politikaya girmez
            if (/application\/ld\+json/.test(attrs)) continue;
            hashes.add(`'sha256-${createHash('sha256').update(code).digest('base64')}'`);
          }
          const ts = `${formOrigin ? ` ${TURNSTILE}` : ''} ${INSIGHTS_SCRIPT}`;
          // fa: formun gönderildiği adres; to: sayfanın bağlanabildiği adresler (form + sayım)
          const fa = formOrigin ? ` ${formOrigin}` : '';
          const to = `${fa} ${INSIGHTS_BEACON}`;
          const policy = [
            `default-src 'self'`,
            `script-src 'self' ${[...hashes].join(' ')}${ts}${planet ? ` 'wasm-unsafe-eval'` : ''}`,
            // stiller sayfaya gömülüdür ve öğelerde style özelliği kullanılır (yıldızların yeri, gecikmeler)
            `style-src 'self' 'unsafe-inline'`,
            `img-src 'self' data:${workshop ? ' blob:' : ''}`,
            `font-src 'self'`,
            `connect-src 'self'${to}${planet ? ` ${PLANET_DATA}` : ''}`,
            `worker-src 'self'${workshop ? ' blob:' : ''}`,
            `frame-src ${formOrigin ? TURNSTILE : `'none'`}`,
            `object-src 'none'`,
            `base-uri 'self'`,
            `form-action 'self'${fa}`,
            `upgrade-insecure-requests`,
          ].join('; ');
          const meta = `<meta http-equiv="content-security-policy" content="${policy}">`;
          // charset satırının hemen ardına: politika, sayfadaki ilk betikten önce okunmalıdır
          const out = html.replace(/(<meta charset=[^>]*>)/i, `$1\n    ${meta}`);
          if (out === html) throw new Error(`home-csp: ${page} içinde <meta charset> bulunamadı`);
          await writeFile(file, out);
          logger.info(`${page}: ${hashes.size} betik özeti yazıldı`);
        }
      },
    },
  };
}
