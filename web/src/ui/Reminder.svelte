<!-- Tells of a newer version. Offers a copy in a file once there is something to lose, and
     says when it needs help. -->
<script lang="ts" module>
  import { engine } from '../engine/client.svelte'
  import { remembered } from './memory'

  const answered = remembered('file')
  /** Goes away by itself, because the menu has the same buttons. */
  const STAY_MS = 15_000

  /** How much there is to lose. The offer comes back once it has become much more. */
  const stage = () => (engine.build!.edition > 1 ? 2 : engine.isOpen('tower') ? 1 : 0)

  let last = $state(answered.all().length)
  /** Whether the player has been told that the browser wants to be asked again. */
  let told = $state(false)
</script>

<script lang="ts">
  import { text } from '../text'
  import { menuWords } from '../text/menu'
  import Button from './Button.svelte'
  import { allow, canLink, create, download } from './file'
  import { descend } from './motion'
  import { update } from './update.svelte'

  const words = $derived(menuWords.save.file)
  const { file } = $derived(engine)
  const offers = $derived(file.is === 'none' && stage() > last)
  const asks = $derived(file.is === 'asleep' && !told)
  let held = $state(false)
  /** Whether somebody has done anything since the game is out of date. */
  let here = $state(false)

  function answer() {
    last = stage()
    answered.set(Array.from({ length: last }, (_, at) => String(at)))
  }

  function come() {
    here = update.asks
  }

  async function accept() {
    await (canLink ? create() : download())
    answer()
  }

  $effect(() => {
    if (!update.asks) here = false
    if (!here || held) return
    const leaving = setInterval(() => document.hidden || update.rest(), STAY_MS)
    return () => clearInterval(leaving)
  })

  $effect(() => {
    if (!(offers || asks) || held || update.asks) return
    const leaving = setInterval(() => {
      if (document.hidden) return
      if (offers) answer()
      told = true
    }, STAY_MS)
    return () => clearInterval(leaving)
  })

  $effect(() => {
    // Asks browsers that decide by themselves not to throw the save away.
    if (canLink && offers) navigator.storage.persist().catch(() => {})
  })
</script>

<!-- Whoever comes back after hours should still find it. -->
<svelte:window onpointermove={come} onpointerdown={come} onkeydown={come} />

{#if update.asks || offers || asks}
  <aside
    class="notice"
    transition:descend
    aria-label={update.asks ? text.update.heading : menuWords.save.heading}
    onpointerenter={() => (held = true)}
    onpointerleave={() => (held = false)}
  >
    {#if update.asks}
      <p role="status">{text.update.body}</p>
      <div>
        <Button solid onclick={() => update.load()}>{text.update.action}</Button>
        <Button onclick={() => update.rest()}>{text.update.later}</Button>
      </div>
    {:else if file.is === 'asleep'}
      <p>{words.asleep(file.file)}</p>
      <div>
        <Button solid onclick={() => allow(file.handle)}>{words.allow}</Button>
        <Button onclick={() => engine.unlink()}>{words.stop}</Button>
      </div>
    {:else}
      <p>{words.suggest}</p>
      <div>
        <Button solid onclick={accept}>{canLink ? words.create : words.download}</Button>
        <Button onclick={answer}>{words.later}</Button>
      </div>
    {/if}
  </aside>
{/if}

<style>
  /* Below the buttons of the page, away from every board */
  aside {
    position: fixed;
    z-index: 2;
    inset: var(--notice-inset, calc(5rem + env(safe-area-inset-top, 0px)) 0.75rem auto auto);
    display: grid;
    gap: 0.75rem;
    width: min(23rem, 100vw - 1.5rem);
    padding: 0.9rem 1rem 1rem;
    border: calc(var(--line-width) * 1.5) solid var(--outline);
    border-radius: var(--radius);
    background: var(--background);
    line-height: 1.35;
  }

  /* The buttons have a row of their own there. */
  @media (max-width: 30rem) {
    aside {
      inset: var(--notice-inset, calc(6.75rem + env(safe-area-inset-top, 0px)) 0.75rem auto auto);
    }
  }

  div {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
</style>
