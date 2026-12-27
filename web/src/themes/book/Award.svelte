<script lang="ts">
  let { face, got }: { face: string; got: boolean } = $props()
</script>

<!-- A postage stamp, or the outline of its place in the album -->
<span class={{ got }} style:--length={Math.max(2, [...face].length)}>
  <span><b>{face}</b></span>
</span>

<style>
  span {
    display: block;
    width: 5.5rem;
    height: 6.5rem;
  }

  .got {
    filter: drop-shadow(0 1px 1px color-mix(in srgb, black 45%, transparent));
  }

  span > span {
    --hole: 0.5rem;

    display: grid;
    padding: 0.55rem;
  }

  /* Paper with holes along its edges, where it was torn from the sheet */
  .got > span {
    background: white;
    mask:
      linear-gradient(black 0 0) center / calc(100% - var(--hole)) calc(100% - var(--hole))
        no-repeat,
      radial-gradient(circle at center, transparent 0.15rem, black 0.17rem) calc(var(--hole) / -2)
        calc(var(--hole) / -2) / var(--hole) var(--hole);
  }

  b {
    display: grid;
    place-items: center;
    overflow: hidden;
    border: 1px dashed var(--line);
    color: var(--text-soft);
    font: 900 min(2rem, 5rem / var(--length)) / 1 var(--font-display);
    letter-spacing: -0.02em;
    white-space: nowrap;
  }

  .got b {
    /* Ink is as dark at night as by day. */
    --print: light-dark(
      color-mix(in srgb, var(--ink) 78%, black),
      color-mix(in srgb, var(--ink) 45%, black)
    );
    --shade: color-mix(in srgb, white 12%, transparent);

    border: 0;
    outline: 1px solid color-mix(in srgb, white 65%, transparent);
    outline-offset: -4px;
    background:
      repeating-linear-gradient(135deg, transparent 0 3px, var(--shade) 3px 4px), var(--print);
    color: white;
  }
</style>
