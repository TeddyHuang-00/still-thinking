<script lang="ts">
  let { digit, given }: { digit: number; given: boolean } = $props()
</script>

<span class={{ given }}>{digit}</span>

<style>
  span {
    color: var(--sudoku-accent);
    text-decoration: underline 1px;
    text-underline-offset: 0.12em;
    font: 400 calc(var(--cell) * 0.76) / 1 var(--font-body);
  }

  .given {
    color: var(--text);
    text-decoration: none;
  }
</style>
