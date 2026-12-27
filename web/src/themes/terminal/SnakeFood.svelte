<svelte:options namespace="svg" />

<script lang="ts">
  let { golden }: { golden?: number } = $props()

  /** The length of the ring around golden food. */
  const RING = 2 * Math.PI * 4.4
</script>

{#if golden === undefined}
  <circle class="full" r="2.6" />
{:else}
  <circle class="time" r="4.4" stroke-dasharray="{RING * golden} {RING}" transform="rotate(-90)" />
  <path class="full" d="M0 -3L3 0L0 3L-3 0Z" />
{/if}

<style>
  .full {
    fill: var(--text);
  }

  .time {
    fill: none;
    stroke: var(--text);
    stroke-linecap: round;
    stroke-width: 0.8;
  }
</style>
