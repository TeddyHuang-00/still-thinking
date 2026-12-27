<script lang="ts">
  let { text }: { text: string } = $props()
</script>

<span><b aria-hidden="true">✓</b> {text}</span>

<style>
  span {
    display: inline-block;
    padding: 0.4em 0.9em;
    border: 1px solid var(--accent);
    border-radius: 99rem;
    background: var(--surface);
    color: var(--accent);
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
