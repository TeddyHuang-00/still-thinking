<svelte:options namespace="svg" />

<script lang="ts">
  let { golden }: { golden?: number } = $props()

  /** The length of the ring around golden food. */
  const RING = 2 * Math.PI * 5
  /** Five points, and the dents between them. */
  const star = Array.from({ length: 10 }, (_, at) => {
    const [angle, far] = [(at * Math.PI) / 5 - Math.PI / 2, at % 2 ? 1.75 : 4]
    return `${(far * Math.cos(angle)).toFixed(2)} ${(far * Math.sin(angle)).toFixed(2)}`
  }).join('L')
</script>

{#if golden !== undefined}
  <circle r="5" stroke-dasharray="{RING * golden} {RING}" transform="rotate(-90)" />
{/if}
<path class={{ golden: golden !== undefined }} d="M{star}Z" />

<style>
  path {
    fill: white;
    stroke: var(--trail);
    stroke-linejoin: round;
    stroke-width: 0.8;
  }

  .golden {
    fill: var(--optimum);
  }

  circle {
    fill: none;
    stroke: var(--trail);
    stroke-linecap: round;
    stroke-width: 0.9;
  }
</style>
