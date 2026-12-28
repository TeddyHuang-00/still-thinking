<script lang="ts">
  import { engine } from '../../engine/client.svelte'
  import { sound } from '../../sound/sound.svelte'
  import { appearance } from '../appearance.svelte'
  import { poked } from '../cosy/poke'
  import Bee from './Bee.svelte'
  import { petals } from './flowers'

  /** Hills cut from paper, one in front of the other. */
  const hills = [
    'M0 330C200 240 380 300 620 270S1050 190 1280 290V800H0Z',
    'M0 470C230 380 420 520 700 430S1130 380 1280 440V800H0Z',
    'M0 590C260 520 460 640 760 560S1160 520 1280 600V800H0Z',
    'M0 715C210 660 520 742 800 690S1180 668 1280 706V800H0Z',
  ]

  /** The outline of the sun, or of the moon. */
  const disc = 'M1008 150a82 82 0 1 1 164 0a82 82 0 1 1 -164 0'

  /** Where flowers grow, in shares of the page, and how large they are. */
  const flowers = [
    { x: 3, size: 6.2, kind: 0 },
    { x: 7.5, size: 4.6, kind: 1 },
    { x: 22, size: 4.4, kind: 2 },
    { x: 31, size: 5.4, kind: 3 },
    { x: 68, size: 4.6, kind: 1 },
    { x: 78, size: 5.8, kind: 0 },
    { x: 92, size: 6, kind: 4 },
    { x: 96, size: 4.6, kind: 2 },
  ]

  const clouds = [
    { x: 8, y: 9, size: 13, time: 150 },
    { x: 46, y: 4, size: 10, time: 190 },
    { x: 78, y: 15, size: 15, time: 170 },
  ]

  const season = $derived(String(appearance.option('season')))
  const night = $derived(appearance.mode === 'dark')
  const breeze = $derived(appearance.option('breeze'))
  /** What floats through the air: petals, leaves or snow, and fireflies in warm nights. */
  const glows = $derived(night && (season === 'spring' || season === 'summer'))
  const falls = $derived(season !== 'summer' && !glows)

  /** Always the same, but without a pattern. */
  const chance = (seed: number) => {
    const x = Math.sin(seed * 91.7) * 43758.5
    return x - Math.floor(x)
  }
  const bits = Array.from({ length: 14 }, (_, at) => ({
    x: chance(at + 1) * 100,
    y: 45 + chance(at + 40) * 45,
    size: 0.7 + chance(at + 80) * 0.6,
    time: 16 + chance(at + 120) * 14,
    sway: 4 + chance(at + 160) * 10,
  }))

  /** After as many flowers, a bee knows its way. */
  const ENOUGH = 5
  /** How long it stays when nobody shows it more. */
  const PATIENCE_MS = 9000

  const stalks: HTMLElement[] = $state([])
  /** The flower that a bee is on, and where that is. It comes and goes over the edge. */
  let bee = $state<{ at: number; x: number; y: number; back: boolean }>()
  let visits = 0
  let leaves: ReturnType<typeof setTimeout>

  /** The petals of a flower, which are the upper part of its picture. */
  function head(at: number) {
    const { left, top, width } = stalks[at]!.getBoundingClientRect()
    return new DOMRect(left, top, width, width)
  }

  /** A bee flies to each flower that the player points at. */
  function onclick(event: MouseEvent) {
    const others = flowers.map((_, at) => ({ at, box: () => head(at) }))
    const hit = poked(
      event,
      others.filter(({ at }) => at !== bee?.at),
    )
    if (!hit) return
    const { left, width, top } = head(hit.at)
    const [x, y] = [left + width / 2, top + width / 2]
    if (bee) Object.assign(bee, { at: hit.at, x, y, back: x < bee.x })
    else {
      bee = { at: hit.at, x: x < innerWidth / 2 ? -60 : innerWidth + 60, y: y - 160, back: false }
      bee.back = bee.x > x
      // Once it is there, it can fly.
      requestAnimationFrame(() => requestAnimationFrame(() => bee && Object.assign(bee, { x, y })))
    }
    sound.play('tick')
    if (++visits === ENOUGH) engine.achieve('busyBee')
    clearTimeout(leaves)
    leaves = setTimeout(() => {
      if (!bee) return
      Object.assign(bee, { at: -1, x: innerWidth + 80, y: bee.y - 220, back: false })
      leaves = setTimeout(() => (bee = undefined), 1500)
    }, PATIENCE_MS)
  }
</script>

<svelte:window {onclick} />

<!-- The shadow of a sheet on those behind it. A filter would be drawn again for every
picture, and that is far too slow without a graphics card. -->
{#snippet above(sheet: string)}
  {#each { length: 14 }, at (at)}
    <path class="shadow" d={sheet} stroke-width={1 + at * 1.4 + at ** 2 / 16} />
  {/each}
{/snippet}

<div class={['scene', { still: !breeze }]} aria-hidden="true">
  <svg class="hills" viewBox="0 0 1280 800" preserveAspectRatio="xMidYMax slice">
    {#if night}
      {#each { length: 60 }, at (at)}
        <circle
          class="star"
          cx={chance(at + 300) * 1280}
          cy={chance(at + 400) ** 1.4 * 420}
          r={0.6 + chance(at + 500) ** 3 * 1.8}
          opacity={0.3 + chance(at + 600) * 0.6}
        />
      {/each}
    {/if}
    <circle class="sun halo" cx="1090" cy="150" r="118" />
    {@render above(disc)}
    <circle class="sun" cx="1090" cy="150" r="82" />
    {#if night}<circle class="crater" cx="1066" cy="132" r="13" /><circle
        class="crater"
        cx="1112"
        cy="172"
        r="18"
      /><circle class="crater" cx="1108" cy="118" r="8" />{/if}
    {#each hills as hill, at (at)}
      {@render above(hill)}
      <path d={hill} style:fill="var(--hill-{at + 1})" />
    {/each}
  </svg>

  <!-- What moves is a box around each picture: browsers move those without any work of the page. -->
  {#each clouds as { x, y, size, time } (x)}
    <span
      class="cloud"
      style:left="{x}%"
      style:top="{y}%"
      style:width="{size}rem"
      style:animation-duration="{time}s"
    >
      <svg viewBox="0 0 100 46">
        <path
          d="M16 44A15 15 0 0 1 17 14.5A21 21 0 0 1 56 10A16 16 0 0 1 80 20A12.5 12.5 0 0 1 84 44Z"
        />
      </svg>
    </span>
  {/each}

  {#each flowers as { x, size, kind }, at (x)}
    <span
      class="flower"
      bind:this={stalks[at]}
      style:left="{x}%"
      style:height="{size * 2}rem"
      style:--petal="var(--flower-{kind + 1})"
      style:animation-duration="{5 + chance(at + 7) * 3}s"
      style:animation-delay="-{chance(at + 9) * 6}s"
    >
      <svg viewBox="-30 -30 60 120">
        <path class="stem" d="M0 0Q3 40 0 90" />
        <path class="leaf" d="M1 62Q-20 58 -22 40Q-2 42 1 62ZM2 52Q20 48 23 32Q4 32 2 52Z" />
        <path class="petals" d={petals(6, 27, 11)} />
        <circle class="heart" r="7.5" />
      </svg>
    </span>
  {/each}

  {#if bee}<Bee x={bee.x} y={bee.y} back={bee.back} />{/if}

  {#if breeze && (falls || glows)}
    {#each bits as { x, y, size, time, sway }, at (at)}
      <span
        class={['bit', glows ? 'glow' : season]}
        style:left="{x}%"
        style:top={glows ? `${y}%` : undefined}
        style:--size={size}
        style:--sway="{sway}rem"
        style:animation-duration="{glows ? time / 2 : time}s"
        style:animation-delay="-{chance(at + 200) * time}s"
      ></span>
    {/each}
  {/if}
</div>

<style>
  .scene {
    position: fixed;
    z-index: -1;
    /* Taller than the page, so that a phone shows no gap while its bars move. */
    inset: 0 0 auto;
    height: 100lvh;
    overflow: hidden;
    background: linear-gradient(var(--sky-1), var(--sky-2));
    contain: strict;
    pointer-events: none;
  }

  .hills {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }

  .shadow {
    fill: none;
    stroke: #0b241c;
    stroke-opacity: 0.0135;
  }

  .sun {
    fill: var(--sun);
  }

  .halo {
    opacity: 0.35;
  }

  .crater {
    fill: #000;
    opacity: 0.07;
  }

  .star {
    fill: #fff;
  }

  .cloud,
  .flower {
    position: absolute;
  }

  .cloud {
    animation: drift ease-in-out infinite alternate;
  }

  .cloud svg {
    display: block;
    width: 100%;
    fill: var(--cloud);
    filter: drop-shadow(0 3px 5px rgb(20 50 45 / 16%));
  }

  @keyframes drift {
    to {
      translate: 14rem 0;
    }
  }

  .flower {
    bottom: -1.5rem;
    transform-origin: 50% 100%;
    animation: sway ease-in-out infinite alternate;
  }

  .flower svg {
    display: block;
    height: 100%;
    overflow: visible;
    filter: drop-shadow(0 2px 3px rgb(20 50 45 / 28%));
  }

  @keyframes sway {
    from {
      rotate: -2.5deg;
    }

    to {
      rotate: 2.5deg;
    }
  }

  .stem {
    fill: none;
    stroke: var(--stem);
    stroke-linecap: round;
    stroke-width: 4;
  }

  .leaf {
    fill: var(--stem);
  }

  .petals {
    fill: var(--petal);
  }

  .heart {
    fill: var(--heart);
  }

  .bit {
    position: absolute;
    width: calc(var(--size) * 0.95rem);
    height: calc(var(--size) * 0.7rem);
    border-radius: 90% 10% 80% 20%;
    background: var(--bit);
  }

  .bit:not(.glow) {
    top: -2rem;
    animation: fall linear infinite;
  }

  @keyframes fall {
    from {
      rotate: 0deg;
    }

    35% {
      translate: var(--sway) 35lvh;
    }

    70% {
      translate: calc(var(--sway) * -0.4) 72lvh;
    }

    to {
      translate: calc(var(--sway) * 0.6) 108lvh;
      rotate: 380deg;
    }
  }

  .bit.winter {
    width: calc(var(--size) * 0.5rem);
    height: calc(var(--size) * 0.5rem);
    border-radius: 50%;
  }

  .glow {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: #fff3a6;
    box-shadow: 0 0 10px 4px rgb(255 232 120 / 55%);
    animation: glow ease-in-out infinite;
  }

  @keyframes glow {
    0%,
    100% {
      opacity: 0;
    }

    30%,
    60% {
      opacity: 0.9;
    }

    100% {
      translate: calc(var(--sway) * 0.7) -3rem;
    }
  }

  .still * {
    animation: none;
  }

  /* A phone has less room, and cards cover most of it. */
  @media (max-width: 47.99rem) {
    .cloud {
      scale: 0.7;
    }

    .flower:nth-of-type(2n) {
      display: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .cloud,
    .flower {
      animation: none;
    }

    .bit {
      display: none;
    }
  }
</style>
