<div class="wall" aria-hidden="true">
  <div class="window">
    <div class="bar">
      <u></u><u></u><u></u>
      <span class="tabs"><b class="on"></b><b></b><b></b></span>
    </div>
    <div class="pane board">
      {#each { length: 20 }, at (at)}
        <i class={{ open: [2, 3, 7, 8, 12, 13, 14, 18, 19].includes(at) }}></i>
      {/each}
    </div>
    <div class="pane side"><b></b><b></b><b></b></div>
    <div class="pane line"><em>❯</em> dig c4<s></s></div>
  </div>
</div>

<style>
  .wall {
    display: grid;
    height: 100%;
    padding: 5cqi;
    background: radial-gradient(circle at 20% 0, #5b6ee1, transparent 60%), #2a2350;
  }

  .window {
    display: grid;
    grid-template: auto 1fr auto / 1.5fr 1fr;
    gap: 1.6cqi;
    padding: 2cqi;
    border-radius: 3cqi;
    background: #090b10;
  }

  .bar,
  .line {
    display: flex;
    grid-column: 1 / -1;
    align-items: center;
    gap: 1.4cqi;
  }

  u {
    width: 2.6cqi;
    height: 2.6cqi;
    border-radius: 50%;
    background: #ff5f57;
  }

  u:nth-child(2) {
    background: #febc2e;
  }

  u:nth-child(3) {
    background: #28c840;
  }

  .tabs {
    display: flex;
    flex: 1;
    gap: 2cqi;
    margin-left: 3cqi;
    padding: 0.8cqi;
    border-radius: 9cqi;
    background: #1b1f27;
  }

  .tabs b {
    flex: 1;
    height: 3.6cqi;
    border-radius: 9cqi;
  }

  .on {
    background: #3a404c;
  }

  .pane {
    padding: 2.4cqi;
    border: 1px solid #232833;
    border-radius: 1.8cqi;
    background: #12151c;
  }

  .board {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 0.8cqi;
  }

  i {
    border-radius: 0.8cqi;
    background: #2f7d5e;
  }

  .open {
    background: #1b1f27;
  }

  .side {
    display: grid;
    align-content: start;
    gap: 2.4cqi;
  }

  .side b {
    height: 2cqi;
    border-radius: 1cqi;
    background: #8b93a3;
  }

  .side b:nth-child(2) {
    width: 70%;
    background: #6fc3df;
  }

  .side b:nth-child(3) {
    width: 85%;
    background: #b79bf5;
  }

  .line {
    padding-block: 1.4cqi;
    color: #e8ebf0;
    font: 500 4.4cqi/1.3 monospace;
  }

  em {
    color: #7ee2a8;
    font-style: normal;
  }

  s {
    width: 2.4cqi;
    height: 5cqi;
    margin-left: -0.6cqi;
    background: #e8ebf0;
  }
</style>
