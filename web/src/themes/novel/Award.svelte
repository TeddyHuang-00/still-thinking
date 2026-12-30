<script lang="ts">
  let { face, got }: { face: string; got: boolean } = $props()

  const length = $derived(Math.max(2, [...face].length))
</script>

<!-- A card with cut corners. Those still to come are only an outline. -->
<span class={{ got }} style:--length={length}><b>{face}</b></span>

<style>
  span {
    display: grid;
    place-items: center;
    box-sizing: border-box;
    width: 5.5rem;
    height: 6.5rem;
    padding: 0.45rem 0.35rem;
  }

  b {
    display: grid;
    place-items: center;
    width: 100%;
    height: 100%;
    border-image: var(--plate-slot);
    color: var(--text-soft);
    font: 700 min(1.7rem, 4.3rem / var(--length)) / 1 var(--font-display);
    white-space: nowrap;
  }

  /* The corners are those of a small plate. */
  .got b {
    background: var(--sheen), var(--ink);
    mask:
      radial-gradient(circle 7px at 0 0, transparent 6.5px, #000 7px) 0 0,
      radial-gradient(circle 7px at 100% 0, transparent 6.5px, #000 7px) 100% 0,
      radial-gradient(circle 7px at 0 100%, transparent 6.5px, #000 7px) 0 100%,
      radial-gradient(circle 7px at 100% 100%, transparent 6.5px, #000 7px) 100% 100%;
    mask-size: 51% 51%;
    mask-repeat: no-repeat;
    border-image: var(--line-small);
    color: var(--background);
  }

  :global(:root[data-mode='light']) .got b {
    color: #fff;
  }
</style>
