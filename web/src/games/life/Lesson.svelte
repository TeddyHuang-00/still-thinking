<script lang="ts">
  import type { GameId } from '../../engine/protocol'

  /** Which of the three cards about the rules to draw. */
  let { card }: { card: number } = $props()

  const games: Partial<Record<string, GameId>> = { a: 'mines', b: 'tower', c: 'merge' }
  /** Cells in the colours of their games. The dashed one is just being born. */
  const lessons = [
    ['.....', '.aab.', '..b..', '.....'],
    ['.....', '.ab..', '.a+..', '.....'],
    ['.aa..', 'a..a.', '.aa.b', '...bb'],
  ]
  const cells = $derived(Array.from(lessons[card]!.join('')))
</script>

<div class="plot">
  {#each cells as cell, at (at)}
    {const game = $derived(cell === '+' ? 'mines' : games[cell])}
    <span
      class={{ alive: game, born: cell === '+' }}
      style:--colour={game ? `var(--${game}-accent)` : undefined}
    ></span>
  {/each}
</div>

<style>
  div {
    display: grid;
    grid-template-columns: repeat(5, 1.2rem);
    gap: var(--line-width);
    border: calc(var(--line-width) * 1.5) solid var(--outline);
    background: var(--line);
  }

  span {
    aspect-ratio: 1;
    background: var(--surface);
  }

  .alive {
    background: var(--colour);
  }

  .born {
    border: 0.14rem dashed var(--colour);
    background: var(--surface);
  }
</style>
