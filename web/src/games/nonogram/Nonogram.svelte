<script lang="ts">
  import { engine } from '../../engine/client.svelte'
  import { inProgress } from '../../engine/board'
  import type { NonogramMove, NonogramSize } from '../../engine/protocol'
  import { text } from '../../text'
  import { later } from '../../text/later'
  import { appearance } from '../../themes/appearance.svelte'
  import Bots from '../../ui/Bots.svelte'
  import Button from '../../ui/Button.svelte'
  import Choice from '../../ui/Choice.svelte'
  import Confirm from '../../ui/Confirm.svelte'
  import Desk from '../../ui/Desk.svelte'
  import Gallery from '../../ui/Gallery.svelte'
  import { shortcut, toolKeys } from '../../ui/keys'
  import { botNotes } from '../../ui/notes'
  import Board, { type Tool } from './Board.svelte'
  import { selection } from '../selection.svelte'
  import Lesson from './Lesson.svelte'
  import { missing, readFace } from './squares'

  const MOST_SLIPS = 3

  const view = $derived(engine.nonogram!)

  const words = $derived(later.nonogram)
  const Stamp = $derived(appearance.theme!.skins.stamp)
  const over = $derived(view.status !== 'playing')
  const left = $derived(missing(view.clues, view.cells))
  const playing = $derived(left === undefined ? words.unsure : words.playing(left))
  let tried = $state<{ number: number; cell: number }>()
  const status = $derived.by(() => {
    if (view.status !== 'playing') return words[view.status]
    if (tried?.number === view.number && readFace(view.cells[tried.cell]!) === 'guess')
      return words.unmark
    return view.slips > 0 ? `${playing} · ${words.slips(view.slips, MOST_SLIPS)}` : playing
  })
  const chips = $derived({
    easel: view.easel !== null && text.chips.easel,
    eraser: engine.level('nonogramEraser') > 0 && text.chips.eraser(view.erasers),
    solved: view.solved > 0 && text.chips.solved(view.solved),
  })
  const sizes = $derived(
    Object.fromEntries(
      Object.entries(words.sizes).slice(0, engine.level('nonogramSizes') + 1),
    ) as Record<NonogramSize, string>,
  )
  /** What is being painted has a size of its own if it belongs in the gallery. */
  const chosen = $derived(view.size ?? engine.view!.next.nonogram)
  /** Whether the next board will be a picture for the gallery. */
  const waiting = $derived(
    engine.gallery!.sets.some((set) => set.onEasel) && (over || view.easel === null),
  )

  const pick = selection<Tool>(
    'fill',
    'roller',
    () => view.number,
    () => view.rollers,
  )
  const tools = $derived({
    fill: words.tools.fill,
    cross: words.tools.cross,
    ...(engine.level('nonogramRoller') > 0 || view.rollers > 0
      ? { roller: words.tools.roller(view.rollers) }
      : {}),
  } as Record<Tool, string>)
  const tool = $derived(pick.value in tools ? pick.value : 'fill')

  function play(move: NonogramMove) {
    if (wanted) return
    // A cross can still be on its way to the worker. Let it judge the two
    // moves in order and use the resulting face to explain a refused fill.
    tried = 'fill' in move ? { number: view.number, cell: move.fill.cell } : undefined
    engine.act({ nonogram: move })
  }

  function roll(line: number) {
    // One stroke at a time, or the next tap would waste another.
    pick.reset()
    play({ roll: { line } })
  }

  /** A board waiting for the player to agree to discard the current one. */
  let wanted = $state<NonogramSize>()

  function start(next: NonogramSize) {
    wanted = undefined
    play({ new: { size: next } })
  }

  const next = $derived(engine.view!.next.nonogram)
  const begun = $derived(inProgress('nonogram', view))

  function ask() {
    if (begun) wanted = next
    else start(next)
  }

  /** Changes the next board, which comes at once if there is nothing to lose. */
  function change(size: NonogramSize, now: boolean) {
    if (now || !begun) start(size)
    else engine.act({ next: { nonogram: { size } } })
  }

  function onkeydown(event: KeyboardEvent) {
    if (wanted) return
    const key = shortcut(event)
    if (key === 'n') ask()
    else if (key === toolKeys.nonogramRoller) pick.toggle('roller')
  }
</script>

<svelte:window {onkeydown} />

<Desk game="nonogram" number={view.number} {status} bad={view.status === 'lost'} {chips}>
  {#snippet surface()}
    <Board
      {view}
      {tool}
      onmove={(tool, cell) => play(tool === 'cross' ? { cross: { cell } } : { fill: { cell } })}
      onroll={roll}
    />
    {#if view.status === 'won'}
      <div class="stamp"><Stamp text={view.easel === null ? words.stamp : words.hung} /></div>
    {/if}
  {/snippet}

  {#snippet lesson(card)}<Lesson {card} />{/snippet}

  {#snippet controls()}
    <Confirm
      {...text.discard}
      asking={wanted !== undefined}
      onconfirm={() => wanted && start(wanted)}
      oncancel={() => (wanted = undefined)}
    >
      <div class="controls">
        <Choice
          legend={words.tool}
          options={tools}
          value={tool}
          disabled={pick.disabled}
          onchoose={pick.choose}
        />
        <Button solid={over || waiting} onclick={() => ask()}>
          {waiting ? words.newPicture : words.newBoard}
        </Button>
        {#if Object.keys(sizes).length > 1}
          <Choice
            legend={words.size}
            tool="nonogramSizes"
            options={sizes}
            value={chosen}
            {next}
            onchoose={change}
          />
        {/if}
      </div>
    </Confirm>
  {/snippet}

  {#snippet bots()}
    <Bots game="nonogram" notes={botNotes('nonogram')} />
  {/snippet}

  {#snippet system()}<Gallery />{/snippet}
</Desk>

<style>
  .stamp {
    --stamp-delay: 350ms;

    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    pointer-events: none;
  }

  .controls {
    display: grid;
    gap: 0.75rem;
  }
</style>
