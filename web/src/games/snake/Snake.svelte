<script lang="ts">
  import { onMount } from 'svelte'
  import { engine } from '../../engine/client.svelte'
  import { inProgress } from '../../engine/board'
  import type { Direction, SnakeMove, Speed } from '../../engine/protocol'
  import { text } from '../../text'
  import { later } from '../../text/later'
  import { appearance } from '../../themes/appearance.svelte'
  import Bots from '../../ui/Bots.svelte'
  import Button from '../../ui/Button.svelte'
  import Choice from '../../ui/Choice.svelte'
  import Confirm from '../../ui/Confirm.svelte'
  import Desk from '../../ui/Desk.svelte'
  import { directions, shortcut } from '../../ui/keys'
  import { botNotes } from '../../ui/notes'
  import Board from './Board.svelte'
  import Lesson from './Lesson.svelte'

  const desk = $derived(engine.snake!)

  const words = $derived(later.snake)
  const Stamp = $derived(appearance.theme!.skins.stamp)
  const board = $derived(desk.board)
  let asking = $state(false)
  const live = $derived(board.status === 'live')
  const over = $derived(board.status === 'crashed' || board.status === 'full')
  const status = $derived.by(() => {
    switch (board.status) {
      case 'fresh':
        return words.fresh
      case 'braked':
        return words.braked
      case 'shed':
        return words.shed
      case 'crashed':
        return words.crashed(board.bites)
      case 'full':
        return words.full
      case 'waiting':
        return board.speed === 'own' ? words.bites(board.bites) : words.paused
      case 'live':
        return words.bites(board.bites)
    }
  })
  const chips = $derived({
    brakes: engine.level('snakeBrake') > 0 && text.chips.brakes(board.brakes),
    skins: engine.level('snakeSkin') > 0 && text.chips.skins(board.skins),
    longest: board.best > 0 && text.chips.longest(board.best),
  })
  const speeds = $derived(
    Object.fromEntries(
      desk.speeds.map(({ speed, pay }) => [speed, words.choice(words.speeds[speed], pay)]),
    ) as Record<Speed, string>,
  )

  const cross: [Direction, string][] = [
    ['up', '↑'],
    ['left', '←'],
    ['down', '↓'],
    ['right', '→'],
  ]

  function play(move: SnakeMove) {
    engine.act({ snake: move })
  }

  function start() {
    asking = false
    play('new')
  }

  function ask() {
    if (!inProgress('snake', board)) return start()
    pause()
    asking = true
  }

  function turn(direction: Direction) {
    if (!asking && !over) play({ turn: { direction } })
  }

  const pause = () => engine.pause()

  /** What a tap or the space bar does. */
  function rest() {
    // Asks to pause even if no step was seen yet, for the quickest of fingers.
    if (!asking) play(over ? 'new' : 'pause')
  }

  /** Whether arrow keys choose a speed. After a click they should steer again. */
  let choosing = $state(false)

  function onkeydown(event: KeyboardEvent) {
    const key = shortcut(event)
    const on = event.target as Element
    if (!key || choosing || asking) return
    const direction = directions[key]
    if (direction) {
      event.preventDefault()
      // From here on, the space bar is for pausing and not for a clicked button.
      if (on instanceof HTMLElement) on.blur()
      // Holding a key down is a way to move, but only at your own pace.
      if (!event.repeat || board.speed === 'own') turn(direction)
    } else if (key === ' ' && !on.matches('button')) {
      event.preventDefault()
      rest()
    } else if (key === 'n') ask()
  }

  onMount(() => {
    look()
    return () => {
      // A snake must never run into a wall while nobody is looking.
      pause()
      engine.watch(false)
    }
  })

  function look() {
    pause()
    engine.watch(!document.hidden)
  }
</script>

<svelte:window {onkeydown} onblur={pause} />
<svelte:document onvisibilitychange={look} />

<Desk game="snake" number={board.number} {status} bad={board.status === 'crashed'} {chips}>
  {#snippet surface()}
    <Board {board} helped={desk.helped} paid={desk.paid} onturn={turn} ontap={rest} />
    {#if desk.board.status === 'full'}
      <div class="stamp"><Stamp text={words.stamp} /></div>
    {/if}
  {/snippet}

  {#snippet lesson(card)}<Lesson {card} />{/snippet}

  {#snippet controls()}
    <Confirm {...text.discard} {asking} onconfirm={start} oncancel={() => (asking = false)}>
      <div class="controls">
        <div class="cross">
          {#each cross as [direction, arrow] (direction)}
            <!-- Reacts to the touch itself, since a click would come too late. -->
            <Button
              aria-label={words.turn[direction]}
              style="grid-area: {direction}"
              onpointerdown={(event) => {
                event.preventDefault()
                turn(direction)
              }}
              onclick={(event) => event.detail === 0 && turn(direction)}
            >
              {arrow}
            </Button>
          {/each}
        </div>
        <div class="buttons">
          <Button disabled={!live} onclick={pause}>{words.pause}</Button>
          <Button solid={over} onclick={ask}>{words.newRun}</Button>
        </div>
        <div
          onfocusin={(event) => (choosing = (event.target as Element).matches(':focus-visible'))}
          onfocusout={() => (choosing = false)}
        >
          <Choice
            legend={words.speed}
            tool="snakeSpeed"
            options={speeds}
            value={board.speed}
            onchoose={(speed) => play({ speed: { speed } })}
          />
        </div>
      </div>
    </Confirm>
  {/snippet}

  {#snippet bots()}
    <Bots game="snake" notes={botNotes('snake')} />
  {/snippet}
</Desk>

<style>
  .controls {
    display: grid;
    gap: 0.75rem;
  }

  .buttons {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.5rem;
  }

  .stamp {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    pointer-events: none;
  }

  .cross {
    display: none;
    grid-template: '. up .' 3.25rem 'left down right' 3.25rem / 1fr 1fr 1fr;
    gap: 0.4rem;
    touch-action: none;
  }

  @media (hover: none), (pointer: coarse) {
    .cross {
      display: grid;
    }
  }
</style>
