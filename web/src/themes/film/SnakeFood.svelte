<svelte:options namespace="svg" />

<script lang="ts">
  let { golden }: { golden?: number } = $props()

  /** The length of the ring around golden food. */
  const RING = 2 * Math.PI * 6
</script>

<!-- Film lives on light. -->
{#if golden !== undefined}
  <circle class="time" r="6" stroke-dasharray="{RING * golden} {RING}" transform="rotate(-90)" />
{/if}
<g class={{ golden: golden !== undefined }}>
  <path
    class="rays"
    d="M0 -5.400V-4.4M4.600 -2.8L3.8 -2.300M-4.600 -2.8L-3.8 -2.300M5.300 1.300L4.4 1M-5.300 1.300L-4.4 1"
  />
  <circle class="bulb" cy="-0.5" r="3.3" />
  <path class="wire" d="M-1.300 -0.2L-0.5 -1.4L0.5 -1.4L1.3 -0.2M-0.5 -1.4V2M0.5 -1.4V2" />
  <path class="base" d="M-1.500 2.6H1.5V4.600Q0 5.8 -1.5 4.600Z" />
  <path class="thread" d="M-1.500 3.6H1.500" />
</g>

<style>
  .time {
    fill: none;
    stroke: var(--snake-accent);
    stroke-linecap: round;
    stroke-width: 0.9;
  }

  .bulb {
    fill: var(--glow);
    stroke: var(--glow-edge);
    stroke-width: 0.6;
  }

  .golden .bulb {
    fill: var(--glow-gold);
  }

  .rays,
  .wire,
  .thread {
    fill: none;
    stroke-linecap: round;
  }

  .rays {
    stroke: var(--glow-edge);
    stroke-width: 0.75;
  }

  .wire {
    stroke: var(--glow-edge);
    stroke-width: 0.45;
  }

  .base {
    fill: #6f6a62;
  }

  .thread {
    stroke: #c9c4ba;
    stroke-width: 0.5;
  }
</style>
