<script lang="ts">
  let { digit, given }: { digit: number; given: boolean } = $props()
</script>

<!-- Those that came with the puzzle are cut from paper, and the player's are planted. -->
<span class={{ given }}>{digit}</span>

<style>
  span {
    display: grid;
    place-items: center;
    width: calc(var(--cell) - 4px);
    height: calc(var(--cell) - 4px);
    border-radius: var(--tile);
    color: var(--own);
    font: 600 calc(var(--cell) * 0.62) / 1 var(--font-display);
  }

  .given {
    background: var(--card);
    box-shadow: var(--leaf-shadow);
    color: var(--text);
  }
</style>
