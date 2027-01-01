<script lang="ts">
  import { engine } from '../../engine/client.svelte'
  import { inProgress } from '../../engine/board'
  import type { TowerMove } from '../../engine/protocol'
  import { text } from '../../text'
  import { later } from '../../text/later'
  import { sound } from '../../sound/sound.svelte'
  import { appearance } from '../../themes/appearance.svelte'
  import Bots from '../../ui/Bots.svelte'
  import Button from '../../ui/Button.svelte'
  import Confirm from '../../ui/Confirm.svelte'
  import Desk from '../../ui/Desk.svelte'
  import { botNotes } from '../../ui/notes'
  import { shortcut, toolKeys } from '../../ui/keys'
  import { arrive } from '../../ui/motion'
  import Board from './Board.svelte'
  import Lesson from './Lesson.svelte'

  const desk = $derived(engine.tower!)

  const words = $derived(later.tower)
  const Stamp = $derived(appearance.theme!.skins.stamp)
  const board = $derived(desk.board)
  let asking = $state(false)

  let lifted = $state<number>()
  const { disks } = $derived(engine.view!.next)
  const height = $derived(board.pegs.flat().length)

  const canUndo = $derived(engine.level('towerUndo') > 0)
  const chips = $derived({
    flawless:
      engine.level('towerFlawless') > 0 && board.bonus > 1 && text.chips.flawless(board.bonus),
    solved: board.solved > 0 && text.chips.solved(board.solved),
  })

  function play(move: TowerMove) {
    engine.act({ tower: move })
  }

  const top = (peg: number) => board.pegs[peg]?.at(-1)

  function lift(peg: number) {
    lifted = peg
    sound.play('lift', top(peg))
  }

  function peg(at: number) {
    const from = lifted
    lifted = undefined
    if (asking || board.done) return
    if (from === at) return sound.play('drop', top(at))
    const reaches = from !== undefined && (!board.near || Math.abs(at - from) === 1)
    if (from === undefined) {
      if (top(at) !== undefined) lift(at)
    } else if (!reaches) {
      // Too far away, so take that peg's disk instead if it has one.
      lift(top(at) === undefined ? from : at)
    } else if (top(from)! < (top(at) ?? Infinity)) {
      play({ carry: { from, to: at } })
    } else if (board.loose > 0) {
      play({ force: { from, to: at } })
    } else {
      // Not allowed there, so take that peg's disk instead.
      lift(at)
    }
  }

  function undo() {
    lifted = undefined
    play('undo')
  }

  function ask() {
    lifted = undefined
    if (inProgress('tower', board)) asking = true
    else start()
  }

  function start() {
    asking = false
    lifted = undefined
    play({ new: { disks } })
  }

  /** Changes the next tower, which comes at once if there is nothing to lose. */
  function change(disks: number) {
    if (!inProgress('tower', board)) play({ new: { disks } })
    else engine.act({ next: { tower: { disks } } })
  }

  function onkeydown(event: KeyboardEvent) {
    const key = shortcut(event)
    if (asking) return
    const at = Number(key) - 1
    if (at >= 0 && at < board.pegs.length) peg(at)
    else if (key === 'n') ask()
    else if (key === toolKeys.towerUndo && canUndo && board.canUndo) undo()
    else if (key === 'escape') lifted = undefined
  }
</script>

<svelte:window {onkeydown} />

<Desk
  game="tower"
  number={board.number}
  status={(board.done ? words.done : words.playing)(board.moves, board.fewest)}
  {chips}
>
  {#snippet surface()}
    <Board board={desk.board} hint={desk.hint} {lifted} onpeg={peg} />
    {#if desk.board.done}
      <div class="stamp"><Stamp text={words.stamp} /></div>
    {/if}
  {/snippet}

  {#snippet lesson(card)}<Lesson {card} />{/snippet}

  {#snippet controls()}
    <Confirm {...text.discard} {asking} onconfirm={start} oncancel={() => (asking = false)}>
      <div class="controls">
        {#if engine.level('towerLoose') > 0 || board.loose > 0}<p>
            {words.loose(board.loose)}
          </p>{/if}
        {#if desk.tallest > desk.shortest}
          <div class="height" in:arrive>
            <Button
              aria-label={words.fewer}
              disabled={disks <= desk.shortest}
              onclick={() => change(disks - 1)}
            >
              −
            </Button>
            <output>
              {disks === height ? words.disks(disks) : text.next.board(words.disks(disks))}
            </output>
            <Button
              aria-label={words.more}
              disabled={disks >= desk.tallest}
              onclick={() => change(disks + 1)}
            >
              +
            </Button>
          </div>
        {/if}
        <div class="buttons">
          {#if canUndo}
            <div class="undo" in:arrive>
              <Button disabled={!board.canUndo} onclick={undo}>{words.undo}</Button>
            </div>
          {/if}
          <Button solid={board.done} onclick={ask}>{words.newTower}</Button>
        </div>
      </div>
    </Confirm>
  {/snippet}

  {#snippet bots()}
    <Bots game="tower" notes={botNotes('tower')} />
  {/snippet}
</Desk>

<style>
  /* Comes down once the last disk has landed. */
  .stamp {
    --stamp-delay: 260ms;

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

  .controls p {
    font-weight: 600;
  }

  .buttons {
    display: grid;
    grid-auto-columns: 1fr;
    grid-auto-flow: column;
    gap: 0.5rem;
  }

  .undo {
    display: grid;
  }

  .height {
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: 0.5rem;
  }

  output {
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    text-align: center;
  }
</style>
