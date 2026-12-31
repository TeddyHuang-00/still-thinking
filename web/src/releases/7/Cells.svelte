<script lang="ts">
  /** The four forms of a glider. After the last one, it is one square further down and right. */
  const forms = [
    ['.#..', '..#.', '###.'],
    ['....', '#.#.', '.##.', '.#..'],
    ['....', '..#.', '#.#.', '.##.'],
    ['....', '.#..', '..##', '.##.'],
  ]
  const cells = (form: string[]) =>
    form.flatMap((row, y) => Array.from(row, (cell, x) => (cell === '#' ? { x, y } : [])).flat())
</script>

<!-- Five cells make their way through the picture. -->
<div aria-hidden="true">
  <svg viewBox="0 0 4 4">
    {#each forms as form, at (at)}
      <g style:--at={at}>
        {#each cells(form) as { x, y } (`${x} ${y}`)}
          <rect x={x + 0.08} y={y + 0.08} width="0.84" height="0.84" />
        {/each}
      </g>
    {/each}
  </svg>
</div>

<style>
  div {
    --cell: 5cqi;

    position: relative;
    height: 100%;
    background:
      linear-gradient(var(--line) 1px, transparent 1px) 0 0 / var(--cell) var(--cell),
      linear-gradient(90deg, var(--line) 1px, var(--surface) 1px) 0 0 / var(--cell) var(--cell);
    overflow: hidden;
  }

  svg {
    position: absolute;
    top: calc(-4 * var(--cell));
    left: calc(3 * var(--cell));
    width: calc(4 * var(--cell));
    height: calc(4 * var(--cell));
    fill: var(--snake-accent);
    animation: fly 14.4s -4.5s steps(16) infinite;
  }

  g {
    opacity: 0;
    animation: live 0.9s calc(var(--at) * 0.225s - 0.9s) step-end infinite;
  }

  @keyframes fly {
    to {
      translate: calc(16 * var(--cell)) calc(16 * var(--cell));
    }
  }

  @keyframes live {
    0% {
      opacity: 1;
    }

    25% {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    svg {
      top: calc(4 * var(--cell));
      left: calc(8 * var(--cell));
      animation: none;
    }

    g {
      animation: none;
    }

    g:first-child {
      opacity: 1;
    }
  }
</style>
