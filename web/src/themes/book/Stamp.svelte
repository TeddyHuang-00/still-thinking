<script lang="ts">
  let { text }: { text: string } = $props()
</script>

<span>{text}</span>

<style>
  span {
    display: inline-block;
    padding: 0.05em 0.4em 0.12em;
    border: 0.09em solid currentColor;
    border-radius: 0.14em;
    background: var(--background);
    color: var(--accent);
    font: 900 2.4rem/1.1 var(--font-display);
    rotate: -7deg;
    transition:
      scale 220ms cubic-bezier(0.23, 1, 0.32, 1) var(--stamp-delay, 0ms),
      opacity 120ms ease-out var(--stamp-delay, 0ms);

    /* Comes down onto the page like a rubber stamp. */
    @starting-style {
      opacity: 0;
      scale: 1.35;
    }
  }

  /* A phone has no room for it to come from so far above. */
  @media (max-width: 30rem) {
    span {
      @starting-style {
        scale: 1.12;
      }
    }
  }

  @media (prefers-reduced-motion: reduce) {
    span {
      transition-property: opacity;
    }
  }
</style>
