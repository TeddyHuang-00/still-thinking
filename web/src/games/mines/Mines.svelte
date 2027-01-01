<script lang="ts">
  import { engine } from '../../engine/client.svelte'
  import { inProgress } from '../../engine/board'
  import type { Density, MinesMove, MinesSize } from '../../engine/protocol'
  import { text } from '../../text'
  import { appearance } from '../../themes/appearance.svelte'
  import Bots from '../../ui/Bots.svelte'
  import Button from '../../ui/Button.svelte'
  import Choice from '../../ui/Choice.svelte'
  import Confirm from '../../ui/Confirm.svelte'
  import Desk from '../../ui/Desk.svelte'
  import { botNotes } from '../../ui/notes'
  import { shortcut, toolKeys } from '../../ui/keys'
  import { settle } from '../../ui/settle'
  import { firstUpgrade } from '../../ui/where.svelte'
  import Board, { type Tool } from './Board.svelte'
  import { selection } from '../selection.svelte'
  import Lesson from './Lesson.svelte'

  const view = $derived(engine.mines!)

  const words = $derived(text.mines)
  const Stamp = $derived(appearance.theme!.skins.stamp)
  const over = $derived(view.status === 'won' || view.status === 'lost')
  const status = $derived(
    view.status === 'playing' || (view.status === 'fresh' && view.flags > 0)
      ? words.playing(view.cells.replace(/[0-8]/g, '').length - view.mines, view.flags, view.mines)
      : words[view.status],
  )
  /** The sizes that may be played so far. */
  const sizes = $derived(
    Object.fromEntries(
      Object.entries(words.sizes).slice(0, engine.level('minesPlots') + 1),
    ) as Record<MinesSize, string>,
  )
  const densities = $derived.by(() => {
    if (!view.densities) return
    const names = Object.entries(words.densities)
    const options = names.map(([density, name], at) => [
      density,
      words.choice(name, view.densities![at]!),
    ])
    return Object.fromEntries(options) as Record<Density, string>
  })
  const chips = $derived({
    fuse: engine.level('minesFuse') > 0 && text.chips.fuse(view.fuses),
    solved: view.solved > 0 && text.chips.solved(view.solved),
  })
  /** Its place stays when there is none left. */
  const blasting = $derived(engine.level('minesBlast') > 0 || view.blasts > 0)
  const tools = $derived({
    ...words.tools,
    ...(blasting ? { blast: words.blast(view.blasts) } : {}),
  } as Record<Tool, string>)

  const pick = selection<Tool>(
    'dig',
    'blast',
    () => view.number,
    () => view.blasts,
  )
  const tool = $derived(pick.value)
  /** Whether wins in a row pay more, so that there is something to lose. */
  const chaining = $derived(engine.level('minesChain') > 0 || view.haul > 0)
  /** Whether it is time to choose between going on and what there is. */
  const tempting = $derived(over && view.haul > 0)
  const bankable = $derived(view.status !== 'playing' && view.haul > 0)
  interface Plot {
    size: MinesSize
    density: Density
  }

  /** A board waiting for the player to agree to discard the current one. */
  let wanted = $state<Plot>()

  function play(move: MinesMove) {
    engine.act({ mines: move })
  }

  function use(tool: Tool, cell: number) {
    if (wanted) return
    play({ [tool]: { cell } } as MinesMove)
    // One stick at a time, or the next click would be an expensive surprise.
    if (tool === 'blast') pick.reset()
  }

  function start({ size, density }: Plot) {
    wanted = undefined
    // Boards from an earlier edition may be more than what is allowed now.
    play({
      new: {
        size: size in sizes ? size : 'small',
        density: view.densities ? density : 'usual',
      },
    })
  }

  const next = $derived<Plot>({
    size: engine.view!.next.mines,
    density: engine.view!.next.density,
  })
  const begun = $derived(inProgress('mines', view))

  function ask() {
    if (begun) wanted = next
    else start(next)
  }

  /** Changes the next board, which comes at once if there is nothing to lose. */
  function change(different: Partial<Plot>, now: boolean) {
    const plot = { ...next, ...different }
    if (now || !begun) start(plot)
    else engine.act({ next: { mines: plot } })
  }

  function seeUpgrade() {
    firstUpgrade.button?.focus({ preventScroll: true })
    firstUpgrade.button?.scrollIntoView({ block: 'center', inline: 'nearest' })
  }

  function onkeydown(event: KeyboardEvent) {
    if (wanted) return
    const key = shortcut(event)
    if (key === 'n') ask()
    else if (key === toolKeys.minesBlast) pick.toggle('blast')
  }
</script>

<svelte:window {onkeydown} />

<Desk game="mines" number={view.number} {status} bad={view.status === 'lost'} {chips}>
  {#snippet surface()}
    <Board {view} {tool} wraps={engine.isTwisted('mines')} onmove={use} />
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
        <!-- Everything has a place of its own. A copilot is so quick that all below would
             jump if something came and went with every board. -->
        <div class={['tools', { short: !blasting }]}>
          <Choice
            legend={words.tool}
            options={tools}
            value={tool}
            disabled={pick.disabled}
            onchoose={pick.choose}
          />
        </div>
        <div class={['next', { short: !blasting }]} {@attach settle}>
          <Button solid={over} onclick={() => ask()}>
            <span class={{ away: tempting }}>{words.newBoard}</span>
            {#if chaining}<span class={{ away: !tempting }}>{words.next(view.bonus)}</span>{/if}
          </Button>
        </div>
        {#if firstUpgrade.button}
          <div class="suggestion">
            <Button onclick={seeUpgrade}>
              {text.shop.see(text.shop.upgrades.minesYield.name)}
            </Button>
          </div>
        {/if}
        {#if chaining}
          <div class="haul">
            <Button disabled={!bankable} onclick={() => play('bank')}>
              {(bankable ? words.bank : words.haul)(view.haul)}
            </Button>
          </div>
        {/if}
        {#if Object.keys(sizes).length > 1}
          <div class="sizes">
            <Choice
              legend={words.size}
              tool="minesPlots"
              options={sizes}
              value={view.size}
              next={next.size}
              onchoose={(size, now) => change({ size }, now)}
            />
          </div>
        {/if}
        {#if densities}
          <div class="sizes">
            <Choice
              legend={words.density}
              options={densities}
              value={view.density}
              next={next.density}
              onchoose={(density, now) => change({ density }, now)}
            />
          </div>
        {/if}
      </div>
    </Confirm>
  {/snippet}

  {#snippet bots()}
    <Bots game="mines" notes={botNotes('mines')} />
  {/snippet}
</Desk>

<style>
  /* Comes down once the last flags are up. */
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
    grid-template-columns: 1fr 1fr;
    align-items: end;
    gap: 0.75rem;
  }

  .tools,
  .next,
  .haul,
  .suggestion,
  .sizes {
    display: grid;
    grid-column: 1 / -1;
  }

  .short {
    grid-column: auto;
  }

  .haul {
    font-variant-numeric: tabular-nums;
  }

  /* Both texts take their room, so that the button is as high with either. */
  .next :global(button) {
    display: grid;
    place-items: center;
  }

  .next span {
    grid-area: 1 / 1;
  }

  .away {
    visibility: hidden;
  }

  @media (min-width: 72rem) {
    .controls {
      grid-template-columns: 1fr;
      gap: 1rem;
    }

    .short {
      grid-column: 1 / -1;
    }
  }
</style>
