<script lang="ts">
  import type { Snippet } from 'svelte'
  import { tale } from '../../text/tale'

  /** What every bot plays is a scene. */
  let { at, children }: { at: number; children: Snippet } = $props()
</script>

<div>
  {@render children()}
  <p>{tale.scene(at + 1)}</p>
</div>

<style>
  p {
    max-width: none;
    margin: 0.35rem 0 0;
    overflow: hidden;
    color: var(--text-soft);
    font-size: 0.8rem;
    font-weight: 600;
    text-align: center;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
