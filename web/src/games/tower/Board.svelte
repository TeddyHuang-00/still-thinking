<script lang="ts">
  import type { Carry, TowerDesk } from '../../engine/protocol'
  import { later } from '../../text/later'
  import Disk from './Disk.svelte'

  interface Props {
    board: TowerDesk['board']
    /** The best next move, for players with a guide. */
    hint: Carry | null
    /** The peg whose top disk is held. */
    lifted: number | undefined
    onpeg: (peg: number) => void
  }

  let { board, hint, lifted, onpeg }: Props = $props()

  const words = $derived(later.tower)
  /** Disks of the same block move together. */
  const block = (disk: number) => Math.floor((disk - 1) / board.grip)
  const disks = $derived(
    board.pegs
      .flatMap((stack, peg) =>
        stack.map((disk, level) => ({
          disk,
          peg,
          level,
          above: stack.length - 1 - level,
          up: lifted === peg && block(disk) === block(stack.at(-1)!),
        })),
      )
      .sort((a, b) => a.disk - b.disk),
  )

  /** Where each disk will be in the end, which is drawn on the peg they have to get to. */
  const places = $derived(
    Array.from({ length: board.disks }, (_, level) => ({
      level,
      share: (board.disks - level) / board.disks,
    })),
  )

  /** Whether the held disk can't get to a peg in one move. */
  const far = (peg: number) => board.near && lifted !== undefined && Math.abs(peg - lifted) > 1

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
  class={['tower', { near: board.near }]}
  role="group"
  aria-label={words.board}
  style:--pegs={board.pegs.length}
  style:--disks={board.disks}
>
  {#each board.pegs as peg, x (x)}
    <button
      type="button"
      data-peg={x}
      aria-label={words.peg(x + 1, peg, lifted === x, x === board.target) + hinted(x)}
      aria-pressed={lifted === x}
      class={{ far: far(x), target: x === board.target }}
      onpointerdown={() => (pressed = x)}
      onclick={() => onpeg(x)}
    >
      {#if x === board.target && !board.done}
        {#each places as { level, share } (level)}
          <span class="place" style:--level={level} style:--share={share}></span>
        {/each}
      {/if}
      {#if x === hint?.from}<span class="hint">↑</span>{/if}
      {#if x === hint?.to}<span class="hint">↓</span>{/if}
    </button>
  {/each}
  {#each disks as { disk, peg, level, above, up } (disk)}
    <Disk
      {disk}
      {peg}
      {level}
      {above}
      {up}
      tallest={board.disks}
      tower={board.number}
      done={board.done}
    />
  {/each}
</div>

<style>
  .tower {
    --tall: clamp(15rem, 100dvh - var(--around-board, 12rem), 24rem);
    /* Leave room above lifted disks for the guide arrows. */
    --lift: calc(var(--tall) - 2 * var(--frame-width) - 0.75rem - 1.9rem);
    --disk-height: min(2.4rem, (var(--tall) - 4.5rem) / var(--disks));

    position: relative;
    display: grid;
    grid-template-columns: repeat(var(--pegs), 1fr);
    max-width: 42rem;
    height: var(--tall);
    margin-inline: auto;
    border: var(--frame-width) solid var(--outline);
    background: var(--surface);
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
    border-bottom: 0.75rem solid var(--outline);
    background: linear-gradient(var(--line), var(--line)) bottom / 6px calc(100% - 3rem) no-repeat;
    cursor: pointer;
    touch-action: none;
  }

  .target {
    border-bottom-color: var(--accent);
    background-image: linear-gradient(
      color-mix(in srgb, var(--accent) 55%, var(--surface)),
      color-mix(in srgb, var(--accent) 55%, var(--surface))
    );
  }

  /* An empty place for every disk, as wide as the disk will be. */
  .place {
    position: absolute;
    inset-inline: calc(50% * (0.74 - 0.68 * var(--share)));
    bottom: calc(var(--level) * var(--disk-height));
    height: calc(var(--disk-height) - 2px);
    border: 1px dashed color-mix(in srgb, var(--accent) 65%, transparent);
    border-radius: 0.2rem;
    animation: mark 200ms cubic-bezier(0.23, 1, 0.32, 1) backwards;
    animation-delay: calc(var(--level) * 25ms);
  }

  @keyframes mark {
    from {
      opacity: 0;
    }
  }

  button[aria-pressed='true'] {
    background-color: color-mix(in srgb, var(--accent) 10%, transparent);
  }

  button:focus-visible {
    z-index: 1;
    outline-offset: -4px;
  }

  /* Arrows between the pegs show the only ways there are. */
  .near button:not(:nth-last-of-type(1))::after {
    position: absolute;
    right: -0.75rem;
    bottom: -0.05rem;
    z-index: 1;
    width: 1.5rem;
    color: var(--accent);
    font-size: 1.4rem;
    font-weight: 800;
    line-height: 1;
    text-align: center;
    pointer-events: none;
    content: '⇄' / '';
  }

  button.far {
    background-color: color-mix(in srgb, var(--text) 12%, transparent);
    cursor: not-allowed;
  }

  .hint {
    position: absolute;
    top: 0.15rem;
    /* Keep the arrow close to its peg without lining up the two stems. */
    left: calc(50% + min(15%, 1rem));
    translate: -50% 0;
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
</style>
