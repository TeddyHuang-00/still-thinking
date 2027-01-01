<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import type { GameId, Perk, VolumeView } from '../engine/protocol'
  import { text } from '../text'
  import { later } from '../text/later'
  import Button from './Button.svelte'
  import Confirm from './Confirm.svelte'
  import { edge, LAST } from './edge.svelte'
  import Icon from './Icon.svelte'
  import { pageIcons } from './icons'
  import PaneTitle from './PaneTitle.svelte'
  import { SOURCE } from './report'
  import { times } from '../text/format'

  let { volume }: { volume: VolumeView } = $props()

  const words = $derived(later.volume)
  const id = $props.id()
  const left = $derived(volume.choices)
  /** How many cards it takes to show what this generation was born with. */
  const has = $derived(volume.perks.length + volume.twisted.length)
  /** So many cards would push everything else away. */
  const MANY = 4
  const acclaim = $derived(engine.build!.acclaim + engine.build!.pending)

  let perk = $state<Perk>()
  let twist = $state<GameId>()
  const decided = $derived(
    (twist !== undefined || volume.twists.length === 0) &&
      (perk !== undefined || left.length === 0),
  )
  let asking = $state(false)
  const question = $derived(
    [
      [perk && words.perks[perk].name, twist && `${text.games[twist]} (${text.twists[twist].name})`]
        .filter(Boolean)
        .join(' · '),
      words.reset,
      words.stays,
    ]
      .filter(Boolean)
      .join('\n'),
  )

  function turn() {
    asking = false
    edge.reached = volume.number === LAST
    engine.act({ volume: { perk: perk ?? null, twist: twist ?? null } })
    perk = twist = undefined
  }
</script>

{#snippet card(name: string, about: string, icon?: GameId)}
  <span class="name">
    {#if icon}<Icon path={pageIcons[icon]} />{/if}
    {name}
  </span>
  <span class="about">{about}</span>
{/snippet}

<!-- What this generation got from the ones before it. -->
{#snippet birthright()}
  <div class="cards">
    <!-- The latest one first -->
    {#each volume.twisted.toReversed() as game, at (game)}
      <div class="card" data-bug={game} style:--accent="var(--{game}-accent)">
        <small>
          {words.current} ×{times(at === 0 ? volume.twistPay : volume.oldTwistPay)}
        </small>
        {@render card(text.games[game], text.twists[game].about, game)}
      </div>
    {/each}
    {#each volume.perks as perk (perk)}
      <div class="card">
        <small>{words.yours}</small>
        {@render card(words.perks[perk].name, words.perks[perk].about)}
      </div>
    {/each}
  </div>
{/snippet}

<!-- What there is to choose, which can also be looked at before it is time. -->
{#snippet choices()}
  {#if left.length > 0}
    <fieldset>
      <legend>{words.perk}</legend>
      <div class="cards perks">
        {#each left as option (option)}
          <label data-perk={option}>
            <input
              class="visually-hidden"
              type="radio"
              name="{id}-perk"
              value={option}
              disabled={!volume.ready}
              onchange={() => (asking = false)}
              bind:group={perk}
            />
            {@render card(words.perks[option].name, words.perks[option].about)}
          </label>
        {/each}
      </div>
    </fieldset>
  {:else}
    <p>{words.noPerk}</p>
  {/if}
  {#if volume.twists.length > 0}
    <fieldset>
      <legend>{words.twist(volume.twistPay, volume.oldTwistPay)}</legend>
      <div class="cards">
        {#each volume.twists as game (game)}
          <label data-twist={game} style:--accent="var(--{game}-accent)">
            <input
              class="visually-hidden"
              type="radio"
              name="{id}-twist"
              value={game}
              disabled={!volume.ready}
              onchange={() => (asking = false)}
              bind:group={twist}
            />
            {@render card(text.games[game], text.twists[game].about, game)}
          </label>
        {/each}
      </div>
    </fieldset>
  {:else}
    <p>{words.noTwist}</p>
  {/if}
  <p>{words.next(volume.nextPay)}</p>
{/snippet}

<section aria-labelledby={id} class={['pane', { ready: volume.ready }]}>
  <PaneTitle name="handover" />
  <div class="top">
    <h2 {id}>{text.steps.volume(volume.number)}</h2>
    <p class="acclaim">{words.acclaim(acclaim, volume.needs)}</p>
  </div>
  {#if volume.number > 1}<p>{words.pay(volume.pay)}</p>{/if}
  {#if has > MANY}
    <details>
      <summary>{words.born}</summary>
      <div class="preview">{@render birthright()}</div>
    </details>
  {:else if has > 0}
    {@render birthright()}
  {/if}
  {#if volume.ready}
    <p><strong>{words.done}</strong></p>
    {@render choices()}
    <Confirm
      {question}
      confirm={text.steps.newVolume(volume.number + 1)}
      cancel={words.cancel}
      {asking}
      onconfirm={turn}
      oncancel={() => (asking = false)}
    >
      <Button solid disabled={!decided} onclick={() => (asking = true)}>
        {text.steps.newVolume(volume.number + 1)}
      </Button>
    </Confirm>
  {:else}
    <p>{words.about}</p>
    {#if volume.number > LAST}
      <p class="slow">
        {later.edge.slow}
        <a href={SOURCE} target="_blank" rel="noopener">{later.edge.more}</a>
      </p>
    {/if}
    <details>
      <summary>{words.preview}</summary>
      <div class="preview">{@render choices()}</div>
    </details>
  {/if}
</section>

<style>
  section,
  .preview {
    display: grid;
    gap: 0.9rem;
  }

  section {
    margin-top: var(--above, 2rem);
    padding-top: 1.25rem;
    border-top: calc(var(--frame-width) * 2) double var(--outline);
  }

  .ready {
    margin-block: var(--above, 1.25rem) var(--above, 1rem);
    padding: 1.25rem;
    border: var(--frame-width) solid var(--outline);
    border-radius: var(--radius);
  }

  .top {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 0.25rem 1rem;
  }

  h2 {
    font-size: 1.9rem;
  }

  .slow {
    color: var(--text-soft);
  }

  .acclaim {
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  fieldset {
    min-width: 0;
    padding: 0;
    border: 0;
  }

  legend {
    padding: 0 0 0.6rem;
    font: 700 1.15rem/1.2 var(--font-display);
  }

  .cards {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 14.5rem), 1fr));
    gap: 0.6rem;
  }

  /* No card is left over on a line of its own. */
  @media (min-width: 64rem) {
    .cards {
      grid-template-columns: repeat(4, 1fr);
    }

    .perks {
      grid-template-columns: repeat(3, 1fr);
    }
  }

  label,
  .card {
    display: grid;
    align-content: start;
    gap: 0.2rem;
    padding: 0.7rem 0.8rem;
    border: calc(var(--line-width) * 1.5) solid var(--line);
    border-radius: var(--radius);
    line-height: 1.35;
  }

  label {
    background: var(--surface);
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
  }

  .ready label {
    border-color: var(--text);
    cursor: pointer;
  }

  label:has(:checked) {
    background: color-mix(in srgb, var(--accent, var(--text)) 12%, var(--surface));
    box-shadow: inset 0.35rem 0 0 var(--accent, var(--text));
  }

  label:has(:focus-visible) {
    outline: 3px solid var(--text);
    outline-offset: 2px;
  }

  .name {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-weight: 700;
  }

  .name :global(svg) {
    flex: none;
    width: 1.4rem;
    height: 1.4rem;
    color: var(--accent);
  }

  .about,
  small {
    color: var(--text-soft);
    font-size: 0.93rem;
  }

  small {
    font-size: 0.8rem;
    font-weight: 600;
  }

  summary {
    width: fit-content;
    padding-block: 0.5rem;
    font-weight: 600;
    cursor: pointer;
    touch-action: manipulation;
  }

  .preview {
    padding-top: 0.5rem;
  }

  @media (prefers-reduced-motion: no-preference) {
    .ready label:active {
      scale: 0.985;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    .ready label:hover {
      background: color-mix(in srgb, var(--accent, var(--text)) 7%, var(--surface));
    }
  }
</style>
