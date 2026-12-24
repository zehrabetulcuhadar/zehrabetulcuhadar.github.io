/**
 * Commit gezegeni sayfasının betiği (components/PlanetPage.astro). Yaptıkları:
 *  1. En güncel planet.json'u ister; sayfadakinden yeniyse sayıları tazeler. Gelmezse derlemedeki veri kullanılır.
 *  2. Üç boyutlu gezegeni (view.ts, three.js) ayrı bir dosya olarak indirir ve resmin yerine açar.
 *  3. Çevirme ve yakınlaştırma düğmeleri, imlecin altındaki günün ipucu.
 * Üç boyutlu çizim açılamazsa resim ve sayılar yerinde kalır, altına kısa bir not düşülür.
 */
import { PLANET_FILES, dayText, facts, loadPlanet, longDate, planetCopy, repoText } from '../../data/planet';
import type { Lang } from '../../data/sky';
import { isPlanet, type Planet } from './types';
import type { PlanetView, Pointed } from './view';

const lang: Lang = document.documentElement.lang === 'en' ? 'en' : 'tr';
const copy = planetCopy[lang];
const stage = document.querySelector<HTMLElement>('.stage')!;
const canvas = stage.querySelector('canvas')!;
const note = stage.querySelector<HTMLElement>('.note')!;
const buttons = stage.querySelector<HTMLElement>('.controls')!;

/** Derlemede sayfaya yazılan veri (planet.json o an okunamadıysa boştur). */
function builtIn(): Planet | null {
  try {
    const data: unknown = JSON.parse(document.getElementById('planet-data')?.textContent ?? 'null');
    return isPlanet(data) ? data : null;
  } catch {
    return null;
  }
}

function showNumbers(planet: Planet) {
  const values = document.querySelectorAll('[data-fact]');
  facts(planet, lang).forEach(({ value }, i) => values[i] && (values[i].textContent = value));
  const updated = document.querySelector<HTMLTimeElement>('[data-updated]');
  if (updated) {
    updated.dateTime = planet.today;
    updated.textContent = longDate(planet.today, lang);
  }
  const repos = document.querySelector('[data-repos]');
  repos?.replaceChildren(
    ...planet.repos.map((repo) => {
      const li = document.createElement('li');
      if (!repo.name) li.textContent = repoText(repo, lang);
      else {
        const a = document.createElement('a');
        a.href = `https://github.com/${repo.name}`;
        a.target = '_blank';
        a.rel = 'noopener';
        a.textContent = repoText(repo, lang);
        li.append(a);
      }
      return li;
    }),
  );
  document.querySelectorAll<HTMLElement>('[data-needs-data]').forEach((el) => (el.hidden = false));
}

/* ---------- 1. veri ---------- */

const stored = builtIn();
const planet = loadPlanet(4000).then((fresh) => {
  const best = fresh && (!stored || fresh.generatedAt > stored.generatedAt) ? fresh : stored;
  if (!best) throw new Error('planet.json okunamadı');
  if (best !== stored) showNumbers(best);
  return best;
});

/* ---------- 3. ipucu ---------- */

const tip = document.createElement('div');
tip.className = 'ztip keep';
tip.setAttribute('role', 'status');
stage.append(tip);

function showTip(what: Pointed | null) {
  tip.classList.toggle('on', !!what);
  if (!what) return;
  tip.textContent = 'day' in what ? dayText(what.day, lang) : repoText(what.repo, lang);
  const c = canvas.getBoundingClientRect();
  const x = c.left + what.x;
  const left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, x - tip.offsetWidth / 2));
  // imlecin çevresindeki mercek halkasının dışında dursun
  tip.style.translate = `${Math.round(left)}px ${Math.round(c.top + what.y - tip.offsetHeight - 26)}px`;
  tip.style.setProperty('--tip-x', `${Math.round(x - left)}px`);
}
tip.dataset.side = 'top';
addEventListener('scroll', () => showTip(null), { passive: true });

/* ---------- 2. gezegen ---------- */

let view: PlanetView | null = null;

function fail() {
  view?.dispose();
  view = null;
  showTip(null);
  buttons.hidden = true;
  stage.dataset.state = 'failed';
  note.textContent = copy.failed;
}

async function start() {
  stage.dataset.state = 'loading';
  note.textContent = copy.loading;
  try {
    const { createPlanetView } = await import('./view');
    view = await createPlanetView({
      canvas,
      planet,
      base: PLANET_FILES,
      calm: matchMedia('(prefers-reduced-motion: reduce)').matches,
      onPoint: showTip,
      onLost: fail,
    });
  } catch (e) {
    console.warn(e);
    return fail();
  }
  stage.dataset.state = 'ready';
  note.textContent = matchMedia('(pointer: coarse)').matches ? copy.hint.touch : copy.hint.mouse;
  buttons.hidden = false;
}

const ACTIONS: Record<string, () => void> = {
  left: () => view?.turn(-0.6),
  right: () => view?.turn(0.6),
  closer: () => view?.zoom(0.8),
  farther: () => view?.zoom(1.25),
};
buttons.addEventListener('click', (e) => {
  const button = (e.target as Element).closest<HTMLElement>('[data-do]');
  if (button) ACTIONS[button.dataset.do ?? '']?.();
});

start();
