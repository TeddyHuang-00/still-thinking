<script lang="ts">
  import { untrack } from 'svelte'
  import { engine } from '../engine/client.svelte'
  import { games } from '../engine/games'
  import type { GameId, Hook, HookEffect, HookEvent } from '../engine/protocol'
  import { text } from '../text'
  import { later } from '../text/later'
  import Icon from './Icon.svelte'
  import { arrive } from './motion'
  import Switch from './Switch.svelte'
  import { fits, freeHook, happensIn, isFor } from './hooks'

  const words = $derived(later.hooks)
  const id = $props.id()
  const view = $derived(engine.hooks)
  const open = $derived(games.filter((game) => engine.isOpen(game)))
  /** Places without a hook. */
  const free = $derived((view?.hooks ?? []).flatMap(({ hook }, at) => (hook ? [] : [at])))
  let list = $state<HTMLElement>()

  const set = (at: number, hook: Hook | null) => engine.act({ hook: { at, hook } })

  function change(at: number, hook: Hook, part: Partial<Hook>) {
    const next = { ...hook, ...part }
    // Some games never end, so nothing can solve them.
    if (!fits(next.effect, next.to)) next.to = open.find((game) => fits(next.effect, game))!
    set(at, next)
  }

  /** Lights up the way of the last signal, one hook after the other. */
  let last = untrack(() => view?.number)
  $effect(() => {
    const { number, path } = view ?? { path: [] }
    if (number === last) return
    last = number
    path.forEach((at, order) =>
      list
        ?.querySelector(`[data-hook="${at + 1}"]`)
        ?.animate(
          [{ backgroundColor: 'color-mix(in srgb, var(--accent) 35%, var(--surface))' }, {}],
          { duration: 700, delay: order * 160, easing: 'ease-out' },
        ),
    )
  })
</script>

{#snippet pick<Value extends string>(
  label: string,
  value: Value,
  options: [Value, string][],
  onpick: (value: Value) => void,
)}
  <select
    aria-label={label}
    {value}
    onchange={(event) => onpick(event.currentTarget.value as Value)}
  >
    {#each options as [option, name] (option)}
      <option value={option}>{name}</option>
    {/each}
  </select>
{/snippet}

{#if view}
  <section aria-labelledby={id} in:arrive={{ from: 1 }}>
    <h3 {id}>{words.heading}</h3>
    {#if view.hooks.length > 1}<p>{words.about}</p>{/if}
    <ol bind:this={list}>
      {#each view.hooks as { hook, known, rest, amount, next }, at (at)}
        {#if hook}
          <li class={{ off: !hook.on }} data-hook={at + 1}>
            <div class="line">
              <span>{words.when}</span>
              {@render pick(
                words.event,
                hook.event,
                (view.events.includes(hook.event) ? view.events : [...view.events, hook.event]).map(
                  (event): [HookEvent, string] => [event, words.events[event]],
                ),
                (event) => change(at, hook, { event }),
              )}
              {#if happensIn(hook.event)}
                {@render pick(
                  words.game,
                  hook.from,
                  open.map((game): [GameId, string] => [game, text.games[game]]),
                  (from) => change(at, hook, { from }),
                )}
              {/if}
            </div>
            <div class="line">
              <span>{words.then}</span>
              {@render pick(
                words.effect,
                hook.effect,
                (view.effects.includes(hook.effect)
                  ? view.effects
                  : [...view.effects, hook.effect]
                ).map((effect): [HookEffect, string] => [effect, words.effects[effect]]),
                (effect) => change(at, hook, { effect }),
              )}
              {#if isFor(hook.effect)}
                {@render pick(
                  words.game,
                  hook.to,
                  open
                    .filter((game) => fits(hook.effect, game))
                    .map((game): [GameId, string] => [game, text.games[game]]),
                  (to) => change(at, hook, { to }),
                )}
              {/if}
            </div>
            <div class="foot">
              <Switch
                label={words.title(at + 1)}
                note={known
                  ? [words.brings[hook.effect](amount), hook.event === 'back' && words.hourly]
                      .filter(Boolean)
                      .join(' ')
                  : words.unknown}
                on={hook.on}
                onchange={(on) => change(at, hook, { on })}
              />
              <button type="button" aria-label={words.remove(at + 1)} onclick={() => set(at, null)}>
                <Icon path="M6 6l12 12M18 6L6 18" />
              </button>
            </div>
            <small>
              {#if known && hook.on}
                {#if rest > 0}
                  {words.rest(rest)}
                {:else if next !== null && next !== at}
                  {words.next(next + 1, view.relay)}
                {/if}
              {/if}
            </small>
          </li>
        {/if}
      {/each}
    </ol>
    {#if free.length > 0}
      {const fresh = $derived(freeHook(view, open))}
      {#if fresh}
        <button type="button" class="write" onclick={() => set(free[0]!, fresh)}>
          <Icon path="M12 5v14M5 12h14" />
          {words.write}
          {#if free.length > 1}<small>{words.free(free.length)}</small>{/if}
        </button>
      {:else}
        <p>{words.full}</p>
      {/if}
    {/if}
  </section>
{/if}

<style>
  section {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.6rem;
    margin-top: 0.75rem;
  }

  h3 {
    font: 700 1.15rem/1.2 var(--font-display);
  }

  p,
  small {
    color: var(--text-soft);
    font-size: 0.9rem;
  }

  ol {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.6rem;
    padding: 0;
    list-style: none;
  }

  li {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.5rem;
    padding: 0.7rem 0.8rem 0.5rem;
    border: calc(var(--line-width) * 1.5) solid var(--outline);
    border-radius: var(--radius);
    background: var(--surface);
  }

  ol:not(:has(li)) {
    display: none;
  }

  .line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem;
  }

  .line span {
    min-width: 2.9rem;
    font-weight: 600;
  }

  select {
    flex: 1 1 auto;
    min-width: 0;
    min-height: 2.5rem;
    padding: 0.2rem 0.4rem;
    border: calc(var(--line-width) * 1.5) solid var(--outline);
    border-radius: var(--radius);
    background: var(--background);
    color: var(--text);
    /* Smaller letters would make a phone zoom in. */
    font: 600 max(1rem, 16px) / 1.2 var(--font-body);
    cursor: pointer;
  }

  .off select {
    color: var(--text-soft);
  }

  .foot {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 0.6rem;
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

  .write {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    min-height: 3.25rem;
    border-style: dashed;
    border-color: var(--text-soft);
    background: none;
    font-weight: 600;
  }

  /* Always there, so that nothing moves when a hook has worked. */
  li small {
    min-height: 1.4em;
    line-height: 1.4;
    font-variant-numeric: tabular-nums;
  }

  @media (prefers-reduced-motion: no-preference) {
    button:active {
      scale: 0.96;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    button:hover,
    select:hover {
      background: color-mix(in srgb, var(--text) 9%, var(--background));
    }
  }

  @media (min-width: 48rem) {
    h3,
    p {
      justify-self: center;
      text-align: center;
    }
  }
</style>
