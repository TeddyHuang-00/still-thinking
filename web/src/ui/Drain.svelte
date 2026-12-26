<script lang="ts">
  import { untrack } from 'svelte'

  /** Seconds left, and how many there were at first. */
  let { left, lasts }: { left: number; lasts: number } = $props()

  // Runs on its own from here, however often the page hears about the time. Only
  // more time starts it afresh.
  let from = $state(untrack(() => left))
  let last = untrack(() => left)
  let runs = $state(0)
  $effect.pre(() => {
    if (left > last) {
      from = left
      untrack(() => runs++)
    }
    last = left
  })
</script>

{#key runs}
  <span
    aria-hidden="true"
    style:--from={from / lasts}
    style:--now={left / lasts}
    style:animation-duration="{from}s"
  ></span>
{/key}

<style>
  span {
    display: block;
    transform-origin: left;
    animation: drain linear forwards;
  }

  @keyframes drain {
    from {
      scale: var(--from) 1;
    }

    to {
      scale: 0 1;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    span {
      scale: var(--now) 1;
      animation: none;
    }
  }
</style>
