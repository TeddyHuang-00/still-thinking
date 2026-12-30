<script lang="ts">
  import { engine } from '../../engine/client.svelte'
  import type { PasswordMove } from '../../engine/protocol'
  import { later } from '../../text/later'
  import Button from '../../ui/Button.svelte'
  import Guest from '../../ui/Guest.svelte'
  import Switch from '../../ui/Switch.svelte'
  import Files from './Files.svelte'
  import Lesson from './Lesson.svelte'
  import Lock from './Lock.svelte'

  const view = $derived(engine.password!)
  const words = $derived(later.password)

  const status = $derived.by(() => {
    if (view.prize) return words.opened(view.guesses.length)
    if (view.won) return words.trying(view.won.filter(Boolean).length, view.won.length)
    if (view.slots.every(Boolean) && !view.canTry) return words.tried
    return words.thinking(view.left)
  })
  const chips = $derived([words.par(view.par), ...(view.helped ? [] : [words.alone])])

  function play(move: PasswordMove) {
    engine.act({ password: move })
  }
</script>

<Guest
  game="password"
  number={view.cracked + (view.prize ? 0 : 1)}
  {status}
  {chips}
  finds={words.files}
>
  {#snippet surface()}<Lock {view} onplay={play} />{/snippet}

  {#snippet lesson(card)}<Lesson {card} />{/snippet}

  {#snippet controls()}
    {#if view.prize}
      <Button solid onclick={() => play('next')}>{words.next}</Button>
    {:else}
      <Button solid={view.canTry} disabled={!view.canTry} onclick={() => play('try')}>
        {words.try}
      </Button>
    {/if}
  {/snippet}

  {#snippet switches()}
    <Switch
      label={words.breaker}
      note={words.skills[view.skill]}
      on={view.alone}
      onchange={(alone) => play({ alone })}
    />
  {/snippet}

  {#snippet found()}<Files cracked={view.cracked} />{/snippet}
</Guest>
