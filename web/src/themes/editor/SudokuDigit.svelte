<script lang="ts">
  let { digit, given }: { digit: number; given: boolean } = $props()
</script>

<span class={{ given }}>{digit}</span>

<style>
  span {
    color: var(--sudoku-accent);
    font: 400 calc(var(--cell) * 0.52) / 1 var(--mono);
  }

  .given {
    color: var(--text);
    font-weight: 700;
  }
</style>
