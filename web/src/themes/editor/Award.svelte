<script lang="ts">
  let { face, got }: { face: string; got: boolean } = $props()

  const length = $derived(Math.max(2, [...face].length))
</script>

<b class={{ got }} style:--length={length}>{face}</b>

<style>
  b {
    display: grid;
    place-items: center;
    width: 5.5rem;
    height: 6.5rem;
    overflow: hidden;
    border: 1px dashed var(--outline);
    border-radius: 8px;
    color: var(--text-soft);
    font: 600 min(1.7rem, 7.6rem / var(--length)) / 1 var(--mono);
    white-space: nowrap;
  }

  .got {
    border: 1px solid color-mix(in srgb, var(--ink) 55%, var(--surface));
    background: color-mix(in srgb, var(--ink) 11%, var(--surface));
    color: var(--ink);
  }
</style>
