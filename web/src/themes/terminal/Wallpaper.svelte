<script lang="ts">
  import { untrack } from 'svelte'
  import { MediaQuery } from 'svelte/reactivity'
  import type { PageId } from '../../engine/games'
  import { appearance } from '../appearance.svelte'
  import { CLEAR, Light, type Colour, type Lamps } from './light'

  /** The light behind the glass, in the colour of the page. */
  let { page }: { page: PageId } = $props()

  const WALLS = { dark: '#0a0d18', light: '#e9edf7' }
  /** What the panes are made of. */
  const PANES = { dark: '#0f121a', light: '#ffffff' }
  /** Two colours that stay bright where they mix. */
  const LAMPS: Record<PageId, [near: string, far: string]> = {
    mines: ['#1fd17c', '#1f8be0'],
    merge: ['#ff8420', '#e0286c'],
    tower: ['#2f94ff', '#7b45ff'],
    snake: ['#ffbe1f', '#f2542d'],
    sudoku: ['#9a5cff', '#2f6dff'],
    pipes: ['#10c9bd', '#2a62f5'],
    nonogram: ['#ff4f9a', '#8743ff'],
    arrows: ['#a4dc1c', '#0aa878'],
    password: ['#8fa3c7', '#4a6bd8'],
    reversi: ['#a9b4c4', '#5a6f8c'],
    life: ['#7fd08a', '#5b7fe0'],
    progress: ['#6f7dff', '#e05ac0'],
  }

  const mouse = new MediaQuery('(hover: hover) and (pointer: fine)')
  const scheme = $derived(appearance.palette!.scheme)
  const background = $derived(appearance.option('background'))
  /**
   * The clearer the panes, the less light there is behind them, so that letters on them
   * are always as easy to read.
   */
  const dimmed = $derived(1 - CLEAR / Math.max(CLEAR, appearance.option('transparency') as number))
  const lamps: Lamps = $derived({
    night: colour(WALLS[scheme]),
    near: colour(LAMPS[page][0]),
    far: colour(LAMPS[page][1]),
    day: scheme === 'light',
  })

  let light = $state.raw<Light>()
  /** Whether this browser can draw the light that moves. */
  let able = $state(true)

  function colour(hex: string): Colour {
    const part = (at: number) => parseInt(hex.slice(at, at + 2), 16) / 255
    return [part(1), part(3), part(5)]
  }

  function shine(canvas: HTMLCanvasElement) {
    const drawn = untrack(() => Light.on(canvas, lamps))
    light = drawn
    able = !!drawn
    const lost = () => (able = false)
    canvas.addEventListener('webglcontextlost', lost)
    return () => {
      canvas.removeEventListener('webglcontextlost', lost)
      drawn?.stop()
      light = undefined
    }
  }

  $effect(() => light?.shine(lamps, background === 'still'))

  function onpointermove({ clientX, clientY, pointerType }: PointerEvent) {
    if (mouse.current && pointerType === 'mouse') light?.point(clientX, clientY)
  }
</script>

<svelte:window {onpointermove} onresize={() => light?.draw()} />
<svelte:document onpointerleave={() => light?.point()} />

<div
  class={['wallpaper', { plain: background === 'none' }]}
  aria-hidden="true"
  style:--night={WALLS[scheme]}
  style:--near={LAMPS[page][0]}
  style:--far={LAMPS[page][1]}
>
  {#if background !== 'none'}
    {#if able}
      <canvas {@attach shine}></canvas>
    {:else}
      <div class="still"></div>
    {/if}
    <div class="dim" style:background={PANES[scheme]} style:opacity={dimmed}></div>
    <div class="grain"></div>
  {/if}
</div>

<style>
  .wallpaper {
    position: fixed;
    z-index: -1;
    inset: 0;
    overflow: hidden;
    background: var(--night);
    pointer-events: none;
  }

  .plain {
    background: var(--background);
  }

  canvas,
  .still,
  .dim,
  .grain {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
  }

  canvas {
    transition: opacity 800ms ease;

    @starting-style {
      opacity: 0;
    }
  }

  /* For browsers that can't draw anything better. */
  .still {
    background:
      radial-gradient(
        120vmax 90vmax at 118% 128%,
        transparent 57%,
        color-mix(in srgb, var(--near) 45%, transparent) 62%,
        transparent 76%
      ),
      radial-gradient(
        70vmax 42vmax at 8% -12%,
        color-mix(in srgb, var(--near) 45%, transparent),
        transparent
      ),
      radial-gradient(
        60vmax 60vmax at 104% 18%,
        color-mix(in srgb, var(--far) 45%, transparent),
        transparent
      );
  }

  /* Without it, large and faint gradients show steps. */
  .grain {
    background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .5 0 0 0 0 .5 0 0 0 0 .5 0 0 0 .6 0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E");
    opacity: 0.09;
  }
</style>
