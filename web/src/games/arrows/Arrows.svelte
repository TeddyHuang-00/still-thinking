<script lang="ts">
  import { engine } from '../../engine/client.svelte'
  import type { ArrowsMove, ArrowsSize } from '../../engine/protocol'
  import { text } from '../../text'
  import { later } from '../../text/later'
  import { appearance } from '../../themes/appearance.svelte'
  import Bots from '../../ui/Bots.svelte'
  import Button from '../../ui/Button.svelte'
  import Choice from '../../ui/Choice.svelte'
  import Confirm from '../../ui/Confirm.svelte'
  import Desk from '../../ui/Desk.svelte'
  import Hooks from '../../ui/Hooks.svelte'
  import { shortcut } from '../../ui/keys'
  import { botNotes } from '../../ui/notes'
  import Board from './Board.svelte'
  import Lesson from './Lesson.svelte'
  import { picture } from './picture'

  const view = $derived(engine.arrows!)

  const words = $derived(later.arrows)
  const Stamp = $derived(appearance.theme!.skins.stamp)
  const left = $derived(view.arrows.filter(({ gone }) => !gone).length)
  /** How many arrows were left when one ran into another. */
  let bumped = $state<number>()
  const status = $derived.by(() => {
    if (view.done) return words.done(view.longest)
    return bumped === left ? words.bumped : words.playing(left, view.chain)
  })
  const chips = $derived([
    ...(view.grace > 0 ? [text.chips.grace(view.grace)] : []),
    ...(view.solved > 0 ? [text.chips.solved(view.solved)] : []),
  ])
  const sizes = $derived(
    Object.fromEntries(
      Object.entries(words.sizes).slice(0, engine.level('arrowsSizes') + 1),
    ) as Record<ArrowsSize, string>,
  )

  type Tool = 'launch' | 'force'
  let wish = $state<Tool>('launch')
  const tools = $derived({
    launch: words.tools.launch,
    ...(view.force > 0 ? { force: words.tools.force(view.force) } : {}),
  } as Record<Tool, string>)
  const tool = $derived(wish in tools ? wish : 'launch')

  function play(move: ArrowsMove) {
    engine.act({ arrows: move })
  }

  function launch(cell: number, blocked: boolean) {
    bumped = blocked ? left : undefined
    play(tool === 'force' ? { force: { cell } } : { launch: { cell } })
    wish = 'launch'
  }

  /** A board waiting for the player to agree to discard the current one. */
  let wanted = $state<ArrowsSize>()

  function start(size: ArrowsSize) {
    wanted = bumped = undefined
    play({ new: { size } })
  }

  const next = $derived(engine.view!.next.arrows)
  const begun = $derived(!view.done && left < view.arrows.length)

  function ask() {
    if (begun) wanted = next
    else start(next)
  }

  /** Changes the next board, which comes at once if there is nothing to lose. */
  function change(size: ArrowsSize, now: boolean) {
    if (now || !begun) start(size)
    else engine.act({ next: { arrows: { size } } })
  }

  function onkeydown(event: KeyboardEvent) {
    const key = shortcut(event)
    if (key === 'n') ask()
    else if (key === 'r' && 'force' in tools) wish = tool === 'force' ? 'launch' : 'force'
  }
</script>

<svelte:window {onkeydown} />

<Desk game="arrows" number={view.number} {status} {chips}>
  {#snippet surface()}
    <Board
      {view}
      forced={tool === 'force'}
      link={1 + engine.level('arrowsChain') / 2}
      onlaunch={launch}
    />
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
            onchoose={(option) => (wish = option)}
          />
        {/if}
        <Button solid={view.done} onclick={() => ask()}>{words.newBoard}</Button>
        {#if Object.keys(sizes).length > 1}
          <Choice
            legend={words.size}
            tool="arrowsSizes"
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
    <Bots boards={engine.crews!.boards.arrows} game="arrows" {picture} notes={botNotes('arrows')} />
  {/snippet}

  {#snippet system()}<Hooks />{/snippet}
</Desk>

<style>
  .stamp {
    /* The last arrow has to leave first. */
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
