<script lang="ts">
  import type { Face } from '../../games/nonogram/squares'

  let { face, done }: { face: Face; done: boolean } = $props()
</script>

{#if face === 'ink'}
  <span class={['ink', { done }]}></span>
{:else if face !== 'blank' && !done}
  <svg class={face} viewBox="0 0 24 24"><path d="M7 7l10 10M17 7L7 17" /></svg>
{/if}

<style>
  .ink {
    position: absolute;
    inset: 1px;
    border-radius: 2px;
    background: var(--nonogram-accent);
  }

  .done {
    inset: 0;
    border-radius: 0;
  }

  svg {
    position: absolute;
    inset: 0;
    fill: none;
    stroke: var(--text-soft);
    stroke-linecap: round;
    stroke-width: 2;
  }

  .guess {
    stroke-dasharray: 1 3.5;
  }

  .slip {
    stroke: var(--danger);
    stroke-width: 3.5;
  }
</style>
