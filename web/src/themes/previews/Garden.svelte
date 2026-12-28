<div class="garden" aria-hidden="true">
  <svg viewBox="0 0 100 62" preserveAspectRatio="xMidYMax slice">
    <circle cx="82" cy="13" r="8" fill="#ffe39a" />
    <path fill="#e0eed8" d="M0 26C20 18 40 28 60 22S90 18 100 24V62H0Z" />
    <path fill="#bcdbae" d="M0 38C25 28 45 44 70 34S95 32 100 36V62H0Z" />
    <path fill="#5f9a69" d="M0 54C25 47 50 58 75 50S95 51 100 53V62H0Z" />
  </svg>
  <div>
    <i></i><i></i><b>1</b><b></b>
    <i></i><b>2</b><b>1</b><b></b>
    <i></i><b>1</b><b></b><b></b>
  </div>
</div>

<style>
  .garden {
    position: relative;
    display: grid;
    place-items: center;
    height: 100%;
    background: #cbe5e8;
  }

  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }

  /* Two sheets, and the lower one looks out. */
  div > div {
    position: relative;
    display: grid;
    grid-template-columns: repeat(4, 11cqi);
    grid-auto-rows: 11cqi;
    padding: 4cqi;
    background: #fcf6e6;
    box-shadow:
      1.6cqi 1.4cqi 0 #d9774f,
      2.2cqi 2.6cqi 1.6cqi rgb(35 64 47 / 38%);
    rotate: -1.5deg;
  }

  i {
    margin: 0.5cqi;
    background: #8cc07b;
    box-shadow: 0.5cqi 0.7cqi 0 rgb(35 64 47 / 34%);
    rotate: 2deg;
  }

  i:nth-child(2) {
    background: #9acb89;
    rotate: -2.5deg;
  }

  i:nth-child(5) {
    background: #83b873;
    rotate: -1deg;
  }

  b {
    display: grid;
    place-items: center;
    box-shadow: 0 0 0 0.25cqi rgb(120 92 48 / 32%);
    color: #2f73a3;
    font: 800 7.5cqi/1 system-ui;
  }

  b:nth-child(6) {
    color: #a8551d;
  }
</style>
