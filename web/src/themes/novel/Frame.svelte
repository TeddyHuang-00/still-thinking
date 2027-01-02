<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity'
  import { host } from '../../cast/host.svelte'
  import { BROAD, type Shot } from '../../cast/shots'
  import { engine } from '../../engine/client.svelte'
  import { text } from '../../text'
  import { tale } from '../../text/tale'
  import Icon from '../../ui/Icon.svelte'
  import { toolIcons } from '../../ui/icons'
  import Nav from '../../ui/Nav.svelte'
  import StockBar from '../../ui/StockBar.svelte'
  import Title from '../../ui/Title.svelte'
  import { attend } from '../hosted/attend.svelte'
  import { itsName } from '../hosted/chosen'
  import Figure from '../hosted/Figure.svelte'
  import type { FrameProps } from '../types'
  import Bare from './Bare.svelte'
  import Says from './Says.svelte'
  import Scenery from './Scenery.svelte'
  import { story } from './tale.svelte'

  let { pages, page, onturn, tools, known, playing, children }: FrameProps = $props()

  /** Beside the page, where the hair may be behind it, and above it. */
  const STANDS: Shot = { level: 0.4, apart: 0.138, across: 0.315 }
  const LOOKS: Shot = { level: 0.56, apart: 0.205 }
  const broad = new MediaQuery(BROAD)

  attend(
    () => page,
    'meet',
    () => story.clear(),
  )
</script>

<Scenery />
<div class="page">
  <header>
    <div class="row">
      <Title />
      {#if playing && pages.length > 1}
        <div class="nav">
          <Nav {pages} current={page} label={text.pages} onchoose={onturn} />
        </div>
      {/if}
      <div class="tools">
        {#each tools as { id, name, icon, hint, press } (id)}
          <button type="button" aria-label={name} title={name} class={{ hint }} onclick={press}>
            <Icon path={icon ?? toolIcons[id]!} />
          </button>
        {/each}
      </div>
    </div>
    {#if playing}
      <div class="stock">
        <StockBar stock={engine.view!.stock} rates={engine.view!.rates} {known} />
      </div>
    {/if}
  </header>

  {#if !engine.saving}
    <p class="sheet warning" role="alert">{text.notSaving}</p>
  {/if}

  <div class="scene">
    <aside aria-label={itsName()}>
      <div class="figure">
        <Figure still shot={broad.current ? STANDS : LOOKS} />
        <button
          type="button"
          class="poke"
          aria-label="{tale.poke}: {itsName()}"
          onclick={() => host.hear({ moment: 'poke' })}
        ></button>
      </div>
      <div class="box"><Says /></div>
    </aside>
    <main class={{ sheet: !playing }}>{@render children()}</main>
  </div>
  {#if story.bare && playing}<Bare {known} />{/if}
</div>

<style>
  .page {
    --gap: 1rem;
    --above: 0rem;
    /* What the host takes of the width, and the words at the bottom of the height. */
    --stage: 27rem;
    --below: 0rem;

    position: relative;
    padding-bottom: 4rem;
  }

  /* Paper that fades into the picture */
  header {
    position: sticky;
    z-index: 3;
    top: var(--bar-inset, 0);
    display: grid;
    gap: 0.35rem;
    padding: 0.6rem max(1rem, 50vw - 52rem) 1.1rem;
    background: linear-gradient(var(--surface) calc(100% - 1.1rem), transparent);
  }

  .row {
    display: grid;
    grid-template: 'title tools' auto 'nav nav' auto / minmax(0, 1fr) auto;
    align-items: center;
    gap: 0.35rem 1.1rem;
    min-width: 0;
  }

  header :global(h1) {
    grid-area: title;
    margin: 0;
    font-size: 1.85rem;
    font-weight: 700;
    letter-spacing: -0.01em;
    line-height: 1.1;
    white-space: nowrap;
  }

  .nav {
    grid-area: nav;
    min-width: 0;
  }

  .tools {
    display: flex;
    grid-area: tools;
    gap: 0.45rem;
  }

  .tools button {
    position: relative;
    display: grid;
    place-items: center;
    width: 2.5rem;
    height: 2.5rem;
    padding: 0;
    border: 1px solid var(--gold);
    border-radius: 50%;
    background: var(--surface);
    color: var(--text);
    cursor: pointer;
    touch-action: manipulation;
  }

  .tools button::before {
    position: absolute;
    inset: -0.25rem;
    content: '';
  }

  .tools :global(svg) {
    width: 1.2rem;
    height: 1.2rem;
  }

  .hint::after {
    position: absolute;
    top: 0;
    right: 0;
    width: 9px;
    height: 9px;
    background: var(--host-ink);
    box-shadow: 0 0 0 2px var(--surface);
    rotate: 45deg;
    content: '';
  }

  .stock {
    min-width: 0;
  }

  .warning {
    max-width: none;
    margin: 0 1rem 1rem;
    padding: 0.9rem 1.4rem;
    color: var(--danger);
    font-weight: 700;
  }

  .scene {
    padding: 0 1rem;
  }

  main {
    min-width: 0;
  }

  main.sheet {
    padding: 0.4rem 1.5rem;
  }

  .figure {
    position: relative;
  }

  .poke {
    position: absolute;
    inset: 10% 30% 0;
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }

  /* Above the page: the host looks over the box with the words. */
  @media (max-width: 71.99rem) {
    aside {
      position: relative;
      margin-bottom: var(--gap);
    }

    .figure {
      height: 9.5rem;
      margin-block: -0.6rem -1rem;
    }

    /* Three lines of words, whatever there is to be said */
    .box > :global(.says) {
      --words: 0.96rem;

      min-height: 7.4rem;
    }
  }

  @media (max-width: 47.99rem) {
    .page {
      --gap: 0.7rem;

      padding-bottom: calc(5.5rem + env(safe-area-inset-bottom, 0px));
    }

    header {
      /* The title scrolls away, and the amounts stay. */
      top: var(--bar-inset, -3.1rem);
      padding: 0.45rem 0.7rem 0.9rem;
      background: linear-gradient(var(--surface) calc(100% - 0.9rem), transparent);
    }

    .row {
      grid-template: 'title tools' auto / minmax(0, 1fr) auto;
      gap: 0.5rem;
    }

    /* It is at the bottom of the screen. */
    .nav {
      display: contents;
    }

    .scene {
      padding: 0 0.6rem;
    }

    .figure {
      height: 8.2rem;
    }
  }

  /* In two lines, if need be, and as wide as its longest word. */
  @media (max-width: 30rem) {
    header :global(h1:not(:lang(zh), :lang(ja), :lang(ko))) {
      white-space: normal;
      font-size: clamp(1.1rem, 5.4vw, 1.35rem);
      line-height: 1;
    }

    header :global(h1 button) {
      align-items: last baseline;
    }

    header :global(h1:not(:lang(zh), :lang(ja), :lang(ko)) span) {
      width: min-content;
    }
  }

  @media (max-width: 24rem) {
    .tools {
      gap: 0.3rem;
    }

    .tools button {
      width: 2.2rem;
      height: 2.2rem;
    }
  }

  @media (min-width: 48rem) {
    header {
      top: var(--bar-inset, -3.05rem);
    }
  }

  /* Beside the page: the host stands in the room, and the page moves past. */
  @media (min-width: 72rem) {
    .page {
      --below: 9.2rem;
      /* Up to where the page begins, and where the face is in that */
      --column: calc(max(0rem, 50vw - 54rem) + var(--stage));
      --face: min(0.51 * var(--column), 28rem);

      padding-bottom: 2rem;
    }

    .scene {
      padding-left: calc(var(--column) + 1rem);
      padding-right: max(1rem, 50vw - 52rem);
    }

    .figure {
      position: fixed;
      bottom: 0;
      left: 0;
      /* The rest of the hair is behind the page. */
      width: calc(var(--face) / 0.315);
      height: calc(100dvh - 4rem);
      pointer-events: none;
    }

    .poke {
      inset: 22% auto 24% calc(var(--face) - 10rem);
      width: 20rem;
      pointer-events: auto;
    }

    main {
      position: relative;
      z-index: 1;
    }

    .box {
      position: fixed;
      z-index: 2;
      bottom: 1rem;
      left: calc(max(0rem, 50vw - 54rem) + 1rem);
      width: calc(var(--stage) - 1rem);
    }

    .box > :global(.says) {
      min-height: 8.2rem;
    }
  }

  /* All in one row, once there is room for every game. */
  @media (min-width: 90rem) {
    .page {
      --stage: 30rem;
    }

    header {
      top: var(--bar-inset, 0);
    }

    .row {
      grid-template: 'title nav tools' auto / auto minmax(0, 1fr) auto;
    }
  }

  /* With a tall window, there is room for words below everything, as there should be. */
  @media (min-width: 72rem) and (min-height: 54rem) {
    .page {
      --focus-bottom: var(--below);

      padding-bottom: calc(var(--below) + 1.6rem);
    }

    /* Like the paper at the top. Nothing should look out below the box. */
    .page::after {
      position: fixed;
      z-index: 1;
      inset: auto 0 0;
      height: 2.6rem;
      background: linear-gradient(transparent, var(--surface) 1.1rem);
      content: '';
    }

    .box {
      right: max(1rem, 50vw - 52rem);
      width: auto;
    }

    .box > :global(.says) {
      --words: 1.2rem;

      min-height: 7.4rem;
    }
  }
</style>
