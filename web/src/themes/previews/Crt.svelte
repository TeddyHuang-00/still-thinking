<script lang="ts">
  const squares = [...'xx1 xx21 xx11x1 ']
</script>

<div class="tube" aria-hidden="true">
  <div class="frame">
    <b>MINES</b>
    <div class="board">
      {#each squares as square, at (at)}
        <i class={{ covered: square === 'x' }}>{square === 'x' ? '' : square}</i>
      {/each}
    </div>
  </div>
  <p>MINES&gt;dig c4<s></s></p>
</div>

<style>
  .tube {
    display: grid;
    align-content: center;
    gap: 3cqi;
    height: 100%;
    padding: 0 14cqi;
    background:
      repeating-linear-gradient(in srgb, transparent 0 2px, #00000059 2px 3px),
      radial-gradient(ellipse at center, #0b2413, #020703 85%);
    color: #4dff88;
    font: 400 6cqi/1 monospace;
    text-align: left;
    text-shadow: 0 0 2cqi #33ff6699;
  }

  .frame {
    position: relative;
    padding: 4.5cqi 3cqi 3cqi;
    border: 3px double currentColor;
  }

  b {
    position: absolute;
    top: -3.5cqi;
    left: 3cqi;
    padding: 0 1.5cqi;
    background: #061509;
    font-weight: 400;
  }

  .board {
    display: grid;
    grid-template-columns: repeat(8, 1fr);
    gap: 0.6cqi;
  }

  i {
    height: 8.5cqi;
    font-style: normal;
    line-height: 8.5cqi;
    text-align: center;
  }

  .covered {
    background: repeating-conic-gradient(#2aa655 0 25%, transparent 0 50%) 0 0 / 3px 3px;
  }

  s {
    display: inline-block;
    width: 3.6cqi;
    height: 6cqi;
    margin-left: 0.6cqi;
    background: currentColor;
    vertical-align: -1cqi;
  }
</style>
