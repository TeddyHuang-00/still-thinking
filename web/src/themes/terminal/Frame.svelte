<script lang="ts">
  import { accentOf, isGame } from '../../engine/games'
  import { untrack } from 'svelte'
  import { prefersReducedMotion } from 'svelte/motion'
  import { MediaQuery } from 'svelte/reactivity'
  import { engine } from '../../engine/client.svelte'
  import Console from '../../shell/Console.svelte'
  import Palette from '../../shell/Palette.svelte'
  import Stock from '../../shell/Stock.svelte'
  import { stage } from '../../shell/tricks.svelte'
  import { text } from '../../text'
  import { shellWords as say } from '../../text/shell'
  import Drain from '../../ui/Drain.svelte'
  import Icon from '../../ui/Icon.svelte'
  import { pageIcons } from '../../ui/icons'
  import { keyName } from '../../ui/keys'
  import { mindNames } from '../../ui/tight'
  import Title from '../../ui/Title.svelte'
  import type { FrameProps } from '../types'
  import Wallpaper from './Wallpaper.svelte'

  let { pages, page, onturn, tools, known, playing, children }: FrameProps = $props()
  let commandHeight = $state(0)

  const SEARCH = 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5L21 21'
  const LOG = 'M5 4h14v16H5zM8.5 8.5h7M8.5 12h7M8.5 15.5h4'
  const MENU = 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5'
  /** Where the amounts are at the bottom, like all there is to know about a window. */
  const wide = new MediaQuery('(min-width: 72rem)')
  const KEYS = navigator.platform.startsWith('Mac') ? '⌘ K' : 'Ctrl K'
  const icons: Partial<Record<string, string>> = { log: LOG, menu: MENU }

  let console = $state<ReturnType<typeof Console>>()
  let searching = $state(false)
  let scrollY = $state(0)

  let lens = $state<HTMLElement>()
  let from: DOMRect | undefined
  // Where it is right now, even halfway between two tabs.
  $effect.pre(() => {
    void page
    from = untrack(() => lens)?.getBoundingClientRect()
  })

  /** Lets the light behind the current tab come from the one before. */
  function slide(node: HTMLElement) {
    const to = node.getBoundingClientRect()
    if (!from || prefersReducedMotion.current) return
    node.animate(
      [
        { translate: `${from.x - to.x}px`, width: `${from.width}px` },
        { translate: '0', width: `${to.width}px` },
      ],
      { duration: 320, easing: 'cubic-bezier(0.32, 0.72, 0, 1)' },
    )
  }

  function onkeydown(event: KeyboardEvent) {
    if (
      !(event.ctrlKey || event.metaKey) ||
      event.isComposing ||
      keyName(event) !== 'k' ||
      !playing
    )
      return
    event.preventDefault()
    if (!document.querySelector('dialog[open]')) searching = true
  }
</script>

<svelte:window {onkeydown} bind:scrollY />

<Wallpaper {page} />

<div
  class={['window', { gone: stage.gone }]}
  style:--tint="var(--{isGame(page) ? page : 'sudoku'}-accent)"
>
  <header class={{ many: pages.length > 8, scrolled: scrollY > 4 }}>
    <span class="lights" aria-hidden="true"><i></i><i></i><i></i></span>
    <Title />
    {#if playing && pages.length > 1}
      <nav aria-label={text.pages} {@attach mindNames}>
        {#each pages as { id, name, hint, surge } (id)}
          <button
            type="button"
            aria-current={id === page ? 'page' : undefined}
            title={id === page ? undefined : name}
            style:--accent={accentOf(id)}
            onclick={() => onturn(id)}
          >
            {#if id === page}<span class="lens" bind:this={lens} {@attach slide}></span>{/if}
            <span class={['icon', { hint: hint && id !== page }]}>
              <Icon path={pageIcons[id]} />
            </span>
            <span class="name">{name}</span>
            {#if surge && surge.left > 0}<span class="surge"><Drain {...surge} /></span>{/if}
          </button>
        {/each}
      </nav>
    {/if}
    <div class="tools">
      {#if playing}
        <button type="button" title={say.palette} onclick={() => (searching = true)}>
          <Icon path={SEARCH} />
          <span class="visually-hidden">{say.palette}</span><kbd>{KEYS}</kbd>
        </button>
      {/if}
      {#each tools as { id, name, icon, hint, press } (id)}
        <button type="button" aria-label={name} title={name} class={{ hint }} onclick={press}>
          <Icon path={icon ?? icons[id]!} />
        </button>
      {/each}
    </div>
  </header>

  {#if !engine.saving}
    <p class="warning" role="alert">{text.notSaving}</p>
  {/if}

  {#if playing && !wide.current}<section class="stock" aria-label={say.about.stock}>
      <Stock {known} />
    </section>{/if}

  <main style:--command-height="{commandHeight}px">{@render children()}</main>

  {#if playing}
    <footer bind:offsetHeight={commandHeight}>
      <div class="dock">
        <Console bind:this={console} {pages} {page} {onturn} {tools}>
          {#snippet mark(place, ok)}
            <span class="path">{place}</span> <span class={['sign', { bad: !ok }]}>❯</span>
          {/snippet}
        </Console>
        {#if wide.current}<section class="stock" aria-label={say.about.stock}>
            <Stock {known} />
          </section>{/if}
      </div>
    </footer>
  {/if}
</div>

{#if searching}
  <Palette onclose={() => (searching = false)} ontype={() => console?.focus()} />
{/if}

<style>
  .window {
    --gap: 0.6rem;
    --above: 0rem;

    display: grid;
    grid-template: auto auto auto 1fr auto / minmax(0, 1fr);
    min-height: calc(100dvh - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px));
    font-size: 0.9375rem;
  }

  header {
    position: sticky;
    z-index: 3;
    top: var(--bar-inset, 0);
    display: flex;
    align-items: center;
    gap: 0.5rem 0.9rem;
    min-width: 0;
    padding: 0.5rem 0.9rem;
  }

  /* What passes below fades out before it is gone. */
  header::before {
    position: absolute;
    z-index: -1;
    inset: calc(-1 * env(safe-area-inset-top, 0px)) 0 -1rem;
    background: color-mix(in srgb, var(--tint) var(--slab-light), var(--slab));
    mask: linear-gradient(#000 calc(100% - 1.3rem), transparent);
    opacity: 0.78;
    pointer-events: none;
    content: '';
    transition: opacity 200ms ease;
  }

  /* Nothing but light lies below, until something else does. */
  .scrolled::before {
    opacity: 1;
  }

  header :global(h1) {
    flex: none;
    margin: 0;
    font-size: 0.9375rem;
    font-weight: 600;
    letter-spacing: 0;
  }

  /* The lights think instead. */
  header :global(h1 i) {
    display: none;
  }

  .lights {
    display: flex;
    flex: none;
    gap: 0.5rem;
  }

  .lights i {
    width: 0.75rem;
    height: 0.75rem;
    border-radius: 50%;
    background: #ff5f57;
    animation: think 1.4s ease-in-out 3;
  }

  .lights i:nth-child(2) {
    background: #febc2e;
    animation-delay: 160ms;
  }

  .lights i:nth-child(3) {
    background: #28c840;
    animation-delay: 320ms;
  }

  @keyframes think {
    40% {
      opacity: 0.25;
    }
  }

  nav {
    display: flex;
    flex: 1;
    gap: 0.15rem;
    min-width: 0;
    padding: 0.2rem;
    border-radius: 99rem;
    background: var(--fill);
    box-shadow: var(--shine);
    isolation: isolate;
  }

  nav button {
    position: relative;
    display: flex;
    flex: 1 1 auto;
    align-items: center;
    justify-content: center;
    gap: 0.45rem;
    min-width: 2.6rem;
    height: 2rem;
    padding: 0 0.6rem;
    border: 0;
    border-radius: 99rem;
    background: none;
    color: color-mix(in srgb, var(--text) 45%, var(--text-soft));
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
  }

  [aria-current] {
    color: var(--text);
  }

  /* As if the bar were thicker there. */
  .lens {
    position: absolute;
    z-index: -1;
    inset: 0 auto 0 0;
    width: 100%;
    border-radius: 99rem;
    background: linear-gradient(
      color-mix(in srgb, var(--accent) 12%, var(--fill)),
      color-mix(in srgb, var(--accent) 6%, var(--fill))
    );
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 0.28),
      inset 0 0 0 1px rgb(255 255 255 / 0.1),
      0 0.3rem 1rem -0.3rem color-mix(in srgb, var(--accent) 50%, transparent);
  }

  :global([data-mode='light']) .lens {
    background: linear-gradient(#fff, color-mix(in srgb, var(--accent) 9%, #fff));
    box-shadow:
      0 0 0 1px color-mix(in srgb, var(--accent) 16%, transparent),
      0 0.2rem 0.7rem -0.2rem color-mix(in srgb, var(--accent) 45%, transparent);
  }

  .icon {
    position: relative;
    flex: none;
    color: var(--accent);
  }

  .icon :global(svg) {
    width: 1rem;
    height: 1rem;
  }

  .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .surge {
    position: absolute;
    inset: auto 0.9rem 0.1rem;
    display: grid;
    height: 2px;
  }

  .surge > :global(span) {
    background: var(--snake-accent);
  }

  .hint::after {
    position: absolute;
    top: -0.15rem;
    right: -0.2rem;
    width: 0.4rem;
    height: 0.4rem;
    border-radius: 50%;
    background: var(--accent, var(--danger));
    box-shadow: 0 0 0 2px var(--background);
    content: '';
  }

  .tools {
    display: flex;
    flex: none;
    gap: 0.1rem;
    margin-left: auto;
    padding: 0.15rem 0.3rem;
    border-radius: 99rem;
    background: var(--fill);
    box-shadow: var(--shine);
  }

  .tools button {
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.4rem;
    height: 2.1rem;
    padding: 0 0.5rem;
    border: 0;
    border-radius: 99rem;
    background: none;
    color: var(--text-soft);
    cursor: pointer;
    touch-action: manipulation;
  }

  .tools :global(svg) {
    width: 1.15rem;
    height: 1.15rem;
  }

  .tools .hint::after {
    top: 0.35rem;
    right: 0.3rem;
  }

  kbd {
    border: 0;
    background: none;
    color: inherit;
    font-size: 0.8rem;
    font-weight: 400;
  }

  @media (hover: hover) and (pointer: fine) {
    .tools button:hover,
    nav button:hover {
      color: var(--text);
    }

    .tools button:hover {
      background: var(--fill-hover);
    }
  }

  .warning {
    padding: 0.5rem 0.9rem;
    color: var(--danger);
  }

  .stock {
    padding: 0.3rem 0.9rem;
  }

  .window > .stock {
    margin: 0.3rem 0.6rem;
    padding: 0.4rem 0.85rem;
    border-radius: 14px;
    background: color-mix(in srgb, var(--slab) 85%, transparent);
    box-shadow: var(--shade);
  }

  /* Takes whatever is left, even if parts above it are missing. */
  main {
    grid-row: 4;
    min-width: 0;
    padding: 0.3rem 0.6rem 0.6rem;
  }

  footer {
    grid-row: 5;
    position: sticky;
    z-index: 2;
    bottom: var(--bar-inset, 0);
    padding: 0 0.6rem 0.6rem;
  }

  /* The page ends here, not in the gap below the bar. */
  footer::before {
    position: absolute;
    z-index: -1;
    inset: auto 0 calc(-1 * env(safe-area-inset-bottom, 0px));
    height: calc(2.6rem + env(safe-area-inset-bottom, 0px));
    background: linear-gradient(
      transparent,
      color-mix(in srgb, var(--tint) 10%, var(--background)) 80%
    );
    pointer-events: none;
    content: '';
  }

  .dock {
    position: relative;
    border-radius: 16px;
    background:
      radial-gradient(
        60% 9rem at 14% 0,
        color-mix(in srgb, var(--tint) var(--slab-light), transparent),
        transparent
      ),
      var(--slab);
    box-shadow: var(--shade);
  }

  .dock > :global(.console) {
    padding: 0.35rem 0.4rem 0.35rem 0.8rem;
  }

  /* Grows out of the line that it answers. */
  .dock:has(> :global(.open:not(.docked))) {
    border-top-left-radius: 0;
    border-top-right-radius: 0;
  }

  .dock :global(.open:not(.docked) > .output) {
    overflow: hidden;
    border: 0;
    border-radius: 16px 16px 0 0;
    background: var(--slab);
    box-shadow: var(--shine);
  }

  .path {
    color: var(--text-soft);
  }

  .sign {
    color: var(--mines-accent);
  }

  .bad {
    color: var(--danger);
  }

  .window :global(.pane) {
    padding: 0.55rem 0.85rem 0.85rem;
    border-radius: 16px;
    background: var(--glass);
    box-shadow: var(--shade);
  }

  .window :global(.pane > .title) {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    min-height: 1.6rem;
    margin-bottom: 0.35rem;
    color: var(--text-soft);
    font-size: 0.875rem;
  }

  /* Those that aren't boxes of their own already keep their distance. */
  .window :global(.page .pane > .title) {
    margin-bottom: -0.5rem;
  }

  .window :global(.pane h2) {
    color: var(--text);
    font-size: 1.25rem;
  }

  .window :global(.pane > .title h2) {
    font-size: 0.9375rem;
  }

  .window :global(.pane > .title h2::before) {
    display: inline-block;
    width: 0.55rem;
    height: 0.55rem;
    margin-right: 0.5rem;
    border-radius: 50%;
    background: var(--accent);
    box-shadow: 0 0 0.7rem color-mix(in srgb, var(--accent) 80%, transparent);
    content: '';
  }

  /* One pane after another is gone, and comes back. */
  @media (prefers-reduced-motion: no-preference) {
    .gone :global(.pane) {
      animation: go 2.6s cubic-bezier(0.77, 0, 0.175, 1);
    }

    .gone :global(.pane:nth-child(2n)) {
      animation-delay: 120ms;
    }

    .gone :global(.shop) {
      animation-delay: 220ms;
    }
  }

  @keyframes go {
    20%,
    75% {
      opacity: 0;
      scale: 0.96;
    }
  }

  /* News come below the tabs, and end above what can be bought. */
  :global(:root:has(.window)) {
    --notice-top: 3.3rem;
    --notice-size: 0.42;
    --notice-quip: none;
  }

  /* So many tabs need a line of their own. */
  @media (max-width: 85rem) {
    :global(:root:has(.window > .many)) {
      --notice-top: 6.2rem;
    }

    .many {
      flex-wrap: wrap;
    }

    .many nav {
      order: 1;
      flex-basis: 100%;
    }
  }

  @media (max-width: 71.99rem) {
    :global(:root:has(.window nav)) {
      --notice-top: 6.2rem;
    }

    header {
      flex-wrap: wrap;
    }

    nav {
      order: 1;
      flex-basis: 100%;
    }

    kbd {
      display: none;
    }
  }

  /* Half a name says less than none. */
  nav:global([data-tight]) button:not([aria-current]) .name {
    position: absolute;
    width: 1px;
    opacity: 0;
  }

  @media (max-width: 47.99rem) {
    .window {
      --gap: 0.5rem;
    }

    header {
      gap: 0.4rem 0.6rem;
      padding: 0.4rem 0.6rem;
    }

    /* A long title is cut off before the buttons need another row. */
    header :global(h1) {
      flex: 1 1 4.5rem;
      min-width: 0;
    }

    header :global(h1 button) {
      max-width: 100%;
    }

    header :global(h1 span) {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .lights {
      gap: 0.35rem;
    }

    .lights i {
      width: 0.6rem;
      height: 0.6rem;
    }

    .window > .stock {
      margin: 0.2rem 0.4rem;
      padding-inline: 0.6rem;
    }

    main {
      padding-inline: 0.4rem;
    }

    footer {
      padding: 0 0.4rem 0.4rem;
    }

    /* Only the current tab has room for its name. */
    nav button:not([aria-current]) .name {
      position: absolute;
      width: 1px;
      opacity: 0;
    }

    nav {
      overflow-x: auto;
      scrollbar-width: none;
    }

    [aria-current] {
      flex-grow: 3;
      flex-shrink: 0;
    }

    nav button {
      min-width: 44px;
      height: max(44px, 2.5rem);
      padding-inline: 0.2rem;
    }

    .tools {
      gap: 0;
    }

    .tools button {
      height: 2.5rem;
      padding-inline: 0.5rem;
    }

    .window :global(.pane) {
      padding-inline: 0.6rem;
    }
  }

  @media (max-width: 26rem) {
    .tools button {
      padding-inline: 0.4rem;
    }
  }

  @media (max-width: 24rem) {
    .lights {
      display: none;
    }
  }

  @media (max-width: 21rem) {
    header :global(h1) {
      font-size: 0.8rem;
    }

    .tools button {
      padding-inline: 0.3rem;
    }
  }

  @media (min-width: 72rem) {
    /* A window has nothing beside it. */
    .window {
      margin-inline: -1.5rem;
    }

    .stock {
      padding: 0.3rem 0.85rem 0.5rem;
      font-size: 0.875rem;
    }
  }
</style>
