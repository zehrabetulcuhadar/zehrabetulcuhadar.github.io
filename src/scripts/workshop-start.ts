/**
 * Atölyenin açılışı (/workshop/, /en/workshop/): ağır dosya (three.js dahil) hemen inmeye başlar ama sayfa
 * çizildikten sonra çalışır; o sırada tezgâhta hazır bir gezegen resmi durur (bkz. WorkshopPage.astro).
 */
const bench = document.querySelector<HTMLElement>('.bench');
const shop = bench?.querySelector<HTMLElement>('planedaro-workshop');
const poster = bench?.querySelector<HTMLImageElement>('.poster');

if (bench && shop) {
  const drop = () => {
    if (!poster || poster.classList.contains('gone')) return;
    poster.classList.add('gone');
    setTimeout(() => poster.remove(), 600);
  };
  // adreste paylaşılmış bir gezegen varsa resimdeki gezegen o değildir: yanlış gezegen gösterilmez
  if (location.hash.length > 4) poster?.remove();
  // gerçek gezegen hazır olunca (ya da kurulamayınca) resim kalkar
  shop.addEventListener('ready', drop, { once: true });
  shop.addEventListener('failed', drop, { once: true });

  customElements.whenDefined('planedaro-workshop').then(() => {
    const stage = shop.shadowRoot?.querySelector('planedaro-planet');
    if (!stage || !poster) return drop();
    // resim, gerçek gezegenin çıkacağı yere oturur; atölyenin düğmeleri hemen kullanılabilir
    const place = () => {
      const a = stage.getBoundingClientRect();
      const b = bench.getBoundingClientRect();
      if (!a.width) return;
      poster.style.setProperty('--x', `${a.left - b.left}px`);
      poster.style.setProperty('--y', `${a.top - b.top}px`);
      poster.style.setProperty('--w', `${a.width}px`);
      poster.style.setProperty('--h', `${a.height}px`);
      poster.classList.add('placed');
    };
    const ro = new ResizeObserver(() => (poster.isConnected ? place() : ro.disconnect()));
    ro.observe(stage);
    // kullanıcı gezegen hazır olmadan kartları karıştırırsa resim eski gezegeni göstermesin
    shop.addEventListener('pointerdown', drop, { once: true });
    shop.addEventListener('keydown', drop, { once: true });
    // hiç haber gelmezse resim atölyenin üstünde kalmasın
    setTimeout(drop, 30000);
  });

  // önce resim ve yazılar çizilsin, sonra dosya çalışsın (inmesi sayfanın başındaki modulepreload ile çoktan başladı)
  requestAnimationFrame(() =>
    setTimeout(() => {
      const s = document.createElement('script');
      s.type = 'module';
      s.src = '/planedaro/planedaro-workshop.js';
      document.head.append(s);
    }, 0),
  );
}
