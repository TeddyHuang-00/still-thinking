<svelte:options namespace="svg" />

<script lang="ts">
  let { golden }: { golden?: number } = $props()

  /** The length of the ring around golden food. */
  const RING = 2 * Math.PI * 5.6
</script>

{#if golden === undefined}
  <!-- An apple of wood -->
  <ellipse class="shade" cx="0.8" cy="1.9" rx="4" ry="3.5" />
  <path
    class="apple"
    d="M0 -2.6C1.600 -3.7 4.2 -2.9 4.2 0.2C4.200 2.7 2.4 4.6 1.2 4.6Q0 4.2 -1.2 4.6C-2.4 4.6 -4.2 2.7 -4.2 0.2C-4.2 -2.9 -1.6 -3.7 0 -2.6Z"
  />
  <path class="stalk" d="M0 -2.4Q0 -4.2 1 -5" />
  <path class="leaf" d="M0.600 -4Q2 -5.9 4 -4.9Q2.900 -3.1 0.6 -4Z" />
  <ellipse class="gleam" cx="-2" cy="-0.9" rx="0.9" ry="1.4" transform="rotate(24 -2 -0.9)" />
{:else}
  <circle class="time" r="5.6" stroke-dasharray="{RING * golden} {RING}" transform="rotate(-90)" />
  <circle class="edge" r="4" />
  <circle class="coin" cy="-0.3" r="3.7" />
  <path
    class="star"
    d="M0 -2.9L0.780 -1.37L2.470 -1.1L1.260 0.11L1.530 1.8L0 1.03L-1.53 1.8L-1.26 0.11L-2.47 -1.1L-0.78 -1.37Z"
  />
{/if}

<style>
  .shade {
    fill: rgb(6 16 10 / 34%);
  }

  .apple {
    fill: #d0402a;
  }

  .stalk {
    fill: none;
    stroke: #6b4022;
    stroke-linecap: round;
    stroke-width: 0.9;
  }

  .leaf {
    fill: #6fae5a;
  }

  .gleam {
    fill: #fff;
    opacity: 0.65;
  }

  .edge {
    fill: #b3761b;
  }

  .coin {
    fill: #f7c64a;
  }

  .star {
    fill: #fff3c4;
  }

  .time {
    fill: none;
    stroke: #ffd257;
    stroke-linecap: round;
    stroke-width: 0.9;
  }
</style>
