<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import type { SetView } from '../engine/protocol'
  import { outline } from '../games/nonogram/squares'
  import { later } from '../text/later'
  import { arrive } from './motion'

  const words = $derived(later.gallery)
  const id = $props.id()
  const SET = 6
  const gallery = $derived(engine.gallery)
  /** Pictures from earlier can hang before there is a place to paint. */
  const open = $derived(engine.isOpen('nonogram'))

  const about = ({ set, now, next, pictures }: SetView) =>
    words.sets[set].effect(now, pictures.length < SET ? next : now)
</script>

{#if gallery}
  <section
    aria-labelledby={id}
    style:--accent="var(--nonogram-accent)"
    style:--on-accent="var(--nonogram-on-accent)"
  >
    <h3 {id}>{words.heading}</h3>
    {#if open}<p>{words.about}</p>{/if}
    <div class="sets">
      {#each gallery.sets as set (set.set)}
        {const { name, all, pictures } = $derived(words.sets[set.set])}
        {const full = $derived(set.pictures.length === SET)}
        <div class={['set', { full }]} data-set={set.set}>
          <h4>{name}</h4>
          <p>{about(set)}</p>
          <ul>
            {#each { length: SET }, at (at)}
              {const cells = $derived(set.pictures[at])}
              {#if cells}
                {const side = $derived(Math.sqrt(cells.length))}
                <li class="hung" title={pictures[at]} in:arrive>
                  <svg viewBox="0 0 {side} {side}" role="img" aria-label={pictures[at]}>
                    <path d={outline(cells)} />
                  </svg>
                </li>
              {:else}
                {const easel = $derived(set.onEasel && at === set.pictures.length)}
                <li class={{ easel }}>
                  {#if easel}<span>{words.easel}</span>{:else}
                    <span class="visually-hidden">{words.empty}</span>
                  {/if}
                </li>
              {/if}
            {/each}
          </ul>
          <p class={{ rule: true, full }}>{words.all(all)}</p>
          {#if open && set.onOffer && gallery.price !== null}
            <button
              type="button"
              aria-disabled={!gallery.affordable}
              onclick={() => gallery.affordable && engine.act({ frame: set.set })}
            >
              <span>{words.next}<span class="visually-hidden"> {words.of(name)}</span></span>
              <b>{words.price(gallery.price)}</b>
            </button>
          {:else if open && !full && !set.onEasel && gallery.price !== null}
            <small>{words.needs(later.nonogram.sizes[set.size])}</small>
          {/if}
        </div>
      {/each}
    </div>
  </section>
{/if}

<style>
  section {
    display: grid;
    gap: 0.5rem;
    margin-top: 0.75rem;
  }

  h3 {
    font: 700 1.15rem/1.2 var(--font-display);
  }

  p {
    color: var(--text-soft);
    font-size: 0.9rem;
  }

  h4 {
    font: 700 1rem/1.3 var(--font-body);
  }

  .sets {
    display: grid;
    gap: 1.25rem 1.5rem;
    margin-top: 0.4rem;
  }

  .set {
    display: grid;
    align-content: start;
    gap: 0.35rem;
    padding-top: 0.5rem;
    border-top: calc(var(--line-width) * 1.5) solid var(--outline);
  }

  ul {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 0.4rem;
    padding: 0;
    list-style: none;
  }

  li {
    position: relative;
    display: grid;
    place-items: center;
    aspect-ratio: 1;
    border: calc(var(--line-width) * 1.5) dashed var(--line);
    border-radius: var(--radius);
  }

  .hung {
    padding: 10%;
    border: calc(var(--line-width) * 2) solid var(--outline);
    background: var(--surface);
  }

  .easel {
    border: 2px dashed var(--accent);
    color: var(--accent);
    font-size: 0.7rem;
    font-weight: 700;
    line-height: 1;
    text-align: center;
  }

  svg {
    display: block;
    width: 100%;
    fill: var(--text);
    shape-rendering: crispEdges;
  }

  .full svg {
    fill: var(--accent);
  }

  .rule.full {
    color: var(--accent);
    font-weight: 600;
  }

  small {
    color: var(--text-soft);
    font-size: 0.85rem;
  }

  button {
    display: flex;
    justify-content: space-between;
    gap: 0.5rem;
    min-height: 2.6rem;
    align-items: center;
    padding: 0.3rem 0.75rem;
    border: calc(var(--line-width) * 1.5) solid var(--accent);
    border-radius: var(--radius);
    background: var(--accent);
    color: var(--on-accent);
    font-weight: 600;
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    transition: scale 120ms ease-out;
  }

  b {
    white-space: nowrap;
  }

  button[aria-disabled='true'] {
    border-color: var(--line);
    background: none;
    color: var(--text-soft);
    cursor: default;
  }

  @media (prefers-reduced-motion: no-preference) {
    button[aria-disabled='false']:active {
      scale: 0.97;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    button[aria-disabled='false']:hover {
      background: color-mix(in srgb, var(--accent) 88%, var(--text));
    }
  }

  @media (min-width: 48rem) {
    h3,
    h3 + p {
      justify-self: center;
      text-align: center;
    }

    .sets {
      grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
      row-gap: 0.35rem;
    }

    /* Pictures and prices are in line, whatever is written beside them. */
    .set {
      grid-row: span 5;
      grid-template-rows: subgrid;
      margin-bottom: 0.9rem;
    }
  }
</style>
