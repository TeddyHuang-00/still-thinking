<!-- The title of a pane, which folds it away. -->
<script lang="ts">
  import type { MenuWords } from '../../text/en/menu'
  import { menuWords } from '../../text/menu'
  import { appearance } from '../appearance.svelte'
  import Glyph from './Glyph.svelte'
  import { views } from './views.svelte'

  /** Panes are called differently in the two families of palettes. */
  type Pane = keyof MenuWords['looks']['editor']['panes']
  let { view, inIslands = view, title }: { view: Pane; inIslands?: Pane; title?: string } = $props()

  const open = $derived(views.isOpen(view))
  const name = $derived(
    title ??
      menuWords.looks.editor.panes[appearance.option('style') === 'islands' ? inIslands : view],
  )
</script>

<button type="button" class="fold" aria-expanded={open} onclick={() => views.toggle(view)}>
  <Glyph name="chevron" />{name}
</button>

<style>
  button {
    display: flex;
    flex: none;
    align-items: center;
    gap: calc(4 * var(--px));
    width: 100%;
    min-height: var(--head);
    padding: 0 calc(8 * var(--px)) 0 calc(6 * var(--px));
    border: 0;
    background: none;
    color: var(--text);
    font-size: var(--small);
    font-weight: 600;
    text-align: start;
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
  }

  button:focus-visible {
    outline-offset: -3px;
  }

  button :global(svg) {
    flex: none;
    width: calc(16 * var(--px));
    height: calc(16 * var(--px));
    color: var(--text-soft);
    transition: rotate 140ms cubic-bezier(0.23, 1, 0.32, 1);
  }

  [aria-expanded='false'] :global(svg) {
    rotate: -90deg;
  }

  @media (prefers-reduced-motion: reduce) {
    button :global(svg) {
      transition: none;
    }
  }
</style>
