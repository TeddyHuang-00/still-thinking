<script lang="ts">
  /** Which of the three cards about the rules to draw. */
  let { card }: { card: number } = $props()

  /** Discs of the player and of the others, and where the next one goes. */
  const lessons = [
    ['+oox.', '.o...', '..x..'],
    ['xxxx.', '.x...', '..x..'],
    ['xxxox', 'xxoxx', 'oxxxo'],
  ]
  const cells = $derived(Array.from(lessons[card]!.join('')))
</script>

<div class="turf">
  {#each cells as cell, at (at)}
    <span class={{ you: cell === 'x', them: cell === 'o', next: cell === '+' }}></span>
  {/each}
</div>

<style>
  div {
    display: grid;
    grid-template-columns: repeat(5, 1.4rem);
    gap: var(--line-width);
    border: calc(var(--line-width) * 1.5) solid var(--outline);
    background: var(--line);
  }

  span {
    display: grid;
    place-items: center;
    aspect-ratio: 1;
    background: var(--surface);
  }

  span::before {
    width: 78%;
    aspect-ratio: 1;
    border-radius: 50%;
  }

  .you::before,
  .them::before,
  .next::before {
    border: var(--disc-rim, 0.12rem) solid var(--disc-edge, var(--text));
    background: var(--material, none), var(--face);
    box-shadow: var(--disc-shadow, none);
    content: '';
  }

  .you {
    --face: var(--full, var(--text));
  }

  .them {
    --face: var(--pale, var(--surface));
  }

  .next::before {
    border: 0.12rem dashed var(--text);
    background: none;
    box-shadow: none;
  }
</style>
