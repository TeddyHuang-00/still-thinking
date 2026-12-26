<svelte:options namespace="svg" />

<path class="tongue" d="M4 0H7L8.6 -1.2M7 0L8.6 1.2" />
<path
  class="head"
  d="M-3 -4.2H1C3.6 -4.2 5.4 -2.2 5.4 0S3.6 4.2 1 4.2H-3C-4.4 4.2 -5 2 -5 0S-4.4 -4.2 -3 -4.2Z"
/>
<circle cx="1.6" cy="-2" r="1.05" />
<circle cx="1.6" cy="2" r="1.05" />

<style>
  .head {
    fill: var(--snake-accent);
  }

  .tongue {
    fill: none;
    stroke: var(--text);
    stroke-linecap: round;
    stroke-width: 0.7;
  }

  circle {
    fill: var(--snake-on-accent);
  }
</style>
