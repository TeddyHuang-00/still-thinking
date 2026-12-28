<script lang="ts">
  let { digit, given }: { digit: number; given: boolean } = $props()
</script>

<!-- Blocks with burnt digits came with the puzzle, and the painted ones are the player's. -->
<span class={{ given }}>{digit}</span>

<style>
  span {
    display: grid;
    place-items: center;
    width: calc(var(--cell) - 5px);
    height: calc(var(--cell) - 5px);
    border-radius: var(--tile);
    background:
      linear-gradient(165deg, rgb(255 255 255 / 20%), transparent 50%), var(--thin-grain), #2f6f9c;
    box-shadow: var(--block-shadow);
    color: #fffaf0;
    font: 700 calc(var(--cell) * 0.6) / 1 var(--font-display);
  }

  .given {
    background: var(--maple);
    color: #43210d;
  }
</style>
