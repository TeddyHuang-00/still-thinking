<script lang="ts">
  import type { Snippet } from 'svelte'

  interface Props {
    kind: string
    /** Read as the name of what is inside, unless there is a heading in the bar already. */
    title?: string
    /** Stands in the bar instead of the title. */
    bar?: Snippet
    /** At the right end of the bar. */
    more?: Snippet
    children: Snippet
  }

  let { kind, title, bar, more, children }: Props = $props()
</script>

<!-- A window with a striped bar, as on a desktop that somebody has decorated. -->
<div class={['sheet', 'window', kind]}>
  <div class="bar">
    <div class="name">
      {#if bar}{@render bar()}{:else}<span class="title">{title}</span>{/if}
    </div>
    {#if more}<div class="more">{@render more()}</div>{/if}
    <i class="dots" aria-hidden="true"><b></b><b></b><b></b></i>
  </div>
  {@render children()}
</div>

<style>
  .window {
    display: grid;
    grid-template: auto minmax(0, 1fr) / minmax(0, 1fr);
    min-width: 0;
  }

  .bar {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    min-height: 2.35rem;
    padding: 0.2rem 0.8rem 0.25rem;
    border-bottom: var(--thick) solid var(--stroke);
    border-radius: var(--round) var(--round) 0 0;
    background: var(--stripes) var(--host);
    color: var(--on-host);
  }

  .name {
    flex: 1;
    min-width: 0;
  }

  .name :global(:is(.title, h2)) {
    font: 400 1.05rem/1.25 var(--font-display);
  }

  .title,
  .name :global(h2) {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* A name with something beside it needs the room of the dots before it gets shorter. */
  .play .name {
    flex-basis: auto;
  }

  .more {
    flex: none;
    font-size: 0.85rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  /* As many as there is room for, since the others are in a line that can't be seen. */
  .dots {
    display: flex;
    flex: 0 1000000 auto;
    flex-wrap: wrap;
    gap: 5px;
    height: 11px;
    min-width: 0;
    overflow: hidden;
  }

  /* The first of a line stays there, whatever its size. */
  .dots::before {
    width: 0;
    height: 11px;
    margin-right: -5px;
    content: '';
  }

  .dots b {
    width: 11px;
    height: 11px;
    border: 2px solid var(--stroke);
    border-radius: 50%;
    background: var(--surface);
  }

  .dots b:first-child {
    background: var(--second);
  }

  .dots b:nth-child(2) {
    background: var(--host-soft);
  }
</style>
