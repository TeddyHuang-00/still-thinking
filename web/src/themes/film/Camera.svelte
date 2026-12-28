<script lang="ts">
  import { engine } from '../../engine/client.svelte'
  import { sound } from '../../sound/sound.svelte'
  import { appearance } from '../appearance.svelte'
  import { poked } from '../cosy/poke'
  import { photo } from './photos'

  let camera = $state<HTMLElement>()
  /** How many pictures have been taken. */
  let taken = $state(0)

  /** It is loaded, and somebody has to press the button. */
  function onclick(event: MouseEvent) {
    if (!poked(event, [{ box: () => camera?.getBoundingClientRect() }])) return
    taken += 1
    sound.play('tick')
    engine.achieve('sayCheese')
  }
</script>

<svelte:window {onclick} />

<!-- Somebody left it at the end of the table. -->
<div class="camera" aria-hidden="true" bind:this={camera}>
  {#key taken}
    {#if taken > 0}
      <span class="slot">
        <span class="instant">
          <i style:background-image="url('{photo(taken - 1, String(appearance.option('style')))}')"
          ></i>
        </span>
      </span>
    {/if}
  {/key}
  <svg viewBox="0 0 240 172">
    <rect class="shade" x="6" y="156" width="230" height="14" rx="7" />
    <path
      class="leather"
      d="M12 60Q12 50 22 50H218Q228 50 228 60V146Q228 158 216 158H24Q12 158 12 146Z"
    />
    <path class="body" d="M22 52L34 14Q36 8 43 8H197Q204 8 206 14L218 52Z" />
    <path class="ledge" d="M12 60Q12 50 22 50H218Q228 50 228 60V66H12Z" />
    <rect class="gap" x="62" y="4" width="116" height="7" rx="3.5" />
    <rect class="window" x="46" y="19" width="46" height="24" rx="4" />
    <path class="streak" d="M50 39L62 22M58 40L71 22M80 40L89 26" />
    <rect class="window" x="150" y="18" width="34" height="26" rx="4" />
    <rect class="glass" x="156" y="23" width="22" height="16" rx="2.5" />
    <circle class="ring" cx="120" cy="104" r="45" />
    <circle class="ring in" cx="120" cy="104" r="37" />
    <circle class="lens" cx="120" cy="104" r="27" />
    <circle class="deep" cx="120" cy="104" r="14" />
    <ellipse class="gleam" cx="109" cy="92" rx="8" ry="5" transform="rotate(-38 109 92)" />
    <circle class="gleam small" cx="130" cy="115" r="2.6" />
    <circle class="well" cx="194" cy="94" r="15" />
    <circle class="press" cx="194" cy="93" r="11" />
    <path class="grip" d="M28 82H60M28 91H60M28 100H60M28 109H60M28 118H60" />
  </svg>
</div>
{#key taken}
  {#if taken > 0}<div class="flash" aria-hidden="true"></div>{/if}
{/key}

<style>
  .camera {
    position: absolute;
    right: calc(var(--side) + 3rem);
    bottom: 1rem;
    width: 13rem;
    rotate: -5deg;
  }

  svg {
    position: relative;
    display: block;
    width: 100%;
  }

  .shade {
    fill: rgb(0 0 0 / 30%);
  }

  .leather {
    fill: var(--camera-dark);
  }

  .body {
    fill: var(--camera);
  }

  .ledge {
    fill: var(--camera-edge);
  }

  .gap,
  .window {
    fill: #15110f;
  }

  .streak {
    fill: none;
    stroke: var(--camera-shine);
    stroke-width: 3;
    opacity: 0.6;
  }

  .glass {
    fill: var(--camera-glass);
  }

  .ring {
    fill: var(--camera-ring);
  }

  .ring.in {
    fill: #1b1715;
  }

  .lens {
    fill: var(--camera-lens);
  }

  .deep {
    fill: #0c0a0d;
  }

  .gleam {
    fill: var(--camera-shine);
    opacity: 0.75;
  }

  .small {
    opacity: 0.45;
  }

  .well {
    fill: #0f0c0b;
  }

  .press {
    fill: var(--wax);
  }

  .grip {
    stroke: rgb(255 255 255 / 9%);
    stroke-width: 3;
  }

  /* It is pulled out of the side, and whatever is still inside doesn't show. */
  .slot {
    position: absolute;
    top: 26%;
    right: 95%;
    width: 7rem;
    height: 7.5rem;
    overflow: hidden;
  }

  .instant {
    position: absolute;
    inset: 2px 0.7rem auto auto;
    display: grid;
    box-sizing: border-box;
    width: 5.4rem;
    padding: 0.4rem 0.4rem 1.3rem;
    background: var(--print);
    box-shadow: 0 0 0 1px var(--print-edge);
    animation: eject 1.5s cubic-bezier(0.3, 0.6, 0.4, 1) 260ms backwards;
  }

  .instant i {
    display: grid;
    aspect-ratio: 1;
    background: center / cover;
  }

  .instant i::after {
    background: var(--blank-flat);
    opacity: 0;
    animation: develop 6s ease-in-out 1.2s backwards;
    content: '';
  }

  .flash {
    position: fixed;
    z-index: 9;
    inset: 0;
    background: #fffdf4;
    opacity: 0;
    pointer-events: none;
    animation: flash 420ms ease-out;
  }

  @keyframes eject {
    from {
      transform: translateX(calc(100% + 1rem));
    }
  }

  @keyframes develop {
    from {
      opacity: 1;
    }
  }

  @keyframes flash {
    from {
      opacity: 0.6;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .instant,
    .flash {
      animation: none;
    }
  }

  /* Above the navigation, where the page ends */
  @media (max-width: 47.99rem) {
    .camera {
      right: calc(50% - 6.5rem);
      bottom: calc(5.4rem + env(safe-area-inset-bottom, 0px));
      width: 10rem;
    }
  }
</style>
