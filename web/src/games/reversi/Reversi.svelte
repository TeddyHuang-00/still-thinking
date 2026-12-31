<script lang="ts">
  import { untrack } from 'svelte'
  import { engine } from '../../engine/client.svelte'
  import type { ReversiMove } from '../../engine/protocol'
  import { later } from '../../text/later'
  import { appearance } from '../../themes/appearance.svelte'
  import Button from '../../ui/Button.svelte'
  import Guest from '../../ui/Guest.svelte'
  import { shortcut } from '../../ui/keys'
  import Switch from '../../ui/Switch.svelte'
  import { from } from '../../ui/where.svelte'
  import Board from './Board.svelte'
  import Lesson from './Lesson.svelte'
  import Opponent from './Opponent.svelte'

  const view = $derived(engine.reversi!)
  const words = $derived(later.reversi)
  const Stamp = $derived(appearance.theme!.skins.stamp)

  const version = $derived(engine.view!.build.edition)
  const discs = (side: 'you' | 'them') => view.discs.filter((disc) => disc === side).length
  const yours = $derived(discs('you'))
  const theirs = $derived(discs('them'))
  const end = $derived(yours > theirs ? 'won' : yours < theirs ? 'lost' : 'drawn')

  /** The board on which the player has made a move, and isn't just watching. */
  let joined = $state<number>()
  const status = $derived.by(() => {
    if (!view.turn) return end === 'drawn' ? words.drawn(yours) : words[end](yours, theirs)
    if (view.alone && joined !== view.played) return words.duel(version)
    if (view.turn === 'them') {
      return view.passed ? words.stuck(version - 1) : words.thinking(version - 1)
    }
    return view.passed ? words.passed(version - 1) : words.yours
  })

  /** Whoever only watches needs no advice. */
  const hint = $derived(view.alone && joined !== view.played ? null : view.hint)

  function play(move: ReversiMove) {
    engine.act({ reversi: move })
  }

  function put(cell: number) {
    joined = untrack(() => view.played)
    play({ put: { cell } })
  }

  function onkeydown(event: KeyboardEvent) {
    const key = shortcut(event)
    if (key === 'n' && !view.turn) play('next')
    if (key === 'u' && view.canUndo) play('undo')
  }
</script>

<svelte:window {onkeydown} />

<Guest game="reversi" number={view.played + (view.turn ? 1 : 0)} {status} company={words.opponent}>
  {#snippet surface()}
    <div class="all reversi">
      <div class="board">
        <Board {view} {hint} onput={put} />
        {#if !view.turn}
          <div class="stamp"><Stamp text={words.stamps[end]} /></div>
        {/if}
      </div>
      <div class="score" role="img" aria-label={words.score(yours, theirs)}>
        <b>{yours}</b>
        <span class="bar" style:--yours={yours / (yours + theirs)}><span></span></span>
        <b>{theirs}</b>
      </div>
    </div>
  {/snippet}

  {#snippet lesson(card)}<Lesson {card} />{/snippet}

  {#snippet controls()}
    <div class="controls">
      <Button solid={!view.turn} disabled={view.turn !== null} onclick={() => play('next')}>
        {words.next}
      </Button>
      {#if engine.level('reversiUndo') > 0}
        <Button disabled={!view.canUndo} onclick={() => play('undo')} {@attach from('reversiUndo')}>
          {words.undo(view.undos)}
        </Button>
      {/if}
    </div>
  {/snippet}

  {#snippet switches()}
    {#if view.alone !== null}
      <Switch
        label={words.plays(version)}
        note={words.styles[view.style]}
        on={view.alone}
        onchange={(alone) => play({ alone })}
      />
    {/if}
  {/snippet}

  {#snippet others()}<Opponent {view} version={version - 1} />{/snippet}
</Guest>

<style>
  .controls {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
  }

  .all {
    display: grid;
    gap: 0.75rem;
    width: 100%;
    max-width: 30rem;
    margin-inline: auto;
  }

  .board {
    position: relative;
  }

  .stamp {
    /* The last discs have to turn over first. */
    --stamp-delay: 500ms;

    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    pointer-events: none;
  }

  .score {
    display: grid;
    grid-template-columns: 2.2rem minmax(0, 1fr) 2.2rem;
    gap: 0.6rem;
    align-items: center;
    font-variant-numeric: tabular-nums;
  }

  .score b {
    font: 700 1.15rem/1 var(--font-display);
  }

  .score b:first-child {
    text-align: right;
  }

  .bar {
    height: 0.8rem;
    border: calc(var(--line-width) * 1.5) solid var(--text);
    border-radius: 1rem;
    /* Nothing pale shines through the round end of what is yours. */
    background: linear-gradient(
      90deg,
      transparent calc(var(--yours) * 50%),
      var(--pale, var(--surface)) 0
    );
    overflow: hidden;
  }

  .bar span {
    display: block;
    height: 100%;
    background: var(--full, var(--text));
    scale: var(--yours) 1;
    transform-origin: left;
    transition: scale 300ms cubic-bezier(0.23, 1, 0.32, 1);
  }

  @media (prefers-reduced-motion: reduce) {
    .bar span {
      transition: none;
    }
  }
</style>
