<script lang="ts">
  let { face, got }: { face: string; got: boolean } = $props()

  const length = $derived(Math.max(2, [...face].length))
</script>

<!-- A sticker with a thick white edge -->
<span class={{ got }} style:--length={length}><b>{face}</b></span>

<style>
  span {
    display: grid;
    place-items: center;
    box-sizing: border-box;
    width: 5.5rem;
    height: 6.5rem;
    padding: 0.55rem 0.35rem;
  }

  b {
    display: grid;
    place-items: center;
    width: 100%;
    height: 100%;
    border: 2px dashed color-mix(in srgb, var(--text) 34%, transparent);
    border-radius: 1.4rem;
    color: var(--text-soft);
    font: 800 min(1.6rem, 4.1rem / var(--length)) / 1 var(--font-body);
    white-space: nowrap;
  }

  .got b {
    border: 4px solid #fff;
    background:
      radial-gradient(circle, rgb(255 255 255 / 26%) 1.6px, transparent 2px) 0 0 / 11px 11px,
      var(--ink);
    box-shadow:
      0 0 0 2px var(--stroke),
      0 4px 0 2px var(--shade);
    color: var(--background);
  }

  :global(:root[data-mode='light']) .got b {
    color: #fff;
  }
</style>
