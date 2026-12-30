<svelte:options namespace="svg" />

<path class="tongue" d="M4.500 0H8.200M8.200 0L9.800 -1.1M8.200 0L9.800 1.1" />
<circle class="rim" r="6" />
<circle class="skin" r="5.1" />
<ellipse class="white" cx="1.8" cy="-2.4" rx="1.5" ry="1.7" />
<ellipse class="white" cx="1.8" cy="2.4" rx="1.5" ry="1.7" />
<circle class="eye" cx="2.4" cy="-2.4" r="0.95" />
<circle class="eye" cx="2.4" cy="2.4" r="0.95" />
<circle class="blush" cx="-1" cy="-3.300" r="0.9" />
<circle class="blush" cx="-1" cy="3.300" r="0.9" />

<style>
  .tongue {
    fill: none;
    stroke: #e5334b;
    stroke-linecap: round;
    stroke-width: 0.9;
  }

  .rim {
    fill: var(--stroke);
  }

  .skin {
    fill: var(--host-soft);
  }

  .white {
    fill: #fff;
  }

  .eye {
    fill: #11183c;
  }

  .blush {
    fill: #ff8fa3;
    opacity: 0.85;
  }
</style>
