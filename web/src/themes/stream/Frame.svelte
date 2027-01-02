<script lang="ts">
  import { MediaQuery } from 'svelte/reactivity'
  import { BROAD } from '../../cast/shots'
  import { engine } from '../../engine/client.svelte'
  import { text } from '../../text'
  import Icon from '../../ui/Icon.svelte'
  import { toolIcons } from '../../ui/icons'
  import Nav from '../../ui/Nav.svelte'
  import StockBar from '../../ui/StockBar.svelte'
  import Title from '../../ui/Title.svelte'
  import { appearance } from '../appearance.svelte'
  import { attend } from '../hosted/attend.svelte'
  import { itsName } from '../hosted/chosen'
  import type { FrameProps } from '../types'
  import { air } from './air.svelte'
  import Camera from './Camera.svelte'
  import Chat from './Chat.svelte'
  import Theatre from './Theatre.svelte'
  import Ticker from './Ticker.svelte'
  import { zoom } from './zoom.svelte'

  let { pages, page, onturn, tools, known, playing, children }: FrameProps = $props()

  /** From where on the camera has a column of its own, and from where on there is a chat. */
  const broad = new MediaQuery(BROAD)
  const wide = new MediaQuery('min-width: 48rem')

  attend(
    () => page,
    'hello',
    () => air.clear(),
  )
</script>

<div class={['page', { ticks: appearance.option('ticker') }]}>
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

  <div class="studio">
    <aside class="host" aria-label={itsName()}>
      <Camera strip={!broad.current} />
      <!-- There is one in the large view, too. -->
      {#if wide.current && !zoom.on}<Chat {page} />{/if}
    </aside>
    <main class={{ sheet: !playing }}>{@render children()}</main>
  </div>
  {#if appearance.option('ticker') && wide.current}<Ticker />{/if}
  {#if zoom.on && playing}<Theatre {page} {known} />{/if}
</div>

<style>
  .page {
    --gap: 1rem;
    /* The header, as far as it stays. */
    --above: 0rem;
    --header: 6.4rem;

    padding-bottom: 5rem;
  }

  /* The resources take three lines when there are many. */
  @media (min-width: 72rem) {
    .page:has(:global(dl.many)) {
      --header: 7.6rem;
    }
  }

  @media (min-width: 90rem) {
    .page:has(:global(dl.many)) {
      --header: 7.85rem;
    }
  }

  header {
    position: sticky;
    z-index: 2;
    top: var(--bar-inset, 0);
    display: grid;
    gap: 0.45rem;
    padding: 0.55rem max(1rem, 50vw - 51rem) 0.6rem;
    border-bottom: var(--thick) solid var(--stroke);
    background: var(--host-sky);
  }

  .row {
    display: grid;
    grid-template: 'title tools' auto 'nav nav' auto / minmax(0, 1fr) auto;
    align-items: center;
    gap: 0.45rem 1.1rem;
    min-width: 0;
  }

  header :global(h1) {
    grid-area: title;
    margin: 0;
    font-size: 1.6rem;
    font-weight: 400;
    letter-spacing: 0;
    white-space: nowrap;
  }

  header :global(h1 i) {
    border-radius: 50%;
  }

  .nav {
    grid-area: nav;
    min-width: 0;
  }

  .tools {
    display: flex;
    grid-area: tools;
    gap: 0.4rem;
  }

  button {
    position: relative;
    display: grid;
    place-items: center;
    width: 2.5rem;
    height: 2.5rem;
    padding: 0;
    border: 0;
    border-radius: 12px;
    background: var(--up);
    box-shadow: var(--up-shadow);
    cursor: pointer;
    touch-action: manipulation;
  }

  button:active {
    box-shadow: var(--down-shadow);
    translate: 0 2px;
  }

  button::before {
    position: absolute;
    inset: -0.2rem;
    content: '';
  }

  .tools :global(svg) {
    width: 1.3rem;
    height: 1.3rem;
  }

  .hint::after {
    position: absolute;
    top: -4px;
    right: -4px;
    width: 12px;
    height: 12px;
    border: 2px solid var(--stroke);
    border-radius: 50%;
    background: var(--second);
    content: '';
  }

  .stock {
    min-width: 0;
  }

  .warning {
    max-width: none;
    margin: 1rem;
    padding: 0.75rem 1rem;
    color: var(--danger);
    font-weight: 700;
  }

  .studio {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: start;
    gap: var(--gap);
    max-width: 102rem;
    margin-inline: auto;
    padding: 1rem 1rem 0;
  }

  .host {
    display: grid;
    gap: var(--gap);
    min-width: 0;
  }

  main {
    min-width: 0;
  }

  main.sheet {
    padding: 0 1.25rem;
  }

  @media (max-width: 47.99rem) {
    .page {
      --gap: 0.8rem;

      padding-bottom: calc(6rem + env(safe-area-inset-bottom, 0px));
    }

    header {
      /* The title scrolls away, and the amounts stay. */
      top: var(--bar-inset, -3rem);
      padding: 0.4rem 0.6rem 0.45rem;
    }

    .row {
      grid-template: 'title tools' auto / minmax(0, 1fr) auto;
      gap: 0.5rem;
    }

    /* It is at the bottom of the screen. */
    .nav {
      display: contents;
    }

    .studio {
      padding: 0.7rem 0.6rem 0;
    }

    .host {
      grid-template-rows: 7.6rem;
    }
  }

  /* In two lines, if need be, and as wide as its longest word. */
  @media (max-width: 30rem) {
    header :global(h1:not(:lang(zh), :lang(ja), :lang(ko))) {
      white-space: normal;
      font-size: clamp(0.95rem, 4.8vw, 1.2rem);
      line-height: 1.05;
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
      gap: 0.25rem;
    }

    button {
      width: 2.2rem;
      height: 2.2rem;
    }
  }

  @media (min-width: 48rem) {
    .ticks {
      --focus-bottom: 2rem;
    }

    header {
      top: var(--bar-inset, -3.1rem);
    }
  }

  /* Between a phone and a desk, the camera and the chat are side by side. */
  @media (min-width: 48rem) and (max-width: 71.99rem) {
    .host {
      grid-template: 13rem / minmax(0, 1fr) 20.5rem;
    }
  }

  @media (min-width: 72rem) {
    .studio {
      grid-template-columns: 18rem minmax(0, 1fr);
      padding-top: 1.2rem;
    }

    /* The page ends where the host does, who would be pushed up at the end otherwise. */
    .page {
      --below: 1.4rem;

      padding-bottom: var(--below);
    }

    .ticks {
      --below: 3.2rem;
    }

    /* As tall as the window, so that the host is always there. */
    .host {
      position: sticky;
      top: calc(var(--header) + 1.2rem);
      grid-template-rows: clamp(14rem, 53%, 26rem) minmax(0, 1fr);
      height: calc(100dvh - var(--header) - 4.4rem - var(--below));
      min-height: 26rem;
      max-height: 58rem;
    }
  }

  /* All in one row, once there is room for every game. */
  @media (min-width: 90rem) {
    header {
      top: var(--bar-inset, 0);
    }

    .row {
      grid-template: 'title nav tools' auto / auto minmax(0, 1fr) auto;
    }

    header :global(h1) {
      font-size: 1.45rem;
    }

    .studio {
      grid-template-columns: 20rem minmax(0, 1fr);
    }

    .host {
      height: calc(100dvh - var(--header) - 1.2rem - var(--below));
    }
  }

  @media (min-width: 48rem) and (max-width: 89.99rem) {
    :global(:root[data-theme][data-theme='stream']) {
      --notice-top: 0.35rem;
      --notice-size: 0.42;
      --notice-quip: none;
    }
  }
</style>
