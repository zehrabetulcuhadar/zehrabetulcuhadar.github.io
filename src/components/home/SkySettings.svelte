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
  <svg class="scene s-{s}" viewBox="0 0 120 66" aria-hidden="true">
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

<div id="sky-panel" popover bind:this={panel}>
  <p class="h">{t.label}</p>

  <div class="row">
    <p class="k" id="env-season">{t.season}</p>
    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <div class="tiles" role="radiogroup" aria-labelledby="env-season" bind:this={group} onkeydown={onKeys}>
      {#each MODES as m (m)}
        {@const s = m === 'auto' ? auto : m}
        <button
          type="button"
          role="radio"
          class="tile"
          class:wide={m === 'auto'}
          data-mode={m}
          aria-checked={mode === m}
          tabindex={mode === m ? 0 : -1}
          onclick={() => pick(m)}
        >
          <span class="pic">{#if s}{@render scene(s)}{/if}</span>
          <span class="txt">
            <b>{m === 'auto' ? t.auto : t.seasons[m]}</b>
            {#if m === 'auto'}<small>{t.now} {auto ? t.seasons[auto].toLocaleLowerCase(lang) : '…'}</small>{/if}
          </span>
        </button>
      {/each}
    </div>
    <p class="note">{t.seasonNote}</p>
    <button type="button" class="switch" role="switch" aria-checked={air} onclick={toggleAir}>
      <span class="track"><i></i></span>
      <span class="txt"><b>{t.air}</b><small>{air ? t.airOn : t.airOff}</small></span>
    </button>
  </div>

  <div class="row">
    <p class="k">{live ? t.eclipseLive : t.eclipseNext}</p>
    {#if shown}
      <p class="v">{t.kinds[`${shown.body}-${shown.kind}`]} · {date(shown.at)}</p>
      {#if !live}<p class="note">{t.eclipseNote}</p>{/if}
    {:else}
      <p class="note">{t.eclipseNone}</p>
    {/if}
    <div class="act">
      <button type="button" class="go" onclick={() => watch('solar')}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.5" /><circle class="in" cx="9.6" cy="7" r="4.4" /></svg>
        {t.watchSolar}
      </button>
      <button type="button" class="go" onclick={() => watch('lunar')}>
        <svg viewBox="0 0 16 16" aria-hidden="true"><circle class="cu" cx="8" cy="8" r="5.5" /></svg>
        {t.watchLunar}
      </button>
    </div>
  </div>
</div>

<style>
  .env-btn {
    position: relative;
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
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

  #sky-panel {
    inset: 62px max(var(--gutter), env(safe-area-inset-right)) auto auto;
    width: min(360px, 100vw - 2 * var(--gutter));
    max-height: calc(100dvh - 78px);
    margin: 0;
    padding: 20px 22px 8px;
    overflow: auto;
    color: var(--fg);
    text-shadow: none;
    border: 1px solid var(--line-2);
    border-radius: 18px;
    background: var(--card);
    opacity: 0;
    translate: 0 -8px;
    transition:
      opacity 0.3s,
      translate 0.4s var(--ease),
      display 0.3s allow-discrete,
      overlay 0.3s allow-discrete;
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

  /* mevsim seçenekleri: her biri o mevsimin küçük bir çatı manzarası */
  .tiles {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin-top: 12px;
  }
  .tile {
    display: grid;
    gap: 7px;
    padding: 5px 5px 8px;
    font: 400 var(--fs-small) / 1.25 var(--text);
    text-align: left;
    color: var(--soft);
    background: none;
    border: 1px solid var(--line);
    border-radius: 12px;
    cursor: pointer;
    transition:
      color 0.3s,
      border-color 0.3s;
  }
  .tile.wide {
    grid-column: 1 / -1;
    grid-template-columns: 46% 1fr;
    align-items: center;
    gap: 12px;
    padding: 5px;
  }
  .tile:hover {
    color: var(--fg);
    border-color: var(--line-2);
  }
  .tile[aria-checked='true'] {
    color: var(--fg);
    border-color: var(--fg);
  }
  .txt {
    display: grid;
    gap: 2px;
    padding-inline: 5px;
  }
  .txt b {
    font-weight: 500;
  }
  .txt small {
    font-size: var(--fs-label);
    color: var(--soft);
  }
  .pic {
    display: block;
    aspect-ratio: 120 / 66;
    overflow: hidden;
    border-radius: 8px;
    background: linear-gradient(var(--p-top), var(--p-low));
  }
  .scene {
    display: block;
    width: 100%;
    height: 100%;
    fill: none;
    stroke-linecap: round;
    stroke-linejoin: round;
    transition: scale 0.6s var(--ease);
  }
  .tile:hover .scene,
  .tile[aria-checked='true'] .scene {
    scale: 1.06;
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
  :global([data-sky='day']) #sky-panel .tile:has(.s-winter) .pic {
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
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 12px;
  }
  .go {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 7px 13px 7px 9px;
    font: 400 var(--fs-small) / 1.2 var(--text);
    color: var(--soft);
    background: none;
    border: 1px solid var(--line-2);
    border-radius: 999px;
    cursor: pointer;
    transition:
      color 0.3s,
      border-color 0.3s;
  }
  .go:hover {
    color: var(--fg);
    border-color: var(--fg);
  }
  .go svg {
    width: 16px;
    height: 16px;
    fill: currentColor;
  }
  .go .in {
    fill: var(--bg);
  }
  .go .cu {
    fill: #c7694a;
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
      padding-block: 10px;
    }
  }

  /* havada uçuşanlar: aç / kapat anahtarı */
  .switch {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    margin-top: 14px;
    padding: 6px 0;
    color: var(--fg);
    font: inherit;
    text-align: left;
    background: none;
    border: 0;
    cursor: pointer;
  }
  .track {
    flex: none;
    width: 42px;
    height: 24px;
    padding: 2px;
    border: 1px solid var(--line-2);
    border-radius: 999px;
    transition:
      background 0.3s,
      border-color 0.3s;
  }
  .track i {
    display: block;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    background: var(--mute);
    transition:
      translate 0.35s var(--ease),
      background 0.3s;
  }
  .switch[aria-checked='true'] .track {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--accent) 22%, transparent);
  }
  .switch[aria-checked='true'] .track i {
    translate: 18px 0;
    background: var(--accent);
  }
  .switch .txt {
    display: grid;
    gap: 2px;
    min-width: 0;
  }
  .switch b {
    font: 400 var(--fs-small) / 1.25 var(--text);
  }
  .switch small {
    font-size: var(--fs-label);
    line-height: 1.35;
    color: var(--mute);
  }
</style>
