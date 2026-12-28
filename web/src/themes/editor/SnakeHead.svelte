<svelte:options namespace="svg" />

<rect x="-4" y="-4" width="8" height="8" rx="2" />
<circle cx="1" cy="-1.7" r="0.9" />
<circle cx="1" cy="1.7" r="0.9" />

<style>
  rect {
    fill: var(--snake-accent);
  }

  circle {
    fill: var(--snake-on-accent);
  }
</style>
