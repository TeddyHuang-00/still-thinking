<svelte:options namespace="svg" />

<script lang="ts">
  let { way }: { way: string } = $props()
</script>

<!-- A strip of film, with a frame in every cell -->

<path class="edge" d={way} />
<path class="film" d={way} />

<path class="holes" d={way} />
<path class="between" d={way} />
<path class="frame" d={way} />
<path class="frame light" d={way} />

<style>
  path {
    fill: none;
    stroke-linejoin: round;
  }

  .edge {
    stroke: var(--strip-edge);
    stroke-linecap: square;
    stroke-width: 9;
  }

  .film {
    stroke: var(--strip);
    stroke-linecap: square;
    stroke-width: 8.2;
  }

  /* Four to a frame. What is left of them are the two rows along the sides. */
  .holes {
    stroke: var(--hole);
    stroke-dasharray: 1.3 1.2;
    stroke-dashoffset: 0.65px;
    stroke-width: 7.2;
  }

  .between {
    stroke: var(--strip);
    stroke-linecap: square;
    stroke-width: 5.2;
  }

  .frame {
    stroke: var(--frame);
    stroke-dasharray: 7.6 2.4;
    stroke-dashoffset: 3.8px;
    stroke-width: 4.4;
  }

  .light {
    stroke: var(--frame-light);
    stroke-width: 1.9;
  }
</style>
