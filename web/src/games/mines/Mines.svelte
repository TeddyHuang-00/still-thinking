<script lang="ts">
  import { engine } from '../../engine/client.svelte'
  import type { Density, MinesMove, MinesSize } from '../../engine/protocol'
  import { text } from '../../text'
  import { appearance } from '../../themes/appearance.svelte'
  import Bots from '../../ui/Bots.svelte'
  import Button from '../../ui/Button.svelte'
  import Choice from '../../ui/Choice.svelte'
  import Confirm from '../../ui/Confirm.svelte'
  import Desk from '../../ui/Desk.svelte'
  import { botNotes } from '../../ui/notes'
  import { shortcut } from '../../ui/keys'
  import Board, { type Tool } from './Board.svelte'
  import Lesson from './Lesson.svelte'
  import { paint } from './paint'

  const view = $derived(engine.mines!)

  const words = text.mines
  const Stamp = $derived(appearance.theme!.skins.stamp)
  const over = $derived(view.status === 'won' || view.status === 'lost')
  const status = $derived(
    view.status === 'playing' ? words.playing(view.mines - view.flags) : words[view.status],
  )
  const crews = $derived(engine.crews!)
  /** The sizes that may be played so far, by the player and by bots. */
  const plots = $derived(
    Object.fromEntries(Object.entries(words.sizes).slice(0, crews.plots)) as Record<
      MinesSize,
      string
    >,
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
  const chips = $derived([
    ...(view.fuses > 0 ? [text.chips.fuse(view.fuses)] : []),
    ...(view.solved > 0 ? [text.chips.solved(view.solved)] : []),
  ])
  const tools = $derived({
    ...words.tools,
    ...(view.blasts > 0 ? { blast: words.blast(view.blasts) } : {}),
  } as Record<Tool, string>)

  let chosen = $state<Tool>('dig')
  /** Dynamite runs out. */
  const tool = $derived(chosen in tools ? chosen : 'dig')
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
    play({ [tool]: { cell } } as MinesMove)
    // One stick at a time, or the next click would be an expensive surprise.
    if (tool === 'blast') chosen = 'dig'
  }

  function start({ size, density }: Plot) {
    wanted = undefined
    // Boards from an earlier edition may be more than what is allowed now.
    play({
      new: {
        size: size in plots ? size : 'small',
        density: view.densities ? density : 'usual',
      },
    })
  }

  /** Asks for another board like this one, except for what is different. */
  function ask(different: Partial<Plot> = {}) {
    const plot = { size: view.size, density: view.density, ...different }
    if (view.status === 'playing') wanted = plot
    else start(plot)
  }

  function onkeydown(event: KeyboardEvent) {
    const key = shortcut(event)
    if (key === 'n') ask()
    else if (key === 'b' && view.blasts > 0) chosen = tool === 'blast' ? 'dig' : 'blast'
  }
</script>

<svelte:window {onkeydown} />

<Desk
  game="mines"
  heading={words.heading(view.number)}
  {status}
  bad={view.status === 'lost'}
  {chips}
>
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
        {#if view.haul > 0 && over}
          <div class="haul">
            <Button solid onclick={() => ask()}>{words.next(view.bonus)}</Button>
            <Button onclick={() => play('bank')}>{words.bank(view.haul)}</Button>
          </div>
        {:else}
          {#if view.haul > 0}<p class="held">{words.haul(view.haul)}</p>{/if}
          <div class={['tools', { short: view.blasts === 0 }]}>
            <Choice
              legend={words.tool}
              options={tools}
              value={tool}
              onchoose={(option) => (chosen = option)}
            />
          </div>
          <Button solid={over} onclick={() => ask()}>{words.newBoard}</Button>
        {/if}
        {#if crews.plots > 1}
          <div class="sizes">
            <Choice
              legend={words.size}
              options={plots}
              value={view.size}
              onchoose={(size) => ask({ size })}
            />
          </div>
        {/if}
        {#if densities}
          <div class="sizes">
            <Choice
              legend={words.density}
              options={densities}
              value={view.density}
              onchoose={(density) => ask({ density })}
            />
          </div>
        {/if}
      </div>
    </Confirm>
  {/snippet}

  {#snippet bots()}
    <Bots boards={crews.boards.mines} {paint} notes={botNotes('mines')}>
      {#if crews.plots > 1}
        <Choice
          legend={text.bots.plots}
          options={plots}
          value={crews.orders.plot}
          onchoose={(plot) => engine.act({ order: { ...crews.orders, plot } })}
        />
      {/if}
    </Bots>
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
  .haul,
  .held,
  .sizes {
    grid-column: 1 / -1;
  }

  .tools.short {
    grid-column: auto;
  }

  .haul {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.75rem;
  }

  .held {
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }

  @media (min-width: 72rem) {
    .controls,
    .haul {
      grid-template-columns: 1fr;
      gap: 1rem;
    }
  }
</style>
