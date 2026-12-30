<script lang="ts">
  import { studio } from '../../text/studio'
  import { itsHost, itsName } from '../hosted/chosen'
  import { air } from './air.svelte'

  /** Since the page was opened, in seconds. */
  const now = () => Math.floor(performance.now() / 1000)
  let since = $state(now())
  $effect(() => {
    const timer = setInterval(() => (since = now()), 1000)
    return () => clearInterval(timer)
  })
  const clock = $derived(
    [Math.floor(since / 3600), Math.floor(since / 60) % 60, since % 60]
      .map((part, at) => (at ? String(part).padStart(2, '0') : part))
      .join(':'),
  )
</script>

<!-- Who it is, and since when, as far as there is room for all of it -->
<span class="title">
  <span class="who">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d={itsHost().sign} /></svg>
    <span>{itsName()}</span>
    <button
      type="button"
      class={{ off: air.off }}
      onclick={() => (air.off ? air.resume() : air.cut())}
    >
      {air.off ? studio.offAir : studio.live}
    </button>
  </span>
  {#if !air.off}<time>{clock}</time>{/if}
</span>

<style>
  .title {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    column-gap: 0.6rem;
    height: 1.75rem;
    overflow: hidden;
    line-height: 1.75rem;
    white-space: nowrap;
  }

  /* A long name gets shorter, but the rest of it stays. */
  .who {
    display: flex;
    align-items: center;
    max-width: 100%;
    height: 1.75rem;
  }

  .who span {
    height: 1.75rem;
    min-width: 0;
    margin: 0 0.6rem 0 0.45rem;
    overflow: hidden;
    /* The letters are low in their lines. */
    line-height: 1.55rem;
    text-overflow: ellipsis;
  }

  svg {
    flex: none;
    width: 1rem;
    height: 1rem;
    fill: currentColor;
  }

  button {
    position: relative;
    flex: none;
    margin: 0.3rem 0;
    padding: 0 0.45rem;
    border: 0;
    border-radius: 6px;
    background: #d6293e;
    color: #fff;
    font: 800 0.72rem/1.15rem var(--font-body);
    cursor: pointer;
    touch-action: manipulation;
  }

  /* As high as the line, for thumbs. */
  button::after {
    position: absolute;
    inset: -0.3rem;
    content: '';
  }

  .off {
    background: #4a4d58;
  }

  time {
    font: 700 0.8rem/1.75rem var(--font-body);
    font-variant-numeric: tabular-nums;
  }
</style>
