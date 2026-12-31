<script lang="ts">
  import { engine } from '../../engine/client.svelte'
  import type { GameId, LifeMove } from '../../engine/protocol'
  import { text } from '../../text'
  import { later } from '../../text/later'
  import Button from '../../ui/Button.svelte'
  import Either from '../../ui/Either.svelte'
  import Guest from '../../ui/Guest.svelte'
  import Icon from '../../ui/Icon.svelte'
  import { pageIcons } from '../../ui/icons'
  import { shortcut } from '../../ui/keys'
  import Switch from '../../ui/Switch.svelte'
  import Crew from './Crew.svelte'
  import Field from './Field.svelte'
  import Lesson from './Lesson.svelte'

  const view = $derived(engine.life!)
  const words = $derived(later.life)

  const alive = $derived(view.cells.filter(Boolean).length)
  const placing = $derived(view.step === null)
  const over = $derived(view.step === view.steps)
  const atWork = $derived(view.crew.reduce((all, cells) => all + cells, 0))
  const same = $derived(view.alive.join() === view.crew.join())

  const status = $derived.by(() => {
    if (over) return words.over(alive, view.steps)
    if (view.step !== null) return words.running(view.step, view.steps, alive)
    if (alive === 0) return words.empty
    return alive < view.seeds ? words.left(view.seeds - alive) : words.ready
  })
  const percent = $derived(view.hand * 100)
  const chips = $derived([words.seeds(view.seeds, view.more ?? undefined), words.hand(percent)])

  let wish = $state<GameId>('mines')
  /** The colour of the next cell. */
  const colour = $derived(view.games.includes(wish) ? wish : view.games[0])

  function play(move: LifeMove) {
    engine.act({ life: move })
  }

  /** Lets them live, or goes back to where they were placed. */
  function go() {
    if (!placing) play('stop')
    else if (alive > 0) play('start')
  }

  function onkeydown(event: KeyboardEvent) {
    const key = shortcut(event)
    const game = view.games[Number(key) - 1]
    if (game) wish = game
    else if (key === 's') go()
  }
</script>

<svelte:window {onkeydown} />

<Guest game="life" number={view.fields + (over ? 0 : 1)} {status} {chips} finds={words.work}>
  {#snippet surface()}
    <div class="all">
      <Field
        {view}
        {colour}
        onput={(cell, game) => play({ put: { cell, game } })}
        onstop={() => play('stop')}
      />
      <div class="colours" role="radiogroup" aria-label={words.colours}>
        {#each view.games as game (game)}
          <button
            type="button"
            role="radio"
            aria-checked={game === colour}
            aria-label={text.games[game]}
            title={text.games[game]}
            style:--colour="var(--{game}-accent)"
            style:--on-colour="var(--{game}-on-accent)"
            onclick={() => (wish = game)}
          >
            <Icon path={pageIcons[game]} />
          </button>
        {/each}
      </div>
    </div>
  {/snippet}

  {#snippet lesson(card)}<Lesson {card} />{/snippet}

  {#snippet controls()}
    <div class="controls">
      <Button solid={placing && alive > 0} disabled={placing && alive === 0} onclick={go}>
        <Either labels={[words.start, words.stop, words.edit]} at={placing ? 0 : over ? 2 : 1} />
      </Button>
      <Button
        disabled={alive === 0 || (over ? same : !placing)}
        onclick={() => play(over ? 'hire' : 'clear')}
      >
        <Either labels={[words.clear, words.hire]} at={over ? 1 : 0} />
      </Button>
      <Button disabled={atWork === 0} onclick={() => play('again')}>{words.again}</Button>
    </div>
  {/snippet}

  {#snippet switches()}
    <Switch
      label={words.gardener.label}
      note={words.gardener.about}
      on={view.alone}
      onchange={(alone) => play({ alone })}
    />
  {/snippet}

  {#snippet found()}<Crew {view} />{/snippet}
</Guest>

<style>
  .controls {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .all {
    display: grid;
    gap: 0.75rem;
    width: 100%;
    margin-inline: auto;
  }

  .colours {
    display: grid;
    grid-template-columns: repeat(8, minmax(0, 2.75rem));
    justify-content: center;
    gap: 0.35rem;
  }

  .colours button {
    display: grid;
    place-items: center;
    aspect-ratio: 1;
    min-width: 0;
    padding: 0;
    border: calc(var(--line-width) * 1.5) solid var(--colour);
    border-radius: var(--radius);
    background: var(--surface);
    color: var(--colour);
    cursor: pointer;
    touch-action: manipulation;
    transition: scale 120ms ease-out;
  }

  .colours [aria-checked='true'] {
    background: var(--colour);
    color: var(--on-colour);
  }

  .colours :global(svg) {
    width: 60%;
    height: 60%;
  }

  @media (hover: hover) and (pointer: fine) {
    .colours [aria-checked='false']:hover {
      background: color-mix(in srgb, var(--colour) 14%, var(--surface));
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    .colours button:active {
      scale: 0.95;
    }
  }
</style>
