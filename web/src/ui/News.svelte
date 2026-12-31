<script lang="ts">
  import { text } from '../text'
  import { album } from '../text/album'
  import { appearance } from '../themes/appearance.svelte'
  import { inkOf, isSecret } from './feats'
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
    /* Away from the tabs and from every board. Themes know where that is. */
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
      --size: 0.42;
    }

    .quip:not(.secret) {
      display: none;
    }
  }
</style>
