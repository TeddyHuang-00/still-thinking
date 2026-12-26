<svelte:options namespace="svg" />

<script lang="ts">
  let { golden }: { golden?: number } = $props()

  /** The length of the ring around golden food. */
  const RING = 2 * Math.PI * 4.6
</script>

{#if golden === undefined}
  <!-- An apple -->
  <path
    class="fruit"
    d="M0 -1.5C-1.2 -2.6 -3.7 -2.2 -3.7 0.7C-3.7 2.9 -2 4.4 -0.9 4.4C-0.4 4.4 -0.3 4.1 0 4.1S0.4 4.4 0.9 4.4C2 4.4 3.7 2.9 3.7 0.7C3.7 -2.2 1.2 -2.6 0 -1.5Z"
  />
  <path class="leaf" d="M0.3 -2.3C0.2 -3.9 1.4 -4.8 2.9 -4.7C2.9 -3.2 1.9 -2.2 0.3 -2.3Z" />
  <path class="shine" d="M-2.3 0.8C-2.4 -0.2 -1.9 -0.9 -1.2 -1" />
{:else}
  <circle class="time" r="4.6" stroke-dasharray="{RING * golden} {RING}" transform="rotate(-90)" />
  <path
    class="star"
    d="M0 -3.6L1.05 -1.35L3.45 -1.1L1.65 0.5L2.15 2.9L0 1.65L-2.15 2.9L-1.65 0.5L-3.45 -1.1L-1.05 -1.35Z"
  />
{/if}

<style>
  .fruit,
  .leaf,
  .star {
    fill: var(--text);
  }

  .shine,
  .time {
    fill: none;
    stroke: var(--text);
    stroke-linecap: round;
    stroke-width: 0.9;
  }

  .shine {
    stroke: var(--surface);
  }
</style>
