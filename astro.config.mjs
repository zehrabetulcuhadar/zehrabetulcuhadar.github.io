import { defineConfig } from 'astro/config';
import svelte from '@astrojs/svelte';
import homeCsp from './integrations/home-csp.mjs';

export default defineConfig({
  site: 'https://zehrabetulcuhadar.github.io',
  devToolbar: { enabled: false },
  // Svelte yalnızca ana sayfadaki gökyüzü ayarları panelinde kullanılır (tek ada; sayfanın geri kalanı düz HTML'dir).
  // homeCsp: ana sayfaya içerik güvenlik politikası yazar (bkz. integrations/home-csp.mjs).
  // Formda hCaptcha açılırsa (data/home.ts → contactForm.captcha) buraya da `homeCsp({ captcha: true })` yazılır.
  integrations: [svelte(), homeCsp()],
  // satır sonlarındaki boşluklar korunur (yoksa "örnekte<code>" gibi yerlerde sözcükler birbirine yapışıyor)
  compressHTML: false,
  // stiller sayfanın içine gömülür: ayrı CSS dosyasını beklemeden ilk görüntü çizilir (render-blocking kalkar)
  build: { inlineStylesheets: 'always' },
});
