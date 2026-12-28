<script lang="ts">
  let { text }: { text: string } = $props()
</script>

<!-- A paper ribbon, folded back at both ends -->
<span><i></i><b>{text}</b><i></i></span>

<style>
  span {
    display: inline-flex;
    filter: drop-shadow(1px 2px 0 var(--shade)) drop-shadow(2px 5px 3px var(--shade));
    rotate: -3deg;
    transition:
      scale 320ms cubic-bezier(0.34, 1.4, 0.64, 1) var(--stamp-delay, 0ms),
      opacity 120ms ease-out var(--stamp-delay, 0ms);

    @starting-style {
      opacity: 0;
      scale: 0.7;
    }
  }

  b {
    position: relative;
    z-index: 1;
    padding: 0.16em 0.7em 0.2em;
    background: var(--go);
    color: var(--on-go);
    font: 400 2.3rem/1.1 var(--font-display);
    letter-spacing: 0.02em;
  }

  /* The end hangs lower, and its dark corner is the back of the fold. */
  i {
    width: 1.9rem;
    margin: 0.55rem -0.8rem -0.55rem 0;
    background:
      linear-gradient(to top right, transparent 50%, rgb(0 0 0 / 50%) 51%) 100% 100% / 0.8rem
        0.55rem no-repeat,
      linear-gradient(rgb(0 0 0 / 16%) 0 0),
      var(--go);
    clip-path: polygon(
      0 0,
      calc(100% - 0.8rem) 0,
      100% 0,
      100% calc(100% - 0.55rem),
      calc(100% - 0.8rem) 100%,
      0 100%,
      0.6rem 50%
    );
  }

  i:last-child {
    margin: 0.55rem 0 -0.55rem -0.8rem;
    scale: -1 1;
  }

  @media (prefers-reduced-motion: reduce) {
    span {
      transition-property: opacity;
    }
  }
</style>
