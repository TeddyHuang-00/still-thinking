<script lang="ts">
  import { actor } from '../../cast/actor.svelte'
  import { host } from '../../cast/host.svelte'

  /** Where the face is that says it. */
  let { from }: { from: 'above' | 'left' } = $props()

  const rest = $derived(actor.line.slice(actor.said.length))

  // What has been said stays for a while.
  let gone = $state(false)
  $effect(() => {
    const { line, said } = actor
    gone = false
    if (line === '' || said !== line) return
    const timer = setTimeout(() => (gone = true), 6000 + 60 * line.length)
    return () => clearTimeout(timer)
  })
</script>

{#if host.ready && actor.line}
  <!-- The rest of the line is there already, so that the bubble doesn't grow. -->
  <p class={[from, { gone }]}>
    <span>{actor.said}</span><span class="rest">{rest}</span>
  </p>
{/if}

<style>
  p {
    position: relative;
    isolation: isolate;
    max-width: none;
    margin: 0;
    padding: 0.5rem 0.85rem 0.55rem;
    border-radius: 14px;
    background: var(--surface);
    box-shadow:
      0 0 0 var(--thick) var(--stroke),
      0 4px 0 var(--thick) var(--shade);
    font-weight: 700;
    line-height: 1.35;
    pointer-events: none;
    transition:
      opacity 180ms ease-out,
      translate 180ms cubic-bezier(0.23, 1, 0.32, 1);

    @starting-style {
      opacity: 0;
      translate: 0 6px;
    }
  }

  /* Keep the pointer behind the letters, even with very little padding. */
  p::before {
    position: absolute;
    z-index: -1;
    width: 14px;
    height: 14px;
    border: var(--thick) solid var(--stroke);
    border-width: var(--thick) 0 0 var(--thick);
    border-radius: 4px 0 0;
    background: var(--surface);
    content: '';
  }

  .above::before {
    top: -8.5px;
    left: calc(50% - 8px);
    rotate: 45deg;
  }

  .left::before {
    top: calc(50% - 8px);
    left: -8.5px;
    rotate: -45deg;
  }

  .gone {
    opacity: 0;
    translate: 0 4px;
  }

  .rest {
    visibility: hidden;
  }

  /* In the strip the whole line has to fit beside the hand. */
  @container (width < 28rem) {
    .left {
      padding: 0.25rem;
      overflow-wrap: anywhere;
      font-size: clamp(0.8rem, 3.8cqw, 0.9rem);
      line-height: 1.12;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    p {
      transition-property: opacity;
    }
  }
</style>
