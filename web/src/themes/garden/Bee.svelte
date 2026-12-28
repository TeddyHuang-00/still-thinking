<script lang="ts">
  /** Flies to a place on the page, and turns to where it is going. */
  let { x, y, back }: { x: number; y: number; back: boolean } = $props()
</script>

<span class="bee" style:translate="{x}px {y}px">
  <span class={['turn', { back }]}>
    <span class="hover">
      <i class="wing"></i><i class="wing far"></i>
      <svg viewBox="0 0 60 44">
        <path fill="#3a2c22" d="M5 23L0 24.5L5 27Z" />
        <path
          fill="none"
          stroke="#3a2c22"
          stroke-width="2.200"
          stroke-linecap="round"
          d="M47 12Q50 4 56 5M43 11Q44 3 50 2"
        />
        <path fill="#f6bd3c" d="M4 25A21 14.500 0 0 1 46 25A21 14.500 0 0 1 4 25Z" />
        <path
          fill="#3a2c22"
          d="M14 14.200Q18 12 21 11.200Q24 25 21 38.800Q17 38 14 35.800Q16.500 25 14 14.200ZM28 10.700Q32 11 35 12.200Q38 25 35 37.800Q31 39.200 28 39.300Q31 25 28 10.700Z"
        />
        <circle cx="46" cy="22" r="10.500" fill="#4a392d" />
        <circle cx="49.500" cy="20" r="2.300" fill="#fff" />
        <circle cx="46" cy="26.500" r="2" fill="#f0a08c" opacity="0.8" />
      </svg>
    </span>
  </span>
</span>

<style>
  .bee {
    position: absolute;
    top: 0;
    left: 0;
    transition: translate 1.1s cubic-bezier(0.45, 0.05, 0.25, 1);
  }

  .turn {
    display: block;
    /* Sits on the middle of a flower. */
    margin: -2rem 0 0 -1.4rem;
    transition: scale 200ms ease;
  }

  .back {
    scale: -1 1;
  }

  .hover {
    position: relative;
    display: block;
    width: 2.8rem;
    animation: hover 900ms ease-in-out infinite alternate;
  }

  @keyframes hover {
    to {
      translate: 0 -0.35rem;
    }
  }

  svg {
    position: relative;
    display: block;
    width: 100%;
    overflow: visible;
    filter: drop-shadow(0 2px 2px rgb(20 50 45 / 30%));
  }

  .wing {
    position: absolute;
    bottom: 68%;
    left: 28%;
    width: 0.95rem;
    height: 1.35rem;
    border-radius: 60% 60% 45% 45%;
    background: #ffffffd9;
    transform-origin: 50% 100%;
    animation: flap 90ms linear infinite alternate;
  }

  .far {
    rotate: -24deg;
    opacity: 0.75;
  }

  @keyframes flap {
    from {
      scale: 1 1;
    }

    to {
      scale: 0.75 0.45;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .bee {
      transition: none;
    }

    .hover,
    .wing {
      animation: none;
    }
  }
</style>
