<script lang="ts">
  import { engine } from '../../engine/client.svelte'
  import { inProgress } from '../../engine/board'
  import type { SudokuMove, SudokuSize, Technique } from '../../engine/protocol'
  import { text } from '../../text'
  import { later } from '../../text/later'
  import { appearance } from '../../themes/appearance.svelte'
  import Bots from '../../ui/Bots.svelte'
  import Button from '../../ui/Button.svelte'
  import Choice from '../../ui/Choice.svelte'
  import Confirm from '../../ui/Confirm.svelte'
  import Desk from '../../ui/Desk.svelte'
  import { shortcut, toolKeys } from '../../ui/keys'
  import { botNotes } from '../../ui/notes'
  import Research from '../../ui/Research.svelte'
  import Board from './Board.svelte'
  import { selection } from '../selection.svelte'
  import Lesson from './Lesson.svelte'

  const MOST_SLIPS = 3
  const techniques: Technique[] = ['singles', 'lines', 'pairs', 'wings']

  const view = $derived(engine.sudoku!)

  const words = $derived(later.sudoku)
  const Stamp = $derived(appearance.theme!.skins.stamp)
  const over = $derived(view.status !== 'playing')
  const empty = $derived(view.digits.filter((digit) => digit === 0).length)
  const status = $derived(
    view.status !== 'playing'
      ? words[view.status]
      : view.slips > 0
        ? `${words.playing(empty)} · ${words.slips(view.slips, MOST_SLIPS)}`
        : words.playing(empty),
  )
  const chips = $derived({
    eraser: engine.level('sudokuEraser') > 0 && text.chips.eraser(view.erasers),
    solved: view.solved > 0 && text.chips.solved(view.solved),
  })
  const sizes = $derived(
    Object.fromEntries(
      Object.entries(words.sizes).slice(0, engine.level('sudokuGrids') + 1),
    ) as Record<SudokuSize, string>,
  )
  const grades = $derived(
    view.grades && view.size === 'large'
      ? (Object.fromEntries(
          view.grades.map((pay, at) => [techniques[at], words.choice(words.grades[at]!, pay)]),
        ) as Record<Technique, string>)
      : undefined,
  )

  let picked = $state(0)
  /** Smaller grids have fewer cells. */
  const chosen = $derived(Math.min(picked, view.digits.length - 1))
  /** The last digit that was used, which lights up until another cell is picked. */
  let used = $state(0)
  const lit = $derived(view.digits[chosen] || used)

  type Mode = 'write' | 'cross' | 'stamp'
  const pick = selection<Mode>(
    'write',
    'stamp',
    () => view.number,
    () => view.stamps,
  )
  const modes = $derived({
    write: words.modes.write,
    ...(view.marks ? { cross: words.modes.cross } : {}),
    ...(engine.level('sudokuStamp') > 0 || view.stamps > 0
      ? { stamp: words.modes.stamp(view.stamps) }
      : {}),
  } as Record<Mode, string>)
  const mode = $derived(pick.value in modes ? pick.value : 'write')

  const pad = $derived(
    Array.from({ length: view.side }, (_, at) => ({
      digit: at + 1,
      left: view.side - view.digits.filter((digit) => digit === at + 1).length,
    })),
  )

  function play(move: SudokuMove) {
    engine.act({ sudoku: move })
  }

  function press(digit: number) {
    if (wanted || digit > view.side || over) return
    used = digit
    if (mode === 'stamp') {
      // One stamp at a time, or the next digit would waste another.
      pick.reset()
      if (pad[digit - 1]!.left > 0) play({ stamp: { digit } })
      return
    }
    const cell = chosen
    if (view.digits[cell] || view.wrong[cell]! & (1 << (digit - 1))) return
    play(mode === 'cross' ? { cross: { cell, digit } } : { write: { cell, digit } })
  }

  function choose(cell: number) {
    picked = cell
    used = 0
  }

  interface Grid {
    size: SudokuSize
    grade: Technique
  }

  /** A grid waiting for the player to agree to discard the current one. */
  let wanted = $state<Grid>()

  function start({ size, grade }: Grid) {
    wanted = undefined
    used = 0
    const known = size in sizes ? size : 'small'
    const hardest = view.grades?.length ?? 1
    const fits = known === 'large' && techniques.indexOf(grade) < hardest
    play({ new: { size: known, grade: fits ? grade : 'singles' } })
  }

  const next = $derived<Grid>({
    size: engine.view!.next.sudoku,
    grade: engine.view!.next.grade,
  })
  const begun = $derived(inProgress('sudoku', view))

  function ask() {
    if (begun) wanted = next
    else start(next)
  }

  /** Changes the next grid, which comes at once if there is nothing to lose. */
  function change(different: Partial<Grid>, now: boolean) {
    const grid = { ...next, ...different }
    if (now || !begun) start(grid)
    else engine.act({ next: { sudoku: grid } })
  }

  function onkeydown(event: KeyboardEvent) {
    if (wanted) return
    const key = shortcut(event)
    if (!key) return
    if (/^[1-9]$/.test(key)) press(Number(key))
    else if (key === 'n') ask()
    else if (key === toolKeys.sudokuMarks && view.marks) pick.toggle('cross')
    else if (key === toolKeys.sudokuStamp) pick.toggle('stamp')
  }
</script>

<svelte:window {onkeydown} />

<Desk game="sudoku" number={view.number} {status} bad={view.status === 'lost'} {chips}>
  {#snippet surface()}
    <Board {view} diagonals={engine.isTwisted('sudoku')} {chosen} {lit} onchoose={choose} />
    {#if view.status === 'won'}
      <div class="stamp"><Stamp text={words.stamp} /></div>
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
        <div class="pad" role="group" aria-label={words.pad} style:--side={view.side}>
          {#each pad as { digit, left } (digit)}
            <button
              type="button"
              aria-label={words.digit(digit, left)}
              class={{ lit: digit === lit }}
              disabled={over || (left === 0 && mode !== 'write')}
              onclick={() => press(digit)}
            >
              <b>{digit}</b>
              <small>{left || ''}</small>
            </button>
          {/each}
        </div>
        {#if Object.keys(modes).length > 1}
          <Choice
            legend={words.mode}
            options={modes}
            value={mode}
            disabled={pick.disabled}
            onchoose={pick.choose}
          />
        {/if}
        <Button solid={over} onclick={() => ask()}>{words.newGrid}</Button>
        {#if Object.keys(sizes).length > 1}
          <Choice
            legend={words.size}
            tool="sudokuGrids"
            options={sizes}
            value={view.size}
            next={next.size}
            onchoose={(size, now) => change({ size }, now)}
          />
        {/if}
        {#if grades}
          <Choice
            legend={words.grade}
            tool="sudokuGrades"
            options={grades}
            value={view.grade}
            next={next.size === 'large' ? next.grade : undefined}
            onchoose={(grade, now) => change({ size: 'large', grade }, now)}
          />
        {/if}
      </div>
    </Confirm>
  {/snippet}

  {#snippet bots()}
    <Bots game="sudoku" notes={botNotes('sudoku')} />
  {/snippet}

  {#snippet stall()}<Research />{/snippet}
</Desk>

<style>
  .stamp {
    --stamp-delay: 300ms;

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

  .pad {
    display: grid;
    grid-template-columns: repeat(var(--side), 1fr);
    gap: 0.3rem;
  }

  .pad button {
    display: grid;
    place-items: center;
    min-height: 3.2rem;
    padding: 0.2rem 0;
    border: calc(var(--line-width) * 1.5) solid var(--outline);
    border-radius: var(--radius);
    background: var(--surface);
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    transition: scale 120ms ease-out;
  }

  .pad b {
    font: 700 1.35rem/1 var(--font-display);
  }

  .pad small {
    min-height: 1em;
    color: var(--text-soft);
    font-size: 0.75rem;
    line-height: 1;
  }

  .pad .lit {
    border-color: var(--accent);
    background: color-mix(in srgb, var(--accent) 24%, var(--surface));
  }

  .pad button:disabled {
    border-color: var(--line);
    color: var(--text-soft);
    cursor: default;
  }

  @media (prefers-reduced-motion: no-preference) {
    .pad button:enabled:active {
      scale: 0.95;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    .pad button:enabled:not(.lit):hover {
      background: color-mix(in srgb, var(--text) 9%, var(--surface));
    }
  }

  /* Beside the board there is room for a pad like that of a phone. */
  @media (min-width: 72rem) {
    .controls {
      gap: 1rem;
    }

    .pad {
      grid-template-columns: repeat(3, 1fr);
      gap: 0.4rem;
    }

    .pad[style*='--side: 4'] {
      grid-template-columns: repeat(2, 1fr);
    }
  }
</style>
