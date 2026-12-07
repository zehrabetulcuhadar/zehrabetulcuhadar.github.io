/**
 * İletişim formu (components/home/Contact.astro). Sayfa yenilenmeden gönderilir; sonuç formun altında yazar.
 *
 * Doğrulama: tarayıcının kendi baloncukları yerine (dili ve görünüşü sayfaya uymuyor) her alanın altında,
 * sayfanın dilinde kısa bir açıklama gösterilir. Betik çalışmıyorsa tarayıcının kendi doğrulaması devrededir.
 *
 * İstenmeyen gönderimlere karşı (sunucusuz bir sitede yapılabilecekler):
 *  - Gizli kutu ("botcheck"): insanlar görmez, botlar işaretler; işaretliyse mesaj gönderilmez.
 *  - Süre tuzağı: form, sayfa açıldıktan birkaç saniye geçmeden gönderilirse (insan o kadar hızlı yazamaz) gönderilmez.
 *  - Bekleme: aynı tarayıcıdan dakikada en çok bir, saatte en çok üç mesaj.
 *  - Gönderim sürerken ve gönderildikten sonra düğme kilitlenir: art arda tıklama tek mesaj gönderir.
 * Asıl süzgeç sunucu tarafındadır: Web3Forms kendi spam süzgecini uygular; istenirse hCaptcha da açılabilir
 * (bkz. data/home.ts → contactForm).
 */
interface Copy {
  sending: string;
  sent: string;
  error: string;
  fix: string;
  wait: string;
  limit: string;
  captcha: string;
}
type Field = HTMLInputElement | HTMLTextAreaElement;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MIN_FILL_MS = 3500;
const SENT_KEY = 'noteSent';
const MINUTE = 60 * 1000;
const CAPTCHA_SRC = 'https://web3forms.com/client/script.js';

/** Alanın sorunu: yoksa boş metin. Metinler alanın data-* özelliklerinden gelir (sayfanın dilinde). */
function problem(f: Field): string {
  const v = f.value.trim();
  if (!v) return f.dataset.required ?? '';
  if (f.type === 'email' && !EMAIL.test(v)) return f.dataset.invalid ?? '';
  if (f.minLength > 0 && v.length < f.minLength) return f.dataset.short ?? '';
  return '';
}

function show(f: Field, text: string) {
  const err = document.getElementById(f.getAttribute('aria-describedby') ?? '');
  if (text) f.setAttribute('aria-invalid', 'true');
  else f.removeAttribute('aria-invalid');
  if (err) err.textContent = text;
}

/** Bu tarayıcıdan son bir saatte gönderilen mesajların zamanları. */
function recent(): number[] {
  try {
    const list = JSON.parse(localStorage.getItem(SENT_KEY) ?? '[]') as number[];
    return Array.isArray(list) ? list.filter((t) => Date.now() - t < 60 * MINUTE) : [];
  } catch {
    return [];
  }
}

function initForm(form: HTMLFormElement) {
  const copy = JSON.parse(form.dataset.copy ?? '{}') as Copy;
  const status = form.querySelector<HTMLElement>('.status');
  const fields = [...form.querySelectorAll<Field>('[data-field]')];
  const opened = performance.now();
  // tarayıcının baloncukları yerine kendi açıklamalarımız
  form.noValidate = true;

  const say = (state: string, text: string) => {
    form.dataset.state = state;
    if (status) status.textContent = text;
  };

  fields.forEach((f) => {
    // hata gösterilmişse yazdıkça güncellenir; alandan çıkınca (bir şey yazılmışsa) denetlenir
    f.addEventListener('input', () => {
      if (f.hasAttribute('aria-invalid')) show(f, problem(f));
      if (form.dataset.state === 'invalid' || form.dataset.state === 'error') say('', '');
    });
    f.addEventListener('blur', () => f.value.trim() && show(f, problem(f)));
  });

  // hCaptcha açıksa betiği, forma ilk dokunulduğunda yüklenir (sayfa açılışını yavaşlatmaz)
  const captcha = form.dataset.captcha !== undefined;
  if (captcha)
    form.addEventListener(
      'focusin',
      () => document.head.append(Object.assign(document.createElement('script'), { src: CAPTCHA_SRC, async: true })),
      { once: true },
    );

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (form.dataset.state === 'sending' || form.dataset.state === 'sent') return;

    let first: Field | null = null;
    fields.forEach((f) => {
      const text = problem(f);
      show(f, text);
      if (text) first ??= f;
    });
    if (first) {
      say('invalid', copy.fix);
      (first as Field).focus();
      return;
    }

    if (captcha && !new FormData(form).get('h-captcha-response')) return say('invalid', copy.captcha);

    const sent = recent();
    if (sent.length >= 3) return say('error', copy.limit);
    if (sent.some((t) => Date.now() - t < MINUTE)) return say('error', copy.wait);

    // gizli kutuyu yalnızca botlar işaretler; birkaç saniyeden kısa sürede yalnızca botlar doldurur.
    // İkisinde de gönderilmiş gibi davranılır: bot, yakalandığını anlamasın.
    const bot =
      (form.elements.namedItem('botcheck') as HTMLInputElement | null)?.checked ||
      performance.now() - opened < MIN_FILL_MS;

    say('sending', copy.sending);
    try {
      if (form.dataset.demo === undefined && !bot) {
        const res = await fetch(form.action, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(Object.fromEntries(new FormData(form))),
        });
        const out = (await res.json().catch(() => null)) as { success?: boolean } | null;
        if (!res.ok || !out?.success) throw new Error('send');
      } else await new Promise((r) => setTimeout(r, 700));
      try {
        localStorage.setItem(SENT_KEY, JSON.stringify([...sent, Date.now()]));
      } catch {
        /* gizli sekme */
      }
      say('sent', copy.sent);
      form.reset();
    } catch {
      say('error', copy.error);
    }
  });
}

export function initForms() {
  document.querySelectorAll<HTMLFormElement>('form[data-note]').forEach(initForm);
}
