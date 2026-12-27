<svelte:options namespace="svg" />

<rect x="-4.4" y="-4.4" width="8.8" height="8.8" rx="2.4" />
<!-- It looks like a prompt. -->
<path d="M-1.6 -2.2L1.4 0L-1.6 2.2" />

<style>
  rect {
    fill: var(--snake-accent);
  }

  path {
    fill: none;
    stroke: var(--snake-on-accent);
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-width: 1.5;
  }
</style>
