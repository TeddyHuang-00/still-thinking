<div class="toybox" aria-hidden="true">
  <div>
    <i></i><i></i><b>1</b><b></b>
    <i></i><b>2</b><b>1</b><b></b>
    <i></i><b>1</b><b></b><b></b>
  </div>
</div>

<style>
  .toybox {
    display: grid;
    place-items: center;
    height: 100%;
    background:
      radial-gradient(circle at 25% 0%, #fff0cd66, transparent 60%),
      repeating-linear-gradient(in srgb, #0000 0 30%, #5b341266 30.5% 31.5%, #0000 32% 33%),
      linear-gradient(#c08a4e, #a5713a);
  }

  .toybox > div {
    display: grid;
    grid-template-columns: repeat(4, 11cqi);
    grid-auto-rows: 11cqi;
    gap: 1.4cqi;
    padding: 3cqi;
    border: 1.8cqi solid #cf9c60;
    border-radius: 5cqi;
    background: #3a7552;
    box-shadow:
      inset 0 1cqi 2cqi #0008,
      0 1.6cqi 3cqi #2a1204aa;
  }

  i {
    border-radius: 22%;
    background: linear-gradient(160deg, #fdebc8, #efcf9b);
    box-shadow:
      inset 0 -1cqi 0 #b98a52,
      0 0.6cqi 1cqi #0006;
  }

  b {
    display: grid;
    place-items: center;
    border-radius: 22%;
    background: #0a1f1444;
    color: #b4deff;
    font: 700 7.5cqi/1 system-ui;
  }

  b:nth-child(6) {
    color: #ffe28c;
  }
</style>
