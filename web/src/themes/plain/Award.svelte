<script lang="ts">
  let { face, got }: { face: string; got: boolean } = $props()
</script>

<b class={{ got }}>{face}</b>

<style>
  b {
    display: grid;
    place-items: center;
    width: 5.5rem;
    height: 6.5rem;
    border: 2px dashed var(--line);
    color: var(--text-soft);
    font-size: 1.3rem;
  }

  .got {
    border: 4px solid var(--ink);
    color: var(--text);
  }
</style>
