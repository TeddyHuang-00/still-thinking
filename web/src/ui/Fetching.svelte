<script lang="ts">
  import { text } from '../text'
  import { appearance } from '../themes/appearance.svelte'

  /** Most of the time, everything is there before anybody would wonder. */
  const PATIENCE_MS = 300

  let box = $state<HTMLElement>()

  $effect(() => {
    // On top of whatever is open, such as the menu.
    const timer = setTimeout(() => box?.showPopover(), appearance.failed ? 0 : PATIENCE_MS)
    return () => clearTimeout(timer)
  })
</script>

<div popover="manual" role="status" bind:this={box}>
  {#if appearance.failed}
    {text.fetching.failed}
  {:else}
    <label>
      {text.fetching.theme}
      <progress value={appearance.fetching ?? 1}></progress>
    </label>
  {/if}
</div>

<style>
  [popover] {
    inset: auto 0 calc(1.5rem + env(safe-area-inset-bottom));
    margin-inline: auto;
    padding: 0.6rem 1rem;
    border: var(--line-width) solid var(--outline);
    border-radius: var(--radius);
    background: var(--surface);
    color: var(--text);
    opacity: 0;
    transition:
      opacity 180ms ease-out,
      display 180ms allow-discrete,
      overlay 180ms allow-discrete;
  }

  [popover]:popover-open {
    opacity: 1;
  }

  @starting-style {
    [popover]:popover-open {
      opacity: 0;
    }
  }

  label {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }

  progress {
    appearance: none;
    width: 9rem;
    height: 0.375rem;
    border: 0;
    border-radius: 99px;
    background: var(--line);
    overflow: hidden;
  }

  progress::-webkit-progress-bar {
    background: var(--line);
  }

  progress::-webkit-progress-value {
    border-radius: 99px;
    background: var(--text);
    transition: inline-size 160ms ease-out;
  }

  progress::-moz-progress-bar {
    border-radius: 99px;
    background: var(--text);
  }
</style>
