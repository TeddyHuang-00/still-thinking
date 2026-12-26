<script lang="ts">
  let { digit, given }: { digit: number; given: boolean } = $props()
</script>

<span class={{ given }}>{digit}</span>

<style>
  /* Printed digits are black, and those that were added have the spot colour. */
  span {
    color: var(--sudoku-accent);
    font: 600 calc(var(--cell) * 0.6) / 1 var(--font-display);
  }

  .given {
    color: var(--text);
    font-weight: 850;
  }
</style>
