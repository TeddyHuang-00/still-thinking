<script lang="ts">
  const lines = ['help', 'dig c4', 'buy agent', 'left', 'cat readme.txt']
  const longest = Math.max(...lines.map((line) => line.length))
</script>

<!-- One line after another is typed and taken away again. -->
<div class="lines" aria-hidden="true">
  {#each lines as line, at (line)}
    <p style:--at={at} style:--letters={line.length} style:width="{longest + 4}ch">
      <b>&gt;</b> <span>{line}</span>
    </p>
  {/each}
</div>

<style>
  .lines {
    display: grid;
    place-content: center;
    height: 100%;
    background: var(--surface);
    color: var(--text);
    font: 600 7cqi/1.3 monospace;
  }

  p {
    grid-area: 1 / 1;
    opacity: 0;
    animation: show 12.5s steps(1) calc(var(--at) * 2.5s) infinite;
  }

  b {
    color: var(--mines-accent);
  }

  span {
    display: inline-block;
    overflow: hidden;
    border-right: 0.6ch solid var(--text);
    vertical-align: bottom;
    white-space: pre;
    animation: type 12.5s steps(var(--letters)) calc(var(--at) * 2.5s) infinite;
  }

  @keyframes show {
    0%,
    20% {
      opacity: 1;
    }

    20.01% {
      opacity: 0;
    }
  }

  @keyframes type {
    0% {
      max-width: 0;
    }

    8%,
    100% {
      max-width: calc(var(--letters) * 1ch + 0.6ch);
    }
  }

  /* Then they all stand below each other. */
  @media (prefers-reduced-motion: reduce) {
    .lines {
      font-size: 6cqi;
    }

    p {
      grid-area: auto;
      opacity: 1;
      animation: none;
    }

    span {
      border: 0;
      animation: none;
    }
  }
</style>
