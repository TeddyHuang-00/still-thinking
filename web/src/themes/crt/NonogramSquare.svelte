<script lang="ts">
  import type { Face } from '../../games/nonogram/squares'

  let { face, done }: { face: Face; done: boolean } = $props()

  const signs: Record<Face, string> = { ink: '', blank: '', empty: 'x', guess: '.', slip: 'X' }
</script>

{#if face === 'ink'}
  <span class={['ink', { done }]}></span>
{:else if face !== 'blank' && !done}
  <span class={face}>{signs[face]}</span>
{/if}

<style>
  span {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    color: var(--text-soft);
    font: 400 calc(var(--cell) * 0.7) / 1 var(--font-body);
  }

  .ink {
    inset: 1px;
    background: var(--nonogram-accent);
  }

  .done {
    inset: 0;
  }

  .slip {
    color: var(--danger);
  }
</style>
