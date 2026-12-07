/**
 * Gökyüzünü çizen Web Worker. Sayfa (main.ts) tuvalleri buraya devreder (OffscreenCanvas);
 * yıldızların hesabı ve çizimi burada, ana iş parçacığının dışında yapılır.
 * Böylece kaydırma, tıklama ve yazı okuma hiçbir zaman çizimi beklemez.
 */
import { Sky, type SkyMsg } from './sky-core';

const sky = new Sky((w, h) => new OffscreenCanvas(w, h));
self.onmessage = (e: MessageEvent<SkyMsg>) => sky.handle(e.data);

/*
  Sayfanın fontları Worker'ın içinden görünmez; gökteki takımyıldız ve yıldız adları da sitenin fontuyla
  (Texturina) yazılsın diye aynı dosyalar burada da tanıtılır. Dosyalar zaten sayfa için indirilmiştir (önbellekten gelir).
  Yüklenemezse adlar cihazdaki serifle yazılır.
*/
type FontScope = { fonts?: { add(f: FontFace): void } };
const scope = self as unknown as FontScope;
if (scope.fonts && typeof FontFace !== 'undefined') {
  const files: [string, string][] = [
    ['texturina-latin', 'U+0000-00FF, U+0131, U+0152-0153, U+2000-206F'],
    ['texturina-latin-ext', 'U+0100-0130, U+0132-0151, U+0154-02BA'],
  ];
  for (const [file, unicodeRange] of files) {
    const face = new FontFace('Texturina', `url(/fonts/${file}.woff2)`, { weight: '100 900', unicodeRange });
    face
      .load()
      .then(() => {
        scope.fonts!.add(face);
        sky.refresh();
      })
      .catch(() => {});
  }
}
