<!-- Whatever is between two of a kind turns over. -->
<div aria-hidden="true">
  {#each { length: 5 }, at}
    <span><i class={{ turning: at > 0 && at < 4 }} style:--at={at}></i></span>
  {/each}
</div>

<style>
  div {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    background: var(--surface);
  }

  span {
    display: grid;
    place-items: center;
    width: 16cqi;
    aspect-ratio: 1;
    margin-left: -0.6cqi;
    border: 0.6cqi solid var(--line);
  }

  i {
    width: 11cqi;
    aspect-ratio: 1;
    border: 0.8cqi solid var(--text);
    border-radius: 50%;
    background: var(--text);
  }

  .turning {
    animation: turn 5s calc(var(--at) * 90ms) infinite both;
  }

  @keyframes turn {
    0%,
    24% {
      scale: 1;
      background: var(--background);
    }

    27% {
      scale: 0.1 1;
      background: var(--background);
    }

    27.1% {
      scale: 0.1 1;
      background: var(--text);
    }

    30%,
    100% {
      scale: 1;
      background: var(--text);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .turning {
      animation: none;
    }
  }
</style>
