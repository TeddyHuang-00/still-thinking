<script lang="ts">
  import Icon from '../../ui/Icon.svelte'
  import { pageIcons } from '../../ui/icons'

  const games = ['mines', 'snake', 'tower'] as const
</script>

<!-- One game after another drops into its place. -->
<div aria-hidden="true">
  {#each games as game, at (game)}
    <span style:--accent="var(--{game}-accent)">
      <i style:--at={at}><Icon path={pageIcons[game]} /></i>
    </span>
  {/each}
</div>

<style>
  div {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4cqi;
    height: 100%;
    background: var(--surface);
  }

  span {
    width: 20cqi;
    aspect-ratio: 4 / 5;
    border: 0.6cqi dashed var(--text-soft);
    border-radius: var(--radius);
  }

  i {
    display: grid;
    place-items: center;
    height: calc(100% + 1.2cqi);
    margin: -0.6cqi;
    border: 0.8cqi solid var(--accent);
    border-radius: inherit;
    background: var(--background);
    color: var(--accent);
    animation: drop 6s calc(var(--at) * 0.5s) cubic-bezier(0.23, 1, 0.32, 1) infinite both;
  }

  i > :global(svg) {
    width: 11cqi;
    height: 11cqi;
  }

  @keyframes drop {
    0% {
      translate: 0 -6cqi;
      opacity: 0;
    }

    8%,
    78% {
      translate: 0;
      opacity: 1;
    }

    86%,
    100% {
      translate: 0;
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    i {
      animation: none;
    }
  }
</style>
