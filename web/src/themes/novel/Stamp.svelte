<script lang="ts">
  import { itsHost } from '../hosted/chosen'

  let { text }: { text: string } = $props()
</script>

<!-- A ribbon from one side to the other, as at the end of a chapter -->
<span>
  <svg viewBox="0 0 24 24"><path d={itsHost().sign} /></svg>{text}
  <svg viewBox="0 0 24 24"><path d={itsHost().sign} /></svg>
</span>

<style>
  span {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.6em;
    min-width: min(17rem, 80vw);
    padding: 0.35em 2.6em 0.4em;
    background:
      var(--ribbon-gold), linear-gradient(90deg, transparent, var(--host) 18% 82%, transparent);
    color: var(--on-host);
    font: 700 min(1.9rem, 7.4vw) / 1.15 var(--font-display);
    white-space: nowrap;
    transition:
      scale 420ms cubic-bezier(0.23, 1, 0.32, 1) var(--stamp-delay, 0ms),
      opacity 200ms ease-out var(--stamp-delay, 0ms);

    @starting-style {
      opacity: 0;
      scale: 1.15 1;
    }
  }

  svg {
    flex: none;
    width: 0.6em;
    height: 0.6em;
    fill: var(--gold);
  }

  @media (prefers-reduced-motion: reduce) {
    span {
      transition-property: opacity;
    }
  }
</style>
