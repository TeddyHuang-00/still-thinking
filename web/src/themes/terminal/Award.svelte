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
    border-radius: 10px;
    color: var(--text-soft);
    font: 700 min(1.7rem, 7.6rem / var(--length)) / 1 var(--font-body);
    white-space: nowrap;
  }

  .got {
    border: 1px solid var(--ink);
    background: color-mix(in srgb, var(--ink) 16%, var(--surface));
    color: var(--ink);
  }
</style>
