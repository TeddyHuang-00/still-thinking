<script lang="ts">
  import { prefersReducedMotion } from 'svelte/motion'
  import { fly } from 'svelte/transition'
  import { studio } from '../../text/studio'
  import type { Poll } from './poll.svelte'

  /** Lies above the chat for a while, so that nothing has to make room. */
  let { poll }: { poll: Poll } = $props()

  const move = () => ({ y: prefersReducedMotion.current ? 0 : -14, duration: 220 })
</script>

{#if poll.asked}
  <div class="poll" role="group" aria-label={studio.poll} transition:fly={move()}>
    <p><b>{studio.poll}</b> {poll.over ? studio.polled : poll.asked.ask}</p>
    <div>
      {#each [0, 1] as const as option (option)}
        <button
          type="button"
          class={{ mine: poll.mine === option, won: poll.over && poll.winner === option }}
          aria-pressed={poll.mine === option}
          disabled={poll.over || poll.mine !== undefined}
          onclick={() => poll.vote(option)}
        >
          <i style:scale="{poll.shares[option] / 100} 1"></i>
          <span>{poll.asked.options[option]}</span>
          <span class="share">{poll.shares[option]}%</span>
        </button>
      {/each}
    </div>
  </div>
{/if}

<style>
  .poll {
    position: absolute;
    z-index: 1;
    inset: 0 0 auto;
    display: grid;
    gap: 0.35rem;
    padding: 0.5rem 0.65rem 0.65rem;
    border-radius: 11px;
    background: var(--surface);
    /* What it covers fades out below it. */
    box-shadow:
      0 0 0 2px var(--stroke),
      0 0.6rem 0.6rem 0.2rem var(--surface);
    font-size: 0.88rem;
  }

  div div {
    display: grid;
    gap: 0.35rem;
  }

  p {
    max-width: none;
    font-weight: 700;
    line-height: 1.3;
  }

  b {
    margin-right: 0.2rem;
    color: color-mix(in srgb, var(--host) 72%, var(--text));
  }

  button {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.6rem;
    min-height: 2.1rem;
    padding: 0.2rem 0.7rem;
    border: 0;
    border-radius: 9px;
    background: var(--host-sky);
    box-shadow: inset 0 0 0 2px var(--stroke);
    color: inherit;
    font: inherit;
    font-weight: 700;
    text-align: left;
    cursor: pointer;
    overflow: hidden;
  }

  button:disabled {
    cursor: default;
  }

  button:not(:disabled):active {
    scale: 0.98;
  }

  button span {
    position: relative;
  }

  i {
    position: absolute;
    inset: 2px;
    background: color-mix(in srgb, var(--host) 26%, transparent);
    transform-origin: left;
    transition: scale 400ms cubic-bezier(0.23, 1, 0.32, 1);
  }

  .won i {
    background: color-mix(in srgb, var(--host) 48%, transparent);
  }

  .mine span:first-of-type {
    text-decoration: underline;
    text-decoration-thickness: 2px;
    text-underline-offset: 3px;
  }

  .share {
    font-variant-numeric: tabular-nums;
  }

  /* Side by side, so that there is still something to see of the chat. The bars say enough. */
  @container chat (height < 15rem) {
    div div {
      grid-template-columns: 1fr 1fr;
    }

    button {
      padding-inline: 0.55rem;
      font-size: 0.8rem;
      line-height: 1.15;
    }

    .share {
      display: none;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    i {
      transition: none;
    }
  }
</style>
