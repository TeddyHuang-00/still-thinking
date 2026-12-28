<svelte:options namespace="svg" />

<script lang="ts">
  let { golden }: { golden?: number } = $props()

  /** The length of the ring around golden food. */
  const RING = 2 * Math.PI * 4.5
</script>

{#if golden === undefined}
  <circle class="full" r="2.5" />
{:else}
  <circle class="time" r="4.5" stroke-dasharray="{RING * golden} {RING}" transform="rotate(-90)" />
  <!-- The bulb that knows how to go on. -->
  <path
    class="bulb"
    d="M-1 1.300C-1 0.6 -2 0.1 -2 -1.100A2 2 0 0 1 2 -1.100C2 0.1 1 0.6 1 1.300z"
  />
  <path class="base" d="M-0.9 2.300H0.9" />
{/if}

<style>
  .full {
    fill: var(--string);
  }

  .time {
    fill: none;
    stroke: var(--snake-accent);
    stroke-linecap: round;
    stroke-width: 0.6;
  }

  .bulb {
    fill: var(--snake-accent);
  }

  .base {
    fill: none;
    stroke: var(--text);
    stroke-linecap: round;
    stroke-width: 0.8;
  }
</style>
