<script lang="ts">
  import { studio } from '../../text/studio'
  import { itsHost } from '../hosted/chosen'

  // Not in the same order each time.
  const start = Math.floor(Math.random() * studio.ticker.length)
  const items = [...studio.ticker.slice(start), ...studio.ticker.slice(0, start)]
  /** About as fast as somebody can read, in seconds for each letter. */
  const seconds = Math.round(
    items.join('').length * (/[\u3000-\uffff]/.test(items[0]!) ? 0.42 : 0.2),
  )
</script>

<!-- Said twice, so that the second is where the first has begun. -->
<div class="ticker" aria-hidden="true">
  <div style:animation-duration="{seconds}s">
    {#each [0, 1] as again (again)}
      {#each items as item (item)}
        <span><svg viewBox="0 0 24 24"><path d={itsHost().sign} /></svg>{item}</span>
      {/each}
    {/each}
  </div>
</div>

<style>
  .ticker {
    position: var(--fixed-bar, fixed);
    right: 0;
    bottom: 0;
    left: 0;
    height: 2rem;
    border-top: var(--thick) solid var(--stroke);
    background: var(--second);
    color: var(--on-second);
    font-size: 0.86rem;
    font-weight: 800;
    line-height: calc(2rem - var(--thick));
    overflow: hidden;
    contain: strict;
  }

  .ticker > div {
    display: flex;
    width: max-content;
    animation: run linear infinite;
  }

  span {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    padding-right: 1.8rem;
    white-space: nowrap;
  }

  svg {
    width: 0.8rem;
    height: 0.8rem;
    fill: currentColor;
    opacity: 0.75;
  }

  @keyframes run {
    to {
      transform: translateX(-50%);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .ticker > div {
      animation: none;
    }
  }
</style>
