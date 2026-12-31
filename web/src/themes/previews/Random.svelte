<!-- A little of each, and a die on top. -->
<div class="mix" aria-hidden="true">
  <i></i><i></i><i></i><i></i>
  <svg viewBox="0 0 24 24">
    <rect x="3" y="3" width="18" height="18" rx="4.5" />
    <path d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01" />
  </svg>
</div>

<style>
  .mix {
    position: relative;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    height: 100%;
    overflow: hidden;
    background: #14161f;
  }

  /* Slanted strips, one of them wider than the picture. */
  i {
    margin-inline: -1cqi;
    background: #e9ece8;
    transform: skewX(-14deg) scaleY(1.02);
  }

  i:first-child {
    margin-left: -20cqi;
  }

  i:nth-child(2) {
    background: linear-gradient(160deg, #4fb583, #283a8c);
  }

  i:nth-child(3) {
    background: repeating-linear-gradient(in srgb, #0c3b1c 0 1.4cqi, #061f0e 1.4cqi 2.4cqi);
  }

  i:nth-child(4) {
    margin-right: -20cqi;
    background: linear-gradient(#3871e1, #6b57ff);
  }

  svg {
    position: absolute;
    inset: 0;
    width: 30cqi;
    margin: auto;
    fill: #fff;
    stroke: #1b222e;
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-width: 1.6;
    rotate: -9deg;
    filter: drop-shadow(0 1.5cqi 2.5cqi #0006);
  }

  path {
    stroke-width: 3;
  }
</style>
