<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity'
  import { engine } from '../../engine/client.svelte'
  import { accentOf, isGame, makes } from '../../engine/games'
  import Console from '../../shell/Console.svelte'
  import { folders, HOME, short } from '../../shell/folders'
  import Palette from '../../shell/Palette.svelte'
  import { shell } from '../../shell/shell.svelte'
  import Stock from '../../shell/Stock.svelte'
  import { atHome } from '../../shell/tree'
  import { stage } from '../../shell/tricks.svelte'
  import { sound } from '../../sound/sound.svelte'
  import { text } from '../../text'
  import { menuWords } from '../../text/menu'
  import { shellWords as say } from '../../text/shell'
  import Drain from '../../ui/Drain.svelte'
  import Icon from '../../ui/Icon.svelte'
  import { pageIcons } from '../../ui/icons'
  import { keyName } from '../../ui/keys'
  import { revealTab } from '../../ui/tight'
  import Title from '../../ui/Title.svelte'
  import { appearance } from '../appearance.svelte'
  import type { FrameProps, PageLink } from '../types'
  import Fold from './Fold.svelte'
  import Glyph from './Glyph.svelte'
  import { views } from './views.svelte'

  let { pages, page, onturn, tools, known, playing, children }: FrameProps = $props()
  let commandHeight = $state(0)

  /** Where there is room for a pane on each side. */
  const wide = new MediaQuery('(min-width: 72rem)')
  const KEYS = navigator.platform.startsWith('Mac') ? '⌘ K' : 'Ctrl K'
  const PROJECT = 'still-thinking'
  const LOCK = 'M6 11h12v9.5H6zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11'
  const SHEET = 'M6 3.5h8.5L19 8v12.5H6zM14.5 3.5V8H19M9 12.5h7M9 16h7'

  let console = $state<ReturnType<typeof Console>>()
  let searching = $state(false)
  let scrollY = $state(0)
  let stockHeight = $state(0)

  const panes = $derived(menuWords.looks.editor.panes)
  const inIslands = $derived(appearance.option('style') === 'islands')
  const sides = $derived(playing && wide.current)
  /** Whether the tabs have taken the place of the amounts above them. */
  const scrolled = $derived(scrollY > stockHeight / 2)
  /** What lies beside the folders of the pages. */
  const files = $derived(atHome(pages).filter((node) => node.is === 'file'))
  const accent = (id: PageLink['id']) => (isGame(id) ? accentOf(id) : 'var(--text-soft)')
  const rate = (id: PageLink['id']) => {
    const each = isGame(id) ? (engine.view?.rates[makes[id]] ?? 0) : 0
    return each > 0 ? text.rate(each) : ''
  }
  const affordable = $derived(
    !isGame(page) ? 0 : (engine.offers?.filter((offer) => offer.affordable).length ?? 0),
  )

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

<div
  class={[
    'bench',
    { playing, sides, solo: page === 'progress' || !playing, gone: stage.gone, scrolled },
  ]}
  style:--tint={accent(page)}
  style:--rows={1 + pages.length + files.length}
  style:--explorer={views.isOpen('explorer') ? undefined : 'var(--head)'}
>
  {#if sides}
    <i class="sheet side"></i>
    <i class="sheet aux"></i>
  {/if}
  {#if playing}<i class="sheet body"></i>{/if}

  <header>
    <span class="lights" aria-hidden="true"><i></i><i></i><i></i></span>
    <span class="badge" aria-hidden="true">ST</span>
    <Title />
  </header>
  {#if playing}
    <button type="button" class="find" title={say.palette} onclick={() => (searching = true)}>
      <Glyph name="search" />
      <span class="visually-hidden">{say.palette}</span>
      <span aria-hidden="true">{PROJECT}</span><kbd aria-hidden="true">{KEYS}</kbd>
    </button>
  {/if}

  {#if sides}
    <div class="bar">
      <button
        type="button"
        aria-pressed={views.isOpen('explorer')}
        aria-label={panes[inIslands ? 'project' : 'explorer']}
        title={panes[inIslands ? 'project' : 'explorer']}
        onclick={() => views.toggle('explorer')}
      >
        <Glyph name="files" />
      </button>
      {#if page !== 'progress'}
        <button
          type="button"
          aria-pressed={views.isOpen('shop')}
          data-count={affordable || undefined}
          aria-label={panes[inIslands ? 'plugins' : 'shop']}
          title={panes[inIslands ? 'plugins' : 'shop']}
          onclick={() => views.toggle('shop')}
        >
          <Glyph name="shop" />
        </button>
      {/if}
    </div>
  {/if}

  <div class="tools">
    {#each tools as { id, name, icon, hint, press } (id)}
      <button type="button" aria-label={name} title={name} class={{ hint }} onclick={press}>
        {#if id === 'file' || (id === 'sound' && inIslands)}<Icon path={icon!} />{:else}
          <Glyph name={id === 'sound' && sound.muted ? 'silent' : id} />
        {/if}
      </button>
    {/each}
  </div>

  {#if sides}
    <div class="explorer">
      <Fold view="explorer" inIslands="project" />
      <!-- The same as the tabs once more, with what each page makes, and what else a command
           finds at home. -->
      {#if views.isOpen('explorer')}
        <div class="tree" aria-hidden="true">
          <span class="row"><Glyph name="chevron" />{PROJECT}<small>{short(HOME)}</small></span>
          {#each pages as { id, hint, surge } (id)}
            <button
              type="button"
              tabindex="-1"
              class={['row', 'file', { on: id === page, hint }]}
              style:--accent={accent(id)}
              onclick={() => onturn(id)}
            >
              <Icon path={pageIcons[id]} />
              <span class="name">{folders[id]}</span>
              <small>{rate(id)}</small>
              {#if surge && surge.left > 0}<span class="surge"><Drain {...surge} /></span>{/if}
            </button>
          {/each}
          {#each files as { path, name, locked } (path)}
            <button
              type="button"
              tabindex="-1"
              class={['row', 'file', 'plain', { locked }]}
              onclick={() => void shell.run(`cat ${short(path)}`)}
            >
              <Icon path={locked ? LOCK : SHEET} />
              <span class="name">{name}</span>
            </button>
          {/each}
        </div>
      {/if}
    </div>
  {/if}

  {#if playing && (sides || pages.length > 1)}
    <nav
      {@attach revealTab}
      aria-label={text.pages}
      class={{ several: pages.length > 2, many: pages.length > 6 }}
    >
      {#each pages as { id, name, hint, surge } (id)}
        <button
          type="button"
          aria-current={id === page ? 'page' : undefined}
          aria-label={name}
          title={id === page ? undefined : name}
          class={{ hint: hint && id !== page }}
          style:--accent={accent(id)}
          onclick={() => onturn(id)}
        >
          {#if id === page}
            <i class="foot"></i>
            <i class="foot end"></i>
          {/if}
          <Icon path={pageIcons[id]} />
          <span class="name">{name}</span>
          {#if surge && surge.left > 0}<span class="surge"><Drain {...surge} /></span>{/if}
        </button>
      {/each}
    </nav>
  {/if}

  {#if !engine.saving}
    <p class="warning" role="alert">{text.notSaving}</p>
  {/if}

  <main style:--command-height="{wide.current ? 0 : commandHeight}px">{@render children()}</main>

  {#if playing}
    <footer bind:offsetHeight={commandHeight}>
      <span class="tab" aria-hidden="true">{panes.terminal}</span>
      <Console bind:this={console} {pages} {page} {onturn} {tools} opens>
        {#snippet mark(place, ok)}
          <i class={['ran', { bad: !ok }]}></i><span class="path">{place}</span>
          <span class={['sign', { bad: !ok }]}>❯</span>
        {/snippet}
      </Console>
    </footer>
    <section
      class={['stock', { much: known.length > 4 }]}
      aria-label={say.about.stock}
      bind:clientHeight={stockHeight}
    >
      <span class="branch" aria-hidden="true">
        <Glyph name="branch" />v{engine.build?.edition ?? 1}
      </span>
      <Stock {known} />
    </section>
  {/if}
</div>

{#if searching}
  <Palette onclose={() => (searching = false)} ontype={() => console?.focus()} />
{/if}

<style>
  .bench {
    --px: 1px;
    --gap: 0.5rem;
    --above: 0rem;
    --small: 0.875rem;
    --head: calc(40 * var(--px));

    display: grid;
    grid-template:
      'title tools' auto
      'stock stock' auto
      'warning warning' auto
      'tabs tabs' auto
      'main main' 1fr
      'panel panel' auto
      / minmax(0, 1fr) auto;
    min-height: calc(100dvh - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px));
    font-size: 0.9375rem;
  }

  .sheet {
    display: none;
  }

  header {
    display: flex;
    grid-area: title;
    align-items: center;
    gap: 0.6rem;
    min-width: 0;
    padding: 0.3rem 0.7rem;
  }

  header :global(h1) {
    min-width: 0;
    margin: 0;
    font-size: 0.9375rem;
    font-weight: 600;
    letter-spacing: 0;
  }

  header :global(h1 button) {
    max-width: 100%;
  }

  header :global(h1 span) {
    /* Room for what hangs below the line, which would be cut off. */
    margin: 0 0 -0.25em;
    padding: 0 0.14em 0.25em 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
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

  /* The mark of a project, in the colour of what is open. */
  .badge {
    display: none;
    place-items: center;
    width: calc(22 * var(--px));
    height: calc(22 * var(--px));
    border-radius: calc(5 * var(--px));
    background: var(--tint);
    color: var(--background);
    font-size: calc(10 * var(--px));
    font-weight: 700;
  }

  :global([data-style='islands']) .badge {
    display: grid;
  }

  .find {
    display: none;
    align-items: center;
    border: 0;
    background: none;
    color: var(--text-soft);
    cursor: pointer;
  }

  .find kbd {
    min-width: 0;
    padding: 0;
    border: 0;
    background: none;
    color: inherit;
    font-size: 0.9em;
    font-weight: 400;
  }

  .tools {
    display: flex;
    grid-area: tools;
    align-items: center;
    padding-right: 0.3rem;
  }

  .tools button,
  .bar button {
    position: relative;
    display: grid;
    flex: none;
    place-items: center;
    width: 2.6rem;
    height: 2.75rem;
    padding: 0;
    border: 0;
    background: none;
    color: var(--text-soft);
    cursor: pointer;
    touch-action: manipulation;
  }

  .tools :global(svg),
  .bar :global(svg) {
    width: 1.25rem;
    height: 1.25rem;
  }

  .hint::after {
    position: absolute;
    /* Not in rem, or it is only nearly round. */
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--accent, var(--badge));
    content: '';
  }

  .tools .hint::after {
    top: 22%;
    right: 18%;
  }

  nav {
    display: flex;
    grid-area: tabs;
    min-width: 0;
    overflow-x: auto;
    scrollbar-width: none;
    padding: 4px 0.6rem 0;
    border-bottom: 1px solid var(--line);
    container-type: inline-size;
  }

  nav button {
    position: relative;
    isolation: isolate;
    display: flex;
    flex: 0 1 auto;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    min-width: 2.4rem;
    height: round(2.6rem, 1px);
    padding: 0 0.7rem;
    border: 0;
    background: none;
    color: var(--text-soft);
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
  }

  nav :global(svg),
  .file > :global(svg) {
    flex: none;
    width: 1rem;
    height: 1rem;
    color: var(--accent);
  }

  nav .name,
  .file .name {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  nav .hint::after {
    top: 0.4rem;
    right: 0.3rem;
  }

  /* An open tab grows out of what lies below it: the line around it bends outwards at both
     feet and goes on as the line below the others. */
  nav [aria-current] {
    z-index: 1;
    color: var(--text);

    &::before {
      position: absolute;
      z-index: -1;
      inset: 0 0 -1px;
      border: 1px solid var(--line);
      border-bottom: 0;
      border-radius: 7px 7px 0 0;
      background: var(--surface);
      content: '';
    }
  }

  .foot {
    position: absolute;
    z-index: -1;
    bottom: -1px;
    left: -7px;
    pointer-events: none;
    width: 8px;
    height: 8px;
    border: solid var(--line);
    border-width: 0 1px 1px 0;
    border-bottom-right-radius: 8px;
    /* Fills the corner that the curve leaves. */
    box-shadow: 0 0 0 8px var(--surface);
    clip-path: inset(0);
  }

  .foot.end {
    right: -7px;
    left: auto;
    transform: scaleX(-1);
  }

  /* Half a name says less than none. */
  @container (max-width: 40rem) {
    .several button:not([aria-current]) .name {
      display: none;
    }

    .several button:not([aria-current]) {
      flex: 1;
      padding-inline: 0;
    }
  }

  @container (max-width: 72rem) {
    .many button:not([aria-current]) .name {
      display: none;
    }
  }

  @media (max-width: 71.99rem) {
    nav button {
      min-width: 44px;
      height: max(44px, 2.6rem);
    }
    nav [aria-current] {
      flex-shrink: 0;
    }
  }

  /* The heading right below says it as well. */
  @container (max-width: 30rem) {
    .many [aria-current] .name {
      display: none;
    }

    .many [aria-current] {
      flex: 1.4;
      padding-inline: 0;
    }
  }

  .surge {
    position: absolute;
    z-index: 1;
    inset: auto 0.5rem 2px;
    display: grid;
    height: 2px;
  }

  .surge > :global(span) {
    background: var(--snake-accent);
  }

  .warning {
    grid-area: warning;
    padding: 0.5rem 0.9rem;
    color: var(--danger);
  }

  .stock {
    grid-area: stock;
    min-width: 0;
    padding: 0.2rem 0.9rem 0.35rem;
  }

  .branch {
    display: none;
  }

  main {
    grid-area: main;
    min-width: 0;
    padding: 0.5rem;
    /* What the open tab holds, and nothing else. */
    background: var(--surface);
  }

  footer {
    position: sticky;
    z-index: 2;
    bottom: var(--bar-inset, 0);
    grid-area: panel;
    min-width: 0;
    border-top: 1px solid var(--line);
    background: var(--background);
    font-family: var(--mono);
  }

  footer > :global(.console) {
    padding: 0.35rem 0.3rem 0.35rem 0.8rem;
  }

  footer > .tab {
    display: none;
  }

  .path {
    color: var(--mines-accent);
  }

  .bad {
    color: var(--danger);
  }

  /* How the last command went, in the margin. */
  .ran {
    display: none;
    width: calc(8 * var(--px));
    height: calc(8 * var(--px));
    margin: 0 calc(7 * var(--px)) 0 calc(-15 * var(--px));
    border-radius: 50%;
    background: var(--button);
    vertical-align: middle;

    &.bad {
      background: var(--danger);
    }
  }

  .bench :global(.pane) {
    min-width: 0;
    border: 1px solid var(--line);
    border-radius: 8px;
    background: var(--surface);
  }

  .bench :global(.page .pane) {
    padding: 0.6rem 0.9rem 0.9rem;
  }

  /* They have headings of their own. */
  .bench :global(.page .pane > .title) {
    display: none;
  }

  .bench :global(.pane h2) {
    font-size: 1.25rem;
  }

  @media (prefers-reduced-motion: no-preference) {
    .gone :global(:is(.pane, .explorer)) {
      animation: go 2.6s cubic-bezier(0.77, 0, 0.175, 1);
    }

    .gone :global(.pane:nth-child(2n)) {
      animation-delay: 120ms;
    }
  }

  @keyframes go {
    20%,
    75% {
      opacity: 0;
      scale: 0.98;
    }
  }

  /* News cover the amounts for a moment, but never the tabs. */
  :global(:root:has(.bench.scrolled)) {
    --notice-top: 6.4rem;
  }

  :global(:root:has(.bench)) {
    --notice-top: 2.9rem;
    --notice-size: 0.42;
    --notice-quip: none;
  }

  @media (max-width: 24rem) {
    .lights {
      display: none;
    }

    .tools button {
      width: 2.3rem;
    }
  }

  @media (max-width: 21rem) {
    header :global(h1) {
      font-size: 0.8rem;
    }

    .tools button {
      width: 2.1rem;
    }
  }

  @media (max-width: 71.99rem) {
    header,
    .tools {
      position: sticky;
      z-index: 3;
      top: var(--bar-inset, 0);
      background: var(--background);
    }

    nav {
      position: sticky;
      z-index: 3;
      top: var(--bar-inset, 2.75rem);
      background: var(--background);
    }

    .badge {
      width: 1.5rem;
      height: 1.5rem;
      font-size: 0.7rem;
    }

    :global([data-style='islands']) .lights {
      display: none;
    }
  }

  /* One window that never scrolls as a whole. All sizes are those of the real thing. */
  @media (min-width: 72rem) {
    .bench {
      --px: calc(1rem / 13);
      --touch-tab: 0px;
      --small: calc(12 * var(--px));
      --head: calc(35 * var(--px));
      --between: calc(4 * var(--px));
      --corner: calc(8 * var(--px));
      --row: calc(22 * var(--px));
      --explorer: calc(var(--head) + var(--rows) * var(--row) + 8 * var(--px));
      --panel: calc(72 * var(--px));
      --around: calc(218 * var(--px));

      position: relative;
      grid-template:
        'title title title title' calc(35 * var(--px))
        'bar side tabs aux' max(calc(35 * var(--px)), calc(var(--touch-tab) + 4 * var(--px) + 1px))
        'bar side crumbs aux' calc(24 * var(--px))
        'bar side body aux' minmax(0, 1fr)
        'bar side panel aux' auto
        'stock stock stock stock' calc(26 * var(--px))
        / calc(48 * var(--px)) calc(292 * var(--px)) minmax(0, 1fr) calc(280 * var(--px));
      height: calc(100dvh - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px));
      min-height: calc(420 * var(--px));
      margin-inline: -1.5rem;
      overflow: hidden;
      font-size: 1rem;
      line-height: 1.4;
    }

    @media (pointer: coarse) {
      .bench {
        --touch-tab: 44px;
      }
    }

    .bench:has(:global(.docked)) {
      --panel: calc(188 * var(--px));
    }

    .sheet {
      display: block;
      border: 1px solid var(--line);
      border-radius: var(--corner);
      background: var(--background);
    }

    .sheet.side {
      grid-area: 2 / 2 / 6 / 3;
    }

    .sheet.body {
      grid-area: 2 / 3 / 5 / 4;
      margin-inline: var(--between);
      /* The line below the tabs covers where it changes. */
      background: linear-gradient(var(--background) calc(var(--head) - 1px), var(--surface) 0)
        border-box;
    }

    .sheet.aux {
      grid-area: 2 / 4 / 6 / 5;
      margin-right: var(--between);
    }

    .solo .sheet.body {
      grid-column-end: 5;
    }

    .solo .sheet.aux {
      display: none;
    }

    header {
      gap: calc(10 * var(--px));
      padding: 0 calc(12 * var(--px));
    }

    header :global(h1) {
      font-size: calc(13 * var(--px));
      font-weight: 500;
    }

    .find {
      display: flex;
      grid-area: title;
      place-self: center;
      gap: calc(6 * var(--px));
      width: min(30rem, 34vw);
      height: calc(24 * var(--px));
      padding: 0 calc(8 * var(--px));
      border: 1px solid var(--line);
      border-radius: calc(6 * var(--px));
      background: var(--surface);
      font-size: var(--small);
      justify-content: center;
    }

    .find :global(svg) {
      width: calc(14 * var(--px));
      height: calc(14 * var(--px));
    }

    .find kbd {
      margin-left: calc(6 * var(--px));
    }

    .bar {
      display: grid;
      grid-area: bar;
      align-content: start;
      justify-items: center;
      gap: calc(2 * var(--px));
      padding-top: calc(4 * var(--px));
    }

    .tools {
      flex-direction: column;
      grid-area: bar;
      align-self: end;
      gap: calc(2 * var(--px));
      padding: 0 0 calc(4 * var(--px));
    }

    .tools button,
    .bar button {
      width: calc(40 * var(--px));
      height: calc(38 * var(--px));
      border-radius: calc(6 * var(--px));
    }

    .tools :global(svg),
    .bar :global(svg) {
      width: calc(22 * var(--px));
      height: calc(22 * var(--px));
    }

    .bar [aria-pressed='true'] {
      background: var(--select);
      color: var(--text);
    }

    .bar [data-count]::after {
      position: absolute;
      right: calc(3 * var(--px));
      bottom: calc(4 * var(--px));
      min-width: calc(15 * var(--px));
      padding: 0 calc(3 * var(--px));
      border-radius: 99rem;
      background: var(--button);
      color: var(--button-text);
      font-size: calc(9 * var(--px));
      font-variant-numeric: tabular-nums;
      line-height: calc(15 * var(--px));
      text-align: center;
      content: attr(data-count) / '';
    }

    .explorer {
      grid-area: 2 / 2 / 6 / 3;
      align-self: start;
      height: var(--explorer);
      min-width: 0;
      overflow: hidden;
    }

    .row {
      position: relative;
      display: flex;
      align-items: center;
      gap: calc(5 * var(--px));
      width: 100%;
      height: var(--row);
      padding: 0 calc(10 * var(--px)) 0 calc(10 * var(--px));
      border: 0;
      background: none;
      color: var(--text);
      white-space: nowrap;
      text-align: start;
    }

    .row > :global(svg) {
      width: calc(16 * var(--px));
      height: calc(16 * var(--px));
      color: var(--text-soft);
    }

    .file {
      padding-left: calc(27 * var(--px));
      cursor: pointer;
    }

    .file > :global(svg) {
      width: calc(14 * var(--px));
      height: calc(14 * var(--px));
      color: var(--accent);
    }

    .lights {
      gap: 8px;
    }

    .lights i {
      width: 12px;
      height: 12px;
    }

    .plain > :global(svg),
    .locked {
      color: var(--text-soft);
    }

    .file .name {
      flex: 1;
    }

    .file.hint:not(.on) .name {
      color: var(--accent);
    }

    .file.hint::after {
      position: static;
      flex: none;
      order: 1;
      width: 6px;
      height: 6px;
    }

    .file .surge {
      inset: auto calc(10 * var(--px)) 0 calc(27 * var(--px));
      height: 1px;
    }

    .row small {
      color: var(--text-soft);
      font-size: var(--small);
      font-variant-numeric: tabular-nums;
    }

    .on {
      background: var(--select);

      small {
        color: var(--text);
      }
    }

    nav {
      grid-area: tabs;
      margin-inline: var(--between);
      padding: calc(4 * var(--px)) calc(38 * var(--px)) 0 calc(8 * var(--px));
    }

    nav button {
      height: 100%;
      min-width: max(var(--touch-tab), calc(32 * var(--px)));
      padding: 0 calc(12 * var(--px));
      border-radius: calc(4 * var(--px));
    }

    nav button.hint::after {
      top: calc(5 * var(--px));
      right: calc(4 * var(--px));
      width: 6px;
      height: 6px;
    }

    nav [aria-current] {
      flex-shrink: 0;
      border-radius: 0;
    }

    .solo nav {
      grid-column-end: 5;
    }

    main {
      display: contents;
    }

    .solo main {
      display: block;
      grid-area: 3 / 3 / 5 / 5;
      margin: 0 var(--between);
      padding: calc(14 * var(--px)) calc(20 * var(--px)) calc(20 * var(--px));
      overflow: hidden auto;
      scrollbar-width: thin;
    }

    .solo:not(.playing) main {
      grid-area: 2 / 1 / 6 / 5;
    }

    .solo main > :global(.page) {
      max-width: 76rem;
      margin-inline: auto;
    }

    .warning {
      z-index: 2;
      grid-area: panel;
      align-self: start;
      translate: 0 -100%;
      margin-inline: calc(2 * var(--between));
      border-radius: var(--corner);
      background: var(--background);
      box-shadow: var(--lift);
    }

    footer {
      position: relative;
      bottom: auto;
      margin: var(--between) var(--between) 0;
      border: 1px solid var(--line);
      border-radius: var(--corner);
    }

    .solo footer {
      grid-column-end: 5;
    }

    footer > .tab {
      display: inline-block;
      margin: calc(6 * var(--px)) 0 0 calc(14 * var(--px));
      padding-bottom: calc(3 * var(--px));
      border-bottom: 1px solid var(--mark);
      color: var(--text);
      font: 400 var(--small) / 1.4 var(--font-body);
    }

    footer > :global(.console) {
      padding: calc(4 * var(--px)) calc(8 * var(--px)) calc(6 * var(--px)) calc(22 * var(--px));
      font-size: var(--small);
    }

    footer :global(.docked > .output) {
      height: calc(98 * var(--px));
    }

    /* With the margin, where the marks are. */
    footer :global(.console.docked > .output > .history) {
      margin-left: calc(-15 * var(--px));
      padding-left: calc(15 * var(--px));
    }

    footer :global(.toggle) {
      position: absolute;
      top: calc(-28 * var(--px));
      right: calc(4 * var(--px));
      height: calc(26 * var(--px));
    }

    .ran {
      display: inline-block;
    }

    .stock {
      display: flex;
      align-items: center;
      gap: calc(16 * var(--px));
      padding: 0 calc(12 * var(--px));
      overflow: hidden;
      background: none;
      font-size: var(--small);
    }

    .branch {
      display: flex;
      flex: none;
      align-items: center;
      gap: calc(4 * var(--px));
      color: var(--text-soft);
    }

    .branch :global(svg) {
      width: calc(14 * var(--px));
      height: calc(14 * var(--px));
    }

    .stock :global(dl) {
      display: flex;
      flex: 1;
      gap: clamp(calc(8 * var(--px)), 1.2vw, calc(14 * var(--px)));
      min-width: 0;
    }

    /* Some systems have wide letters. Names give way, amounts don't. */
    .stock :global(dl > div) {
      min-width: 0;
    }

    .stock :global(dd) {
      flex: none;
    }

    .stock :global(strong) {
      min-width: 6.5ch;
      font-weight: 600;
    }

    .stock :global(dt) {
      overflow: hidden;
      color: var(--text-soft);
      text-overflow: ellipsis;
    }

    .stock :global(dl > div) {
      gap: 0.5ch;
    }

    .stock :global(dd) {
      gap: 0.5ch;
    }

    .bench :global(.pane) {
      border: 0;
      border-radius: 0;
      background: none;
    }

    .bench :global(.page .pane) {
      padding: 0;
    }

    .bench :global(:is(.page, .page > section)) {
      gap: calc(28 * var(--px));
    }

    /* Notices come from below, above all else that is known. */
    :global(:root:has(.bench)) {
      --notice-inset: auto 0.9rem 2.8rem auto;
      --notice-width: 20.4rem;
      --notice-from: -1;
    }

    /* The other family: a wider bar on top that holds the tools, and islands in the
       colour of the code. */
    :global([data-style='islands']) .bench {
      --between: calc(5 * var(--px));
      --corner: calc(10 * var(--px));
      --row: calc(24 * var(--px));
      --head: calc(38 * var(--px));
      --around: calc(204 * var(--px));

      grid-template-rows:
        calc(40 * var(--px))
        max(calc(40 * var(--px)), calc(var(--touch-tab) + 2px))
        calc(4 * var(--px))
        minmax(0, 1fr)
        auto
        calc(28 * var(--px));
      grid-template-columns:
        calc(40 * var(--px)) calc(292 * var(--px))
        minmax(0, 1fr) calc(280 * var(--px));
      background: linear-gradient(
          90deg,
          color-mix(in srgb, var(--tint) 30%, var(--background)),
          var(--background) 46%
        )
        top / 100% calc(40 * var(--px)) no-repeat;
    }

    :global([data-style='islands']) :is(.sheet, footer) {
      border-color: transparent;
      background: var(--surface);
    }

    :global([data-style='islands']) .find {
      place-self: center end;
      width: auto;
      margin-right: calc(172 * var(--px));
      border: 0;
      background: none;
    }

    :global([data-style='islands']) .find :is(kbd, span:not(.visually-hidden)) {
      display: none;
    }

    :global([data-style='islands']) .find :global(svg) {
      width: calc(20 * var(--px));
      height: calc(20 * var(--px));
    }

    :global([data-style='islands']) .tools {
      flex-direction: row;
      grid-area: title;
      place-self: center end;
      padding: 0 calc(8 * var(--px));
    }

    :global([data-style='islands']) :is(.tools, .bar) button {
      width: calc(32 * var(--px));
      height: calc(32 * var(--px));
      border-radius: calc(8 * var(--px));
    }

    :global([data-style='islands']) :is(.tools, .bar) :global(svg) {
      width: calc(20 * var(--px));
      height: calc(20 * var(--px));
    }

    :global([data-style='islands']) .tree {
      padding-inline: calc(8 * var(--px));
    }

    :global([data-style='islands']) .row {
      border-radius: calc(6 * var(--px));
      padding-left: calc(4 * var(--px));
    }

    :global([data-style='islands']) .file {
      padding-left: calc(23 * var(--px));
    }

    :global([data-style='islands']) nav {
      align-items: center;
      gap: calc(4 * var(--px));
      padding-block: 0;
      border-bottom-color: var(--line);
    }

    :global([data-style='islands']) nav button {
      height: max(var(--touch-tab), calc(28 * var(--px)));
      padding: 0 calc(10 * var(--px));
      border-radius: calc(8 * var(--px));
    }

    :global([data-style='islands']) nav [aria-current] {
      margin-inline: 0;
      padding-inline: calc(10 * var(--px));
      border-radius: calc(8 * var(--px));
      background: var(--tab);
      box-shadow: inset 0 0 0 1px var(--tab-line);

      &::before {
        content: none;
      }

      .foot {
        display: none;
      }
    }

    /* The path to the page comes first there. */
    :global([data-style='islands']) :not(.solo) > .stock {
      padding-left: calc(270 * var(--px));
    }

    :global([data-style='islands']) .stock :global(dl) {
      justify-content: end;
    }

    :global([data-style='islands']) footer > .tab {
      margin-top: calc(9 * var(--px));
      border: 0;
      font-size: calc(13 * var(--px));
      font-weight: 600;
    }

    :global([data-style='islands']) .ran {
      display: none;
    }

    :global([data-style='islands']) footer > :global(.console) {
      padding-left: calc(14 * var(--px));
    }
  }

  /* With a finger, everything has to be large enough to hit. */
  @media (min-width: 72rem) and (pointer: coarse) {
    .bench {
      --row: calc(34 * var(--px));
      --head: calc(38 * var(--px));
    }
  }

  @media (min-width: 72rem) and (max-width: 108rem) {
    /* The files say what is made, and there is no room for it twice. */
    .much :global(small) {
      display: none;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    :is(.tools, .bar) button:hover {
      background: var(--hover);
      color: var(--text);
    }

    .file:not(.on):hover {
      background: var(--hover);
      color: var(--text);
    }

    nav button:not([aria-current]):hover {
      color: var(--text);

      /* Keeps away from the open tab beside it. */
      &::before {
        position: absolute;
        z-index: -1;
        inset: 3px 4px 5px;
        border-radius: 5px;
        background: var(--hover);
        content: '';
      }
    }

    :global([data-style='islands']) nav button:not([aria-current]):hover::before {
      inset: 0;
      border-radius: inherit;
    }

    .find:hover {
      color: var(--text);
    }
  }
</style>
