<script lang="ts">
  let { text }: { text: string } = $props()
</script>

<span><b aria-hidden="true">✓</b> {text}</span>

<style>
  span {
    position: relative;
    display: inline-block;
    padding: 0.45em 1em;
    border-radius: 99rem;
    background: color-mix(in srgb, var(--surface) 72%, transparent);
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 0.3),
      inset 0 0 0 1px color-mix(in srgb, var(--accent) 55%, transparent),
      0 0 3.5rem color-mix(in srgb, var(--accent) 55%, transparent),
      0 0.8rem 2rem -0.6rem rgb(0 0 0 / 0.5);
    color: var(--accent);
    backdrop-filter: blur(10px) saturate(1.6);
    font: 700 1.25rem/1.2 var(--font-body);
    transition:
      scale 200ms cubic-bezier(0.23, 1, 0.32, 1) var(--stamp-delay, 0ms),
      opacity 120ms ease-out var(--stamp-delay, 0ms);

    @starting-style {
      opacity: 0;
      scale: 0.95;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    span {
      transition-property: opacity;
    }
  }
</style>
