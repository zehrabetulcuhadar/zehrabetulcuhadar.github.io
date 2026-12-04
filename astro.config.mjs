import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://zehrabetulcuhadar.github.io',
  devToolbar: { enabled: false },
  // satır sonlarındaki boşluklar korunur (yoksa "örnekte<code>" gibi yerlerde sözcükler birbirine yapışıyor)
  compressHTML: false,
  // stiller sayfanın içine gömülür: ayrı CSS dosyasını beklemeden ilk görüntü çizilir (render-blocking kalkar)
  build: { inlineStylesheets: 'always' },
});
