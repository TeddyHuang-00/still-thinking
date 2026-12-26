<script lang="ts">
  import type { Carry, TowerDesk } from '../../engine/protocol'
  import { text } from '../../text'
  import { appearance } from '../../themes/appearance.svelte'

  interface Props {
    board: TowerDesk['board']
    /** The best next move, for players with a guide. */
    hint: Carry | null
    /** The peg whose top disk is held. */
    lifted: number | undefined
    onpeg: (peg: number) => void
  }

  let { board, hint, lifted, onpeg }: Props = $props()

  const words = text.tower
  const Skin = $derived(appearance.theme!.skins.towerDisk)
  /** Disks of the same block move together. */
  const block = (disk: number) => Math.floor((disk - 1) / board.grip)
  const disks = $derived(
    board.pegs
      .flatMap((peg, x) =>
        peg.map((disk, level) => ({
          disk,
          x,
          level,
          up: lifted === x && block(disk) === block(peg.at(-1)!),
          above: peg.length - 1 - level,
        })),
      )
      .sort((a, b) => a.disk - b.disk),
  )

  const hinted = (peg: number) =>
    peg === hint?.from ? words.hint.from : peg === hint?.to ? words.hint.to : ''

  /** A disk can also be dragged: press one peg and let go over another. */
  function onpointerup(event: PointerEvent) {
    const under = document.elementFromPoint(event.clientX, event.clientY)
    const peg = under?.closest<HTMLElement>('[data-peg]')?.dataset.peg
    if (peg !== undefined && pressed !== undefined && Number(peg) !== pressed) {
      if (lifted === undefined) onpeg(pressed)
      onpeg(Number(peg))
    }
    pressed = undefined
  }

  let pressed: number | undefined
</script>

<svelte:window {onpointerup} onpointercancel={() => (pressed = undefined)} />

<div
  class="tower"
  role="group"
  aria-label={words.board}
  style:--pegs={board.pegs.length}
  style:--disks={board.disks}
>
  {#each board.pegs as peg, x (x)}
    <button
      type="button"
      data-peg={x}
      aria-label={words.peg(x + 1, peg, lifted === x) + hinted(x)}
      aria-pressed={lifted === x}
      onpointerdown={() => (pressed = x)}
      onclick={() => onpeg(x)}
    >
      {#if x === hint?.from}<span class="hint">↑</span>{/if}
      {#if x === hint?.to}<span class="hint">↓</span>{/if}
    </button>
  {/each}
  {#each disks as { disk, x, level, up, above } (disk)}
    <span
      class={['disk', { up }]}
      style:--x={x}
      style:--level={level}
      style:--above={above}
      style:--share={disk / board.disks}
      aria-hidden="true"
    >
      <Skin {disk} tallest={board.disks} />
    </span>
  {/each}
</div>

<style>
  .tower {
    --tall: clamp(15rem, 100dvh - var(--around-board, 12rem), 24rem);
    --disk-height: min(2.4rem, (var(--tall) - 4.5rem) / var(--disks));

    position: relative;
    display: grid;
    grid-template-columns: repeat(var(--pegs), 1fr);
    max-width: 42rem;
    height: var(--tall);
    margin-inline: auto;
    border: var(--frame-width) solid var(--text);
    background: var(--surface);
    container-type: inline-size;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    -webkit-touch-callout: none;
  }

  /* The whole column is the target, not only the thin peg. */
  button {
    position: relative;
    padding: 0;
    border: 0;
    border-bottom: 0.75rem solid var(--text);
    background: linear-gradient(var(--line), var(--line)) bottom / 6px calc(100% - 3rem) no-repeat;
    cursor: pointer;
    touch-action: none;
  }

  button[aria-pressed='true'] {
    background-color: color-mix(in srgb, var(--accent) 10%, transparent);
  }

  button:focus-visible {
    z-index: 1;
    outline-offset: -4px;
  }

  .hint {
    position: absolute;
    top: 0.15rem;
    right: 0.35rem;
    color: var(--accent);
    font-size: 1.5rem;
    font-weight: 900;
    line-height: 1;
  }

  @media (hover: hover) and (pointer: fine) {
    button:hover {
      background-color: color-mix(in srgb, var(--accent) 7%, transparent);
    }
  }

  .disk {
    --column: calc(100cqi / var(--pegs));
    --width: calc(var(--column) * (0.26 + 0.68 * var(--share)));

    position: absolute;
    bottom: 0.75rem;
    left: 0;
    width: var(--width);
    height: var(--disk-height);
    translate: calc((var(--x) + 0.5) * var(--column) - 50%)
      calc(var(--level) * var(--disk-height) * -1);
    transition: translate 130ms cubic-bezier(0.23, 1, 0.32, 1);
    pointer-events: none;
  }

  .up {
    translate: calc((var(--x) + 0.5) * var(--column) - 50%)
      calc((var(--tall) - var(--disk-height) * (1 + var(--above)) - 1.6rem) * -1);
  }

  @media (prefers-reduced-motion: reduce) {
    .disk {
      transition: none;
    }
  }
</style>
