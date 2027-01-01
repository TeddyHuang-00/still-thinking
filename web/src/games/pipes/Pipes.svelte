<script lang="ts">
  import { engine } from '../../engine/client.svelte'
  import { inProgress } from '../../engine/board'
  import type { PipesMove, PipesSize } from '../../engine/protocol'
  import { text } from '../../text'
  import { later } from '../../text/later'
  import { appearance } from '../../themes/appearance.svelte'
  import Bots from '../../ui/Bots.svelte'
  import Button from '../../ui/Button.svelte'
  import Choice from '../../ui/Choice.svelte'
  import Confirm from '../../ui/Confirm.svelte'
  import Desk from '../../ui/Desk.svelte'
  import { shortcut, toolKeys } from '../../ui/keys'
  import Main from '../../ui/Main.svelte'
  import { botNotes } from '../../ui/notes'
  import Board, { type Tool } from './Board.svelte'
  import { selection } from '../selection.svelte'
  import Lesson from './Lesson.svelte'

  const view = $derived(engine.pipes!)

  const words = $derived(later.pipes)
  const Stamp = $derived(appearance.theme!.skins.stamp)
  const dry = $derived(view.reach.filter((steps) => steps === null).length)
  const status = $derived(
    view.done
      ? words.done(view.turns, view.fewest)
      : words.playing(dry - view.patches, view.turns, view.fewest),
  )
  const chips = $derived({
    patches: view.patches > 0 && text.chips.patches(view.patches),
    solved: view.solved > 0 && text.chips.solved(view.solved),
  })
  const sizes = $derived(
    Object.fromEntries(
      Object.entries(words.sizes).slice(0, engine.level('pipesWorks') + 1),
    ) as Record<PipesSize, string>,
  )

  const pick = selection<Tool>(
    'right',
    'rubber',
    () => view.number,
    () => view.rubber,
  )
  const tools = $derived({
    right: words.tools.right,
    ...(view.bothWays ? { left: words.tools.left } : {}),
    ...(engine.level('pipesRubber') > 0 || view.rubber > 0
      ? { rubber: words.tools.rubber(view.rubber) }
      : {}),
  } as Record<Tool, string>)
  const tool = $derived(pick.value in tools ? pick.value : 'right')

  function play(move: PipesMove) {
    engine.act({ pipes: move })
  }

  function move(cell: number, used: Tool) {
    if (wanted) return
    if (used === 'rubber') {
      pick.reset()
      play({ loosen: { cell } })
    } else {
      play({ turn: { cell, left: used === 'left' } })
    }
  }

  /** A board waiting for the player to agree to discard the current one. */
  let wanted = $state<PipesSize>()

  function start(size: PipesSize) {
    wanted = undefined
    play({ new: { size } })
  }

  const next = $derived(engine.view!.next.pipes)
  const begun = $derived(inProgress('pipes', view))

  function ask() {
    if (begun) wanted = next
    else start(next)
  }

  /** Changes the next board, which comes at once if there is nothing to lose. */
  function change(size: PipesSize, now: boolean) {
    if (now || !begun) start(size)
    else engine.act({ next: { pipes: { size } } })
  }

  function onkeydown(event: KeyboardEvent) {
    if (wanted) return
    const key = shortcut(event)
    if (key === 'n') ask()
    else if (key === toolKeys.pipesRubber) pick.toggle('rubber')
  }
</script>

<svelte:window {onkeydown} />

<Desk game="pipes" number={view.number} {status} {chips}>
  {#snippet surface()}
    <Board {view} wraps={engine.isTwisted('pipes')} {tool} onmove={move} />
    {#if view.done}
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
        {#if Object.keys(tools).length > 1}
          <Choice
            legend={words.tool}
            options={tools}
            value={tool}
            disabled={pick.disabled}
            onchoose={pick.choose}
          />
        {/if}
        <Button solid={view.done} onclick={() => ask()}>{words.newBoard}</Button>
        {#if Object.keys(sizes).length > 1}
          <Choice
            legend={words.size}
            tool="pipesWorks"
            options={sizes}
            value={view.size}
            {next}
            onchoose={change}
          />
        {/if}
      </div>
    </Confirm>
  {/snippet}

  {#snippet bots()}
    <Bots game="pipes" notes={botNotes('pipes')} />
  {/snippet}

  {#snippet system()}<Main />{/snippet}
</Desk>

<style>
  .stamp {
    /* The water has to get there first. */
    --stamp-delay: 450ms;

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
