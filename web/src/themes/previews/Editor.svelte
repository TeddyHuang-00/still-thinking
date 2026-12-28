<div class="desk" aria-hidden="true">
  <div class="bar"><b class="on"></b><b></b><b></b></div>
  <div class="side">
    {#each ['#7ee787', '#ffa657', '#79c0ff', '#e3b341'] as ink, at (ink)}
      <span class={{ on: at === 0 }}><b style:background={ink}></b><u></u></span>
    {/each}
  </div>
  <div class="page">
    <div class="tabs"><b class="on"></b><b></b><b></b></div>
    {#each [[['#ff7b72', 12], ['#d0d0d0', 14], ['#d2a8ff', 11]], [['#a5d6ff', 30]], [['#ffa657', 9], ['#79c0ff', 22]], [['#8b949e', 26]]] as words, line (line)}
      <p>
        <i>{line + 1}</i>{#each words as [ink, long], at (at)}<b
            style:background={ink}
            style:width="{long}cqi"
          ></b>{/each}
      </p>
    {/each}
  </div>
  <div class="line"><em>❯</em> dig c4</div>
</div>

<style>
  .desk {
    display: grid;
    grid-template: 1fr auto / 7cqi 25cqi 1fr;
    gap: 1.4cqi;
    height: 100%;
    padding: 2cqi;
    background: #191a1b;
  }

  .bar {
    display: grid;
    grid-row: span 2;
    align-content: start;
    justify-items: center;
    gap: 3cqi;
    padding-top: 1.5cqi;
  }

  .bar b {
    width: 4.4cqi;
    height: 4.4cqi;
    border: 0.7cqi solid #808488;
    border-radius: 1.2cqi;
  }

  .bar .on {
    border-color: #e8e8e8;
  }

  .side,
  .page,
  .line {
    border: 0.35cqi solid #34363a;
    border-radius: 2cqi;
    overflow: hidden;
  }

  .side {
    display: grid;
    grid-row: span 2;
    align-content: start;
    gap: 0.6cqi;
    padding-block: 2cqi;
  }

  .side span {
    display: flex;
    align-items: center;
    gap: 1.6cqi;
    padding: 1.1cqi 2cqi;
  }

  .side .on {
    background: #ffffff24;
  }

  .side b {
    width: 2.8cqi;
    height: 2.8cqi;
    border-radius: 0.7cqi;
  }

  .side u {
    flex: 1;
    height: 1.6cqi;
    border-radius: 1cqi;
    background: #9a9da1;
  }

  .page {
    display: grid;
    align-content: start;
    gap: 2cqi;
    background: #121314;
  }

  .tabs {
    display: flex;
    gap: 1.2cqi;
    padding: 1.2cqi 1.5cqi 0;
    background: #191a1b;
  }

  .tabs b {
    width: 13cqi;
    height: 4.4cqi;
    border-radius: 1.4cqi 1.4cqi 0 0;
  }

  .tabs .on {
    background: #121314;
    box-shadow: 0 -0.35cqi 0 0.1cqi #34363a;
  }

  p {
    display: flex;
    align-items: center;
    gap: 1.2cqi;
    padding-left: 2cqi;
  }

  i {
    width: 4cqi;
    color: #85888b;
    font: 400 3cqi/1 monospace;
  }

  p b {
    height: 1.9cqi;
    border-radius: 1cqi;
  }

  .line {
    padding: 1cqi 2.4cqi;
    color: #d0d0d0;
    font: 500 3.8cqi/1.3 monospace;
  }

  em {
    color: #7ee787;
    font-style: normal;
  }
</style>
