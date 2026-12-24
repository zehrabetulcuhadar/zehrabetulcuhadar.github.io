/** planet.json: profil deposundaki gece işinin yazdığı veri (biçimi: profil deposu, planet/src/data.mjs). */
export interface Planet {
  version: number;
  user: string;
  generatedAt: string;
  /** verinin son günü (YYYY-AA-GG) */
  today: string;
  stats: {
    total: number;
    activeDays: number;
    longestStreak: number;
    currentStreak: number;
    /** beş gün ve üzeri seri sayısı: her biri bir kelebek */
    streaks5: number;
    /** son yedi günün katkısı: ateş böcekleri */
    last7: number;
    /** üç gün katkı yoksa kedi uyur */
    asleep: boolean;
  };
  /** en çok katkı yapılan üç depo; özel deponun adı gelmez (null) */
  repos: { name: string | null; count: number }[];
  /** days[i] = yılın i. gününün [katkı sayısı, 0-4 arası düzeyi] */
  years: { year: number; total: number; days: [number, number][] }[];
}

/** Tasmadaki bir küp. */
export interface Day {
  /** 0 pazar … 6 cumartesi */
  weekday: number;
  /** 0 bu hafta, 52 en eski hafta */
  week: number;
  count: number;
  level: number;
  /** YYYY-AA-GG */
  date: string;
  today: boolean;
  future: boolean;
}

/** Bu sayfanın okuyabildiği bir planet.json mı? (biçim değişirse sayfa bozulmasın, derlemedeki veri kullanılsın) */
export function isPlanet(p: unknown): p is Planet {
  const v = p as Planet | null;
  return (
    !!v &&
    v.version === 1 &&
    /^\d{4}-\d\d-\d\d$/.test(v.today) &&
    typeof v.stats?.total === 'number' &&
    Array.isArray(v.repos) &&
    Array.isArray(v.years) &&
    v.years.length > 0 &&
    v.years.every((y) => Array.isArray(y.days))
  );
}
