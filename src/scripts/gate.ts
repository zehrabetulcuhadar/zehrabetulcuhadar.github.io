/**
 * Yönetim kapısı sahnesi (components/GatePage.astro).
 * Sayfa betiksiz de çalışır (resim, konuşma listesi, Kapıyı çal). Betik sahneyi oynatır:
 *  - Tarayıcı videoyu açabiliyorsa ilk karede "Sesli izle" düğmesi durur; video oynarken konuşma alt yazı olur.
 *  - Açamıyorsa, dosyaya ulaşılamıyorsa ya da video 10 saniyede başlamazsa sahne resme geçer:
 *    konuşmalar videodaki sırayla ve aynı sürelerle balon olarak görünür.
 *  - Hareket azaltılmışsa resimdeki balonlar oynatılmaz; konuşma resmin altında liste olarak kalır.
 * Her iki yolda da sahne bitince son cümle, Kapıyı çal ve Bir daha izle görünür.
 */
const stage = document.querySelector<HTMLElement>('.stage');
if (stage) setup(stage);

type Step = 'still' | 'ready' | 'play' | 'end';

function setup(stage: HTMLElement) {
  const video = stage.querySelector<HTMLVideoElement>('.film')!;
  const source = video.querySelector<HTMLSourceElement>('source')!;
  const play = stage.querySelector<HTMLButtonElement>('.play')!;
  const again = stage.querySelector<HTMLButtonElement>('.again')!;
  const pass = stage.querySelector<HTMLButtonElement>('.pass')!;
  const say = stage.querySelector<HTMLElement>('.say')!;
  const lines = [...stage.querySelectorAll<HTMLElement>('.b')].map((el) => {
    const [from, to] = (el.dataset.at ?? '0 0').split(' ').map(Number);
    return { el, from, to };
  });
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  /** sahnenin süresi: video ile aynı (resimde balonlar bu sürede biter) */
  const LENGTH = 8;

  let timers: number[] = [];
  let watchdog = 0;

  const step = (s: Step) => {
    stage.dataset.step = s;
    play.hidden = s !== 'ready';
    pass.hidden = s !== 'ready' && s !== 'play';
    again.hidden = s !== 'end';
  };
  const clear = () => {
    timers.forEach(clearTimeout);
    timers = [];
    clearTimeout(watchdog);
    lines.forEach((l) => l.el.classList.remove('on'));
    say.textContent = '';
  };

  // --- resim ve balonlar ---
  const comic = () => {
    clear();
    if (still.matches) return step('still');
    step('play');
    for (const l of lines) {
      timers.push(window.setTimeout(() => l.el.classList.add('on'), l.from * 1000));
      timers.push(window.setTimeout(() => l.el.classList.remove('on'), l.to * 1000));
    }
    timers.push(window.setTimeout(() => step('end'), LENGTH * 1000));
  };
  /** video oynatılamıyor: sahne resme geçer ve hemen balonlarla oynar */
  const toImage = () => {
    if (stage.dataset.media === 'image') return;
    clearTimeout(watchdog);
    video.pause();
    video.hidden = true;
    stage.dataset.media = 'image';
    comic();
  };

  // --- video ---
  const watch = () => {
    clear();
    step('play');
    video.currentTime = 0;
    // dosya gelmezse ya da çok yavaş gelirse beklemeden resme geç
    watchdog = window.setTimeout(() => {
      if (video.readyState < 3) toImage();
    }, 10000);
    video.play().catch((e: DOMException) => {
      // ziyaretçi düğmeye bastığı için oynatma izni vardır; başka bir hata videonun açılamadığını gösterir
      if (e.name === 'AbortError') return;
      toImage();
    });
  };
  const caption = () => {
    const t = video.currentTime;
    const l = lines.find((x) => t >= x.from && t < x.to);
    const text = l ? (l.el.textContent ?? '').trim() : '';
    if (say.textContent !== text) say.textContent = text;
  };

  const canPlay = !!video.canPlayType?.(source.type);
  if (canPlay) {
    stage.dataset.media = 'video';
    video.hidden = false;
    step('ready');
    source.addEventListener('error', () => toImage());
    video.addEventListener('error', () => toImage());
    video.addEventListener('playing', () => clearTimeout(watchdog));
    video.addEventListener('timeupdate', caption);
    video.addEventListener('ended', () => {
      say.textContent = '';
      step('end');
    });
    play.addEventListener('click', watch);
  } else {
    stage.dataset.media = 'image';
    const io = new IntersectionObserver(
      (es) => {
        if (es.some((e) => e.isIntersecting)) {
          io.disconnect();
          comic();
        }
      },
      { threshold: 0.5 },
    );
    if (still.matches) step('still');
    else {
      // liste hemen kalkar; balonlar ekrana girince başlar
      step('play');
      io.observe(stage);
    }
  }

  again.addEventListener('click', () => {
    if (stage.dataset.media === 'video') watch();
    else comic();
  });
  pass.addEventListener('click', () => {
    clear();
    if (stage.dataset.media === 'video') video.pause();
    step('end');
  });
}
