<script lang="ts">
  let { text }: { text: string } = $props()
</script>

<span>
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <circle cx="8" cy="8" r="7" /><path d="M4.8 8.300l2.2 2.2 4.2-4.7" />
  </svg>
  {text}
</span>

<style>
  span {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 0.6em;
    padding: 0.6em 1.1em 0.6em 0.8em;
    border: 1px solid var(--outline);
    border-radius: 8px;
    background: var(--background);
    box-shadow: var(--lift);
    color: var(--text);
    font: 500 1.1rem/1.2 var(--font-body);
    transition:
      translate 220ms cubic-bezier(0.23, 1, 0.32, 1) var(--stamp-delay, 0ms),
      opacity 120ms ease-out var(--stamp-delay, 0ms);

    @starting-style {
      opacity: 0;
      translate: 0 0.5rem;
    }
  }

  svg {
    width: 1.25em;
    height: 1.25em;
  }

  circle {
    fill: var(--mines-accent);
  }

  path {
    fill: none;
    stroke: var(--mines-on-accent);
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-width: 1.5;
  }

  @media (prefers-reduced-motion: reduce) {
    span {
      transition-property: opacity;
    }
  }
</style>
