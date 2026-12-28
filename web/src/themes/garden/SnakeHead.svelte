<svelte:options namespace="svg" />

<path class="feelers" d="M2.5 -2.5Q5 -6 7.2 -5.4M2.5 2.5Q5 6 7.2 5.4" />
<circle class="tip" cx="7.4" cy="-5.3" r="1.05" />
<circle class="tip" cx="7.4" cy="5.3" r="1.05" />
<circle class="head" r="5.9" />
<circle class="cheek" cx="0.3" cy="-3.9" r="1.1" />
<circle class="cheek" cx="0.3" cy="3.9" r="1.1" />
<circle class="white" cx="2.4" cy="-2.2" r="1.65" />
<circle class="white" cx="2.4" cy="2.2" r="1.65" />
<circle class="eye" cx="2.9" cy="-2.2" r="0.9" />
<circle class="eye" cx="2.9" cy="2.2" r="0.9" />

<style>
  .feelers {
    fill: none;
    stroke: var(--foot);
    stroke-linecap: round;
    stroke-width: 0.9;
  }

  .tip,
  .head {
    fill: var(--face);
  }

  .cheek {
    fill: #fff;
    opacity: 0.3;
  }

  .white {
    fill: #fffdf6;
  }

  .eye {
    fill: #26302a;
  }
</style>
