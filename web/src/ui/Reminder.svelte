<!-- Tells of a newer version. Offers a copy in a file once there is something to lose, says
     how that went, and when it needs help. -->
<script lang="ts" module>
  import { engine } from '../engine/client.svelte'
  import type { FileState } from '../engine/protocol'
  import { remembered } from './memory'

  const answered = remembered('file')
  /** Goes away by itself, because the menu has the same buttons. */
  const STAY_MS = 15_000

  /** How much there is to lose. The offer comes back once it has become much more. */
  const stage = () => (engine.build!.edition > 1 ? 2 : engine.isOpen('tower') ? 1 : 0)

  let last = $state(answered.all().length)
  /** The trouble that the player has been told of. */
  let told = $state<FileState['is']>()
  /** What the player has done about it, until they know how that went. */
  let asked = $state<'link' | 'download'>()
</script>

<script lang="ts">
  import { text } from '../text'
  import { menuWords } from '../text/menu'
  import Button from './Button.svelte'
  import { allow, canLink, choose, create, download } from './file'
  import { descend } from './motion'
  import { update } from './update.svelte'

  const words = $derived(menuWords.save.file)
  const { file } = $derived(engine)
  const subject = $derived.by(() => {
    if (update.asks) return 'update'
    if (asked === 'download') return 'downloaded'
    if (asked === 'link' && file.is === 'kept') return 'linked'
    if (asked === 'link' && file.is === 'none' && file.problem) return 'refused'
    if (file.is === 'asleep' || file.is === 'lost') return told === file.is ? undefined : file.is
    if (file.is === 'none' && stage() > last) return 'offer'
    return undefined
  })
  let held = $state(false)
  /** Whether somebody has done anything since the notice is there. */
  let here = $state(false)
  $effect(() => {
    if (subject) here = false
  })

  function answer() {
    last = stage()
    answered.set(Array.from({ length: last }, (_, at) => String(at)))
  }

  function close() {
    if (subject === 'update') update.rest()
    else if (subject === 'offer') answer()
    else if (subject === 'asleep' || subject === 'lost') told = subject
    else asked = undefined
  }

  /** Does something about the copy, and tells how that went. */
  async function use(way: typeof download) {
    const offering = subject === 'offer'
    const outcome = await way()
    if (outcome === 'cancelled') return
    if (offering && outcome === 'accepted') answer()
    asked = way === download && outcome === 'accepted' ? 'download' : 'link'
  }

  $effect(() => {
    if (!subject || !here || held) return
    const leaving = setInterval(() => document.hidden || close(), STAY_MS)
    return () => clearInterval(leaving)
  })

  $effect(() => {
    // The next time will be another one.
    if (file.is === 'kept') told = undefined
  })

  $effect(() => {
    // Asks browsers that decide by themselves not to throw the save away.
    if (canLink() && subject === 'offer') navigator.storage?.persist?.().catch(() => {})
  })
</script>

<!-- Whoever comes back after hours should still find it. -->
<svelte:window
  onpointermove={() => (here = true)}
  onpointerdown={() => (here = true)}
  onkeydown={() => (here = true)}
/>

{#if subject}
  <aside
    class="notice"
    transition:descend
    aria-label={subject === 'update' ? text.update.heading : menuWords.save.heading}
    onpointerenter={() => (held = true)}
    onpointerleave={() => (held = false)}
  >
    {#if subject === 'update'}
      <p role="status">{text.update.body}</p>
      <div>
        <Button solid onclick={() => update.load()}>{text.update.action}</Button>
        <Button onclick={close}>{text.update.later}</Button>
      </div>
    {:else if subject === 'linked' && file.is === 'kept'}
      <p role="status">{words.linked(file.file)}</p>
      <div><Button onclick={close}>{text.menu.close}</Button></div>
    {:else if subject === 'downloaded'}
      <p role="status">{words.restoreLater}</p>
      <div><Button onclick={close}>{text.menu.close}</Button></div>
    {:else if subject === 'refused' && file.is === 'none' && file.problem}
      <p role="alert">{words.refused(file.problem)}</p>
      <div>
        <Button solid onclick={() => use(canLink() ? create : download)}>
          {canLink() ? words.create : words.download}
        </Button>
        <Button onclick={close}>{words.later}</Button>
      </div>
    {:else if file.is === 'asleep'}
      <p role="alert">{words.asleep(file.file)}</p>
      <div>
        <Button solid onclick={() => use(() => allow(file.handle))}>{words.allow}</Button>
        <Button onclick={() => engine.unlink()}>{words.stop}</Button>
      </div>
    {:else if file.is === 'lost'}
      <p role="alert">{words.lost(file.file)}</p>
      <div>
        <Button solid onclick={() => use(create)}>{words.create}</Button>
        <Button onclick={() => use(choose)}>{words.choose}</Button>
        <Button onclick={close}>{words.later}</Button>
      </div>
    {:else}
      <p>{canLink() ? words.suggest : words.manual}</p>
      <div>
        <Button solid onclick={() => use(canLink() ? create : download)}>
          {canLink() ? words.create : words.download}
        </Button>
        <Button onclick={close}>{words.later}</Button>
      </div>
    {/if}
  </aside>
{/if}

<style>
  /* Below the buttons of the page, away from every board */
  aside {
    position: fixed;
    z-index: 4;
    inset: var(--notice-inset, calc(5rem + env(safe-area-inset-top, 0px)) 0.75rem auto auto);
    display: grid;
    gap: 0.75rem;
    width: min(23rem, 100vw - 1.5rem);
    padding: 0.9rem 1rem 1rem;
    border: calc(var(--line-width) * 1.5) solid var(--outline);
    border-radius: var(--radius);
    background: var(--background);
    line-height: 1.35;
    overflow-wrap: anywhere;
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
