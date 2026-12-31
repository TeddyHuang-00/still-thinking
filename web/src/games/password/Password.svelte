<script lang="ts">
  import { engine } from '../../engine/client.svelte'
  import type { PasswordMove } from '../../engine/protocol'
  import { text } from '../../text'
  import { later } from '../../text/later'
  import Button from '../../ui/Button.svelte'
  import Guest from '../../ui/Guest.svelte'
  import { shortcut } from '../../ui/keys'
  import Switch from '../../ui/Switch.svelte'
  import { from } from '../../ui/where.svelte'
  import Lesson from './Lesson.svelte'
  import Lock from './Lock.svelte'

  const view = $derived(engine.password!)
  const words = $derived(later.password)

  /** What to do next, or what everybody is waiting for. */
  const status = $derived.by(() => {
    const { guesses, prize, slots, won } = view
    if (prize) return words.opened(guesses.length)
    if (won) {
      return words.waiting(slots.flatMap((game, at) => (won[at] ? [] : [text.games[game!]])))
    }
    const empty = slots.filter((game) => !game).length
    if (empty > 0) return words.pick(empty, slots.length)
    if (view.canTry) return words.ready
    const last = guesses.at(-1)
    return last?.games.join() === slots.join() ? words.answer(last.right, last.near) : words.tried
  })
  const chips = $derived([
    ...(view.left === null || view.prize ? [] : [words.left(view.left)]),
    ...(view.prize ? [] : [words.inside(view.worth)]),
    words.par(view.par),
    // Without a codebreaker, nobody could help.
    ...(view.alone === null || view.helped ? [] : [words.alone]),
  ])

  function play(move: PasswordMove) {
    engine.act({ password: move })
  }

  function onkeydown(event: KeyboardEvent) {
    if (shortcut(event) === 'f' && view.canFill) play('fill')
  }
</script>

<svelte:window {onkeydown} />

<Guest game="password" number={view.cracked + (view.prize ? 0 : 1)} {status} {chips}>
  {#snippet surface()}<Lock {view} onplay={play} />{/snippet}

  {#snippet lesson(card)}<Lesson {card} />{/snippet}

  {#snippet controls()}
    <div class="controls">
      {#if view.prize}
        <Button solid onclick={() => play('next')}>{words.next}</Button>
      {:else}
        <Button solid={view.canTry} disabled={!view.canTry} onclick={() => play('try')}>
          {words.try}
        </Button>
      {/if}
      {#if engine.level('passwordFill') > 0}
        <Button
          disabled={!view.canFill}
          onclick={() => play('fill')}
          {@attach from('passwordFill')}
        >
          {words.fill}
        </Button>
      {/if}
    </div>
  {/snippet}

  {#snippet switches()}
    {#if view.alone !== null}
      <Switch
        label={words.breaker}
        note={words.skills[view.skill]}
        on={view.alone}
        onchange={(alone) => play({ alone })}
      />
    {/if}
  {/snippet}
</Guest>

<style>
  .controls {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
  }
</style>
