<script lang="ts">
  import { engine } from '../../engine/client.svelte'
  import Console from '../../shell/Console.svelte'
  import { folders } from '../../shell/folders'
  import { shell } from '../../shell/shell.svelte'
  import Stock from '../../shell/Stock.svelte'
  import { stage } from '../../shell/tricks.svelte'
  import { text } from '../../text'
  import { shellWords as say } from '../../text/shell'
  import Drain from '../../ui/Drain.svelte'
  import Icon from '../../ui/Icon.svelte'
  import { toolIcons } from '../../ui/icons'
  import { mindNames } from '../../ui/tight'
  import Title from '../../ui/Title.svelte'
  import type { FrameProps } from '../types'

  let { pages, page, onturn, tools, known, playing, children }: FrameProps = $props()
  let commandHeight = $state(0)

  /** Which key leads to each page. F5 loads the page again, as everybody expects. */
  const KEYS = [2, 3, 4, 6, 7, 8, 9, 10]

  function onkeydown(event: KeyboardEvent) {
    const { key, ctrlKey, metaKey, altKey, shiftKey } = event
    if (!playing || ctrlKey || metaKey || altKey || shiftKey) return
    if (!/^F\d+$/.test(key) || document.querySelector('dialog[open]')) return
    const number = Number(key.slice(1))
    const target = pages[KEYS.indexOf(number)]
    if (number !== 1 && !target) return
    event.preventDefault()
    if (target) onturn(target.id)
    else void shell.run('help')
  }

  /** The last folder of a path. There is no room for more. */
  const last = (path: string) => path.split('/').at(-1) || path

  /** Kana and hangul are twice as wide as other letters. Chinese names are short enough. */
  const width = (name: string) => name.length + (name.match(/[ぁ-ヿ가-힣]/g)?.length ?? 0)
</script>

<svelte:window {onkeydown} />

<div class={['screen', { gone: stage.gone }]}>
  <header>
    <Title />
    <div class="tools">
      {#each tools as { id, name, icon, hint, press } (id)}
        <button type="button" aria-label={name} title={name} class={{ hint }} onclick={press}>
          <Icon path={icon ?? toolIcons[id]!} />
        </button>
      {/each}
    </div>
  </header>

  {#if !engine.saving}
    <p class="warning" role="alert">{text.notSaving}</p>
  {/if}

  {#if playing}<section class="stock" aria-label={say.about.stock}><Stock {known} /></section>{/if}

  <main style:--command-height="{commandHeight}px">{@render children()}</main>

  {#if playing}
    <footer bind:offsetHeight={commandHeight}>
      <Console {pages} {page} {onturn} {tools}>
        {#snippet mark(place)}<span class="mark">{last(place).toUpperCase()}&gt;</span>{/snippet}
      </Console>
      <nav aria-label={text.pages} class={{ many: pages.length > 4 }} {@attach mindNames}>
        <button type="button" class="help" onclick={() => shell.run('help')}>
          <i>1</i><span>{say.helpKey}</span>
        </button>
        {#if pages.length > 1}
          {#each pages as { id, name, hint, surge }, at (id)}
            <button
              type="button"
              aria-current={id === page ? 'page' : undefined}
              onclick={() => onturn(id)}
            >
              <i aria-hidden="true">{KEYS[at]}</i>
              <span class={{ short: folders[id].length < width(name) }} data-short={folders[id]}>
                <span class="name">{name}</span>{#if hint && id !== page}<b aria-hidden="true">
                    *
                  </b>{/if}
              </span>
              {#if surge && surge.left > 0}<span class="surge"><Drain {...surge} /></span>{/if}
            </button>
          {/each}
        {/if}
      </nav>
    </footer>
  {/if}
</div>
<div class="glass" aria-hidden="true"></div>

<style>
  .screen {
    --gap: 1.1rem 0.9rem;
    --above: 0rem;

    display: grid;
    grid-template: auto auto auto 1fr auto / minmax(0, 1fr);
    min-height: calc(100dvh - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px));
    line-height: 1.3;
    text-shadow: 0 0 0.45em
      color-mix(in srgb, currentcolor calc(var(--theme-glow) * 90%), transparent);
  }

  /* The lines of the tube, and its corners, which are darker. Nothing here moves. */
  .glass {
    position: fixed;
    z-index: 9;
    inset: 0;
    background: var(--lines), var(--corners);
    pointer-events: none;

    --lines: repeating-linear-gradient(in srgb, #0000 0 2px, #00000038 2px 3px);
    --corners: radial-gradient(ellipse at center, #0000 62%, #00000073);
  }

  :global(:root[data-scanlines='off']) .glass {
    --lines: none;
  }

  :global(:root[data-corners='off']) .glass {
    --corners: none;
  }

  /* Warms up once, and lights up from the middle. */
  @media (prefers-reduced-motion: no-preference) {
    .screen {
      animation: on 420ms cubic-bezier(0.23, 1, 0.32, 1);
    }
  }

  @keyframes on {
    from {
      clip-path: inset(49.8% 0);
      filter: brightness(3);
    }

    to {
      clip-path: inset(0);
    }
  }

  header {
    position: sticky;
    z-index: 3;
    top: var(--bar-inset, 0);
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 0 0.75rem;
    background: var(--text);
    color: var(--background);
    text-shadow: none;
  }

  header :global(h1) {
    margin: 0 auto 0 0;
    font-size: 1.15rem;
    font-weight: 400;
    letter-spacing: 0;
  }

  .tools {
    display: flex;
    gap: 0.25rem;
  }

  .tools button {
    position: relative;
    display: grid;
    place-items: center;
    width: 2.5rem;
    height: 2.1rem;
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
    touch-action: manipulation;
  }

  .tools :global(svg) {
    width: 1.25rem;
    height: 1.25rem;
    stroke-linecap: butt;
    stroke-linejoin: miter;
    stroke-width: 2.4;
  }

  .tools .hint::after {
    position: absolute;
    top: 0.05rem;
    right: 0.2rem;
    line-height: 1;
    content: '*';
  }

  .tools :focus-visible,
  header :global(:focus-visible) {
    outline-color: var(--background);
    outline-offset: -3px;
  }

  @media (hover: hover) and (pointer: fine) {
    .tools button:hover {
      background: var(--background);
      color: var(--text);
    }
  }

  .warning {
    padding: 0.4rem 0.75rem;
    background: var(--danger);
    color: var(--background);
    text-shadow: none;
  }

  .stock {
    padding: 0.4rem 0.75rem;
  }

  /* Takes whatever is left, even if parts above it are missing. */
  main {
    grid-row: 4;
    min-width: 0;
    padding: 0.7rem 0.75rem 1rem;
  }

  footer {
    grid-row: 5;
    position: sticky;
    z-index: 2;
    bottom: var(--bar-inset, 0);
    display: grid;
    gap: 0.35rem;
    background: var(--background);
  }

  footer > :global(.console) {
    padding: 0.35rem 0.75rem 0;
    border-top: 1px solid var(--outline);
  }

  .mark {
    color: var(--mines-accent);
  }

  nav {
    display: flex;
  }

  /* The number of the key, and what it does today. */
  nav button {
    position: relative;
    display: flex;
    flex: 1 1 0;
    gap: 0.5ch;
    min-width: 0;
    padding: 0;
    border: 0;
    background: none;
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
  }

  nav i {
    padding-left: 0.75ch;
    font-style: normal;
  }

  nav button > span:not(.surge) {
    flex: 1;
    min-width: 0;
    padding: 0.15rem 0.5ch;
    overflow: hidden;
    background: var(--text-soft);
    color: var(--background);
    text-shadow: none;
    white-space: nowrap;
  }

  nav button:not(:lang(zh), :lang(ja), :lang(ko)) > span {
    text-transform: uppercase;
  }

  nav [aria-current] > span:not(.surge) {
    background: var(--mines-accent);
  }

  nav b {
    font-weight: inherit;
  }

  /* What the command line calls it, where there is no room for more. */
  nav:global([data-tight]) {
    flex-wrap: wrap;

    .short::before {
      content: attr(data-short);
      content: attr(data-short) / '';
    }

    /* Still read aloud. */
    .short .name {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
    }

    button {
      flex: 1 1 auto;
    }

    button > span:not(.surge) {
      position: relative;
      padding-right: 0.9ch;
    }

    b {
      position: absolute;
      top: 0;
      right: 0;
    }
  }

  .surge {
    position: absolute;
    inset: auto 0 0 2ch;
    display: grid;
    height: 3px;
  }

  .surge > :global(span) {
    background: var(--danger);
  }

  @media (hover: hover) and (pointer: fine) {
    nav button:hover > span:not(.surge) {
      background: var(--text);
    }
  }

  .screen :global(.pane) {
    position: relative;
    padding: 1rem 0.8rem 0.8rem;
    border: 3px double var(--outline);
    background: var(--background);
  }

  /* Stands in the line around the pane. */
  .screen :global(.pane > .title) {
    position: absolute;
    top: -0.75em;
    left: 0.6rem;
    max-width: calc(100% - 1.2rem);
    padding: 0 0.5ch;
    background: var(--background);
    color: var(--mines-accent);
    line-height: 1.4;
    text-transform: uppercase;
  }

  .screen :global(.pane > div.title) {
    right: 0.6rem;
    display: flex;
    padding: 0;
    background: none;
  }

  .screen :global(.pane > .title h2) {
    padding: 0 0.5ch;
    background: var(--background);
    font-size: 1em;
    font-weight: 400;
  }

  .screen :global(.pane .help) {
    width: 3ch;
    background: var(--background);
    color: var(--mines-accent);
  }

  .screen :global(.pane .help > span)::before {
    content: '[';
  }

  .screen :global(.pane .help > span)::after {
    content: ']';
  }

  .screen :global(.pane .surface) {
    text-shadow: none;
  }

  /* Whole lines go, one after the other, and are written again. */
  @media (prefers-reduced-motion: no-preference) {
    .gone :global(.pane) {
      animation: go 2.6s steps(12);
    }

    .gone :global(.pane:nth-child(2n)) {
      animation-delay: 160ms;
    }
  }

  @keyframes go {
    0%,
    100% {
      clip-path: inset(-1rem 0 0);
    }

    25%,
    70% {
      clip-path: inset(-1rem 0 calc(100% + 1rem));
    }
  }

  /* News come below the line at the top, and end above what can be bought. */
  :global(:root:has(.screen)) {
    --notice-top: 2.9rem;
    --notice-size: 0.42;
    --notice-quip: none;
  }

  @media (max-width: 47.99rem) {
    header {
      gap: 0.5rem;
      padding-inline: 0.6rem 0.2rem;
    }

    .tools {
      gap: 0;
    }

    .tools button {
      height: 2.6rem;
    }

    .stock,
    main {
      padding-inline: 0.5rem;
    }

    .screen :global(.pane) {
      padding-inline: 0.5rem;
    }

    /* Whoever has no such keys can still reach what is behind them. */
    nav button {
      min-height: 44px;
      min-width: 44px;
    }

    nav button > span:not(.surge) {
      display: grid;
      place-items: center;
      padding-block: 0.4rem;
      text-align: center;
    }

    nav i,
    .many .help {
      display: none;
    }

    .many {
      display: grid;
      grid-template-columns: repeat(5, 1fr);
    }

    /* Leave the whole last row visible when the sticky footer snaps to a pixel. */
    footer {
      padding-bottom: 1px;
    }

    nav {
      gap: 2px;
    }

    /* Five next to each other, and the longest name still fits. */
    .many button:not(:lang(zh), :lang(ja), :lang(ko)) > span:not(.surge) {
      padding-inline: 0;
      font-size: min(1em, 3.9vw);
    }

    /* A long name leaves no room beside it. */
    nav b {
      position: absolute;
      top: 0;
      right: 0.2ch;
      line-height: 1;
    }

    .surge {
      inset-inline: 0;
    }
  }

  @media (max-width: 24rem) {
    .tools button {
      width: 2.2rem;
    }
  }

  /* In two lines, with the dots right behind the second. */
  @media (max-width: 21rem) {
    header :global(h1) {
      line-height: 1.1;
    }

    header :global(h1:not(:lang(zh), :lang(ja), :lang(ko)) button) {
      align-items: last baseline;
    }

    header :global(h1:not(:lang(zh), :lang(ja), :lang(ko)) span) {
      width: min-content;
    }
  }

  @media (min-width: 72rem) {
    .screen {
      margin-inline: -1.5rem;
    }
  }
</style>
