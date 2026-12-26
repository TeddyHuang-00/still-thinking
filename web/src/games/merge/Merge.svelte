<script lang="ts">
  import { engine } from '../../engine/client.svelte'
  import type { Direction, MergeDesk, MergeMove } from '../../engine/protocol'
  import { text } from '../../text'
  import Bots from '../../ui/Bots.svelte'
  import Button from '../../ui/Button.svelte'
  import Choice from '../../ui/Choice.svelte'
  import Confirm from '../../ui/Confirm.svelte'
  import Desk from '../../ui/Desk.svelte'
  import { botNotes } from '../../ui/notes'
  import { shortcut } from '../../ui/keys'
  import { arrive } from '../../ui/motion'
  import Board from './Board.svelte'
  import Lesson from './Lesson.svelte'
  import { WILD } from './tile'
  import { paint } from './paint'

  let { desk }: { desk: MergeDesk } = $props()

  const words = text.merge
  const board = $derived(desk.board)
  const empty = $derived(board.tiles.length === 0)
  const top = $derived(Math.max(0, ...board.tiles.map(({ power }) => (power === WILD ? 0 : power))))
  const affordable = $derived(engine.view!.stock.ore >= desk.price)
  const crews = $derived(engine.crews!)
  const waiting = $derived(crews.boards.merge.some((cells) => cells.every((power) => power === 0)))

  const chips = $derived([
    ...(board.combo > 1 ? [text.chips.combo(board.combo)] : []),
    ...(board.rescues > 0 ? [text.chips.rescue(board.rescues)] : []),
    ...(board.best > 0 ? [text.chips.best(2 ** board.best)] : []),
  ])

  let asking = $state(false)
  let swinging = $state(false)
  /** Whether the next tile that is picked gets smashed. */
  const smashing = $derived(swinging && board.hammers > 0)

  const arrows: [Direction, string][] = [
    ['left', '←'],
    ['up', '↑'],
    ['down', '↓'],
    ['right', '→'],
  ]
  const keys: Record<string, Direction> = {
    arrowleft: 'left',
    arrowright: 'right',
    arrowup: 'up',
    arrowdown: 'down',
    a: 'left',
    d: 'right',
    w: 'up',
    s: 'down',
  }

  function play(detail: MergeMove) {
    engine.act({ type: 'merge', detail })
  }

  function slide(direction: Direction) {
    if (!board.stuck && !empty) play({ type: 'slide', direction })
  }

  function smash(cell: number) {
    swinging = false
    play({ type: 'smash', cell })
  }

  function start() {
    asking = false
    play({ type: 'new' })
  }

  function ask() {
    if (!affordable) return
    if (board.stuck || empty) start()
    else asking = true
  }

  function onkeydown(event: KeyboardEvent) {
    const key = shortcut(event)
    if (!key || asking) return
    if (keys[key]) {
      event.preventDefault()
      slide(keys[key])
    } else if (key === 'n') ask()
    else if (key === 'u' && board.undos > 0) play({ type: 'undo' })
    else if (key === 'h' && board.hammers > 0) swinging = !swinging
    else if (key === 'escape') swinging = false
  }
</script>

<svelte:window {onkeydown} />

<Desk
  game="merge"
  heading={words.heading(board.number)}
  status={smashing ? words.smash : board.stuck ? words.stuck : words.highest(2 ** top)}
  {chips}
>
  {#snippet surface()}
    <Board
      board={desk.board}
      seeds={engine.level('mergeSeeds')}
      {smashing}
      onslide={slide}
      onsmash={smash}
    />
  {/snippet}

  {#snippet lesson(card)}<Lesson {card} />{/snippet}

  {#snippet controls()}
    <Confirm {...text.discard} {asking} onconfirm={start} oncancel={() => (asking = false)}>
      <div class="controls">
        <div class="arrows">
          {#each arrows as [direction, arrow] (direction)}
            <Button aria-label={words.slide[direction]} onclick={() => slide(direction)}>
              {arrow}
            </Button>
          {/each}
        </div>
        {#if engine.level('mergeUndo') > 0}
          <div class="tools" in:arrive>
            <Button disabled={board.undos === 0} onclick={() => play({ type: 'undo' })}>
              {words.undo(board.undos)}
            </Button>
            {#if engine.level('mergeHammer') > 0}
              <div class="hammer" in:arrive>
                <Button
                  disabled={board.hammers === 0}
                  aria-pressed={smashing}
                  onclick={() => (swinging = !swinging)}
                >
                  {words.hammer(board.hammers)}
                </Button>
              </div>
            {/if}
          </div>
        {/if}
        <Button solid={board.stuck || empty} disabled={!affordable} onclick={ask}>
          {words.newBoard(desk.price)}
        </Button>
      </div>
    </Confirm>
  {/snippet}

  {#snippet bots()}
    <Bots
      boards={crews.boards.merge}
      {paint}
      notes={[...(waiting ? [text.bots.waiting] : []), ...botNotes('merge')]}
    >
      <Choice
        legend={text.bots.merging}
        options={text.bots.mergingOptions}
        value={crews.orders.merging ? 'yes' : 'no'}
        onchoose={(choice) =>
          engine.act({ type: 'order', detail: { ...crews.orders, merging: choice === 'yes' } })}
      />
    </Bots>
  {/snippet}
</Desk>

<style>
  .controls {
    display: grid;
    gap: 0.75rem;
  }

  .tools {
    display: grid;
    grid-auto-columns: 1fr;
    grid-auto-flow: column;
    gap: 0.5rem;
  }

  .hammer {
    display: grid;
  }

  .arrows {
    display: none;
    grid-template-columns: repeat(4, 1fr);
    gap: 0.5rem;
  }

  @media (hover: none), (pointer: coarse) {
    .arrows {
      display: grid;
    }
  }
</style>
