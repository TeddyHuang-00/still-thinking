<svelte:options namespace="svg" />

<path class="tongue" d="M4.500 0H7.800M7.800 0L9.400 -1.100M7.800 0L9.400 1.100" />
<circle class="rim" r="5.800" />
<circle class="edge" r="5.200" />
<circle class="silk" r="4.400" />
<path class="crown" d="M-3.300 -2.200L-1 -1.300L-3 0L-1 1.300L-3.300 2.200Z" />
<ellipse class="white" cx="1.500" cy="-2.100" rx="1.300" ry="1.400" />
<ellipse class="white" cx="1.500" cy="2.100" rx="1.300" ry="1.400" />
<circle class="eye" cx="2" cy="-2.100" r="0.800" />
<circle class="eye" cx="2" cy="2.100" r="0.800" />

<style>
  .tongue {
    fill: none;
    stroke: #c93b52;
    stroke-linecap: round;
    stroke-width: 0.8;
  }

  .rim {
    fill: var(--rim);
  }

  .edge,
  .crown {
    fill: var(--gold);
  }

  .silk {
    fill: var(--host);
  }

  .white {
    fill: #fff;
  }

  .eye {
    fill: #14102a;
  }
</style>
