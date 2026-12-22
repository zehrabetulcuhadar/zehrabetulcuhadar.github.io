<!--
  Gökyüzü ayarları: mevsim seçimi ve tutulmalar. Sayfadaki tek Svelte adasıdır.
  Neden burada bir framework var: bu panel sayfanın durum tutan tek parçası (seçim + saate bağlı tutulma).
  Svelte bunu derleme sırasında küçük, düz bir JavaScript'e çevirir; sayfa boştayken yüklenir (client:idle).
  Kararların kendisi scripts/home/env.ts dosyasındadır; bu bileşen yalnızca onları gösterir ve değiştirir.

  - Mevsim: "Otomatik" Türkiye'nin o anki mevsimidir. Her seçenek, o mevsimde çatının nasıl göründüğünü
    küçük bir önizlemeyle gösterir; önizleme gökyüzünün saatine (gece, gün batımı, gündüz) uyar.
  - Tutulma: sıradaki tutulmanın tarihi yazar. Tutulma sayfanın kendi gökyüzünde yaşanır; "İzle" düğmeleri
    aynı olayı beklemeden, sayfanın üstünde yarım dakikada oynatır (scripts/home/eclipse.ts).
  Panel Popover API ile açılır: açmak, kapatmak ve Esc için ayrıca kod gerekmez.
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import {
    SEASONS,
    airOn,
    applyAir,
    applySeason,
    eclipseNow,
    nextEclipse,
    now,
    seasonOf,
    type Season,
    type SeasonMode,
  } from '../../scripts/home/env';
  import { eclipses, type Eclipse } from '../../data/eclipses';
  import { isPlaying, playEclipse, showLive } from '../../scripts/home/eclipse';
  import type { HomeCopy } from '../../data/home';

  let { t, lang }: { t: HomeCopy['sky']; lang: 'tr' | 'en' } = $props();

  const MODES: SeasonMode[] = ['auto', ...SEASONS];

  let mode = $state<SeasonMode>('auto');
  let today = $state<Date | null>(null);
  let live = $state<Eclipse | null>(null);
  let next = $state<Eclipse | null>(null);
  let invited = $state(false);
  let air = $state(true);
  let panel: HTMLElement;
  let group: HTMLElement;

  const auto = $derived<Season | null>(today ? seasonOf(today) : null);
  const season = $derived(mode === 'auto' ? auto : mode);
  const shown = $derived(live ?? next);
  const date = (iso: string) =>
    new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));

  // seçim değişince mevsim bütün sayfaya yazılır
  $effect(() => {
    if (season) applySeason(season, mode);
  });

  onMount(() => {
    try {
      const saved = localStorage.getItem('season');
      if (saved && (SEASONS as string[]).includes(saved)) mode = saved as SeasonMode;
    } catch {
      /* gizli sekme */
    }
    air = airOn();
    // tutulma: sayfa açıkken dakikada bir bakılır (başlayıp bitebilir, ay ilerler)
    const tick = () => {
      const d = now();
      today = d;
      const hit = eclipseNow(d);
      live = hit?.eclipse ?? null;
      next = nextEclipse(d);
      showLive(live, hit?.phase);
    };
    tick();
    // gerçek bir tutulma sürüyorsa oturumda bir kez küçük bir davet gösterilir
    try {
      invited = !!live && !sessionStorage.getItem('eclipseSeen');
    } catch {
      invited = !!live;
    }
    const timer = setInterval(tick, 60_000);
    return () => clearInterval(timer);
  });

  function pick(m: SeasonMode, focus = false) {
    mode = m;
    if (focus) group.querySelector<HTMLElement>(`[data-mode="${m}"]`)?.focus();
  }
  /** Havada uçuşanları (kar, yaprak, çiçek) açar ya da kapatır. */
  function toggleAir() {
    air = !air;
    applyAir(air);
  }
  /** Seçenekler arasında ok tuşlarıyla gezilir (radyo düğmesi davranışı). */
  function onKeys(e: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    pick(MODES[(MODES.indexOf(mode) + step + MODES.length) % MODES.length], true);
  }

  /** Tutulmayı sayfanın gökyüzünde oynatır. Başlıktaki tarih, o türün sıradaki tam tutulmasıdır. */
  function watch(body: Eclipse['body']) {
    if (isPlaying()) return;
    invited = false;
    try {
      sessionStorage.setItem('eclipseSeen', '1');
    } catch {
      /* gizli sekme */
    }
    if (panel.matches(':popover-open')) panel.hidePopover();
    const at = (today ?? now()).getTime();
    const total = eclipses.find((e) => e.body === body && e.kind === 'total' && Date.parse(e.at) > at - 864e5);
    playEclipse(
      body,
      {
        title: [t.kinds[`${body}-total`], total && date(total.at), t.demo].filter(Boolean).join(' · '),
        stages: body === 'solar' ? t.solarStages : t.lunarStages,
        close: t.close,
      },
      // süren gerçek bir tutulma varsa, canlandırma bitince yeniden o gösterilir
      () => {
        const hit = eclipseNow(now());
        showLive(hit?.eclipse ?? null, hit?.phase);
      },
    );
  }
</script>

<button class="env-btn" type="button" popovertarget="sky-panel" aria-label={t.label} title={t.label}>
  <svg viewBox="0 0 20 20" aria-hidden="true">
    <path d="M6.2 15.6h8a3.2 3.2 0 0 0 .5-6.4 4.5 4.5 0 0 0-8.7 1.1 2.7 2.7 0 0 0 .2 5.3z" />
    <path class="spark" d="M15.6 2.2q.3 2.3 2.6 2.6-2.3.3-2.6 2.6-.3-2.3-2.6-2.6 2.3-.3 2.6-2.6z" />
  </svg>
  {#if live}<i class="dot"></i>{/if}
</button>

{#if invited && live}
  <button class="invite" type="button" onclick={() => live && watch(live.body)}>
    <i class="dot"></i>{t.eclipseLive} · <b>{t.watch}</b>
  </button>
{/if}

{#snippet scene(s: Season)}
  <svg class="scene s-{s}" viewBox="0 0 120 66" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <path class="far" d="M0 66V44h9v-5h8v7h11V36h9v9h7v-5h12v6h9V33l3-5 3 5v13h8v-7h11v7h10V38h8v8h12v20z" />
    {#if s === 'spring'}
      <path class="twig" d="M120 9C104 11 93 17 84 28M103 13l-5-8M94 19l-9-3" />
      <path class="tint" d="M84 28h.01M98 5h.01M85 16h.01M106 12h.01M92 21h.01M112 10h.01" />
      <path class="drift" d="M70 22h.01M58 34h.01M76 40h.01M44 20h.01M30 31h.01" />
    {:else if s === 'summer'}
      <path class="solid" d="M22 50q14-20 28 0z" />
      <path class="twig" d="M36 36v16" />
      <path class="drift" d="M70 18h.01M84 30h.01M98 16h.01M60 34h.01M108 34h.01" />
    {:else if s === 'autumn'}
      <path class="twig" d="M120 9C104 11 93 17 84 28M103 13l-5-8M94 19l-9-3" />
      <path class="tint" d="M98 5h.01M85 16h.01" />
      <path class="drift leaf" d="M70 20l3 2M56 33l3 2M78 41l3 2M42 22l3 2M28 36l3 2M92 34l3 2" />
    {:else}
      <path class="drift" d="M12 10h.01M30 22h.01M48 8h.01M64 26h.01M82 12h.01M100 24h.01M112 8h.01M22 36h.01M74 38h.01M94 40h.01" />
    {/if}
    <path class="roof" d="M0 66V54h120v12z" />
    <path class="edge" d="M0 54h120" />
    {#if s === 'spring'}
      <path class="roof" d="M70 54l1.5-7h9l1.5 7z" />
      <path class="stem" d="M76 47v-7M73 47l-2-5M79 47l2-5" />
      <path class="tint big" d="M76 39h.01M70.5 41h.01M81.5 41h.01" />
    {:else if s === 'summer'}
      <path class="roof" d="M70 54l1.5-7h9l1.5 7z" />
      <path class="stem big" d="M76 44h.01M72 43h.01M80 43h.01M76 40h.01" />
    {:else if s === 'autumn'}
      <path class="solid" d="M70 54a6 5 0 1 1 12 0z" />
      <path class="stem" d="M76 49v-3" />
    {:else}
      <path class="snow" d="M70 54a3.6 3.6 0 1 1 6.4-2.800 2.6 2.6 0 1 1 3.200 0A3.6 3.6 0 1 1 82 54z" />
    {/if}
  </svg>
{/snippet}

{#snippet mark()}
  <svg class="mk" viewBox="-12 -12 24 24" aria-hidden="true">
    <rect class="box" x="-6.5" y="-6.5" width="13" height="13" />
    <path class="on" d="M0-11Q.9-.9 11 0Q.9.9 0 11Q-.9.9-11 0Q-.9-.9 0-11Z" />
  </svg>
{/snippet}
{#snippet arrow()}
  <svg class="arw" viewBox="0 0 34 12" aria-hidden="true">
    <path class="arw-l" d="M0 6h22"></path>
    <path class="arw-s not-day" d="M28 0Q28.6 5.4 34 6Q28.6 6.6 28 12Q27.4 6.6 22 6Q27.4 5.4 28 0Z"></path>
    <path class="arw-b when-day" d="M22 4.5Q25.5 1 28 6.5Q30.5 1 34 4.5"></path>
  </svg>
{/snippet}

<div id="sky-panel" popover bind:this={panel}>
  <i class="c tl" aria-hidden="true"></i><i class="c tr" aria-hidden="true"></i>
  <i class="c bl" aria-hidden="true"></i><i class="c br" aria-hidden="true"></i>
  <p class="h">{t.label}</p>

  <div class="row">
    <p class="k" id="env-season">{t.season}</p>
    <!-- seçili mevsimin çatı manzarası: tek bir önizleme, seçim değiştikçe o da değişir -->
    <span class="pic">{#if season}{@render scene(season)}{/if}</span>
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <div class="opts" role="radiogroup" aria-labelledby="env-season" bind:this={group} onkeydown={onKeys}>
      {#each MODES as m (m)}
        <button
          type="button"
          role="radio"
          class="opt"
          data-mode={m}
          aria-checked={mode === m}
          tabindex={mode === m ? 0 : -1}
          onclick={() => pick(m)}
        >
          {@render mark()}
          <b>{m === 'auto' ? t.auto : t.seasons[m]}</b>
          {#if m === 'auto'}<small>{auto ? t.seasons[auto] : '…'}</small>{/if}
        </button>
      {/each}
    </div>
  </div>

  <div class="row">
    <button type="button" class="opt switch" role="switch" aria-checked={air} onclick={toggleAir}>
      {@render mark()}
      <b>{t.air}</b>
      <small>{(air ? t.airOn : t.airOff).split(':')[0]}</small>
    </button>
  </div>

  <div class="row">
    <p class="k">{live ? t.eclipseLive : t.eclipseNext}</p>
    {#if shown}
      <p class="v">{t.kinds[`${shown.body}-${shown.kind}`]}</p>
      <p class="when">{date(shown.at)}</p>
    {:else}
      <p class="note">{t.eclipseNone}</p>
    {/if}
    <div class="act">
      <button type="button" class="link go" onclick={() => watch('solar')}>{t.watchSolar}{@render arrow()}</button>
      <button type="button" class="link go" onclick={() => watch('lunar')}>{t.watchLunar}{@render arrow()}</button>
    </div>
  </div>
</div>

<style>
  .env-btn {
    position: relative;
    display: grid;
    place-items: center;
    width: var(--nav-btn, 36px);
    height: var(--nav-btn, 36px);
    padding: 0;
    border: 1px solid var(--line);
    border-radius: 50%;
    background: none;
    color: var(--soft);
    cursor: pointer;
    transition:
      color 0.3s,
      border-color 0.3s;
  }
  /* betik yoksa ayarlar çalışmaz: düğme gösterilmez */
  :global(html:not(.js)) .env-btn {
    display: none;
  }
  .env-btn:hover {
    color: var(--fg);
    border-color: var(--line-2);
  }
  .env-btn svg {
    width: 18px;
    height: 18px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.2;
    stroke-linejoin: round;
  }
  .env-btn .spark {
    fill: currentColor;
    stroke: none;
  }
  /* tutulma sürerken düğmede küçük bir işaret yanar */
  .dot {
    position: absolute;
    top: 2px;
    right: 2px;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--accent);
  }

  /* panel: kart değil, ana sayfadaki vizör çerçevesi (dört köşe işareti) */
  #sky-panel {
    inset: 62px max(var(--gutter), env(safe-area-inset-right)) auto auto;
    width: min(320px, 100vw - 2 * var(--gutter));
    max-height: calc(100dvh - 78px);
    margin: 0;
    padding: 26px 26px 10px;
    overflow: auto;
    scrollbar-width: none;
    color: var(--fg);
    text-shadow: none;
    border: 0;
    border-radius: 0;
    background: color-mix(in srgb, var(--bg) 90%, transparent);
    backdrop-filter: blur(14px);
    opacity: 0;
    translate: 0 -8px;
    transition:
      opacity 0.3s,
      translate 0.4s var(--ease),
      display 0.3s allow-discrete,
      overlay 0.3s allow-discrete;
  }
  .c {
    position: absolute;
    width: 14px;
    height: 14px;
    border: 0 solid var(--line-2);
    pointer-events: none;
  }
  .c.tl {
    top: 8px;
    left: 8px;
    border-width: 1px 0 0 1px;
  }
  .c.tr {
    top: 8px;
    right: 8px;
    border-width: 1px 1px 0 0;
  }
  .c.bl {
    bottom: 8px;
    left: 8px;
    border-width: 0 0 1px 1px;
  }
  .c.br {
    right: 8px;
    bottom: 8px;
    border-width: 0 1px 1px 0;
  }
  #sky-panel:popover-open {
    opacity: 1;
    translate: 0 0;
    @starting-style {
      opacity: 0;
      translate: 0 -8px;
    }
  }
  .h {
    font: 300 var(--fs-h4) / 1.2 var(--display);
  }
  .row {
    padding-block: 16px;
    border-top: 1px solid var(--line);
  }
  .h + .row {
    margin-top: 14px;
  }
  .k {
    font: 500 var(--fs-label) / 1.4 var(--text);
    letter-spacing: 0.16em;
    text-transform: uppercase;
    color: var(--mute);
  }
  .v {
    margin-top: 6px;
    font-size: var(--fs-body);
    line-height: 1.45;
  }
  .note {
    margin-top: 8px;
    color: var(--soft);
    font-size: var(--fs-small);
    line-height: 1.5;
  }

  .when {
    margin-top: 4px;
    font: 500 var(--fs-label) / 1.4 var(--text);
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: var(--mute);
  }
  /* seçenek satırı: ince bir kare; seçilince yıldıza döner (iletişim formundaki onay kutusuyla aynı dil) */
  .opts {
    margin-top: 12px;
  }
  .opt {
    display: flex;
    align-items: baseline;
    gap: 12px;
    width: 100%;
    min-height: 40px;
    padding: 9px 0;
    font: 400 var(--fs-small) / 1.3 var(--text);
    text-align: left;
    color: var(--soft);
    background: none;
    border: 0;
    border-top: 1px solid var(--line);
    cursor: pointer;
    transition: color 0.3s;
  }
  .opt:hover,
  .opt[aria-checked='true'] {
    color: var(--fg);
  }
  .opt b {
    font-weight: 400;
  }
  .opt small {
    margin-left: auto;
    font: 500 var(--fs-label) / 1.3 var(--text);
    letter-spacing: 0.14em;
    text-transform: uppercase;
    text-align: right;
    color: var(--mute);
  }
  .opt.switch {
    border-top: 0;
    min-height: 0;
    padding: 0;
  }
  .mk {
    flex: none;
    align-self: center;
    width: 15px;
    height: 15px;
    overflow: visible;
  }
  .mk .box {
    fill: none;
    stroke: var(--line-2);
    stroke-width: 1.2;
    transition:
      opacity 0.3s,
      scale 0.4s var(--ease);
    transform-box: fill-box;
    transform-origin: center;
  }
  .mk .on {
    fill: var(--accent);
    opacity: 0;
    scale: 0.2;
    rotate: -45deg;
    transition:
      opacity 0.3s,
      scale 0.5s var(--ease),
      rotate 0.5s var(--ease);
  }
  .opt:hover .box {
    stroke: var(--fg);
  }
  .opt[aria-checked='true'] .box {
    opacity: 0;
    scale: 0.4;
  }
  .opt[aria-checked='true'] .on {
    opacity: 1;
    scale: 1;
    rotate: 0deg;
  }
  .pic {
    display: block;
    margin-top: 12px;
    aspect-ratio: 120 / 50;
    overflow: hidden;
    background: linear-gradient(var(--p-top), var(--p-low));
  }
  .scene {
    display: block;
    width: 100%;
    height: 100%;
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  /* önizlemenin renkleri gökyüzünün saatine uyar */
  #sky-panel {
    --p-top: #070b1c;
    --p-low: #1b2853;
    --p-far: #101835;
    --p-roof: #060914;
    --p-edge: #3b4a7c;
    --p-dot: #dfe6ff;
  }
  :global([data-sky='dusk']) #sky-panel {
    --p-top: #2b3d7e;
    --p-low: #ee946c;
    --p-far: #5b3f66;
    --p-roof: #231a35;
    --p-edge: #f2b08a;
    --p-dot: #ffe9d6;
  }
  :global([data-sky='day']) #sky-panel {
    --p-top: #86bdea;
    --p-low: #dcecf8;
    --p-far: #a9c3da;
    --p-roof: #51627a;
    --p-edge: #f4f8fc;
    --p-dot: #ffffff;
  }
  :global([data-sky='day']) #sky-panel .pic:has(.s-winter) {
    --p-top: #aebbc8;
    --p-low: #e3e8ee;
  }
  .far {
    fill: var(--p-far);
  }
  .roof {
    fill: var(--p-roof);
  }
  .edge {
    stroke: var(--p-edge);
    stroke-width: 0.8;
  }
  .twig,
  .stem {
    stroke: var(--p-roof);
    stroke-width: 1.4;
  }
  .stem {
    stroke: #5f9a6c;
    stroke-width: 1.1;
  }
  .tint,
  .drift {
    stroke: var(--tint);
    stroke-width: 3.2;
  }
  .drift {
    stroke-width: 1.8;
    opacity: 0.85;
  }
  .big {
    stroke-width: 4.2;
  }
  .s-spring {
    --tint: #f4a9c6;
  }
  .s-summer {
    --tint: #ef8468;
  }
  .solid {
    fill: var(--tint);
  }
  .s-summer .drift {
    stroke: #d9f0a8;
  }
  .s-summer .stem.big {
    stroke: #e2607a;
    stroke-width: 3.4;
  }
  .s-autumn {
    --tint: #d9763c;
  }
  .s-autumn .leaf {
    stroke-width: 1.6;
  }
  .s-winter .drift {
    stroke: var(--p-dot);
  }
  .s-winter .edge {
    stroke: #f2f6fb;
    stroke-width: 2.6;
  }
  .snow {
    fill: #f2f6fb;
  }

  .act {
    display: grid;
    justify-items: start;
    gap: 6px;
    margin-top: 12px;
  }
  /* genel .link stili (styles/home.css) düğmede de aynı görünsün */
  .go {
    padding-inline: 0;
    font: 400 var(--fs-small) / 1.3 var(--text);
    border: 0;
    cursor: pointer;
  }

  /* tutulma sürerken düğmenin altında beliren davet */
  .invite {
    position: fixed;
    top: 72px;
    right: max(var(--gutter), env(safe-area-inset-right));
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 8px 14px;
    font: 400 var(--fs-small) / 1.2 var(--text);
    white-space: nowrap;
    color: var(--fg);
    background: var(--card);
    border: 1px solid var(--line-2);
    border-radius: 999px;
    cursor: pointer;
  }
  .invite .dot {
    position: static;
  }
  .invite b {
    font-weight: 500;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  @media (pointer: coarse) {
    .go {
      padding-block: 9px;
    }
    .opt {
      min-height: 44px;
    }
  }
</style>
