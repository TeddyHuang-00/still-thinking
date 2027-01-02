<script lang="ts">
  import { accentOf, type PageId } from '../engine/games'
  import type { PageLink } from '../themes/types'
  import Drain from './Drain.svelte'
  import Icon from './Icon.svelte'
  import { pageIcons } from './icons'
  import { arrive } from './motion'
  import { mindNames } from './tight'

  interface Props {
    pages: PageLink[]
    current: PageId
    label: string
    onchoose: (page: PageId) => void
  }

  let { pages, current, label, onchoose }: Props = $props()
</script>

<nav
  aria-label={label}
  class={{ many: pages.length > 5 }}
  style:--tabs={pages.length}
  in:arrive={{ from: 1 }}
  {@attach mindNames}
>
  {#each pages as { id, name, hint, surge } (id)}
    <button
      type="button"
      aria-current={id === current ? 'page' : undefined}
      title={id === current ? undefined : name}
      style:--accent={accentOf(id)}
      in:arrive
      onclick={() => onchoose(id)}
    >
      <span class="icon"><Icon path={pageIcons[id]} /></span>
      <span class={['name', { hint: hint && id !== current }]}>{name}</span>
      {#if surge && surge.left > 0}<span class="surge"><Drain {...surge} /></span>{/if}
    </button>
  {/each}
</nav>

<style>
  nav {
    display: flex;
    gap: 0.25rem;
    min-width: 0;
  }

  button {
    position: relative;
    min-height: 2.75rem;
    padding: 0.4rem 0.9rem;
    border: 0;
    border-bottom: 4px solid transparent;
    background: none;
    color: var(--text-soft);
    font-weight: 700;
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
  }

  /* All of them fit on a tablet, too. */
  .many button {
    padding-inline: clamp(0.45rem, 1.1vw, 0.9rem);
  }

  @media (min-width: 48rem) and (max-width: 60rem) {
    .many button:is(:lang(de), :lang(es), :lang(fr), :lang(ru)) {
      padding-inline: 0.3rem;
    }
  }

  .icon {
    display: none;
  }

  [aria-current] {
    border-color: var(--accent);
    color: var(--text);
  }

  /* Runs along the edge, over the mark of the current page. */
  .surge {
    position: absolute;
    inset: auto 0 -4px;
    display: grid;
    height: 4px;
  }

  .surge > :global(span) {
    background: var(--snake-accent);
  }

  /* Something can be bought there. */
  .hint {
    position: relative;
  }

  .hint::after {
    position: absolute;
    top: -0.1rem;
    left: calc(100% + 0.15rem);
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 50%;
    background: var(--accent);
    content: '';
  }

  @media (min-width: 48rem) and (max-width: 71.99rem) {
    .many .hint::after {
      left: calc(100% + 0.05rem);
      width: 0.4rem;
      height: 0.4rem;
    }
  }

  /* Pictures instead, except for the current page, once the names don't fit in one row. */
  @media (min-width: 48rem) {
    .name {
      white-space: nowrap;
    }

    nav:global([data-tight]) {
      button {
        display: flex;
        align-items: center;
        gap: 0.45rem;
        padding-inline: clamp(0.45rem, 0.9vw, 0.8rem);
      }

      .icon {
        position: relative;
        display: grid;
      }

      button:not([aria-current]) .name {
        position: absolute;
        width: 1px;
        overflow: hidden;
        opacity: 0;
      }

      :has(.hint) .icon::after {
        position: absolute;
        top: -0.3rem;
        right: -0.35rem;
        width: 0.45rem;
        height: 0.45rem;
        border-radius: 50%;
        background: var(--accent);
        content: '';
      }
    }
  }

  @media (hover: hover) and (pointer: fine) {
    button:hover {
      color: var(--text);
    }
  }

  /* Within reach of a thumb. */
  @media (max-width: 47.99rem) {
    :global(:root):has(nav) {
      --focus-bottom: calc(
        max(3.5rem, 44px) + var(--frame-width) + env(safe-area-inset-bottom, 0px)
      );
    }

    nav {
      position: var(--fixed-bar, fixed);
      grid-column: 1 / -1;
      z-index: 2;
      inset: auto 0 0;
      overflow-x: auto;
      scrollbar-width: none;
      gap: 0;
      padding-bottom: env(safe-area-inset-bottom, 0px);
      border-top: var(--frame-width) solid var(--text);
      background: var(--background);
    }

    button {
      flex: 1;
      min-width: 44px;
      min-height: max(3.25rem, 44px);
      padding-inline: 0.1rem;
      border-top: 4px solid transparent;
      border-bottom: 0;
      font-size: clamp(0.72rem, 3.5vw, 0.9rem);
    }

    .surge {
      inset: -4px 0 auto;
    }

    /* Pictures need less room than names. Only the current page has both, since its
       name may use the room of its neighbours. */
    .many .icon {
      display: grid;
      place-items: center;
    }

    .many .name {
      position: absolute;
      inset: auto auto 0.3rem 50%;
      translate: -50% 0;
      font-size: 0.72rem;
      line-height: 1;
      pointer-events: none;
      white-space: nowrap;
      opacity: 0;
    }

    .many button {
      /* Keep the icon and label inside a full row at the edge of the scrollport. */
      min-height: max(3.5rem, 44px);
      padding: 0.45rem min(0.1rem, 0.5vw - 0.1rem);
    }

    .many button:not([aria-current]) .name {
      width: 1px;
      overflow: hidden;
    }

    .many [aria-current] {
      padding-bottom: 1.2rem;
      color: var(--accent);
    }

    .many [aria-current] .name {
      color: var(--text);
      opacity: 1;
    }

    .many button:first-child .name {
      inset-inline: 0.3rem auto;
      translate: 0;
    }

    .many button:last-child .name {
      inset-inline: auto 0.3rem;
      translate: 0;
    }

    /* Short enough to stay in the middle. */
    .many button:is(:first-child, :last-child) .name:is(:lang(zh), :lang(ko)) {
      inset-inline: 50% auto;
      translate: -50% 0;
    }

    .many :has(.hint) .icon::after {
      position: absolute;
      top: 0.2rem;
      right: calc(50% - 1rem);
      width: 0.5rem;
      height: 0.5rem;
      border-radius: 50%;
      background: var(--accent);
      content: '';
    }

    /* There is no room beside the names. */
    .hint::after {
      top: -0.55rem;
      left: calc(50% - 0.25rem);
    }
  }
</style>
