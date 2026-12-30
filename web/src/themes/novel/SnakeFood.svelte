<svelte:options namespace="svg" />

<script lang="ts">
  let { golden }: { golden?: number } = $props()

  /** The length of the ring around golden food. */
  const RING = 2 * Math.PI * 5.4
</script>

{#if golden === undefined}
  <!-- A cut stone -->
  <path class="stone" d="M-4 -1.200L-2 -3.800H2L4 -1.200L0 4.200Z" />
  <path class="facets" d="M-4 -1.200H4M-1.600 -1.200L0 4.200L1.600 -1.200L0 -3.800Z" />
{:else}
  <circle
    class="time"
    r="5.400"
    stroke-dasharray="{RING * golden} {RING}"
    transform="rotate(-90)"
  />
  <path
    class="star"
    d="M0 -4.600Q0.500 -0.500 4.600 0Q0.500 0.500 0 4.600Q-0.500 0.500 -4.600 0Q-0.500 -0.500 0 -4.600Z"
  />
{/if}

<style>
  .stone {
    fill: #c93b52;
    stroke: var(--gold);
    stroke-linejoin: round;
    stroke-width: 0.7;
  }

  .facets {
    fill: rgb(255 255 255 / 18%);
    stroke: rgb(255 255 255 / 55%);
    stroke-linejoin: round;
    stroke-width: 0.35;
  }

  .star {
    fill: var(--gold);
    stroke: var(--rim);
    stroke-linejoin: round;
    stroke-width: 0.5;
  }

  .time {
    fill: none;
    stroke: var(--gold);
    stroke-linecap: round;
    stroke-width: 0.9;
  }
</style>
