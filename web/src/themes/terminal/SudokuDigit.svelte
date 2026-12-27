<script lang="ts">
  let { digit, given }: { digit: number; given: boolean } = $props()
</script>

<span class={{ given }}>{digit}</span>

<style>
  span {
    color: var(--sudoku-accent);
    font: 500 calc(var(--cell) * 0.55) / 1 var(--font-body);
  }

  .given {
    color: var(--text);
    font-weight: 800;
  }
</style>
