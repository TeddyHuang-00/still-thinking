<script lang="ts">
  import { engine } from '../../engine/client.svelte'
  import { text } from '../../text'
  import Icon from '../../ui/Icon.svelte'
  import { toolIcons } from '../../ui/icons'
  import Nav from '../../ui/Nav.svelte'
  import StockBar from '../../ui/StockBar.svelte'
  import Title from '../../ui/Title.svelte'
  import type { FrameProps } from '../types'
  import Camera from './Camera.svelte'
  import Scene from './Scene.svelte'

  /** The header is a strip of film, and everything else lies on the table below it. */
  let { pages, page, onturn, tools, known, playing, children }: FrameProps = $props()
</script>

<Scene />
<div class="page">
  <header class="strip">
    <Title />
    <div class="tools">
      {#each tools as { id, name, icon, hint, press } (id)}
        <button type="button" aria-label={name} title={name} class={{ hint }} onclick={press}>
          <Icon path={icon ?? toolIcons[id]!} />
        </button>
      {/each}
    </div>
    {#if playing}
      {#if pages.length > 1}
        <div class="nav">
          <Nav {pages} current={page} label={text.pages} onchoose={onturn} />
        </div>
      {/if}
      <div class="stock">
        <StockBar stock={engine.view!.stock} rates={engine.view!.rates} {known} />
      </div>
    {/if}
  </header>

  {#if !engine.saving}
    <p class="sheet warning" role="alert">{text.notSaving}</p>
  {/if}

  <main class={{ told: !playing }}>{@render children()}</main>
  <Camera />
</div>

<style>
  .page {
    --gap: 1.4rem;
    --side: max(1.5rem, (100% - 102rem) / 2);

    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-content: start;
    box-sizing: border-box;
    gap: var(--gap);
    min-height: 100svh;
    /* Something else lies on the table. */
    padding-bottom: 13rem;
  }

  header {
    position: sticky;
    z-index: 2;
    top: var(--bar-inset, -3.6rem);
    display: grid;
    grid-template: 'title tools' auto 'nav nav' auto 'stock stock' auto / minmax(0, 1fr) auto;
    align-items: center;
    gap: 0.3rem 1rem;
    padding: 1.35rem var(--side) 1.45rem;
  }

  header :global(h1) {
    grid-area: title;
    min-width: 0;
    font-size: clamp(1.15rem, 5vw, 1.7rem);
    font-weight: 600;
    letter-spacing: 0.14em;
    text-transform: uppercase;
  }

  .tools {
    display: flex;
    grid-area: tools;
    gap: 0.15rem;
  }

  button {
    position: relative;
    display: grid;
    place-items: center;
    width: 2.6rem;
    height: 2.4rem;
    padding: 0;
    border: 0;
    border-radius: 2px;
    background: none;
    color: inherit;
    cursor: pointer;
    touch-action: manipulation;
  }

  @media (hover: hover) and (pointer: fine) {
    button:hover {
      color: var(--lit-print);
    }
  }

  .tools :global(svg) {
    width: 1.3rem;
    height: 1.3rem;
  }

  .hint::after {
    position: absolute;
    top: 0.25rem;
    right: 0.35rem;
    /* Not in rem, or it is only nearly round. */
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--stamp-print);
    content: '';
  }

  .nav {
    grid-area: nav;
    min-width: 0;
  }

  .stock {
    grid-area: stock;
    min-width: 0;
  }

  .warning {
    margin-inline: var(--side);
    padding: 0.75rem 1rem;
    color: var(--danger);
    font-weight: 700;
  }

  main {
    min-width: 0;
    padding-inline: var(--side);
  }

  .told > :global(*) {
    padding: 1.5rem;
    background: var(--sheet);
    box-shadow: var(--sheet-shadow);
  }

  @media (max-width: 47.99rem) {
    .page {
      --gap: 0.9rem;
      --side: 0.7rem;

      /* Leaves room for the navigation at the bottom. */
      padding-bottom: calc(14.5rem + env(safe-area-inset-bottom, 0px));
    }

    header {
      /* The title scrolls away, and the amounts stay. */
      top: var(--bar-inset, -3.4rem);
      gap: 0.25rem 0.5rem;
      padding-block: 1rem 1.05rem;
    }
  }

  /* In two lines, if need be, and as wide as its longest word. */
  @media (max-width: 30rem) {
    header :global(h1:not(:lang(zh), :lang(ja), :lang(ko))) {
      font-size: clamp(0.95rem, 4.4vw, 1.1rem);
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
    header :global(h1:not(:lang(zh), :lang(ja), :lang(ko)) i) {
      display: none;
    }

    button {
      width: 2.2rem;
      height: 2.2rem;
    }
  }

  /* The tabs have a row of their own here, so a new sticker is no taller than the title. */
  @media (min-width: 48rem) and (max-width: 89.99rem) {
    :global(:root) {
      --notice-top: 1.1rem;
      --notice-size: 0.42;
      --notice-quip: none;
    }
  }

  /* All in one row, once there is room for every game. */
  @media (min-width: 90rem) {
    header {
      grid-template: 'title nav tools' auto 'stock stock stock' auto / auto minmax(0, 1fr) auto;
      top: var(--bar-inset, 0);
      column-gap: 1.5rem;
    }
  }
</style>
