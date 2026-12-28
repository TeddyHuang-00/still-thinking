<svelte:options namespace="svg" />

<path class="tongue" d="M4.500 0H8.200M8.200 0L9.800 -1.1M8.200 0L9.800 1.1" />
<circle class="rim" r="6.2" />
<circle class="ball" r="5.6" />
<ellipse class="light" cx="-1" cy="0" rx="3" ry="4" />
<circle class="white" cx="2" cy="-2.5" r="1.75" />
<circle class="white" cx="2" cy="2.5" r="1.75" />
<circle class="eye" cx="2.55" cy="-2.5" r="1" />
<circle class="eye" cx="2.55" cy="2.5" r="1" />

<style>
  .tongue {
    fill: none;
    stroke: #d0402a;
    stroke-linecap: round;
    stroke-width: 0.9;
  }

  .rim {
    fill: #b3761b;
  }

  .ball {
    fill: #efb23c;
  }

  .light {
    fill: #ffd980;
    opacity: 0.7;
  }

  .white {
    fill: #fffaf0;
  }

  .eye {
    fill: #2a1709;
  }
</style>
