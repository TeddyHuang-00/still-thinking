<script lang="ts">
  import { engine } from '../../engine/client.svelte'
  import type { MinesMove, MinesSize, MinesView } from '../../engine/protocol'
  import { text } from '../../text'
  import { appearance } from '../../themes/appearance.svelte'
  import Bots from '../../ui/Bots.svelte'
  import Button from '../../ui/Button.svelte'
  import Choice from '../../ui/Choice.svelte'
  import Confirm from '../../ui/Confirm.svelte'
  import Desk from '../../ui/Desk.svelte'
  import { botNotes } from '../../ui/notes'
  import Board, { type Tool } from './Board.svelte'
  import { paint } from './paint'

  let { view }: { view: MinesView } = $props()

  const words = text.mines
  const Stamp = $derived(appearance.theme!.skins.stamp)
  const over = $derived(view.status === 'won' || view.status === 'lost')
  const status = $derived(
    view.status === 'playing' ? words.playing(view.mines - view.flags) : words[view.status],
  )
  const crews = $derived(engine.crews!)
  /** The sizes that bots may work on so far. */
  const plots = $derived(
    Object.fromEntries(Object.entries(words.sizes).slice(0, crews.plots)) as Record<
      MinesSize,
      string
    >,
  )

  let tool = $state<Tool>('dig')
  /** A board waiting for the player to agree to discard the current one. */
  let wanted = $state<MinesSize>()

  function play(detail: MinesMove) {
    engine.act({ type: 'mines', detail })
  }

  function start(size: MinesSize) {
    wanted = undefined
    play({ type: 'new', size })
  }

  function ask(size: MinesSize) {
    if (view.status === 'playing') wanted = size
    else start(size)
  }

  function onkeydown(event: KeyboardEvent) {
    const plain = !event.ctrlKey && !event.metaKey && !event.altKey
    if (plain && event.key.toLowerCase() === 'n') ask(view.size)
  }
</script>

<Desk
  game="mines"
  heading={words.heading(view.number)}
  {status}
  bad={view.status === 'lost'}
  help={{
    both: view.solved > 0 ? [words.rules, words.solved(view.solved)] : [words.rules],
    mouse: [words.help.mouse, words.help.keyboard],
    touch: [words.help.touch],
  }}
  {onkeydown}
>
  {#snippet surface()}
    <Board {view} {tool} onmove={(type, cell) => play({ type, cell })} />
    {#if view.status === 'won'}
      <div class="stamp"><Stamp text={words.stamp} /></div>
    {/if}
  {/snippet}

  {#snippet controls()}
    <Confirm
      {...text.discard}
      asking={wanted !== undefined}
      onconfirm={() => wanted && start(wanted)}
      oncancel={() => (wanted = undefined)}
    >
      <div class="controls">
        {#if view.haul > 0 && view.status !== 'playing'}
          <div class="haul">
            <Button solid onclick={() => ask(view.size)}>{words.next(view.bonus)}</Button>
            <Button onclick={() => play({ type: 'bank' })}>{words.bank(view.haul)}</Button>
            <p>{words.risk}</p>
          </div>
        {:else}
          {#if view.haul > 0}<p class="held">{words.haul(view.haul)}</p>{/if}
          <Choice
            legend={words.tool}
            options={words.tools}
            value={tool}
            onchoose={(chosen) => (tool = chosen)}
          />
          <Button solid={over} onclick={() => ask(view.size)}>{words.newBoard}</Button>
        {/if}
        <div class="sizes">
          <Choice legend={words.size} options={words.sizes} value={view.size} onchoose={ask} />
        </div>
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
          onchoose={(plot) => engine.act({ type: 'order', detail: { ...crews.orders, plot } })}
        />
      {/if}
    </Bots>
  {/snippet}
</Desk>

<style>
  .stamp {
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

  .haul,
  .held,
  .sizes {
    grid-column: 1 / -1;
  }

  .haul {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.75rem;
  }

  .haul p {
    grid-column: 1 / -1;
    color: var(--text-soft);
    font-size: 0.9rem;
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
