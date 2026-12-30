<svelte:options namespace="svg" />

<script lang="ts">
  let { golden }: { golden?: number } = $props()

  /** The length of the ring around golden food. */
  const RING = 2 * Math.PI * 5.4
</script>

{#if golden === undefined}
  <!-- A heart, as viewers send them -->
  <path
    class="heart"
    d="M0 4.200C-6.200 0.200 -4.600 -4.300 -1.900 -4.100Q-0.500 -4 0 -2.700Q0.500 -4 1.900 -4.100C4.600 -4.300 6.200 0.200 0 4.200Z"
  />
  <ellipse class="gleam" cx="-2.200" cy="-2" rx="0.8" ry="1.1" transform="rotate(30 -2.200 -2)" />
{:else}
  <circle class="time" r="5.4" stroke-dasharray="{RING * golden} {RING}" transform="rotate(-90)" />
  <path
    class="star"
    d="M0 -4.300L1.250 -1.700L4.100 -1.300L2.050 0.700L2.550 3.500L0 2.150L-2.550 3.500L-2.050 0.700L-4.100 -1.300L-1.250 -1.700Z"
  />
{/if}

<style>
  .heart,
  .star {
    stroke: var(--stroke);
    stroke-linejoin: round;
    stroke-width: 0.8;
  }

  .heart {
    fill: #f0506a;
  }

  .star {
    fill: #ffcf4a;
  }

  .gleam {
    fill: #fff;
    opacity: 0.85;
  }

  .time {
    fill: none;
    stroke: var(--second);
    stroke-linecap: round;
    stroke-width: 1.1;
  }
</style>
