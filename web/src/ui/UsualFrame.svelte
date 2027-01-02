<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import { text } from '../text'
  import type { FrameProps } from '../themes/types'
  import Button from './Button.svelte'
  import Icon from './Icon.svelte'
  import { toolIcons } from './icons'
  import Nav from './Nav.svelte'
  import StockBar from './StockBar.svelte'
  import Title from './Title.svelte'

  let { pages, page, onturn, tools, known, playing, children }: FrameProps = $props()
  let barHeight = $state(0)
</script>

<div class="page">
  <header>
    <Title />
    <div class="actions">
      {#each tools as { id, name, icon, hint, press } (id)}
        <Button aria-label={name} title={name} onclick={press}>
          <span class={{ hint, named: !icon }}>
            <Icon path={icon ?? toolIcons[id]!} />{#if !icon}<b>{name}</b>{/if}
          </span>
        </Button>
      {/each}
    </div>
  </header>

  {#if !engine.saving}
    <p class="warning" role="alert">{text.notSaving}</p>
  {/if}

  <main style:--focus-top="{barHeight}px">
    {#if playing}
      <div class="bar" bind:offsetHeight={barHeight}>
        {#if pages.length > 1}
          <Nav {pages} current={page} label={text.pages} onchoose={onturn} />
        {/if}
        <StockBar stock={engine.view!.stock} rates={engine.view!.rates} {known} />
      </div>
    {/if}
    {@render children()}
  </main>
</div>

<style>
  .page {
    max-width: 100rem;
    margin-inline: auto;
    padding: 0.75rem 1rem 2rem;
  }

  header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 0.75rem;
    padding-bottom: 0.75rem;
    border-bottom: calc(var(--frame-width) * 2) double var(--text);
  }

  .actions {
    display: flex;
    gap: 0.5rem;
    margin-left: auto;
  }

  .actions span {
    display: grid;
  }

  .actions b {
    font-weight: inherit;
  }

  /* There are stamps that the player hasn't looked at. */
  .hint {
    position: relative;
  }

  .hint::after {
    position: absolute;
    top: -0.2rem;
    left: calc(100% + 0.1rem);
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 50%;
    background: var(--danger);
    content: '';
  }

  .bar {
    position: sticky;
    z-index: 2;
    top: var(--bar-inset, 0);
    padding-block: 0.5rem;
    border-bottom: var(--line-width) solid var(--line);
    background: var(--background);
  }

  /* Paper may have a pattern, which only ends here once there is something below. */
  @supports (animation-timeline: scroll()) {
    .bar {
      animation: cover linear both;
      animation-timeline: scroll(root);
      animation-range: 0 2rem;
    }

    @keyframes cover {
      from {
        background-color: transparent;
      }
    }
  }

  @media (max-width: 47.99rem) {
    .page {
      /* Leaves room for the navigation at the bottom. */
      padding-bottom: 6rem;
    }
  }

  @media (min-width: 48rem) {
    .bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem 2rem;
    }

    .named > :global(svg) {
      display: none;
    }
  }

  /* Leave room for a linked file alongside the Log and Menu labels. */
  @media (min-width: 48rem) and (max-width: 55.99rem) {
    .actions > :global(button) {
      padding-inline: 0.625rem;
    }
  }

  /* All in one row with the title, so that the board starts higher up. */
  @media (max-width: 47.99rem) {
    header {
      flex-wrap: nowrap;
      column-gap: 0.35rem;
    }

    header :global(h1) {
      min-width: 0;
      font-size: clamp(1.2rem, 4vw, 1.75rem);
    }

    .actions {
      flex: none;
      gap: 0.35rem;
    }

    .actions > :global(button) {
      display: grid;
      place-items: center;
      width: 2.6rem;
      padding-inline: 0;
    }

    .actions b {
      display: none;
    }
  }

  @media (max-width: 30rem) {
    /* In two lines, if need be. */
    header :global(h1:not(:lang(zh), :lang(ja), :lang(ko))) {
      font-size: clamp(0.95rem, 4.8vw, 1.2rem);
      line-height: 1.05;
    }

    header :global(h1 button) {
      align-items: last baseline;
    }

    /* As wide as its longest word, or the dots would be far from it. */
    header :global(h1:not(:lang(zh), :lang(ja), :lang(ko)) span) {
      width: min-content;
    }
  }

  @media (max-width: 24rem) {
    .actions {
      gap: 0.25rem;
    }

    .actions > :global(button) {
      width: 2.45rem;
    }

    header :global(h1:not(:lang(zh), :lang(ja), :lang(ko)) i) {
      display: none;
    }
  }

  @media (max-width: 22rem) {
    .actions > :global(button) {
      width: 2.1rem;
    }
  }

  .warning {
    padding-block: 0.75rem;
    color: var(--danger);
    font-weight: 600;
  }
</style>
