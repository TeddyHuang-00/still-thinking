<script lang="ts">
  import { engine } from '../../engine/client.svelte'
  import { games } from '../../engine/games'
  import { text } from '../../text'
  import { menuWords } from '../../text/menu'
  import Icon from '../../ui/Icon.svelte'
  import { toolIcons } from '../../ui/icons'
  import Nav from '../../ui/Nav.svelte'
  import Title from '../../ui/Title.svelte'
  import type { FrameProps } from '../types'
  import { income } from './income.svelte'
  import Legend from './Legend.svelte'
  import Verdict from './Verdict.svelte'

  /** The page of a paper, with its title between two rules and its lines numbered. */
  let { pages, page, onturn, tools, known, playing, children }: FrameProps = $props()

  const words = $derived(menuWords.looks.research.panes)
  const helped = $derived(
    playing && games.some((game) => (engine.crews?.boards[game]?.length ?? 0) > 0),
  )
  /** More than any page has. The rest is cut off. */
  const lines = Array.from({ length: 200 }, (_, at) => String(at).padStart(3, '0')).join('\n')

  $effect(() => (playing ? income.watch() : undefined))
</script>

<div
  class="page"
  style:--keywords={JSON.stringify(words.keywords)}
  style:--comma={JSON.stringify(words.comma)}
>
  <header class="top">
    <div class="title">
      <Title />
      <div class="tools">
        {#each tools as { id, name, icon, hint, press } (id)}
          <button type="button" aria-label={name} title={name} class={{ hint }} onclick={press}>
            <Icon path={icon ?? toolIcons[id]!} />
          </button>
        {/each}
      </div>
      {#if playing && pages.length > 1}
        <div class="nav">
          <Nav {pages} current={page} label={text.pages} onchoose={onturn} />
        </div>
      {/if}
    </div>
    {#if playing}<Legend {known} />{/if}
  </header>

  {#if !engine.saving}
    <p class="warning" role="alert">{text.notSaving}</p>
  {/if}

  <main>{@render children()}</main>

  <footer>
    {#if helped}<span>{words.equal}</span>{/if}<Verdict />
  </footer>
  <div class="lines" aria-hidden="true">{lines}</div>
</div>

<style>
  .page {
    position: relative;
    display: flex;
    flex-direction: column;
    max-width: 92rem;
    min-height: calc(100dvh - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px));
    margin-inline: auto;
    padding: 0.6rem 1rem 1.25rem;
  }

  .title {
    display: grid;
    grid-template: 'title tools' auto 'nav nav' auto / minmax(0, 1fr) auto;
    align-items: center;
    border-top: 4px solid var(--text);
    border-bottom: 1px solid var(--text);
  }

  .title :global(h1) {
    grid-area: title;
    min-width: 0;
    padding-block: 0.35rem;
    font-size: clamp(1.3rem, 5.6vw, 1.75rem);
    font-variant-caps: small-caps;
    font-weight: 400;
    letter-spacing: 0.02em;
  }

  .title :global(h1 i) {
    width: 0.12em;
    border-radius: 50%;
  }

  .tools {
    display: flex;
    grid-area: tools;
    margin-right: -0.6rem;
  }

  button {
    position: relative;
    display: grid;
    place-items: center;
    width: 2.6rem;
    height: 2.75rem;
    padding: 0;
    border: 0;
    border-radius: var(--radius);
    background: none;
    cursor: pointer;
    touch-action: manipulation;
  }

  .tools :global(svg) {
    width: 1.35rem;
    height: 1.35rem;
    stroke-width: 1.6;
  }

  .hint::after {
    position: absolute;
    top: 22%;
    right: 16%;
    /* Not in rem, or it is only nearly round. */
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--danger);
    content: '';
  }

  .nav {
    grid-area: nav;
    min-width: 0;
  }

  .top {
    padding-bottom: 0.5rem;
    background: var(--background);
  }

  .top > :global(dl) {
    padding-top: 0.55rem;
  }

  main {
    flex: 1;
  }

  footer {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    column-gap: 0.6rem;
    width: fit-content;
    min-width: min(18rem, 100%);
    margin-top: 2.5rem;
    padding-right: 1rem;
    border-top: 1px solid var(--text);
    font-size: 0.9rem;
  }

  .lines {
    display: none;
  }

  .warning {
    padding-block: 0.75rem;
    color: var(--danger);
    font-weight: 600;
  }

  @media (hover: hover) and (pointer: fine) {
    button:hover {
      background: color-mix(in srgb, var(--text) 8%, transparent);
    }
  }

  @media (max-width: 47.99rem) {
    .page {
      /* Leaves room for the navigation at the bottom. */
      padding-bottom: 5.5rem;
    }

    .top {
      position: sticky;
      z-index: 2;
      /* The title scrolls away, and the legend stays. */
      top: var(--bar-inset, calc(-1 * (3.6rem + 5px)));
      margin-inline: -1rem;
      padding-inline: 1rem;
    }
  }

  @media (max-width: 24rem) {
    button {
      width: 2.3rem;
    }
  }

  @media (min-width: 48rem) {
    .top {
      position: sticky;
      z-index: 2;
      top: var(--bar-inset, calc(-1 * (3.6rem + 5px)));
    }
  }

  @media (min-width: 72rem) {
    .page {
      padding-inline: 2.25rem 0.75rem;
    }

    .lines {
      position: absolute;
      inset: 7.5rem auto 1rem -0.75rem;
      display: block;
      width: 1.9rem;
      overflow: hidden;
      color: var(--text-soft);
      font: 400 0.75rem/1.35rem var(--font-body);
      font-variant-numeric: tabular-nums;
      text-align: right;
      white-space: pre;
      opacity: 0.8;
      user-select: none;
      -webkit-user-select: none;
    }

    :global([data-lines='off']) .lines {
      display: none;
    }
  }

  /* All in one row, once there is room for every game. */
  @media (min-width: 90rem) {
    .title {
      grid-template: 'title nav tools' auto / auto minmax(0, 1fr) auto;
      column-gap: 1rem;
    }

    .top {
      top: var(--bar-inset, 0);
    }
  }
</style>
