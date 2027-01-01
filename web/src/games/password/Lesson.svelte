<script lang="ts">
  import type { GameId } from '../../engine/protocol'
  import Icon from '../../ui/Icon.svelte'
  import { pageIcons } from '../../ui/icons'

  /** Which of the three cards about the rules to draw. */
  let { card }: { card: number } = $props()

  /** Keep the same guess while the agents play and the lock answers. */
  const games: GameId[] = ['merge', 'mines', 'tower']
  const won = $derived(card === 1 ? 2 : 0)
</script>

<!-- Themes draw marks in here as they do on the lock itself. -->
<div class="lock">
  {#each games as game, at (game)}
    <span
      class={{ won: at < won }}
      style:--colour="var(--{game}-accent)"
      style:--on-colour="var(--{game}-on-accent)"
    >
      <Icon path={at < won ? 'M5 12.5l5 5L19.5 7' : pageIcons[game]} />
    </span>
  {/each}
  {#if card === 2}
    <p class="legend">
      <i class="right"></i>
      <i class="near"></i>
      <i class="near"></i>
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
