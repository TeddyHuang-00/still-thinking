<svelte:options namespace="svg" />

<script lang="ts">
  import { petals } from './flowers'

  let { golden }: { golden?: number } = $props()

  /** The length of the ring around golden food. */
  const RING = 2 * Math.PI * 5.6
</script>

{#if golden === undefined}
  <!-- A strawberry -->
  <path
    class="fruit"
    d="M0 5C-3 3.6 -4.3 0.8 -3.9 -1.2C-3.5 -3.1 -1.4 -3.3 0 -2.7C1.4 -3.3 3.5 -3.1 3.9 -1.2C4.3 0.8 3 3.6 0 5Z"
  />
  <path class="seeds" d="M-1.9 -0.2h.01M0 1.2h.01M1.9 -0.2h.01M-1.2 2.6h.01M1.2 2.6h.01" />
  <path
    class="leaf"
    d="M0 -2.2Q-1.2 -3.8 -3.2 -3.3Q-2.2 -1.7 0 -2.2Q-0.8 -3.9 0.4 -5.2Q1.4 -3.7 0 -2.2Q1.2 -3.8 3.2 -3.3Q2.2 -1.7 0 -2.2Z"
  />
{:else}
  <circle class="time" r="5.6" stroke-dasharray="{RING * golden} {RING}" transform="rotate(-90)" />
  <path class="gold" d={petals(6, 4.3, 1.9)} />
  <circle class="heart" r="1.4" />
{/if}

<style>
  .fruit {
    fill: #dc4437;
  }

  .seeds {
    fill: none;
    stroke: #ffe3a3;
    stroke-linecap: round;
    stroke-width: 0.75;
  }

  .leaf {
    fill: var(--leaf);
  }

  .gold {
    fill: #f7b92f;
  }

  .heart {
    fill: #8a4b1c;
  }

  .time {
    fill: none;
    stroke: #e08f1c;
    stroke-linecap: round;
    stroke-width: 1;
  }
</style>
