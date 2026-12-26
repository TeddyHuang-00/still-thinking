<script lang="ts">
  import { untrack } from 'svelte'

  /** Seconds left, and how many there were at first. */
  let { left, lasts }: { left: number; lasts: number } = $props()

  // Runs on its own from here, however often the page hears about the time.
  const start = untrack(() => left)
</script>

<span
  aria-hidden="true"
  style:--from={start / lasts}
  style:--now={left / lasts}
  style:animation-duration="{start}s"
></span>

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
