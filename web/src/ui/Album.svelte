<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import type { Feat, RecordsView } from '../engine/protocol'
  import { album } from '../text/album'
  import { appearance } from '../themes/appearance.svelte'
  import { isSecret, secrets } from './feats'
  import { inkOf } from './sticker-sheets'
  import { isKnown, reached, sheetsOf } from './reached'

  interface Props {
    /** Achievements that the player hasn't seen here before. */
    fresh: Feat[]
    records: RecordsView
  }

  let { fresh, records }: Props = $props()

  /** What a stamp on a sheet adds, in percent. */
  const EACH = 2

  const got = $derived(engine.feats!.got)
  const Award = $derived(appearance.theme!.skins.award)
  const open = $derived(got.filter((feat) => !isSecret(feat)).length)
  const parts = $derived(reached(records))
  const sheets = $derived(sheetsOf(got, parts))

  /** Begins with the latest, which is what most come to see. */
  let chosen = $state<Feat>(engine.feats!.got.at(-1) ?? 'helloWorld')

  function about(feat: Feat): { name: string; lines: string[] } {
    const { name, how, quip } = album.stamps[feat]
    if (got.includes(feat)) return { name, lines: [how, quip] }
    if (isSecret(feat)) return { name: '???', lines: [album.secrets[feat].hint] }
    return isKnown(feat, got, parts)
      ? { name, lines: [how] }
      : { name: '???', lines: [album.unknown] }
  }

  const shown = $derived(about(chosen))
</script>

{#snippet stamps(feats: readonly Feat[])}
  <ul>
    {#each feats as feat (feat)}
      {const has = $derived(got.includes(feat))}
      {const hidden = $derived(!has && (isSecret(feat) || !isKnown(feat, got, parts)))}
      <li>
        <button
          type="button"
          data-feat={feat}
          aria-pressed={chosen === feat}
          class={{ has, fresh: fresh.includes(feat) }}
          style:--ink={inkOf(feat)}
          onclick={() => (chosen = feat)}
        >
          <span class="award" aria-hidden="true">
            <Award face={hidden ? '?' : album.stamps[feat].face} got={has} />
          </span>
          <span class="name">{hidden ? '???' : album.stamps[feat].name}</span>
        </button>
      </li>
    {/each}
  </ul>
{/snippet}

<p class="about">
  <strong>{album.found(open)}</strong>
  <strong>{album.pay(engine.feats!.pay)}</strong>
  <span>{album.about(EACH)}</span>
</p>

<div class="sheets">
  {#each sheets as { feats, at } (at)}
    {const { name, perk } = $derived(album.sheets[at]!)}
    {const has = $derived(feats.filter((feat) => got.includes(feat)).length)}
    <section class={{ full: has === feats.length }}>
      <h3>{name} <small>{album.got(has, feats.length)}</small></h3>
      <p class="perk">
        {#if has === feats.length}<b>{album.perk}</b> {perk}{:else}{album.perkLater}{/if}
      </p>
      {@render stamps(feats)}
    </section>
  {/each}
  {#if sheets.length < album.sheets.length}<p class="more">{album.moreSheets}</p>{/if}
  <section class="secrets">
    <h3>
      {album.secret}
      <small>
        {album.got(secrets.filter((feat) => got.includes(feat)).length, secrets.length)}
      </small>
    </h3>
    <p class="perk">{album.secretAbout}</p>
    {@render stamps(secrets)}
  </section>
</div>

<!-- Always in the same place, so that nothing moves when another one is picked. -->
<div class="note" role="status">
  <strong>{shown.name}</strong>
  {#each shown.lines as line, at (at)}<span class={{ quip: at > 0 }}>{line}</span>{/each}
</div>

<style>
  .about {
    display: flex;
    flex-wrap: wrap;
    gap: 0.2rem 1.25rem;
    max-width: none;
  }

  .about span,
  small {
    color: var(--text-soft);
  }

  .sheets {
    display: grid;
    column-gap: 2.5rem;
    row-gap: 0.35rem;
    padding-block: 0.5rem 1rem;
  }

  section {
    display: grid;
    align-content: start;
    gap: 0.35rem;
    min-width: 0;
    padding-bottom: 1.4rem;
  }

  h3 {
    font: 700 1.25rem/1.2 var(--font-display);
  }

  small {
    margin-left: 0.35rem;
    font: 600 0.9rem/1 var(--font-body);
  }

  .more {
    grid-column: 1 / -1;
    padding: 0.9rem 1rem;
    margin-bottom: 1.4rem;
    border: var(--line-width) dashed var(--line);
    border-radius: var(--radius);
    color: var(--text-soft);
  }

  .perk {
    color: var(--text-soft);
    font-size: 0.93rem;
    line-height: 1.35;
  }

  .perk b {
    margin-right: 0.25rem;
    padding: 0.05rem 0.4rem;
    border: var(--line-width) solid var(--box, var(--line));
    border-radius: var(--radius);
    font-size: 0.8rem;
  }

  .full .perk {
    color: var(--text);
  }

  .full .perk b {
    border-color: var(--text);
    background: var(--text);
    color: var(--background);
  }

  ul {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 0.6rem 0.4rem;
    margin-top: 0.4rem;
    padding: 0;
    list-style: none;
  }

  button {
    position: relative;
    display: grid;
    justify-items: center;
    align-content: start;
    gap: 0.35rem;
    width: 100%;
    height: 100%;
    padding: 0.4rem 0.15rem;
    border: 0;
    border-radius: var(--radius);
    background: none;
    cursor: pointer;
    touch-action: manipulation;
  }

  [aria-pressed='true'] {
    background: color-mix(in srgb, var(--text) 10%, transparent);
  }

  .name {
    color: var(--text-soft);
    font-size: 0.82rem;
    line-height: 1.2;
    text-wrap: balance;
  }

  .has .name {
    color: var(--text);
    font-weight: 600;
  }

  .award {
    transition: transform 160ms cubic-bezier(0.23, 1, 0.32, 1);
  }

  /* Pressed onto the page */
  .fresh .award {
    animation: stick 420ms cubic-bezier(0.23, 1, 0.32, 1) 250ms backwards;
  }

  @keyframes stick {
    from {
      opacity: 0;
      transform: translateY(-0.6rem) rotate(-5deg) scale(1.12);
    }
  }

  .note {
    position: sticky;
    bottom: 0;
    display: grid;
    align-content: start;
    gap: 0.1rem;
    min-height: 5.6rem;
    margin: auto -1.25rem -1.25rem;
    padding: 0.75rem 1.25rem;
    border-top: var(--frame-width) solid var(--outline);
    background: var(--background);
    line-height: 1.35;
  }

  .note strong {
    font: 700 1.1rem/1.3 var(--font-display);
  }

  .quip {
    color: var(--text-soft);
  }

  @media (hover: hover) and (pointer: fine) {
    button:hover .award {
      transform: translateY(-2px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .fresh .award {
      animation: none;
    }

    button:hover .award {
      transform: none;
    }
  }

  @media (min-width: 46rem) {
    ul {
      grid-template-columns: repeat(6, 1fr);
    }
  }

  @media (min-width: 62rem) {
    .sheets {
      grid-template-columns: 1fr 1fr;
    }

    /* Sheets beside each other line up. */
    section:not(.secrets) {
      grid-row: span 3;
      grid-template-rows: subgrid;
    }

    section:not(.secrets) ul {
      grid-template-columns: repeat(3, 1fr);
    }

    .secrets {
      grid-column: 1 / -1;
    }
  }
</style>
