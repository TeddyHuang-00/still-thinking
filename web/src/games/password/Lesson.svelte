<script lang="ts">
  import type { GameId } from '../../engine/protocol'
  import Icon from '../../ui/Icon.svelte'
  import { pageIcons } from '../../ui/icons'

  /** Which of the three cards about the rules to draw. */
  let { card }: { card: number } = $props()

  /** Games in their slots, and what is known about each: won, or right and near. */
  const lessons: { games: GameId[]; won?: number; right?: number; near?: number }[] = [
    { games: ['merge', 'mines', 'tower'] },
    { games: ['merge', 'mines', 'tower'], won: 2 },
    { games: ['merge', 'tower', 'mines'], right: 1, near: 2 },
  ]
  const { games, won, right, near } = $derived(lessons[card]!)
</script>

<!-- Themes draw marks in here as they do on the lock itself. -->
<div class="lock">
  {#each games as game, at (game)}
    <span
      class={{ won: won !== undefined && at < won }}
      style:--colour="var(--{game}-accent)"
      style:--on-colour="var(--{game}-on-accent)"
    >
      <Icon path={won !== undefined && at < won ? 'M5 12.5l5 5L19.5 7' : pageIcons[game]} />
    </span>
  {/each}
  {#if right !== undefined && near !== undefined}
    <p class="legend">
      {#each { length: right }, at (at)}<i class="right"></i>{/each}
      {#each { length: near }, at (at)}<i class="near"></i>{/each}
    </p>
  {/if}
</div>

<style>
  div {
    display: grid;
    grid-template-columns: repeat(3, 2rem);
    justify-items: center;
    gap: 0.5rem 0.35rem;
  }

  span {
    display: grid;
    place-items: center;
    width: 2rem;
    height: 2rem;
    border: calc(var(--line-width) * 1.5) solid var(--colour);
    border-radius: var(--radius);
    color: var(--colour);
  }

  .won {
    background: var(--colour);
    color: var(--on-colour);
  }

  span :global(svg) {
    width: 1.3rem;
    height: 1.3rem;
  }

  p {
    display: flex;
    grid-column: 1 / -1;
    gap: 0.35rem;
  }

  i {
    width: round(var(--pip, 0.75rem), 1px);
    height: round(var(--pip, 0.75rem), 1px);
    border: 0.16rem solid var(--text);
    border-radius: 50%;
  }

  .right {
    background: var(--text);
  }
</style>
