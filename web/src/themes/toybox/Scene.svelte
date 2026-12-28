<script lang="ts">
  import { engine } from '../../engine/client.svelte'
  import { sound } from '../../sound/sound.svelte'
  import { poked } from '../cosy/poke'

  /** For how long marbles stay away. */
  const AWAY_MS = 6000

  const marbles = $state(
    ['blue', 'green', 'amber'].map((colour) => ({ colour, x: 0, turn: 0, gone: false })),
  )
  const boxes: Record<string, HTMLElement> = $state({})

  /** Marbles roll away from the finger, until they fall off the table. */
  function onclick(event: MouseEvent) {
    const lying = marbles
      .filter(({ gone }) => !gone)
      .map((marble) => ({ marble, box: () => boxes[marble.colour]?.getBoundingClientRect() }))
    const hit = poked(event, lying)
    if (!hit) return
    const { left, width } = hit.box()!
    const right = event.clientX < left + width / 2
    const { marble } = hit
    marble.gone = true
    marble.x = right ? innerWidth - left + width : -(left + 2 * width)
    marble.turn = (marble.x / (width / 2)) * (180 / Math.PI)
    sound.play('tick')
    if (!marbles.every(({ gone }) => gone)) return
    engine.achieve('lostMarbles')
    setTimeout(() => {
      for (const marble of marbles) Object.assign(marble, { x: 0, turn: 0, gone: false })
    }, AWAY_MS)
  }
</script>

<svelte:window {onclick} />

<!-- A table with a few toys that somebody forgot, under light from the upper left -->
<div class="scene" aria-hidden="true">
  <svg class="toy pencil" viewBox="0 0 240 24">
    <path fill="#e9b949" d="M34 2H200V22H34L34 2Z" />
    <path fill="#f7d77c" d="M34 2H200V8.500H34Z" />
    <path fill="#c08a24" d="M34 16H200V22H34Z" />
    <path fill="#f0d2a4" d="M34 2L8 9.5V14.500L34 22Q30 19 34 16Q29 12 34 8.5Q30 5 34 2Z" />
    <path fill="#3a332e" d="M2 12L10 9V15Z" />
    <path fill="#a9b1b5" d="M200 1.5H216V22.500H200Z" />
    <path fill="#dde3e5" d="M200 5H216V8.500H200Z" />
    <path fill="#8b9498" d="M204 1.5H206V22.500H204ZM210 1.5H212V22.500H210Z" />
    <path fill="#d9776b" d="M216 2H229Q237 3 237 12T229 22H216Z" />
    <path fill="#eea59b" d="M216 5H230Q233 6 234 9H216Z" />
  </svg>

  {#each marbles as { colour, x, turn, gone } (colour)}
    <i
      class={['toy', 'marble', colour, { gone }]}
      style:translate="{x}px"
      bind:this={boxes[colour]}
    >
      <b style:rotate="{turn}deg"></b>
    </i>
  {/each}

  <svg class="toy domino" viewBox="0 0 120 62">
    <rect width="120" height="62" rx="9" fill="#d9c7a3" />
    <rect width="120" height="57" rx="9" fill="#fbf2dc" />
    <path stroke="#b9a37a" stroke-width="2.5" d="M60 7V50" />
    <path
      stroke="#3a2a20"
      stroke-width="10"
      stroke-linecap="round"
      d="M15 13h.01M45 13h.01M30 28.5h.01M15 44h.01M45 44h.01M78 13h.01M104 44h.01M91 28.5h.01"
    />
  </svg>

  <svg class="toy jigsaw" viewBox="0 0 90 90">
    <path
      fill="#2c5f80"
      transform="translate(0 4)"
      d="M10 26H32C27 12 32 6 40 6S53 12 48 26H70V48C84 43 88 48 88 56S84 69 70 64V86H48C52 74 47 70 40 70S28 74 32 86H10V64C22 68 26 64 26 56S22 44 10 48Z"
    />
    <path
      fill="#4a8db8"
      d="M10 26H32C27 12 32 6 40 6S53 12 48 26H70V48C84 43 88 48 88 56S84 69 70 64V86H48C52 74 47 70 40 70S28 74 32 86H10V64C22 68 26 64 26 56S22 44 10 48Z"
    />
    <path
      fill="none"
      stroke="#a7d2ea"
      stroke-width="1.8"
      stroke-linecap="round"
      d="M11.500 46V27.500H34C29 13 33 7.5 40 7.5"
    />
  </svg>
</div>

<style>
  .scene {
    position: fixed;
    z-index: -1;
    /* Taller than the page, so that a phone shows no gap while its bars move. */
    inset: 0 0 auto;
    height: 100lvh;
    overflow: hidden;
    background:
      var(--light),
      var(--stain),
      url('./materials/table.webp') 0 0 / 46rem;
    contain: strict;
    pointer-events: none;
  }

  .toy {
    position: absolute;
    filter: drop-shadow(5px 8px 5px rgb(30 12 2 / 50%)) brightness(var(--dim));
  }

  .pencil {
    bottom: 6.5rem;
    left: -5rem;
    width: 17rem;
    rotate: -52deg;
  }

  .domino {
    bottom: 2.2rem;
    left: 23%;
    width: 7rem;
    rotate: 14deg;
  }

  .jigsaw {
    right: 3.5%;
    bottom: 1.6rem;
    width: 7rem;
    rotate: -18deg;
  }

  .marble {
    width: 3.2rem;
    height: 3.2rem;
    border-radius: 50%;
    background: radial-gradient(circle at 62% 66%, var(--glow), var(--glass) 72%);
    /* What falls through glass has its colour. */
    filter: drop-shadow(7px 9px 5px color-mix(in srgb, var(--glass) 45%, rgb(30 12 2 / 60%)))
      brightness(var(--dim));
  }

  /* What is inside rolls, and the light stays where it is. */
  .marble b,
  .marble::after {
    position: absolute;
    inset: 0;
    border-radius: 50%;
  }

  .marble b {
    background: conic-gradient(
      from 40deg at 46% 54%,
      #ffffff00 0 8%,
      var(--swirl) 14% 24%,
      #ffffff00 32% 52%,
      var(--swirl) 58% 66%,
      #ffffff00 74%
    );
  }

  .marble::after {
    background:
      radial-gradient(circle at 32% 26%, #fffffff2 0 6%, #ffffff00 17%),
      radial-gradient(circle at 70% 76%, #ffffff8c, #ffffff00 34%);
    content: '';
  }

  .marble,
  .marble b {
    transition:
      translate 1.5s cubic-bezier(0.2, 0.7, 0.5, 1),
      rotate 1.5s cubic-bezier(0.2, 0.7, 0.5, 1);
  }

  .gone,
  .gone b {
    transition-timing-function: cubic-bezier(0.25, 0.5, 0.75, 0.85);
  }

  @media (prefers-reduced-motion: reduce) {
    .marble {
      translate: none !important;
      transition: opacity 300ms ease;
    }

    .gone {
      opacity: 0;
    }
  }

  .blue {
    --glass: #1d4f86;
    --glow: #63b1e6;
    --swirl: #f4fbff;

    right: 24%;
    bottom: 3.4rem;
  }

  .green {
    --glass: #22633f;
    --glow: #7fce8f;
    --swirl: #f7e27a;

    right: 20.5%;
    bottom: 1rem;
    scale: 0.8;
  }

  .amber {
    --glass: #a4501b;
    --glow: #f7b65a;
    --swirl: #fff3cf;

    bottom: 2.4rem;
    left: 47%;
    scale: 0.9;
  }

  /* A phone has less room, and cards cover most of it. */
  @media (max-width: 47.99rem) {
    .pencil,
    .domino {
      display: none;
    }

    .toy {
      bottom: 6rem;
    }

    .amber {
      left: 9%;
    }

    .blue {
      right: 42%;
    }

    .green {
      right: 30%;
    }
  }
</style>
