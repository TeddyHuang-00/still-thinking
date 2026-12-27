<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import { text } from '../text'
  import { later } from '../text/later'
  import { appearance } from '../themes/appearance.svelte'
  import Button from './Button.svelte'
  import Confirm from './Confirm.svelte'
  import Gallery from './Gallery.svelte'
  import Icon from './Icon.svelte'
  import { icons } from './icons'
  import Volume from './Volume.svelte'

  const build = $derived(engine.build!)

  const words = later.progress
  const terms = $derived(appearance.terms)
  const branches = $derived.by(() => {
    const length = build.talents.length / words.branches.length
    return words.branches.map((branch, at) => ({
      ...branch,
      talents: build.talents.slice(at * length, (at + 1) * length),
    }))
  })

  let asking = $state(false)

  function publish() {
    asking = false
    engine.act('publish')
  }
</script>

{#if engine.volume?.ready}<Volume volume={engine.volume} />{/if}

<section aria-labelledby="progress-heading">
  <div class="edition">
    <h2 id="progress-heading">{terms.edition(build.edition)}</h2>
    <p><strong>{words.acclaim(build.acclaim, build.pay)}</strong></p>
    <p class="soft">{words.about}</p>
    <label>
      <span>{words.next}</span>
      <progress value={build.progress}></progress>
    </label>
    {#if engine.view!.opening}
      {const { game, at } = $derived(engine.view!.opening)}
      {const known = $derived((engine.volume?.number ?? 1) > 1)}
      <p class="opening" style:--accent={known ? `var(--${game}-accent)` : undefined}>
        {words.opening(known ? text.games[game] : undefined, at)}
      </p>
    {/if}
    <Confirm
      question={words.question(build.pending)}
      confirm={terms.newEdition}
      cancel={words.cancel}
      {asking}
      onconfirm={publish}
      oncancel={() => (asking = false)}
    >
      <div class="publish">
        <Button solid disabled={build.pending === 0} onclick={() => (asking = true)}>
          {terms.newEdition}
        </Button>
        {#if build.pending > 0}<span>{words.gain(build.pending)}</span>{/if}
      </div>
    </Confirm>
    {#if build.coming.length > 0}
      <h3 class="coming">{words.coming}</h3>
      <ul>
        {#each build.coming as upgrade (upgrade)}
          <li>
            <Icon path={icons[upgrade]} />
            <strong>{text.shop.upgrades[upgrade].name}</strong>
            <span class="soft">{text.shop.upgrades[upgrade].effect(0, 1)}</span>
          </li>
        {/each}
      </ul>
    {/if}
  </div>

  <div class="talents">
    <div class="row">
      <h3>{words.talents}</h3>
      {#if build.talents.every(({ known }) => known)}
        <span>{words.allKnown}</span>
      {:else if build.acclaim > 0}
        <span>{words.unspent(build.unspent)}</span>
      {/if}
      {#if build.canForget && build.talents.some(({ known }) => !known)}
        <Button onclick={() => engine.act('forget')}>{words.forget}</Button>
      {/if}
    </div>
    <div class="tree">
      {#each branches as branch (branch.name)}
        <div class="branch">
          <h4>{branch.name}</h4>
          <p class="soft">{branch.about}</p>
          {#each branch.talents as { talent, price, known, canLearn } (talent)}
            <button
              type="button"
              data-talent={talent}
              aria-disabled={!canLearn}
              class={{ known }}
              onclick={() => canLearn && engine.act({ learn: talent })}
            >
              <span class="name">{words.talent[talent].name}</span>
              <span class="price">{known ? words.known : words.price(price)}</span>
              <span class="about">{words.talent[talent].about}</span>
            </button>
          {/each}
        </div>
      {/each}
    </div>
  </div>
</section>

{#if engine.volume && !engine.volume.ready}<Volume volume={engine.volume} />{/if}
<!-- The pictures outlast the page they are painted on. -->
{#if engine.gallery && !engine.nonogram}<Gallery />{/if}

<style>
  section {
    display: grid;
    gap: 2rem;
    padding-top: 1.25rem;
  }

  .edition,
  .talents {
    display: grid;
    align-content: start;
    gap: 0.9rem;
    min-width: 0;
  }

  h2 {
    font-size: 1.9rem;
  }

  h3 {
    margin-right: auto;
    font: 700 1.35rem/1.2 var(--font-display);
  }

  h4 {
    font: 700 1.1rem/1.2 var(--font-display);
  }

  .coming {
    margin-top: 0.75rem;
    font-size: 1.15rem;
  }

  ul {
    display: grid;
    gap: 0.6rem;
    padding: 0;
    list-style: none;
  }

  li {
    display: grid;
    grid-template-columns: auto 1fr;
    align-items: center;
    column-gap: 0.75rem;
    line-height: 1.3;
  }

  li > :global(svg) {
    grid-row: span 2;
  }

  .soft,
  .about {
    color: var(--text-soft);
  }

  label {
    display: grid;
    gap: 0.35rem;
    color: var(--text-soft);
    font-size: 0.9rem;
  }

  /* The next game to look forward to. */
  .opening {
    padding-left: 0.7rem;
    border-left: 4px solid var(--accent, var(--text));
    font-weight: 600;
  }

  progress {
    width: 100%;
    height: 1rem;
    border: calc(var(--line-width) * 1.5) solid var(--outline);
    border-radius: var(--radius);
    appearance: none;
    background: var(--surface);
    overflow: hidden;
  }

  progress::-webkit-progress-bar {
    background: var(--surface);
  }

  progress::-webkit-progress-value {
    background: var(--text);
  }

  progress::-moz-progress-bar {
    background: var(--text);
  }

  .publish,
  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.75rem;
  }

  .publish span,
  .row span {
    font-weight: 600;
  }

  .tree {
    display: grid;
    gap: 1.5rem;
  }

  .branch {
    display: grid;
    align-content: start;
    gap: 0.6rem;
  }

  .branch button {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 0.2rem 0.75rem;
    padding: 0.7rem 0.8rem;
    border: calc(var(--line-width) * 1.5) solid var(--outline);
    border-radius: var(--radius);
    background: var(--surface);
    line-height: 1.35;
    text-align: start;
    cursor: pointer;
    touch-action: manipulation;
  }

  .branch .name {
    font-weight: 700;
  }

  .branch .price {
    font-weight: 600;
  }

  .branch .about {
    grid-column: 1 / -1;
    font-size: 0.93rem;
  }

  .branch [aria-disabled='true'] {
    border-color: var(--line);
    background: none;
    cursor: default;
  }

  .branch [aria-disabled='true']:not(.known) .name,
  .branch [aria-disabled='true']:not(.known) .price {
    color: var(--text-soft);
  }

  .branch .known {
    border-color: var(--text);
    box-shadow: inset 0.35rem 0 0 var(--text);
  }

  @media (prefers-reduced-motion: no-preference) {
    .branch [aria-disabled='false']:active {
      scale: 0.985;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    .branch [aria-disabled='false']:hover {
      background: color-mix(in srgb, var(--text) 7%, var(--surface));
    }
  }

  @media (min-width: 48rem) {
    .tree {
      grid-template-columns: repeat(3, 1fr);
    }
  }

  @media (min-width: 72rem) {
    section {
      grid-template-columns: 20rem 1fr;
      gap: 3rem;
    }
  }
</style>
