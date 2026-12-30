<script lang="ts">
  import { itsHost } from '../hosted/chosen'

  let { text }: { text: string } = $props()
</script>

<span>
  <svg viewBox="0 0 24 24"><path d={itsHost().sign} /></svg>{text}
</span>

<style>
  span {
    display: flex;
    align-items: center;
    gap: 0.35em;
    padding: 0.28em 0.8em 0.36em 0.6em;
    border: 3px solid var(--stroke);
    border-radius: 0.6em;
    background: var(--second);
    box-shadow: 0 6px 0 rgb(0 0 0 / 28%);
    color: var(--on-second);
    font: 400 1.9rem/1.1 var(--font-display);
    rotate: -4deg;
    transition:
      scale 320ms cubic-bezier(0.34, 1.4, 0.64, 1) var(--stamp-delay, 0ms),
      opacity 120ms ease-out var(--stamp-delay, 0ms);

    @starting-style {
      opacity: 0;
      scale: 0.7;
    }
  }

  svg {
    width: 0.9em;
    height: 0.9em;
    fill: currentColor;
  }

  @media (prefers-reduced-motion: reduce) {
    span {
      transition-property: opacity;
    }
  }
</style>
