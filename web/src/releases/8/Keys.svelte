<script lang="ts">
  const keys = [
    ['H', 180, 'mines'],
    ['J', 90, 'merge'],
    ['K', -90, 'tower'],
    ['L', 0, 'snake'],
  ] as const
</script>

<!-- The Vim preset keeps the original arrows. -->
<div aria-hidden="true">
  {#each keys as [letter, angle, game], index (letter)}
    <span style:color="var(--{game}-accent)">
      <kbd style:--index={index}>{letter}</kbd>
      <svg viewBox="0 0 20 20" style:rotate="{angle}deg">
        <path d="M2 10H18M11 3L18 10L11 17" />
      </svg>
    </span>
  {/each}
</div>

<style>
  div {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 3cqi;
    height: 100%;
    background: var(--surface);
  }
  span {
    display: grid;
    justify-items: center;
    gap: 7cqi;
  }
  kbd {
    display: grid;
    place-items: center;
    width: 18cqi;
    aspect-ratio: 1;
    border: 0.85cqi solid currentColor;
    border-radius: var(--radius);
    background: var(--background);
    box-shadow: 0 2.2cqi 0 currentColor;
    font: 700 9cqi/1 var(--font-display);
  }
  svg {
    width: 10cqi;
    height: 10cqi;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
  }
  @media (prefers-reduced-motion: no-preference) {
    kbd {
      animation: press 4s calc(var(--index) * 0.55s) ease-in-out infinite;
    }
  }
  @keyframes press {
    0%,
    11%,
    100% {
      translate: 0;
    }
    4%,
    7% {
      translate: 0 1.6cqi;
      box-shadow: 0 0.6cqi 0 currentColor;
    }
  }
</style>
