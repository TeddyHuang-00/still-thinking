<svelte:options namespace="svg" />

<!-- The cartridge that the film comes from, which looks where it goes -->
<rect class="knob" x="-2" y="-7" width="4" height="14" rx="0.8" />
<rect class="cap" x="-4.6" y="-5.9" width="9.2" height="11.8" rx="1.3" />
<rect class="tin" x="-4.6" y="-4.6" width="9.2" height="9.2" />
<rect class="stripe" x="-2.7" y="-4.6" width="2.2" height="9.2" />
<path class="shine" d="M-4 -4.6V4.6" />
<circle class="white" cx="2.2" cy="-2.1" r="1.75" />
<circle class="white" cx="2.2" cy="2.1" r="1.75" />
<circle class="eye" cx="2.8" cy="-2.1" r="0.95" />
<circle class="eye" cx="2.8" cy="2.1" r="0.95" />

<style>
  .knob {
    fill: #57524b;
  }

  .cap {
    fill: #171412;
    stroke: var(--strip-edge);
    stroke-width: 0.5;
  }

  .tin {
    fill: var(--tin-1);
  }

  .stripe {
    fill: var(--tin-2);
  }

  .shine {
    stroke: #fff;
    stroke-width: 0.8;
    opacity: 0.45;
  }

  .white {
    fill: #fffdf6;
    stroke: #171412;
    stroke-width: 0.35;
  }

  .eye {
    fill: #171412;
  }
</style>
