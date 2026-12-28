<svelte:options namespace="svg" />

<circle r="4.4" />
<path d="M-1.3 -2.1L1.9 0L-1.3 2.1Z" />

<style>
  circle {
    fill: var(--dot);
    stroke: var(--trail);
    stroke-width: 0.8;
  }

  path {
    fill: white;
    stroke: white;
    stroke-linejoin: round;
    stroke-width: 0.5;
  }
</style>
