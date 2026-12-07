/**
 * Gelişim alanındaki bilgi ağı: beş basamak (işlemciden mimariye) ve her basamağın altındaki konular.
 * Ana sayfada yıldızlardan bir ağ olarak çizilir (components/home/Growth.astro): her konu bir yıldız,
 * birbiriyle ilgili konular bir çizgiyle bağlıdır.
 *
 * `tags`: learning-sky'daki yazıların etiketleri. Bir konunun etiketlerinden birini taşıyan yazı varsa
 * o konunun yıldızı parlar ve en yeni yazıya bağlantı olur; yoksa sönük durur (sırada).
 * Yeni bir konu eklemek için ilgili basamağın `nodes` listesine bir satır eklemek yeterlidir.
 */
import type { Lang } from './sky';

type Two = Record<Lang, string>;
export interface GraphNode {
  id: string;
  name: Two;
  tags?: string[];
}
export interface GraphHub {
  id: string;
  name: Two;
  text: Two;
  nodes: GraphNode[];
}

const n = (id: string, tr: string, en: string, tags?: string[]): GraphNode => ({ id, name: { tr, en }, tags });

export const hubs: GraphHub[] = [
  {
    id: 'cpu',
    name: { tr: 'İşlemci', en: 'Processor' },
    text: {
      tr: 'Kodun en sonunda çalıştığı yer. Bir satırın kaç komuta dönüştüğünü ve belleğe nasıl dokunduğunu bilmek istiyorum.',
      en: 'Where code finally runs. I want to know how many instructions one line becomes and how it touches memory.',
    },
    nodes: [
      n('bits', 'İkili sayılar', 'Binary numbers'),
      n('gates', 'Mantık kapıları', 'Logic gates'),
      n('cycle', 'Komut döngüsü', 'Instruction cycle'),
      n('mem', 'Bellek ve önbellek', 'Memory and cache'),
      n('irq', 'Kesmeler', 'Interrupts'),
      n('enc', 'Veri biçimleri', 'Data formats', ['json', 'serialization']),
    ],
  },
  {
    id: 'os',
    name: { tr: 'İşletim sistemi', en: 'Operating system' },
    text: {
      tr: 'Programla donanım arasındaki aracı: süreçleri, belleği ve dosyaları paylaştırır.',
      en: 'The go-between for programs and hardware: it shares out processes, memory and files.',
    },
    nodes: [
      n('proc', 'Süreç ve iş parçacığı', 'Processes and threads'),
      n('sched', 'Zamanlayıcı', 'Scheduler'),
      n('vm', 'Bellek yönetimi', 'Memory management'),
      n('fs', 'Dosya sistemi', 'File system'),
      n('sys', 'Sistem çağrıları', 'System calls'),
      n('conc', 'Eşzamanlılık', 'Concurrency'),
      n('err', 'Hata yönetimi', 'Error handling', ['exceptions', 'error-handling']),
    ],
  },
  {
    id: 'net',
    name: { tr: 'Ağ', en: 'Network' },
    text: {
      tr: 'Bir isteğin tarayıcıdan sunucuya gidip dönerken geçtiği yol.',
      en: 'The road a request travels from the browser to the server and back.',
    },
    nodes: [
      n('tcp', 'TCP/IP', 'TCP/IP'),
      n('dns', 'DNS', 'DNS'),
      n('http', 'HTTP', 'HTTP', ['http', 'client-server']),
      n('tls', 'TLS', 'TLS'),
      n('sock', 'Soketler', 'Sockets'),
      n('cors', 'Tarayıcı güvenliği', 'Browser security', ['cors']),
    ],
  },
  {
    id: 'db',
    name: { tr: 'Veritabanı', en: 'Database' },
    text: {
      tr: 'Verinin kalıcı durduğu yer. Bir sorgu neden hızlı ya da yavaş, veri nasıl tutarlı kalır?',
      en: 'Where data stays. Why is a query fast or slow, and how does data stay consistent?',
    },
    nodes: [
      n('rel', 'İlişkisel model', 'Relational model', ['relational-model']),
      n('idx', 'İndeks', 'Indexes', ['index', 'b-tree']),
      n('tx', 'Transaction', 'Transactions'),
      n('plan', 'Sorgu planı', 'Query plans'),
      n('lock', 'Kilitler', 'Locks'),
      n('repl', 'Replikasyon', 'Replication'),
    ],
  },
  {
    id: 'arch',
    name: { tr: 'Yazılım mimarisi', en: 'Software architecture' },
    text: {
      tr: 'Alttakileri bilerek karar vermek: parçaları nasıl böleceğim, neyi neyle ödeyeceğim.',
      en: 'Deciding with the layers below in mind: how to split the parts and what each choice costs.',
    },
    nodes: [
      n('mod', 'Katmanlar ve modüller', 'Layers and modules'),
      n('api', 'API tasarımı', 'API design', ['api', 'idempotency']),
      n('dist', 'Dağıtık sistemler', 'Distributed systems', ['outage', 'reliability']),
      n('cache', 'Önbellek katmanı', 'Caching'),
      n('queue', 'Mesaj kuyruğu', 'Message queues'),
      n('obs', 'Gözlemlenebilirlik', 'Observability'),
      n('trade', 'Ödünleşimler', 'Trade-offs', ['trade-off', 'adr']),
      n('test', 'Test ve code review', 'Tests and code review', ['testing', 'code-review']),
    ],
  },
];

/** Basamaklar arası bağlantılar: farklı basamaklardaki ilgili konular. */
export const links: [string, string][] = [
  ['mem', 'vm'],
  ['irq', 'sys'],
  ['cycle', 'sched'],
  ['mem', 'cache'],
  ['enc', 'api'],
  ['sys', 'sock'],
  ['fs', 'idx'],
  ['conc', 'lock'],
  ['err', 'obs'],
  ['http', 'api'],
  ['tcp', 'dist'],
  ['repl', 'dist'],
  ['tx', 'queue'],
];
