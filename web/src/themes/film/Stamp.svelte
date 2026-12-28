<script lang="ts">
  let { text }: { text: string } = $props()
</script>

<!-- Chosen, with a ring in wax pencil around it -->
<span>
  <b>{text}</b>
</span>

<style>
  span {
    position: relative;
    display: grid;
    place-items: center;
    padding: 0.45em 1.15em 0.5em;
    background: var(--print);
    box-shadow:
      0 0 0 1px var(--print-edge),
      0 8px 18px rgb(0 0 0 / 45%);
    font-size: 2.1rem;
    rotate: -4deg;
    transition:
      scale 320ms cubic-bezier(0.23, 1, 0.32, 1) var(--stamp-delay, 0ms),
      opacity 120ms ease-out var(--stamp-delay, 0ms);

    @starting-style {
      opacity: 0;
      scale: 1.12;
    }
  }

  span::after {
    position: absolute;
    inset: 0.12em 0.3em;
    background: var(--wax-print);
    mask: url('./materials/ring.svg') 0 0 / 100% 100% no-repeat;
    content: '';
  }

  b {
    color: var(--wax-print);
    font: 400 1em/1.1 var(--pen);
  }

  @media (prefers-reduced-motion: reduce) {
    span {
      transition-property: opacity;
    }
  }
</style>
