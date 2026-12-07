import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
import svelte from '@astrojs/svelte';
import homeCsp from './integrations/home-csp.mjs';

// .env ve ortam değişkenlerinden PUBLIC_ ile başlayanlar (yayında GitHub Actions değişkenleri)
const env = loadEnv(process.env.NODE_ENV ?? 'production', process.cwd(), 'PUBLIC_');

export default defineConfig({
  site: 'https://zehrabetulcuhadar.github.io',
  devToolbar: { enabled: false },
  // Svelte yalnızca ana sayfadaki gökyüzü ayarları panelinde kullanılır (tek ada; sayfanın geri kalanı düz HTML'dir).
  // homeCsp: ana sayfaya içerik güvenlik politikası yazar (bkz. integrations/home-csp.mjs).
  // İletişim formu açıksa politika yalnızca formun sunucusuna ve Turnstile'a izin verir.
  integrations: [svelte(), homeCsp({ form: env.PUBLIC_TURNSTILE_SITE_KEY ? env.PUBLIC_CONTACT_ENDPOINT : '' })],
  // satır sonlarındaki boşluklar korunur (yoksa "örnekte<code>" gibi yerlerde sözcükler birbirine yapışıyor)
  compressHTML: false,
  // stiller sayfanın içine gömülür: ayrı CSS dosyasını beklemeden ilk görüntü çizilir (render-blocking kalkar)
  build: { inlineStylesheets: 'always' },
});
