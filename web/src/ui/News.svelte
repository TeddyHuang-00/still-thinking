<script lang="ts">
  import { album } from '../text/album'
  import { appearance } from '../themes/appearance.svelte'
  import { inkOf } from './feats'
  import { descend } from './motion'
  import { news } from './news.svelte'

  let { onopen }: { onopen: () => void } = $props()

  /** How long each of them stays. */
  const STAY_MS = 6000

  const feat = $derived(news.waiting[0])
  const Award = $derived(appearance.theme!.skins.award)
  let held = $state(false)

  $effect(() => {
    if (!feat || held) return
    const leave = setTimeout(() => news.next(), STAY_MS)
    return () => clearTimeout(leave)
  })
</script>

<div class="place" role="status">
  {#if feat}
    {const { face, name, quip } = $derived(album.stamps[feat])}
    {#key feat}
      <button
        type="button"
        style:--ink={inkOf(feat)}
        transition:descend
        onpointerenter={() => (held = true)}
        onpointerleave={() => (held = false)}
        onclick={onopen}
      >
        <span class="stamp" aria-hidden="true"><Award {face} got /></span>
        <span class="words">
          <small>{album.earned}</small>
          <strong>{name}</strong>
          <span>{quip}</span>
          {#if news.waiting.length > 1}
            <small>{album.more(news.waiting.length - 1)}</small>
          {/if}
        </span>
      </button>
    {/key}
  {/if}
</div>

<style>
  .place {
    position: fixed;
    z-index: 3;
    /* Over the buttons that lead to the album, and away from every board */
    top: calc(0.75rem + env(safe-area-inset-top, 0px));
    right: 0.75rem;
    display: grid;
    width: min(23rem, 100vw - 2rem);
    pointer-events: none;
  }

  button {
    display: grid;
    grid-area: 1 / 1;
    grid-template-columns: auto 1fr;
    align-items: center;
    gap: 0.9rem;
    padding: 0.7rem 0.9rem 0.7rem 0.7rem;
    border: calc(var(--line-width) * 1.5) solid var(--outline);
    border-radius: var(--radius);
    background: var(--background);
    line-height: 1.3;
    text-align: start;
    cursor: pointer;
    pointer-events: auto;
    touch-action: manipulation;
  }

  /* Small enough for the corner of a page. */
  .stamp {
    width: 4.125rem;
    height: 4.875rem;
  }

  .stamp > :global(*) {
    scale: 0.75;
    transform-origin: 0 0;
  }

  .words {
    display: grid;
    gap: 0.15rem;
    min-width: 0;
  }

  small,
  .words span {
    color: var(--text-soft);
  }

  strong {
    font: 700 1.1rem/1.25 var(--font-display);
  }

  .words span {
    font-size: 0.92rem;
  }
</style>
