<script lang="ts">
  import { engine } from '../../engine/client.svelte'
  import { text } from '../../text'
  import Icon from '../../ui/Icon.svelte'
  import { toolIcons } from '../../ui/icons'
  import Nav from '../../ui/Nav.svelte'
  import StockBar from '../../ui/StockBar.svelte'
  import Title from '../../ui/Title.svelte'
  import type { FrameProps } from '../types'

  /** Everything lies on sheets of one material, with something nice behind them. */
  let { pages, page, onturn, tools, known, playing, children }: FrameProps = $props()
</script>

<div class="page">
  <header class="sheet">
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

  <main class={{ sheet: !playing }}>{@render children()}</main>
</div>

<style>
  .page {
    --gap: 0.9rem;
    --above: 0rem;

    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-content: start;
    gap: var(--gap);
    max-width: 102rem;
    margin-inline: auto;
    /* What grows or lies there can be seen at the end. */
    padding: 0.75rem 1rem 8rem;
  }

  header {
    display: grid;
    grid-template: 'title tools' auto 'nav nav' auto 'stock stock' auto / minmax(0, 1fr) auto;
    align-items: center;
    gap: 0.35rem 1rem;
    padding: 0.55rem 1rem 0.7rem;
  }

  header :global(h1) {
    grid-area: title;
    min-width: 0;
    font-size: clamp(1.3rem, 5.6vw, 1.75rem);
    font-weight: 600;
    letter-spacing: 0;
  }

  header :global(h1 i) {
    border-radius: 50%;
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
    width: 2.6rem;
    height: 2.6rem;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: var(--up);
    box-shadow: var(--up-shadow);
    cursor: pointer;
    touch-action: manipulation;
  }

  button:active {
    box-shadow: var(--down-shadow);
  }

  /* A little beyond the edge, for thumbs. */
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
    top: 0;
    right: 0;
    /* Not in rem, or it is only nearly round. */
    width: 10px;
    height: 10px;
    border: 2px solid var(--background);
    border-radius: 50%;
    background: var(--danger);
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
    padding: 0.75rem 1rem;
    color: var(--danger);
    font-weight: 700;
  }

  main {
    min-width: 0;
  }

  main.sheet {
    padding: 0 1.25rem;
  }

  @media (max-width: 47.99rem) {
    .page {
      --gap: 0.7rem;

      /* Leaves room for the navigation at the bottom. */
      padding: 0.5rem 0.6rem calc(12rem + env(safe-area-inset-bottom, 0px));
    }

    header {
      position: sticky;
      z-index: 2;
      /* The title scrolls away, and the amounts stay. */
      top: var(--bar-inset, -3.1rem);
      gap: 0.4rem 0.5rem;
      padding: 0.4rem 0.7rem 0.55rem;
    }
  }

  /* In two lines, if need be, and as wide as its longest word. */
  @media (max-width: 30rem) {
    header :global(h1:not(:lang(zh), :lang(ja), :lang(ko))) {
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
    header :global(h1:not(:lang(zh), :lang(ja), :lang(ko)) i) {
      display: none;
    }

    .tools {
      gap: 0.25rem;
    }

    button {
      width: 2.2rem;
      height: 2.2rem;
    }
  }

  @media (min-width: 48rem) {
    header {
      position: sticky;
      z-index: 2;
      top: var(--bar-inset, -3.1rem);
    }
  }

  /* The tabs have a row of their own here, so a new sticker is no taller than the title. */
  @media (min-width: 48rem) and (max-width: 89.99rem) {
    :global(:root) {
      --notice-top: 0.35rem;
      --notice-size: 0.42;
      --notice-quip: none;
    }
  }

  /* All in one row, once there is room for every game. */
  @media (min-width: 90rem) {
    header {
      grid-template: 'title nav tools' auto 'stock stock stock' auto / auto minmax(0, 1fr) auto;
      top: var(--bar-inset, 0.5rem);
      column-gap: 1.25rem;
      padding-inline: 1.35rem;
    }
  }
</style>
