<script lang="ts">
  let { digit, given }: { digit: number; given: boolean } = $props()
</script>

<!-- What the player writes leans, as if by hand, and has the colour of the host. -->
<span class={{ given }}>{digit}</span>

<style>
  span {
    color: var(--own, var(--host-ink));
    font: italic 700 calc(var(--cell) * 0.76) / 1 var(--font-display);
    -webkit-text-stroke: 0.015em;
  }

  .given {
    color: var(--text);
    font-style: normal;
  }
</style>
