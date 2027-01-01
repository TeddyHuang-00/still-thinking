<script lang="ts">
  import { text } from '../text'
  import { album } from '../text/album'
  import { appearance } from '../themes/appearance.svelte'
  import { isSecret } from './feats'
  import { inkOf } from './sticker-sheets'
  import Icon from './Icon.svelte'
  import { descend } from './motion'
  import { news } from './news.svelte'

  let { onopen }: { onopen: () => void } = $props()

  /** How long each of them stays, counted from when the pointer last moved over it. */
  const STAY_MS = 5000

  const feat = $derived(news.waiting[0])
  const Award = $derived(appearance.theme!.skins.award)
  let leave: ReturnType<typeof setTimeout>

  function stay() {
    clearTimeout(leave)
    leave = setTimeout(() => news.next(), STAY_MS)
  }

  /** Leave the tools and tabs usable even when a translated header wraps onto two rows. */
  function clearHeader(note: HTMLElement) {
    const place = note.parentElement!
    const controls = document.querySelectorAll(
      'header .actions, header .tools, .bench > .tools, nav',
    )
    function position() {
      // Measure the unshifted slot so the offset never feeds back into the next measurement.
      const slot = place.getBoundingClientRect()
      let top = slot.top
      for (const el of controls) {
        const box = el.getBoundingClientRect()
        if (box.left >= slot.right || box.right <= slot.left || box.height === 0) continue
        if (box.top < top + slot.height && box.bottom > top) top = box.bottom + 3
      }
      note.style.top = `${top - slot.top}px`
    }
    const sizes = new ResizeObserver(position)
    sizes.observe(place)
    for (const el of controls) sizes.observe(el)
    window.addEventListener('scroll', position)
    window.addEventListener('resize', position)
    position()
    return () => {
      sizes.disconnect()
      window.removeEventListener('scroll', position)
      window.removeEventListener('resize', position)
    }
  }

  $effect(() => {
    if (feat) stay()
    return () => clearTimeout(leave)
  })
</script>

<div class="place" role="status">
  {#if feat}
    {const { face, name, quip } = $derived(album.stamps[feat])}
    {const more = $derived(news.waiting.length - 1)}
    {#key feat}
      <div
        class="note notice"
        role="group"
        style:--ink={inkOf(feat)}
        {@attach clearHeader}
        transition:descend
        onpointermove={stay}
      >
        <button type="button" onclick={onopen}>
          <span class="stamp" aria-hidden="true"><Award {face} got /></span>
          <span class="words">
            <small>
              {album.earned}{#if more > 0}<i>{album.more(more)}</i>{/if}
            </small>
            <strong>{name}</strong>
            <span class={['quip', { secret: isSecret(feat) }]}>{quip}</span>
          </span>
        </button>
        <button
          type="button"
          class="close"
          aria-label={text.menu.close}
          onclick={() => news.skip()}
        >
          <Icon path="M6 6l12 12M18 6L6 18" />
        </button>
      </div>
    {/key}
  {/if}
</div>

<style>
  .place {
    --size: var(--notice-size, 0.62);

    position: fixed;
    z-index: 5;
    /* Themes can also put the notice in a side panel. */
    inset: var(
      --notice-inset,
      calc(var(--notice-top, 0.5rem) + env(safe-area-inset-top, 0px)) 0.5rem auto auto
    );
    display: grid;
    width: min(var(--notice-width, 23rem), 100vw - 1rem);
    pointer-events: none;
  }

  .note {
    position: relative;
    display: grid;
    grid-area: 1 / 1;
    grid-template-columns: 1fr auto;
    border: calc(var(--line-width) * 1.5) solid var(--outline);
    border-radius: var(--radius);
    background: var(--background);
    line-height: 1.25;
    pointer-events: auto;
  }

  button {
    display: grid;
    grid-template-columns: auto 1fr;
    align-items: center;
    gap: 0.75rem;
    min-width: 0;
    padding: 0.4rem 0 0.4rem 0.5rem;
    border: 0;
    background: none;
    text-align: start;
    cursor: pointer;
    touch-action: manipulation;
  }

  .close {
    grid-template-columns: auto;
    place-content: center;
    width: 2.75rem;
    padding: 0;
    color: var(--text-soft);
  }

  .stamp {
    width: calc(var(--size) * 5.5rem);
    height: calc(var(--size) * 6.5rem);
  }

  .stamp > :global(*) {
    scale: var(--size);
    transform-origin: 0 0;
  }

  .words {
    display: grid;
    min-width: 0;
  }

  small,
  .quip {
    color: var(--text-soft);
  }

  i {
    margin-left: 0.4em;
    font-style: normal;
  }

  strong {
    font: 700 1.1rem/1.25 var(--font-display);
  }

  .quip {
    display: var(--notice-quip, block);
    font-size: 0.92rem;
  }

  @media (hover: hover) and (pointer: fine) {
    .close:hover {
      color: var(--text);
    }
  }

  /* No taller than the title of the page, but for those that few will ever see. */
  @media (max-width: 47.99rem) {
    .place {
      --size: min(var(--notice-size, 0.42), 0.42);
    }

    .quip:not(.secret) {
      display: none;
    }
  }
</style>
