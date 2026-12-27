<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import { text } from '../text'
  import type { FrameProps } from '../themes/types'
  import Button from './Button.svelte'
  import Icon from './Icon.svelte'
  import Nav from './Nav.svelte'
  import StockBar from './StockBar.svelte'
  import Title from './Title.svelte'

  let { pages, page, onturn, tools, known, playing, children }: FrameProps = $props()
</script>

<div class="page">
  <header>
    <Title />
    <div class="actions">
      {#each tools as { id, name, icon, hint, press } (id)}
        <Button aria-label={icon && name} onclick={press}>
          {#if icon}<Icon path={icon} />{:else}<span class={{ hint }}>{name}</span>{/if}
        </Button>
      {/each}
    </div>
  </header>

  {#if !engine.saving}
    <p class="warning" role="alert">{text.notSaving}</p>
  {/if}

  <main>
    {#if playing}
      <div class="bar">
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
    z-index: 1;
    top: 0;
    padding-block: 0.5rem;
    border-bottom: var(--line-width) solid var(--line);
    background: var(--background);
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
  }

  @media (max-width: 30rem) {
    .actions > :global(button) {
      padding-inline: 0.65rem;
    }
  }

  .warning {
    padding-block: 0.75rem;
    color: var(--danger);
    font-weight: 600;
  }
</style>
