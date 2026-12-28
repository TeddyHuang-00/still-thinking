<script lang="ts">
  let { face, got }: { face: string; got: boolean } = $props()

  const length = $derived(Math.max(2, [...face].length))
</script>

<!-- A slide in its mount, or an empty one -->
<span class={{ got }} style:--length={length}><b>{face}</b></span>

<style>
  span {
    display: grid;
    place-items: center;
    box-sizing: border-box;
    width: 5.5rem;
    height: 6.5rem;
  }

  b {
    display: grid;
    place-items: center;
    box-sizing: border-box;
    width: 5.2rem;
    height: 5.2rem;
    border: 1px dashed var(--line);
    border-radius: 5px;
    color: var(--text-soft);
    font: 600 min(1.75rem, 4.2rem / var(--length)) / 1 var(--font-display);
    white-space: nowrap;
  }

  .got b {
    position: relative;
    isolation: isolate;
    border: 0;
    background: var(--mount);
    box-shadow:
      inset 0 0 0 1px var(--mount-edge),
      0 2px 4px rgb(0 0 0 / 40%);
    color: #fff;
    text-shadow: 0 1px 2px rgb(0 0 0 / 65%);
  }

  /* The picture in the window, darker towards its corners */
  .got b::before {
    position: absolute;
    z-index: -1;
    inset: 1rem 0.5rem;
    border-radius: 3px;
    background:
      radial-gradient(farthest-corner at 50% 45%, transparent 40%, rgb(0 0 0 / 50%)),
      linear-gradient(transparent 62%, rgb(0 0 0 / 38%) 62%), var(--slide, var(--ink));
    box-shadow: 0 0 0 1px rgb(0 0 0 / 45%);
    content: '';
  }

  /* A dot shows which way up it belongs. */
  .got b::after {
    position: absolute;
    bottom: 0.32rem;
    left: 0.45rem;
    width: 0.34rem;
    height: 0.34rem;
    border-radius: 50%;
    background: var(--wax);
    content: '';
  }
</style>
