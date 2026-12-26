<script lang="ts">
  import type { Face } from '../../games/nonogram/squares'

  let { face, done }: { face: Face; done: boolean } = $props()
  const marks: Record<Face, string> = { ink: '', empty: '×', guess: '·', slip: '!', blank: '' }
</script>

{#if face === 'ink'}
  <span class="ink"></span>
{:else if !done}
  <span class={face} data-mark={marks[face]}></span>
{/if}

<style>
  span {
    display: grid;
    place-items: center;
    font-size: calc(var(--cell) * 0.6);
    line-height: 1;
  }

  [data-mark]::before {
    content: attr(data-mark);
  }

  .ink {
    position: absolute;
    inset: 1px;
    background: var(--nonogram-accent);
  }

  .slip {
    color: var(--danger);
    font-weight: 700;
  }
</style>
