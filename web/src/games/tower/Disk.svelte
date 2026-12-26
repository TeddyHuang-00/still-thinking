<script lang="ts">
  import { untrack } from 'svelte'
  import { prefersReducedMotion } from 'svelte/motion'
  import { appearance } from '../../themes/appearance.svelte'

  interface Props {
    disk: number
    tallest: number
    /** Which tower it belongs to. */
    tower: number
    peg: number
    /** How many disks are below it, and how many above. */
    level: number
    above: number
    /** Whether the player holds it. */
    up: boolean
    /** Whether the tower is finished. */
    done: boolean
  }

  let { disk, tallest, tower, peg, level, above, up, done }: Props = $props()

  /** How long after letting go a move still counts as the player's, in milliseconds. */
  const BY_HAND = 150
  const HOP_MS = 320

  const Skin = $derived(appearance.theme!.skins.towerDisk)
  let element: HTMLElement

  const across = (peg: number) => `calc((${peg} + 0.5) * var(--column) - 50%)`
  const at = (level: number) => `translateY(calc(${level} * var(--disk-height) * -1))`
  const held = (above: number) =>
    `translateY(calc((var(--tall) - var(--disk-height) * ${1 + above} - 1.6rem) * -1))`

  /** Only when it was finished just now, and not whenever the page is opened. */
  let cheers = $state(false)
  let last = untrack(() => ({ tower, peg, level, up, done }))
  let heldUntil = -Infinity
  $effect.pre(() => {
    const now = { tower, peg, level, up, done }
    untrack(() => {
      if (last.up) heldUntil = performance.now()
      const byHand = performance.now() - heldUntil < BY_HAND
      if (now.peg !== last.peg && now.tower === last.tower && !byHand) hop(last, now)
      cheers = now.done && (cheers || !last.done)
      last = now
    })
  })

  /** Helpers lift a disk over the pegs as well, rather than pull it through them. */
  function hop(from: typeof last, to: typeof last) {
    if (prefersReducedMotion.current) return
    const steps = [
      { translate: across(from.peg), transform: at(from.level) },
      { translate: across(from.peg), transform: held(above) },
      { translate: across(to.peg), transform: held(above) },
      { translate: across(to.peg), transform: at(to.level) },
    ]
    element.animate(
      steps.map((step) => ({ ...step, easing: 'cubic-bezier(0.45, 0, 0.4, 1)' })),
      { duration: HOP_MS },
    )
  }
</script>

<span
  bind:this={element}
  class={['disk', { up }]}
  style:--share={disk / tallest}
  style:translate={across(peg)}
  style:transform={up ? held(above) : at(level)}
  aria-hidden="true"
>
  <span class={['body', { cheers }]} style:--level={level}><Skin {disk} {tallest} /></span>
</span>

<style>
  .disk {
    --column: calc(100cqi / var(--pegs));
    --width: calc(var(--column) * (0.26 + 0.68 * var(--share)));

    position: absolute;
    bottom: 0.75rem;
    left: 0;
    width: var(--width);
    height: var(--disk-height);
    /* Crosses over first and then drops, though both take no longer than a blink. */
    transition:
      translate 140ms cubic-bezier(0.23, 1, 0.32, 1),
      transform 140ms cubic-bezier(0.23, 1, 0.32, 1) 50ms;
    pointer-events: none;
  }

  .up {
    transition-delay: 0ms;
  }

  .body {
    position: absolute;
    inset: 0;
  }

  /* A finished tower cheers from the bottom to the top. */
  .cheers {
    animation: cheer 260ms cubic-bezier(0.23, 1, 0.32, 1) calc(140ms + var(--level) * 45ms);
  }

  @keyframes cheer {
    40% {
      scale: 1.03 1.12;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .disk {
      transition: none;
    }

    .cheers {
      animation: none;
    }
  }
</style>
