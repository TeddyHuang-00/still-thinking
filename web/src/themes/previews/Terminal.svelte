<div class="wall" aria-hidden="true">
  <div class="bar">
    <u></u><u></u><u></u>
    <span class="tabs"><b class="on"></b><b></b><b></b><b></b></span>
  </div>
  <div class="pane board">
    {#each { length: 20 }, at (at)}
      <i class={{ open: [2, 3, 7, 8, 12, 13, 14, 18, 19].includes(at) }}></i>
    {/each}
  </div>
  <div class="pane side"><b></b><b></b><b></b></div>
  <div class="pane line"><em>❯</em> dig c4<s></s></div>
</div>

<style>
  .wall {
    display: grid;
    grid-template: auto 1fr auto / 1.5fr 1fr;
    gap: 2cqi;
    height: 100%;
    padding: 3cqi 3.5cqi 3.5cqi;
    background:
      radial-gradient(95cqi 75cqi at 118% 125%, #0000 56%, #59c98f 62%, #0000 78%),
      radial-gradient(70cqi 45cqi at 5% -10%, #4fb583, #0000),
      radial-gradient(60cqi 60cqi at 105% 10%, #4d6ff0, #0000), #10142a;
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
    gap: 1.6cqi;
    margin-left: 3cqi;
    padding: 0.9cqi;
    border-radius: 9cqi;
    background: #ffffff24;
    box-shadow: inset 0 0 0 0.3cqi #ffffff1c;
  }

  .tabs b {
    flex: 1;
    height: 4cqi;
    border-radius: 9cqi;
  }

  .on {
    background: #a9e8c8a6;
  }

  .pane {
    padding: 2.6cqi;
    border-radius: 3cqi;
    background: #0e1119b8;
    box-shadow:
      inset 0 0.3cqi 0 #ffffff47,
      inset 0 0 0 0.3cqi #ffffff1f;
  }

  .board {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 0.8cqi;
  }

  i {
    border-radius: 1cqi;
    background: linear-gradient(165deg, #55c48e, #2f7d5e);
  }

  .open {
    background: #ffffff14;
  }

  .side {
    display: grid;
    align-content: start;
    gap: 2.4cqi;
  }

  .side b {
    height: 2.2cqi;
    border-radius: 2cqi;
    background: #c3cad8;
  }

  .side b:nth-child(2) {
    width: 70%;
    background: #7fc4ff;
  }

  .side b:nth-child(3) {
    width: 85%;
    background: #c3a6ff;
  }

  .line {
    padding-block: 1.6cqi;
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
