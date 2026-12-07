/**
 * Güneş ve ay tutulmaları (2027–2030). Kaynak: NASA Eclipse Web Site (eclipse.gsfc.nasa.gov),
 * "en büyük tutulma" anları. Saatler UTC'dir (kaynaktaki TD ile fark yaklaşık 70 saniye; burada önemsiz).
 *
 * Ana sayfa, bu anların çevresindeki birkaç saat içinde açılırsa gökyüzünde gerçekten tutulma gösterir
 * (bkz. scripts/home/env.ts). Gölgeli (penumbral) ay tutulmaları gözle fark edilmediği için listede yok.
 * Liste bittiğinde yenisi aynı kaynaktan eklenir; ekleme yapılmazsa sayfa yalnızca tutulma göstermez.
 */
export interface Eclipse {
  /** en büyük tutulma anı (UTC) */
  at: string;
  body: 'solar' | 'lunar';
  kind: 'total' | 'annular' | 'partial';
}

export const eclipses: Eclipse[] = [
  { at: '2027-02-06T16:00Z', body: 'solar', kind: 'annular' },
  { at: '2027-08-02T10:07Z', body: 'solar', kind: 'total' },
  { at: '2028-01-12T04:14Z', body: 'lunar', kind: 'partial' },
  { at: '2028-01-26T15:08Z', body: 'solar', kind: 'annular' },
  { at: '2028-07-06T18:20Z', body: 'lunar', kind: 'partial' },
  { at: '2028-07-22T02:56Z', body: 'solar', kind: 'total' },
  { at: '2028-12-31T16:53Z', body: 'lunar', kind: 'total' },
  { at: '2029-01-14T17:13Z', body: 'solar', kind: 'partial' },
  { at: '2029-06-12T04:06Z', body: 'solar', kind: 'partial' },
  { at: '2029-06-26T03:23Z', body: 'lunar', kind: 'total' },
  { at: '2029-07-11T15:37Z', body: 'solar', kind: 'partial' },
  { at: '2029-12-05T15:03Z', body: 'solar', kind: 'partial' },
  { at: '2029-12-20T22:43Z', body: 'lunar', kind: 'total' },
  { at: '2030-06-01T06:29Z', body: 'solar', kind: 'annular' },
  { at: '2030-06-15T18:34Z', body: 'lunar', kind: 'partial' },
  { at: '2030-11-25T06:51Z', body: 'solar', kind: 'total' },
];
