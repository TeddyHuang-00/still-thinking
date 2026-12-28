<script lang="ts">
  import type { Face } from '../../games/nonogram/squares'

  let { face, done }: { face: Face; done: boolean } = $props()
</script>

{#if face === 'ink'}
  <span class={['ink', { done }]}></span>
{:else if face !== 'blank' && !done}
  <svg class={face} viewBox="0 0 24 24"><path d="M8 8l8 8M16 8L8 16" /></svg>
{/if}

<style>
  .ink {
    position: absolute;
    inset: 1.5px;
    border-radius: 2.5px;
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
    stroke-width: 1.8;
  }

  .guess {
    stroke-dasharray: 1 3.5;
  }

  .slip {
    stroke: var(--danger);
    stroke-width: 3;
  }
</style>
