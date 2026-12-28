<script lang="ts">
  let { face, got }: { face: string; got: boolean } = $props()

  const wide = $derived(face.match(/[ァ-ヶ]/g)?.length ?? 0)
  const length = $derived(Math.max(2, [...face].length + 0.6 * wide))
</script>

<b class={{ got }} style:--length={length}>{face}</b>

<style>
  b {
    display: grid;
    place-items: center;
    width: 5.5rem;
    height: 6.5rem;
    overflow: hidden;
    border: 1px dashed var(--line);
    color: var(--text-soft);
    font: 400 min(2rem, 8.5rem / var(--length)) / 1 var(--font-body);
    white-space: nowrap;
  }

  .got {
    border: 3px double var(--text);
    background: var(--surface);
    color: var(--mines-accent);
  }
</style>
