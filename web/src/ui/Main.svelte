<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import { games } from '../engine/games'
  import type { GameId } from '../engine/protocol'
  import { text } from '../text'
  import { later } from '../text/later'
  import Icon from './Icon.svelte'
  import { pageIcons } from './icons'
  import { arrive, closeUp } from './motion'

  const words = $derived(later.main)
  const id = $props.id()
  const main = $derived(engine.view!.main)
  const stops = $derived(main?.stops ?? [])
  const free = $derived((main?.length ?? 0) - stops.length)
  const dry = $derived(
    games.filter((game) => engine.isOpen(game) && !stops.some((stop) => stop.game === game)),
  )
  let list = $state<HTMLElement>()

  /** Moves a stop, or takes it off if there is no place to go to. */
  function lay(game: GameId, at: number | null, press?: string) {
    engine.act({ lay: { game, at } })
    // The button that was pressed may be at the end of its way now.
    if (press) {
      requestAnimationFrame(() => {
        const row = list?.querySelector(`[data-stop="${game}"]`)
        const same = row?.querySelector<HTMLElement>(`[data-press="${press}"]:enabled`)
        const target = same ?? row?.querySelector<HTMLElement>('button:enabled')
        target?.focus({ preventScroll: true })
      })
    }
  }
</script>

{#if main}
  <section aria-labelledby={id} in:arrive={{ from: 1 }}>
    <h3 {id}>{words.heading}</h3>
    <p>{words.about(main.strength)}</p>
    <ol bind:this={list} style:--accent="var(--pipes-accent)">
      {#each stops as { game, upstream, pay }, at (game)}
        <li
          data-stop={game}
          animate:closeUp
          in:arrive
          style:--colour="var(--{game}-accent)"
          style:--on-colour="var(--{game}-on-accent)"
        >
          <span class="icon"><Icon path={pageIcons[game]} /></span>
          <strong>{text.games[game]}</strong>
          <span class="pay">
            <b>{words.pay(pay)}</b>
            <small>{words.upstream(upstream)}</small>
          </span>
          <span class="moves">
            <button
              type="button"
              data-press="up"
              disabled={at === 0}
              aria-label={words.up(text.games[game])}
              onclick={() => lay(game, at - 1, 'up')}
            >
              <Icon path="M12 19V6M6 11l6-6 6 6" />
            </button>
            <button
              type="button"
              data-press="down"
              disabled={at === stops.length - 1}
              aria-label={words.down(text.games[game])}
              onclick={() => lay(game, at + 1, 'down')}
            >
              <Icon path="M12 5v13M6 13l6 6 6-6" />
            </button>
            <button
              type="button"
              aria-label={words.off(text.games[game])}
              onclick={() => lay(game, null)}
            >
              <Icon path="M6 6l12 12M18 6L6 18" />
            </button>
          </span>
        </li>
      {/each}
    </ol>
    {#if free > 0 && dry.length > 0}
      <div class="free" role="group" aria-label={words.connect}>
        <span>{words.connect}</span>
        {#each dry as game (game)}
          <button type="button" onclick={() => lay(game, stops.length)}>
            <Icon path={pageIcons[game]} />
            {text.games[game]}
          </button>
        {/each}
      </div>
    {/if}
  </section>
{/if}

<style>
  section {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    container-type: inline-size;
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

  ol {
    padding: 0;
    list-style: none;
  }

  li {
    position: relative;
    display: grid;
    grid-template-columns: 2.6rem minmax(0, 1fr) minmax(0, auto) auto;
    align-items: center;
    gap: 0.6rem;
    min-height: 3.6rem;
  }

  /* The pipe between one stop and the next, with water on its way. */
  li:not(:last-child)::after {
    position: absolute;
    top: calc(50% + 1.2rem);
    left: 0.85rem;
    width: 0.9rem;
    height: calc(100% - 2.4rem);
    border-inline: calc(var(--line-width) * 2) solid var(--outline);
    background: repeating-linear-gradient(
      in srgb,
      var(--accent) 0 0.35rem,
      color-mix(in srgb, var(--accent) 45%, var(--surface)) 0.35rem 0.7rem
    );
    content: '';
  }

  .icon {
    display: grid;
    place-items: center;
    width: 2.6rem;
    height: 2.5rem;
    border-radius: var(--radius);
    background: var(--colour);
    color: var(--on-colour);
  }

  .pay {
    display: grid;
    justify-items: end;
    text-align: end;
    font-variant-numeric: tabular-nums;
    line-height: 1.25;
  }

  small {
    color: var(--text-soft);
    font-size: 0.8rem;
  }

  .moves {
    display: flex;
    gap: 0.25rem;
  }

  button {
    display: grid;
    place-items: center;
    min-width: 2.4rem;
    min-height: 2.4rem;
    padding: 0.2rem;
    border: calc(var(--line-width) * 1.5) solid var(--outline);
    border-radius: var(--radius);
    background: var(--background);
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    transition: scale 120ms ease-out;
  }

  button:disabled {
    border-color: var(--line);
    color: var(--line);
    cursor: default;
  }

  .free {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    padding: 0.6rem 0.75rem;
    border: calc(var(--line-width) * 1.5) dashed var(--text-soft);
    border-radius: var(--radius);
  }

  .free button {
    display: flex;
    gap: 0.4rem;
    padding-inline: 0.6rem;
    font-weight: 600;
  }

  @media (prefers-reduced-motion: no-preference) {
    button:enabled:active {
      scale: 0.95;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    button:enabled:hover {
      background: color-mix(in srgb, var(--text) 9%, var(--background));
    }
  }

  /* The pay goes below the name. */
  @container (max-width: 24rem) {
    li {
      grid-template-columns: 2.6rem minmax(0, 1fr) auto;
      gap: 0 0.5rem;
    }

    .icon,
    .moves {
      grid-row: 1 / 3;
    }

    .moves {
      grid-column: 3;
    }

    strong {
      align-self: end;
      line-height: 1.25;
    }

    .pay {
      grid-column: 2;
      align-self: start;
      justify-items: start;
    }

    .pay b {
      font-weight: 400;
      font-size: 0.9rem;
    }

    .pay small {
      display: none;
    }
  }

  @media (min-width: 48rem) {
    h3,
    h3 + p {
      text-align: center;
    }
  }
</style>
