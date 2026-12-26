<script lang="ts">
  let { path }: { path: string } = $props()
</script>

<svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>

<style>
  svg {
    display: block;
    width: 1.5rem;
    height: 1.5rem;
    fill: none;
    stroke: currentColor;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-width: 1.8;
  }
</style>
