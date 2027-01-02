<script lang="ts">
  import { onDestroy, untrack } from 'svelte'
  import { engine } from '../../engine/client.svelte'
  import type { GameId, PasswordMove, PasswordView } from '../../engine/protocol'
  import { text } from '../../text'
  import { later } from '../../text/later'
  import { appearance } from '../../themes/appearance.svelte'
  import Amounts from '../../ui/Amounts.svelte'
  import { Artist } from '../../ui/artist.svelte'
  import Icon from '../../ui/Icon.svelte'
  import { icons, pageIcons } from '../../ui/icons'
  import { shortcut } from '../../ui/keys'
  import { shrinkNames } from '../../ui/shrink'
  import { visit } from '../../ui/turn'
  import { pictures } from '../pictures'

  interface Props {
    view: PasswordView
    onplay: (move: PasswordMove) => void
  }

  let { view, onplay }: Props = $props()

  /** Rows for earlier guesses that are always there. */
  const ROWS = 5
  /** How far the pointer moves before it carries a game along, in pixels. */
  const FAR = 6

  const words = $derived(later.password)
  const Stamp = $derived(appearance.theme!.skins.stamp)
  const artist = new Artist()

  const size = $derived(view.slots.length)
  const trying = $derived(view.won !== null)
  const settled = $derived(trying || view.prize !== null)
  const blank = $derived(Math.max(0, ROWS - view.guesses.length))

  /** How the slots will be once the engine has answered, which fast fingers don't wait for. */
  let ahead = $state<(GameId | null)[]>()
  let patience: ReturnType<typeof setTimeout>
  const slots = $derived(ahead && !settled ? ahead : view.slots)
  $effect(() => {
    if (ahead?.join() === view.slots.join()) ahead = undefined
  })

  /** The slot that the next game goes into, unless the player has picked one. */
  let picked = $state<number>()
  const next = $derived(slots.includes(null) ? slots.indexOf(null) : view.sticky === 0 ? 1 : 0)
  const chosen = $derived(
    picked !== undefined && picked < size && picked !== view.sticky ? picked : next,
  )
  /** The game on the note, which stays in its slot. */
  const noted = $derived(view.sticky === null ? null : slots[view.sticky]!)
  /** Whether the notes rule out this game for the chosen slot. */
  const isOut = (game: GameId) => view.possible?.[chosen]?.includes(game) === false

  function put(at: number, game: GameId | null) {
    if (at === view.sticky || (game && game === noted)) return
    onplay({ put: { at, game } })
    const before = slots.indexOf(game)
    ahead = slots.map((there, slot) => {
      if (slot === at) return game
      return game && slot === before ? slots[at]! : there
    })
    clearTimeout(patience)
    patience = setTimeout(() => (ahead = undefined), 500)
    picked = undefined
  }

  /** The player's own board, which is the one that a slot leads to. */
  const boardOf = (game: GameId) => engine.view && pictures[game].own(engine.view)

  // A game is carried with a mouse or a pen. With a finger, that would scroll the page.

  let carried = $state<{ game: GameId; from?: number; x: number; y: number }>()
  /** The slot below it. */
  let below = $state<number>()
  let dropped = false
  let drag: AbortController | undefined

  function cancelDrag() {
    drag?.abort()
    drag = carried = below = undefined
  }

  onDestroy(() => {
    cancelDrag()
    clearTimeout(patience)
  })

  const slotAt = ({ clientX, clientY }: PointerEvent) => {
    const slot = document.elementFromPoint(clientX, clientY)?.closest('[data-at]')
    return slot ? Number(slot.getAttribute('data-at')) : undefined
  }

  const carry = (game: GameId | null, from?: number) => (start: PointerEvent) => {
    if (!start.isPrimary) return
    cancelDrag()
    dropped = false
    if (!game || game === noted || settled || start.pointerType === 'touch' || start.button !== 0)
      return
    drag = new AbortController()
    const { signal } = drag
    const move = (event: PointerEvent) => {
      if (event.pointerId !== start.pointerId) return
      const { clientX: x, clientY: y } = event
      if (!carried && Math.hypot(x - start.clientX, y - start.clientY) < FAR) return
      carried = { game, from, x, y }
      below = slotAt(event)
    }
    const end = (event: PointerEvent) => {
      if (event.pointerId !== start.pointerId) return
      if (carried && event.type === 'pointerup' && !settled) {
        dropped = true
        const at = slotAt(event)
        if (at !== undefined) put(at, game)
        else if (from !== undefined) put(from, null)
      }
      cancelDrag()
    }
    window.addEventListener('pointermove', move, { signal })
    window.addEventListener('pointerup', end, { signal })
    window.addEventListener('pointercancel', end, { signal })
    window.addEventListener('blur', cancelDrag, { signal })
  }

  /** Presses a button, unless that click only ends a drag. */
  const on =
    (act: (button: HTMLElement) => void) =>
    ({ currentTarget, detail }: MouseEvent & { currentTarget: HTMLElement }) => {
      if (!dropped || detail === 0) act(currentTarget)
      dropped = false
      // After the mouse, Enter is for the lock and not for the button that was clicked.
      if (detail > 0) currentTarget.blur()
    }

  function press(at: number, slot: HTMLElement) {
    const game = slots[at]
    if (trying && game) {
      if (!view.won![at]) visit(game, slot.querySelector<HTMLElement>('.window')!)
    } else if (!settled && at !== view.sticky) picked = at
  }

  /** Whether Enter presses something else, which the tab of this page isn't. */
  const isBusy = ({ target }: KeyboardEvent) =>
    (target as Element).closest('button:not([aria-current])') !== null

  function onkeydown(event: KeyboardEvent) {
    const key = shortcut(event, 'password')
    if (!key) return
    if (key === 'new' && view.prize) onplay('next')
    if (settled) return
    const step = { left: -1, right: 1 }[key]
    const game = view.choices[Number(key) - 1]
    if (step) {
      const to = (chosen + step + size) % size
      picked = to === view.sticky ? (to + step + size) % size : to
    } else if (game) put(chosen, game)
    else if (key === 'remove') {
      const before = chosen - 1 === view.sticky ? chosen - 2 : chosen - 1
      const at = slots[chosen] || before < 0 ? chosen : before
      put(at, null)
      picked = at
    } else if (
      key === 'play' &&
      slots.every(Boolean) &&
      (event.key !== 'Enter' || !isBusy(event))
    ) {
      onplay('try')
    } else return
    event.preventDefault()
  }

  /** The last guess is the one that counts. */
  let past = $state<HTMLElement>()
  $effect(() => {
    void view.guesses.length
    untrack(() => past)?.scrollTo({ top: 1e6 })
  })
</script>

<svelte:window {onkeydown} />

<div
  class={['lock', { trying, open: view.prize, carrying: carried }]}
  style:--slots={size}
  style:--across={size === 4 ? 2 : 3}
  {@attach trying ? artist.follow : undefined}
>
  <ol class="past" aria-label={words.past} bind:this={past}>
    {#each { length: blank }, at (at)}
      <li class="blank" aria-hidden="true">
        {#each { length: size }, at (at)}<span class="game"></span>{/each}
        <span></span>
      </li>
    {/each}
    {#each view.guesses as { games, right, near }, at (at)}
      <li
        aria-label={words.guess(
          games.map((game) => text.games[game]),
          right,
          near,
        )}
      >
        {#each games as game (game)}
          <span
            class="game"
            style:--colour="var(--{game}-accent)"
            style:--on-colour="var(--{game}-on-accent)"
          >
            <Icon path={pageIcons[game]} />
          </span>
        {/each}
        <span class="answer">
          {#each games, at (at)}
            <i class={{ right: at < right, near: at >= right && at < right + near }} style:--at={at}
            ></i>
          {/each}
        </span>
      </li>
    {/each}
  </ol>
  <p class="legend">
    <span><i class="right"></i>{words.legend.right}</span>
    <span><i class="near"></i>{words.legend.near}</span>
  </p>

  <div
    class="slots"
    role="group"
    aria-label={words.slots}
    {@attach shrinkNames(
      slots.map((game) => (game ? text.games[game] : '')),
      '.name',
      '.sign',
    )}
  >
    {#each slots as game, at (at)}
      {const won = $derived(view.won?.[at] ?? false)}
      {const playing = $derived(trying && !won)}
      <button
        type="button"
        class={[
          'slot',
          { won, playing, empty: !game, chosen: !settled && at === chosen, below: at === below },
          { noted: at === view.sticky },
        ]}
        style:--colour={game ? `var(--${game}-accent)` : undefined}
        style:--on-colour={game ? `var(--${game}-on-accent)` : undefined}
        data-at={at}
        aria-label={trying && game
          ? won
            ? words.won(text.games[game])
            : words.help(text.games[game])
          : at === view.sticky
            ? words.sticky(at + 1, text.games[game!])
            : words.slot(at + 1, game ? text.games[game] : words.empty)}
        aria-pressed={settled ? undefined : at === chosen}
        aria-disabled={won || undefined}
        onpointerdown={carry(game, at)}
        onclick={on((slot) => press(at, slot))}
      >
        <span class="window">
          {#if game}
            {#key game}
              {#if playing && artist.ready && boardOf(game)}
                <canvas {@attach artist.draws(game, 0, () => boardOf(game))}></canvas>
              {:else}
                <Icon path={pageIcons[game]} />
              {/if}
            {/key}
          {:else}
            <b>{at + 1}</b>
          {/if}
        </span>
        {#if at === view.sticky}<span class="note"><Icon path={icons.passwordSticky} /></span>{/if}
        <span class="sign">
          {#if won}
            <Icon path="M5 12.5l5 5L19.5 7" />
          {:else if playing}
            <Icon path="M14 4h6v6M20 4l-6.5 6.5M10 20H4v-6M4 20l6.5-6.5" />
          {:else if game}
            <span class="kind"><Icon path={pageIcons[game]} /></span>
            <b class="place">{at + 1}</b>
          {/if}
          <span class="name">{game ? text.games[game] : ''}</span>
        </span>
      </button>
    {/each}
    <svg class="shackle" viewBox="0 0 24 24" aria-hidden="true">
      {#key view.guesses.length}
        <g class={{ refuses: view.guesses.length > 0 && !view.prize }}>
          <path class="bow" d="M7.5 11V7.5a4.5 4.5 0 0 1 9 0V11" />
          <path class="body" d="M4.5 11h15v9.5h-15z" />
          <path class="hole" d="M12 14.5v2.5" />
        </g>
      {/key}
    </svg>
  </div>

  <div class="picks">
    <div
      class="games"
      role="group"
      aria-label={words.shelf}
      style:--columns={view.choices.length > 4 ? Math.ceil(view.choices.length / 2) : 4}
      inert={view.prize !== null}
      {@attach shrinkNames(
        view.choices.map((game) => text.games[game]),
        'span',
      )}
    >
      {#each view.choices as game (game)}
        <button
          type="button"
          class={{ used: slots.includes(game), out: !settled && isOut(game) }}
          style:--colour="var(--{game}-accent)"
          style:--on-colour="var(--{game}-on-accent)"
          aria-disabled={settled || game === noted}
          aria-label={isOut(game) ? words.out(text.games[game], chosen + 1) : undefined}
          onpointerdown={carry(game)}
          onclick={on(() => !settled && put(chosen, game))}
        >
          <Icon path={pageIcons[game]} />
          <span>{text.games[game]}</span>
        </button>
      {/each}
    </div>
    {#if view.prize}
      <div class="prize">
        <h3>{words.behind}</h3>
        <Amounts of={view.prize} />
      </div>
    {/if}
  </div>

  {#if view.prize}
    <div class="stamp"><Stamp text={words.stamp} /></div>
  {/if}
</div>

{#if carried}
  <span
    class="carried"
    aria-hidden="true"
    style:--colour="var(--{carried.game}-accent)"
    style:translate="{carried.x}px {carried.y}px"
  >
    <Icon path={pageIcons[carried.game]} />
  </span>
{/if}

<style>
  .lock {
    --gap: 0.5rem;
    --row: 2.1rem;
    /* How large the marks of an answer are, how far apart, and the room they all need. */
    --pip: 0.6rem;
    --apart: 0.25rem;
    --pips: max(2.6rem, calc(var(--across) * (var(--pip) + var(--apart)) + 0.4rem));
    /* Whole pixels, or else circles aren't round. */
    --whole: round(var(--pip), 1px);

    position: relative;
    display: grid;
    gap: 0.75rem;
    width: 100%;
    max-width: 32rem;
    margin-inline: auto;
    container-type: inline-size;
  }

  .past {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    height: calc(5 * var(--row) + 4 * 0.25rem);
    margin: 0;
    padding: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    scrollbar-width: none;
    list-style: none;
  }

  .past li,
  .slots {
    display: grid;
    grid-template-columns: repeat(var(--slots), minmax(0, 1fr)) minmax(var(--pips), 0.6fr);
    gap: var(--gap);
    align-items: center;
    /* Where a theme may number the rows. */
    padding-left: var(--margin, 0);
  }

  .past li {
    flex: none;
    height: var(--row);
  }

  .game {
    display: grid;
    place-items: center;
    height: 100%;
    border: var(--line-width) solid var(--line);
    border-radius: var(--radius);
    background: color-mix(in srgb, var(--colour, transparent) 14%, var(--surface));
    color: var(--colour);
  }

  .blank .game {
    border-style: dashed;
    background: none;
    opacity: 0.7;
  }

  /* Themes put pictures on round plates, which must not cut their corners off. */
  .game :global(svg) {
    width: 1.25rem;
    height: 1.25rem;
    overflow: visible;
  }

  .legend {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.1rem 1rem;
    color: var(--text-soft);
    font-size: 0.85rem;
    line-height: 1.3;
  }

  .legend span {
    display: flex;
    align-items: center;
    gap: 0.35rem;
  }

  .legend i,
  .answer i {
    display: block;
    flex: none;
    width: var(--whole);
    height: var(--whole);
    border-radius: 50%;
  }

  .legend .right,
  .answer .right {
    background: var(--text);
  }

  .legend .near,
  .answer .near {
    border: 0.14rem solid var(--text);
    background: none;
  }

  .answer {
    display: grid;
    grid-template-columns: repeat(var(--across), var(--whole));
    place-content: center;
    gap: var(--apart);
  }

  .answer i:not(.right, .near) {
    background: radial-gradient(
      circle,
      color-mix(in srgb, var(--text) 32%, transparent) 28%,
      transparent 34%
    );
  }

  .answer i {
    transition:
      scale 200ms cubic-bezier(0.23, 1, 0.32, 1) calc(var(--at) * 70ms),
      opacity 120ms ease-out calc(var(--at) * 70ms);

    @starting-style {
      opacity: 0;
      scale: 0.5;
    }
  }

  button {
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
  }

  .slot {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    border: calc(var(--line-width) * 1.5) solid var(--colour, var(--line));
    border-radius: var(--radius);
    background: var(--surface);
    overflow: hidden;
    transition:
      scale 120ms ease-out,
      box-shadow 150ms ease;
  }

  .slot.empty {
    border-style: dashed;
    border-color: var(--text-soft);
  }

  .slot.chosen,
  .slot.below {
    box-shadow: 0 0 0 0.2rem color-mix(in srgb, var(--text) 40%, transparent);
  }

  .window {
    display: grid;
    place-items: center;
    aspect-ratio: 1;
    /* Large numbers don't make it taller. */
    min-height: 0;
    color: var(--colour, var(--text-soft));
  }

  .window :global(svg) {
    width: 45%;
    height: 45%;
  }

  .window b {
    font: 700 min(var(--number, 1.4rem), 38cqi / var(--slots)) / 1 var(--font-display);
    opacity: 0.6;
  }

  canvas {
    display: block;
    width: 100%;
    aspect-ratio: 1;
  }

  .note {
    position: absolute;
    inset: 0.3rem 0.3rem auto auto;
    display: grid;
    padding: 0.2rem;
    border-radius: var(--radius);
    background: var(--surface);
    color: var(--text);
  }

  .note :global(svg) {
    width: 1.1rem;
    height: 1.1rem;
  }

  /* Where slots are small, the note and the game make room for each other. */
  @container (max-width: 24rem) {
    .note :global(svg) {
      width: 0.8rem;
      height: 0.8rem;
    }

    .noted .window :global(svg) {
      translate: -16% var(--dodge, 14%);
    }
  }

  .sign {
    display: grid;
    place-items: center;
    height: 1.6rem;
    border-top: var(--line-width) solid var(--line);
    color: var(--colour);
    transition: background-color 200ms ease;
  }

  .sign :global(svg) {
    flex: none;
    width: 1.1rem;
    height: 1.1rem;
  }

  .place {
    font: 700 1rem/1 var(--font-display);
  }

  .kind {
    display: none;
  }

  /* The same picture is in the window, only larger. */
  :global([data-crowded]) .kind :global(svg) {
    display: none;
  }

  /* For themes in which a slot is a window with a title */
  .name {
    display: none;
    min-width: 0;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .won .sign {
    background: var(--colour);
    color: var(--on-colour);
  }

  .shackle {
    justify-self: center;
    width: 2.6rem;
    height: 2.6rem;
    fill: none;
    stroke: currentcolor;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-width: 2;
  }

  .body {
    fill: var(--surface);
  }

  .bow {
    transform-origin: 16.5px 11px;
    transition: transform 260ms cubic-bezier(0.23, 1, 0.32, 1);
  }

  .open .bow {
    transform: rotate(24deg);
  }

  .picks {
    display: grid;
  }

  .picks > * {
    grid-area: 1 / 1;
  }

  .games {
    display: grid;
    grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
    align-content: start;
    gap: var(--gap);
    transition: opacity 150ms ease;
  }

  .games button {
    display: grid;
    justify-items: center;
    gap: 0.15rem;
    min-width: 0;
    padding: 0.4rem 0.1rem;
    border: var(--line-width) solid var(--line);
    border-radius: var(--radius);
    background: var(--surface);
    font-size: clamp(0.62rem, 3.2cqi, 0.85rem);
    font-weight: 600;
    line-height: 1.15;
    transition:
      scale 120ms ease-out,
      opacity 150ms ease;
  }

  .games button:lang(ja) {
    font-size: clamp(0.6rem, 2.9cqi, 0.85rem);
  }

  .games :global(svg) {
    width: 1.4rem;
    height: 1.4rem;
    color: var(--colour);
  }

  .games span {
    max-width: 100%;
    /* Room for letters that hang below the line */
    margin-block: -0.15em;
    padding-block: 0.15em;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* It is up there already, and may still come back. */
  .games .used {
    border-color: transparent;
    background: none;
    box-shadow: none;
    color: var(--text-soft);
  }

  .games .used :global(svg) {
    opacity: 0.4;
  }

  /* The notes say that it can't be there. */
  .games .out span {
    color: var(--text-soft);
    text-decoration: line-through;
    text-decoration-thickness: 0.12em;
  }

  .games .out :global(svg) {
    opacity: 0.35;
  }

  .trying .games button {
    opacity: 0.45;
  }

  .trying .games button {
    cursor: default;
  }

  .open .games {
    opacity: 0;
  }

  .prize {
    display: grid;
    align-content: center;
    gap: 0.4rem;
    text-align: center;
    animation: appear 250ms ease-out both;
  }

  h3 {
    font: 700 1.05rem/1.2 var(--font-display);
  }

  .stamp {
    position: absolute;
    inset: 0 0 auto;
    display: grid;
    place-items: center;
    height: calc(5 * var(--row) + 4 * 0.25rem);
    pointer-events: none;
  }

  .carrying,
  .carrying button {
    cursor: grabbing;
  }

  .carried {
    position: fixed;
    z-index: 5;
    inset: -1.4rem auto auto -1.4rem;
    display: grid;
    place-items: center;
    width: 2.8rem;
    height: 2.8rem;
    border: calc(var(--line-width) * 1.5) solid var(--colour);
    border-radius: var(--radius);
    background: var(--surface);
    color: var(--colour);
    pointer-events: none;
  }

  .carried :global(svg) {
    width: 1.6rem;
    height: 1.6rem;
  }

  @keyframes appear {
    from {
      opacity: 0;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    .games button:not([aria-disabled='true']):hover {
      background: color-mix(in srgb, var(--colour) 12%, var(--surface));
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    .slot:active,
    .games button:not([aria-disabled='true']):active {
      scale: 0.96;
    }

    .refuses {
      animation: refuse 320ms ease-out;
    }
  }

  @keyframes refuse {
    25% {
      transform: translateX(-1.6px);
    }

    50% {
      transform: translateX(1.2px);
    }

    75% {
      transform: translateX(-0.6px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .answer i {
      transition-property: opacity;
    }
  }
</style>
