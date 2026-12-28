<script lang="ts">
  let { text }: { text: string } = $props()
</script>

<!-- A paper ribbon -->
<span><b>{text}</b></span>

<style>
  span {
    display: inline-block;
    filter: drop-shadow(0 3px 5px var(--shade));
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
    display: block;
    padding: 0.22em 1.15em 0.26em;
    background: var(--go);
    color: var(--on-go);
    font: 600 2rem/1.1 var(--font-display);
    clip-path: polygon(0 0, 100% 0, calc(100% - 0.5em) 50%, 100% 100%, 0 100%, 0.5em 50%);
  }

  @media (prefers-reduced-motion: reduce) {
    span {
      transition-property: opacity;
    }
  }
</style>
