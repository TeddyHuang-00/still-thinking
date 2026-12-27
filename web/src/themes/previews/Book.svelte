<script lang="ts">
  const squares = [...'xx1 xx2 x1  x21 ']
</script>

<div class="book" aria-hidden="true">
  <span class="title"></span>
  <div class="board">
    {#each squares as square, at (at)}
      <i class={{ covered: square === 'x' }}>{square === 'x' ? '' : square}</i>
    {/each}
  </div>
  <div class="text"><b></b><b></b><b></b></div>
</div>

<style>
  .book {
    display: grid;
    grid-template: auto 1fr / auto 1fr;
    gap: 5cqi 7cqi;
    height: 100%;
    padding: 6cqi 12cqi;
    background:
      radial-gradient(circle, #c9cfcb 1.6cqi, transparent 1.8cqi) 0 0 / 6cqi 6cqi repeat-y,
      radial-gradient(circle, #c9cfcb 1.6cqi, transparent 1.8cqi) 100% 0 / 6cqi 6cqi repeat-y,
      #e9ece8;
    color: #1b222e;
  }

  .title {
    grid-column: 1 / -1;
    height: 6cqi;
    border-bottom: 1cqi double currentColor;
    background: linear-gradient(currentColor 0 0) 0 0 / 34cqi 3.4cqi no-repeat;
  }

  .board {
    display: grid;
    grid-template-columns: repeat(4, 8cqi);
    grid-auto-rows: 8cqi;
    gap: 0.4cqi;
    align-self: start;
    border: 1cqi solid currentColor;
    background: #aeb5b1;
  }

  i {
    display: grid;
    place-items: center;
    background: #f9faf7;
    font:
      800 5.4cqi/1 Georgia,
      serif;
  }

  .covered {
    background: radial-gradient(circle, #0a6b5a 33%, #d8e3dd 38%) 0 0 / 1.6cqi 1.6cqi;
  }

  .text {
    display: grid;
    align-content: start;
    gap: 3cqi;
  }

  b {
    height: 2.4cqi;
    background: #525b68;
  }

  b:last-child {
    width: 60%;
    height: 7cqi;
    border-radius: 1cqi;
    background: #1b222e;
  }
</style>
