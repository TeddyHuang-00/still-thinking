<script lang="ts">
  import { engine } from '../../engine/client.svelte'
  import type { Direction, MergeDesk } from '../../engine/protocol'
  import { text } from '../../text'
  import Bots from '../../ui/Bots.svelte'
  import Button from '../../ui/Button.svelte'
  import Choice from '../../ui/Choice.svelte'
  import Confirm from '../../ui/Confirm.svelte'
  import Desk from '../../ui/Desk.svelte'
  import { botNotes } from '../../ui/notes'
  import Board from './Board.svelte'
  import { paint } from './paint'

  let { desk }: { desk: MergeDesk } = $props()

  const words = text.merge
  const board = $derived(desk.board)
  const empty = $derived(board.tiles.length === 0)
  const top = $derived(Math.max(0, ...board.tiles.map((tile) => tile.power)))
  const affordable = $derived(engine.view!.stock.ore >= desk.price)
  const crews = $derived(engine.crews!)
  const waiting = $derived(crews.boards.merge.some((cells) => cells.every((power) => power === 0)))

  let asking = $state(false)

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

  function slide(direction: Direction) {
    if (!board.stuck && !empty) engine.act({ type: 'merge', detail: { type: 'slide', direction } })
  }

  function start() {
    asking = false
    engine.act({ type: 'merge', detail: { type: 'new' } })
  }

  function ask() {
    if (!affordable) return
    if (board.stuck || empty) start()
    else asking = true
  }

  function onkeydown(event: KeyboardEvent) {
    const target = event.target as Element
    const busy = target.closest('dialog, input, textarea') || document.querySelector('dialog[open]')
    if (busy || asking || event.ctrlKey || event.metaKey || event.altKey) return
    const key = event.key.toLowerCase()
    if (keys[key]) {
      event.preventDefault()
      slide(keys[key])
    } else if (key === 'n') ask()
  }
</script>

<svelte:window {onkeydown} />

<Desk
  game="merge"
  heading={words.heading(board.number)}
  status={board.stuck ? words.stuck : words.highest(2 ** top)}
  help={{
    both: board.best > 0 ? [words.rules, words.best(2 ** board.best)] : [words.rules],
    mouse: [words.help.mouse],
    touch: [words.help.touch],
  }}
>
  {#snippet surface()}
    <Board board={desk.board} onslide={slide} />
  {/snippet}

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
