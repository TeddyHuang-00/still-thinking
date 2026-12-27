<script lang="ts">
  const rows = [0, 1, 2]
</script>

<!-- One switch after another goes on. -->
<div class="rows" aria-hidden="true">
  {#each rows as at (at)}
    <p style:--at={at} style:--wide={[70, 52, 61][at]}><b></b><span><i></i></span></p>
  {/each}
</div>

<style>
  .rows {
    display: grid;
    align-content: center;
    gap: 5cqi;
    height: 100%;
    padding: 0 16cqi;
    background: var(--surface);
  }

  p {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  b {
    width: calc(var(--wide) * 0.6cqi);
    height: 3.5cqi;
    border-radius: 1cqi;
    background: var(--line);
  }

  span {
    display: block;
    width: 15cqi;
    padding: 1cqi;
    border: 0.6cqi solid var(--text);
    border-radius: 5cqi;
    animation: fill 6s calc(var(--at) * 0.7s) infinite;
  }

  i {
    display: block;
    width: 50%;
    aspect-ratio: 1;
    border-radius: 50%;
    background: var(--text);
    animation: slide 6s calc(var(--at) * 0.7s) cubic-bezier(0.23, 1, 0.32, 1) infinite;
  }

  @keyframes slide {
    0%,
    12% {
      translate: 0;
    }

    16%,
    72% {
      background: var(--surface);
      translate: 100%;
    }

    76%,
    100% {
      translate: 0;
    }
  }

  @keyframes fill {
    0%,
    12% {
      background: var(--surface);
    }

    16%,
    72% {
      background: var(--mines-accent);
    }

    76%,
    100% {
      background: var(--surface);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    span {
      background: var(--mines-accent);
      animation: none;
    }

    i {
      background: var(--surface);
      translate: 100%;
      animation: none;
    }
  }
</style>
