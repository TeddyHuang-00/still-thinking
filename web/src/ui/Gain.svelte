<script lang="ts">
  import { untrack } from 'svelte'
  import { engine } from '../engine/client.svelte'
  import type { Stock } from '../engine/protocol'
  import { text } from '../text'

  /** The currency that this page's game pays. */
  let { resource }: { resource: keyof Stock } = $props()

  const LASTS = 1400

  const paid = $derived(engine.view!.paid)
  let shown = $state<{ number: number; label: string }>()

  let last = untrack(() => paid.number)
  $effect(() => {
    const { number, earned } = paid
    if (number === last) return
    last = number
    if (earned[resource] <= 0) return
    const label = text.gained(text.within(text.stock[resource]), earned[resource])
    shown = { number, label }
    const timer = setTimeout(() => (shown = undefined), LASTS)
    return () => clearTimeout(timer)
  })
</script>

{#if shown}
  {#key shown.number}
    <div class="gain" data-gain={resource}><strong>{shown.label}</strong></div>
  {/key}
{/if}

<style>
  .gain {
    position: absolute;
    /* Above the board, but below whatever stays at the top. */
    z-index: 1;
    inset: auto 0 100%;
    display: grid;
    place-items: center;
    pointer-events: none;
    animation: rise 1400ms cubic-bezier(0.23, 1, 0.32, 1) both;
  }

  strong {
    padding: 0.15rem 0.7rem;
    border-radius: var(--radius);
    background: var(--accent);
    color: var(--on-accent);
    font-size: 1.15rem;
    font-weight: 800;
  }

  @keyframes rise {
    from {
      opacity: 0;
      translate: 0 2.6rem;
    }

    20%,
    75% {
      opacity: 1;
      translate: 0 0.4rem;
    }

    to {
      opacity: 0;
      translate: 0 0.2rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .gain {
      animation-name: show;
    }

    @keyframes show {
      from,
      to {
        opacity: 0;
        translate: 0 0.4rem;
      }

      20%,
      75% {
        opacity: 1;
        translate: 0 0.4rem;
      }
    }
  }
</style>
