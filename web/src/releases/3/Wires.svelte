<script lang="ts">
  import Icon from '../../ui/Icon.svelte'
  import { pageIcons } from '../../ui/icons'

  const games = ['arrows', 'mines', 'merge'] as const
</script>

<!-- A signal runs from one game to the next. -->
<div aria-hidden="true">
  {#each games as game, at (game)}
    {#if at > 0}<i style:--at={at}></i>{/if}
    <span style:--at={at} style:--accent="var(--{game}-accent)">
      <Icon path={pageIcons[game]} />
    </span>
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
    width: 19cqi;
    aspect-ratio: 1;
    border: 0.8cqi solid var(--accent);
    border-radius: var(--radius);
    color: var(--accent);
    animation: jump 4s calc(var(--at) * 0.4s) infinite;
  }

  span > :global(svg) {
    width: 10cqi;
    height: 10cqi;
  }

  i {
    width: 11cqi;
    height: 0.8cqi;
    background: linear-gradient(90deg, var(--text) 50%, var(--line) 50%) 100% 0 / 200% 100%;
    animation: run 4s calc(var(--at) * 0.4s - 0.3s) infinite;
  }

  @keyframes jump {
    0%,
    10%,
    22%,
    100% {
      scale: 1;
    }

    14% {
      scale: 1.12;
    }
  }

  @keyframes run {
    0%,
    10% {
      background-position: 100% 0;
    }

    18%,
    60% {
      background-position: 0 0;
    }

    75%,
    100% {
      background-position: 100% 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    span,
    i {
      animation: none;
    }
  }
</style>
