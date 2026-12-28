<script lang="ts">
  import type { Face } from '../../games/nonogram/squares'

  let { face, done }: { face: Face; done: boolean } = $props()
</script>

<!-- A board full of holes, and glossy pegs to put in -->
<span class={[face, { done }]}>
  {#if face === 'ink'}
    <i></i>
  {:else if face !== 'blank'}
    <svg viewBox="0 0 10 10">
      {#if face === 'guess'}<circle cx="5" cy="5" r="1.3" />{:else}<path
          d="M3.200 3.2L6.800 6.8M6.800 3.2L3.200 6.8"
        />{/if}
    </svg>
  {/if}
</span>

<style>
  span {
    position: absolute;
    inset: 0;
    display: grid;
    background: radial-gradient(circle, var(--drill) 13%, transparent 15%);
    transition: background-color 300ms ease;
  }

  i {
    margin: 4%;
    border-radius: 26%;
    background:
      radial-gradient(circle at 32% 26%, rgb(255 255 255 / 65%) 0 5%, transparent 24%),
      linear-gradient(160deg, rgb(255 255 255 / 22%), transparent 55%), var(--nonogram-accent);
    box-shadow:
      inset 0 -2px 0 rgb(0 0 0 / 26%),
      1px 2px 2px rgb(50 22 5 / 45%);
  }

  .done:not(.ink) {
    background: none;
  }

  svg {
    fill: none;
    stroke: var(--text-soft);
    stroke-linecap: round;
    stroke-width: 1.1;
    transition: opacity 300ms ease;
  }

  .fill svg,
  .cross svg {
    background: none;
  }

  .done svg {
    opacity: 0;
  }

  circle {
    fill: var(--text-soft);
    stroke: none;
  }

  .slip svg {
    stroke: var(--danger);
    stroke-width: 1.6;
  }
</style>
