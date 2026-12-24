/**
 * Sayfaların görünen içeriğinin en son değiştiği gün: site haritasındaki <lastmod> buradan gelir.
 * Bir sayfanın metnini, düzenini ya da gösterdiği işi değiştiren PR o sayfanın tarihini de günceller
 * (yalnızca kod düzenlemesi, biçim ya da görünmeyen bir değişiklik tarihi değiştirmez).
 *
 * Tarihler elle yazılır, çünkü yayın işi depoyu tek commit derinliğinde çeker; git geçmişinden okunamaz.
 * Yeni yazılar tarihi kendiliğinden ileri taşır: ana sayfa, galaksi ve yazı listesi en yeni yazının günüyle
 * buradaki günün hangisi daha yeniyse onu kullanır. Commit gezegeni ayrıca verisinin günüyle karşılaştırılır.
 */
export const updated = {
  /** / ve /en/ */
  home: '2026-12-24',
  /** /galaxy/ */
  galaxy: '2026-12-22',
  /** /posts/ ve /en/posts/ */
  posts: '2026-12-22',
  /** /planet/ ve /en/planet/ */
  planet: '2026-12-24',
  /** /workshop/ ve /en/workshop/ */
  workshop: '2026-12-24',
  /** /colophon/ ve /en/colophon/ ("Neyi nasıl yaptım"; bir iş akışı, araç ya da ayar değişince bu sayfa da güncellenir) */
  colophon: '2026-12-24',
} as const;

/** İki YYYY-AA-GG tarihinden yenisi (biri yoksa öteki). */
export const newer = (a: string, b?: string) => (b && b > a ? b : a);
