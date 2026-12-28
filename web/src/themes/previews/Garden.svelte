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
    background: linear-gradient(#c4e2e6, #e2f0e4);
  }

  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }

  div > div {
    position: relative;
    display: grid;
    grid-template-columns: repeat(4, 11cqi);
    grid-auto-rows: 11cqi;
    gap: 1.4cqi;
    padding: 3.5cqi;
    border-radius: 5cqi;
    background: #fffaf0;
    box-shadow: 0 2cqi 5cqi rgb(35 64 47 / 35%);
  }

  i {
    border-radius: 27%;
    background: #97c985;
    box-shadow: 0 0.6cqi 1.2cqi rgb(35 64 47 / 40%);
  }

  b {
    display: grid;
    place-items: center;
    border-radius: 27%;
    background: #f7ecd4;
    color: #2f73a3;
    font: 700 7.5cqi/1 system-ui;
  }

  b:nth-child(6) {
    color: #a8551d;
  }
</style>
