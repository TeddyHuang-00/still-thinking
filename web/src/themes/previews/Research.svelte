<script lang="ts">
  /** A few steps from the edge of a valley to its bottom */
  const steps = 'M12 52V40H30V28H44V21'
</script>

<div class="paper" aria-hidden="true">
  <span class="title"></span>
  <svg viewBox="0 0 60 60">
    <rect width="60" height="60" />
    <path fill="#fbe9d2" d="M0 0H60V48Q34 66 0 46Z" />
    <path fill="#dcebf5" d="M6 0H60V38Q30 54 10 28Z" />
    <path fill="#a9c9e9" d="M20 0H60V28Q36 42 24 20Z" />
    <path fill="#5f88c8" d="M32 4Q50 -4 56 12T42 26T32 4Z" />
    <path class="way" d={steps} />
    <path class="way dots" d={steps} />
    <path
      class="star"
      d="M45 6L47.2 11.5L53 11.9L48.5 15.6L50 21.3L45 18.2L40 21.3L41.5 15.6L37 11.9L42.8 11.5Z"
    />
  </svg>
  <div class="text"><b></b><b></b><b></b><i></i><b></b><b></b><i></i></div>
</div>

<style>
  .paper {
    display: grid;
    grid-template: auto 1fr / auto 1fr;
    align-items: start;
    gap: 5cqi 6cqi;
    height: 100%;
    padding: 7cqi 9cqi;
    background: #ffffff;
    color: #1c1d22;
  }

  .title {
    grid-column: 1 / -1;
    height: 9cqi;
    border-top: 1.4cqi solid;
    border-bottom: 0.4cqi solid;
    background: linear-gradient(currentColor 0 0) 0 50% / 32cqi 2.8cqi no-repeat;
  }

  svg {
    width: 35cqi;
    outline: 0.4cqi solid;
  }

  rect {
    fill: #f6cda8;
  }

  .way {
    fill: none;
    stroke: currentColor;
    stroke-linejoin: round;
    stroke-width: 1.4;
  }

  .dots {
    stroke: #e8663c;
    stroke-dasharray: 0 6;
    stroke-linecap: round;
    stroke-width: 4.4;
  }

  .star {
    fill: white;
    stroke: currentColor;
    stroke-linejoin: round;
    stroke-width: 1.2;
  }

  .text {
    display: grid;
    gap: 2.9cqi;
    border-block: 0.8cqi solid;
    padding-block: 2.9cqi;
  }

  b {
    height: 1.9cqi;
    background: #8b8f98;
  }

  b:first-child {
    width: 60%;
    background: currentColor;
  }

  i {
    height: 0.4cqi;
    background: currentColor;
  }
</style>
