<script lang="ts">
  import { engine } from '../../engine/client.svelte'
  import { canSmash, inProgress } from '../../engine/board'
  import type { Direction, MergeMove } from '../../engine/protocol'
  import { text } from '../../text'
  import { later } from '../../text/later'
  import Bots from '../../ui/Bots.svelte'
  import Button from '../../ui/Button.svelte'
  import Choice from '../../ui/Choice.svelte'
  import Confirm from '../../ui/Confirm.svelte'
  import Desk from '../../ui/Desk.svelte'
  import { botNotes } from '../../ui/notes'
  import { directions, shortcut, toolKeys } from '../../ui/keys'
  import { arrive } from '../../ui/motion'
  import { from } from '../../ui/where.svelte'
  import Board from './Board.svelte'
  import Lesson from './Lesson.svelte'
  import { WILD } from './tile'

  const desk = $derived(engine.merge!)

  const words = $derived(later.merge)
  const board = $derived(desk.board)
  const empty = $derived(board.tiles.length === 0)
  const top = $derived(Math.max(0, ...board.tiles.map(({ power }) => (power === WILD ? 0 : power))))
  const affordable = $derived(engine.view!.stock.ore >= desk.price)
  const crews = $derived(engine.crews!)
  const waiting = $derived(crews.boards.merge.some((cells) => cells.every((power) => power === 0)))

  const chips = $derived({
    owed: board.owed > 0 && words.owed(board.owed),
    combo: board.combo > 1 && text.chips.combo(board.combo),
    rescue: engine.level('mergeRescue') > 0 && text.chips.rescue(board.rescues),
    stars: engine.level('mergeWild') > 0 && text.chips.stars(2 ** board.reach),
    best: board.best > 0 && text.chips.best(2 ** board.best),
  })

  let asking = $state(false)
  let armedOn = $state<number>()
  const ready = $derived(canSmash(board))
  /** Whether the next tile that is picked gets smashed. */
  const smashing = $derived(armedOn === board.number && ready)
  function toggleHammer() {
    armedOn = !smashing && ready ? board.number : undefined
  }

  const arrows: [Direction, string][] = [
    ['left', '←'],
    ['up', '↑'],
    ['down', '↓'],
    ['right', '→'],
  ]

  function play(move: MergeMove) {
    armedOn = undefined
    engine.act({ merge: move })
  }

  function slide(direction: Direction) {
    if (!asking && !board.stuck && !empty) play({ slide: { direction } })
  }

  function smash(cell: number) {
    if (!asking && ready) play({ smash: { cell } })
  }

  function start() {
    asking = false
    play('new')
  }

  function ask() {
    if (!affordable) return
    if (inProgress('merge', board)) asking = true
    else start()
  }

  function onkeydown(event: KeyboardEvent) {
    const key = shortcut(event)
    if (!key || asking) return
    if (directions[key]) {
      event.preventDefault()
      slide(directions[key])
    } else if (key === 'n') ask()
    else if (key === toolKeys.mergeUndo && board.undos > 0) play('undo')
    else if (key === toolKeys.mergeHammer) toggleHammer()
    else if (key === 'escape') armedOn = undefined
  }
</script>

<svelte:window {onkeydown} />

<Desk
  game="merge"
  number={board.number}
  status={smashing
    ? words.smash
    : empty
      ? words.newBoard(desk.price)
      : board.stuck
        ? words.stuck
        : words.highest(2 ** top)}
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
            <Button
              disabled={board.stuck || empty}
              aria-label={words.slide[direction]}
              onclick={() => slide(direction)}
            >
              {arrow}
            </Button>
          {/each}
        </div>
        {#if engine.level('mergeUndo') > 0}
          <div class="tools" in:arrive>
            <Button
              {@attach from('mergeUndo')}
              disabled={board.undos === 0}
              onclick={() => play('undo')}
            >
              {words.undo(board.undos)}
            </Button>
            {#if engine.level('mergeHammer') > 0}
              <div class="hammer" in:arrive>
                <Button disabled={!ready} aria-pressed={smashing} onclick={toggleHammer}>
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
    <Bots game="merge" notes={[...(waiting ? [text.bots.waiting] : []), ...botNotes('merge')]}>
      <Choice
        legend={text.bots.merging}
        options={text.bots.mergingOptions}
        value={crews.orders.merging ? 'yes' : 'no'}
        onchoose={(choice) => engine.act({ order: { ...crews.orders, merging: choice === 'yes' } })}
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
