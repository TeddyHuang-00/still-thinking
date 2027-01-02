<script lang="ts">
  import { getAbortSignal, onMount, untrack } from 'svelte'
  import type { RecordsView } from '../../engine/protocol'
  import { engine } from '../../engine/client.svelte'
  import { sight } from '../../games/mines/sight.svelte'
  import { text } from '../../text'
  import { album } from '../../text/album'
  import { count, duration } from '../../text/format'
  import { speech } from '../../text/speech.svelte'
  import { appearance } from '../../themes/appearance.svelte'
  import Button from '../Button.svelte'
  import CopyButton from '../CopyButton.svelte'
  import { draw, HEIGHT, WIDTH, type Facts } from './card'
  import { homeIn, networksFor, wechat } from './networks'

  const words = $derived(album.share)
  const url = homeIn(speech.language)
  const networks = networksFor(speech.language)

  let canvas = $state<HTMLCanvasElement>()
  let unavailable = $state(false)
  /** Ready before it is asked for, since a browser shares only what a click has at hand. */
  let picture = $state.raw<File>()
  let scanning = $state(false)

  // The link and the picture describe the same moment, even if agents keep working.
  const board = untrack(() => engine.mines)
  const turned = untrack(() => sight.turned)
  let records = $state.raw<RecordsView>()
  const solved = $derived(records?.all.solved.reduce((sum, n) => sum + n, 0) ?? 0)
  const message = $derived(words.message(solved))
  const sends = 'share' in navigator
  onMount(() => {
    engine.snapshot().then((found) => (records = found))
  })

  const facts = $derived.by((): Facts | undefined => {
    if (!records || !board) return
    const streak = records.longestStreak
    return {
      title: text.title,
      slogan: text.about,
      numbers:
        solved === 0
          ? []
          : [
              [count(solved), words.solved(solved)],
              [duration(records.all.open), words.open],
              ...(streak > 1 ? [[count(streak), words.streak] as [string, string]] : []),
            ],
      address: url.replace('https://', ''),
      board,
      turned,
    }
  })

  $effect(() => {
    void appearance.signature
    if (!facts || !canvas) return
    picture = undefined
    const signal = getAbortSignal()
    draw(canvas, facts, appearance.theme!, signal).then((blob) => {
      if (signal.aborted) return
      if (blob) picture = new File([blob], 'still-thinking.png', { type: 'image/png' })
      else unavailable = true
    })
  })

  async function send() {
    const link = { text: message, url }
    const all = { ...link, files: picture ? [picture] : [] }
    // Closing the sheet counts as an error.
    await navigator.share(picture && navigator.canShare?.(all) ? all : link).catch(() => {})
  }

  function save() {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(picture!)
    link.download = picture!.name
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000)
  }
</script>

<h3>{words.heading}</h3>
<p>{words.invite}</p>
<div class="share">
  {#if !unavailable}
    <div class="picture" role="img" aria-label={words.picture}>
      <canvas bind:this={canvas} width={WIDTH} height={HEIGHT}></canvas>
    </div>
  {/if}
  <div class="ways">
    <div class="row">
      {#if sends}<Button solid onclick={send}>{words.send}</Button>{/if}
      {#if !unavailable}
        <Button solid={!sends} disabled={!picture} onclick={save}>{words.save}</Button>
      {/if}
      <CopyButton label={words.copy} value={() => url} />
    </div>
  </div>
</div>
<div class="networks">
  {#if speech.language === 'zh'}
    <button
      type="button"
      aria-label={words.on(words.wechat)}
      title={words.wechat}
      aria-expanded={scanning}
      onclick={() => (scanning = !scanning)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={wechat.icon} /></svg>
    </button>
  {/if}
  {#each networks as { name, icon, link } (name)}
    <a
      href={link(message, url)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={words.on(name)}
      title={name}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icon} /></svg>
    </a>
  {/each}
</div>
{#if scanning}
  {const { size, code } = wechat}
  <div class="scan">
    <!-- Cameras want it dark on light. -->
    <svg
      class={{ bright: appearance.palette?.scheme === 'dark' }}
      viewBox="-3 -3 {size + 6} {size + 6}"
      shape-rendering="crispEdges"
      aria-hidden="true"
    >
      <path d={code} />
    </svg>
    <p>{words.scan}</p>
  </div>
{/if}

<style>
  h3 {
    font: 700 1.25rem/1.2 var(--font-display);
  }

  .share {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(17rem, 100%), 1fr));
    align-items: start;
    gap: 1rem 1.25rem;
  }

  canvas {
    display: block;
    width: 100%;
    height: auto;
    border: var(--line-width) solid var(--box, var(--line));
    border-radius: var(--radius);
  }

  .ways {
    display: grid;
    gap: 0.9rem;
  }

  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.6rem;
  }

  /* All in one row, even on a phone. */
  .networks {
    display: grid;
    grid-auto-flow: column;
    grid-auto-columns: minmax(0, 2.75rem);
    margin-inline: -0.6rem;
  }

  .networks > * {
    display: grid;
    place-items: center;
    height: 2.75rem;
    padding: 0;
    border: 0;
    border-radius: var(--radius);
    background: none;
    color: var(--text-soft);
    cursor: pointer;
    touch-action: manipulation;
  }

  .networks svg {
    width: 1.35rem;
    fill: currentColor;
  }

  .scan {
    display: flex;
    align-items: center;
    gap: 1rem;
  }

  .scan svg {
    flex: none;
    width: 9rem;
    border: var(--line-width) solid var(--box, var(--line));
    background: var(--background);
    fill: var(--veil);
  }

  .scan .bright {
    background: var(--text);
  }

  @media (hover: hover) and (pointer: fine) {
    .networks > :hover {
      background: color-mix(in srgb, var(--text) 9%, transparent);
      color: var(--text);
    }
  }
</style>
