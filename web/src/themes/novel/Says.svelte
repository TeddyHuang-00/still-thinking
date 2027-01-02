<script lang="ts">
  import { actor } from '../../cast/actor.svelte'
  import { host } from '../../cast/host.svelte'
  import { text } from '../../text'
  import { tale } from '../../text/tale'
  import { chosen, itsHost, itsName } from '../hosted/chosen'
  import { story } from './tale.svelte'

  /** Whether there is nothing but the picture already. */
  let { bare = false }: { bare?: boolean } = $props()

  const rest = $derived(actor.line.slice(actor.said.length))
  const asked = $derived(story.answers.length > 0)
</script>

<section class={['says', { bare }]} aria-label={itsName()}>
  {#if asked}
    <div class="answers">
      {#each story.answers as answer (answer)}
        <button type="button" onclick={() => story.answer(answer)}>{tale.answers[answer]}</button>
      {/each}
    </div>
  {/if}
  <p class="name"><b>{itsName()}</b> <small>{tale.traits[chosen()]}</small></p>
  <!-- All of a line is there from the start, so that nothing moves to another line. -->
  <p class="words">
    {#if host.ready}
      <span>{actor.said}</span><span class="rest">{rest}</span>
    {:else}
      {text.loading}
    {/if}
  </p>
  <button
    type="button"
    class="next"
    aria-label={tale.next}
    title={tale.next}
    disabled={asked || !host.ready}
    onclick={() => story.next()}
  >
    <svg
      class={{ on: host.ready && !actor.speaks && !asked }}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path d={itsHost().sign} />
    </svg>
  </button>
  {#if !bare}
    <button
      type="button"
      class="hide"
      aria-label={tale.hide}
      title={tale.hide}
      onclick={() => (story.bare = true)}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M2.500 12Q12 1.500 21.500 12Q12 22.500 2.500 12Z" /><circle
          cx="12"
          cy="12"
          r="3.200"
        />
      </svg>
    </button>
  {/if}
</section>

<style>
  .says {
    --name: 1.95rem;
    --words: 1.02rem;

    position: relative;
    display: grid;
    grid-template: var(--name) minmax(0, 1fr) / minmax(0, 1fr);
    border-image: var(--plate-solid);
  }

  .name {
    display: flex;
    align-items: center;
    gap: 0.7rem;
    max-width: none;
    min-width: 0;
    margin: 0;
    padding-inline: 1.5rem 3rem;
    background: linear-gradient(90deg, var(--host) 55%, transparent);
    /* The corner of the plate */
    mask: radial-gradient(circle at 0 0, transparent 14px, #000 14.5px);
    color: var(--on-host);
    white-space: nowrap;
  }

  .name b {
    font: 700 1.4rem/1 var(--font-display);
  }

  .name small {
    overflow: hidden;
    font-size: 0.82rem;
    font-weight: 600;
    text-overflow: ellipsis;
  }

  .words {
    max-width: 62ch;
    margin: 0;
    padding: 0.45rem 3.2rem 0.9rem 1.5rem;
    font-size: var(--words);
    font-weight: 600;
    line-height: 1.4;
    text-wrap: pretty;
  }

  .rest {
    visibility: hidden;
  }

  button {
    border: 0;
    color: var(--text);
    cursor: pointer;
    touch-action: manipulation;
  }

  /* All of the box can be tapped. */
  .next {
    position: absolute;
    inset: 0;
    padding: 0;
    background: none;
    -webkit-tap-highlight-color: transparent;
  }

  .next:disabled {
    cursor: default;
  }

  .next svg {
    position: absolute;
    right: 1.15rem;
    bottom: 0.95rem;
    width: 1.15rem;
    height: 1.15rem;
    fill: var(--host-ink);
    opacity: 0;
    transition: opacity 150ms ease-out;
  }

  .next .on {
    opacity: 1;
    animation: nod 1.6s ease-in-out infinite;
  }

  @keyframes nod {
    50% {
      translate: 0 4px;
    }
  }

  .hide {
    position: absolute;
    top: 0.15rem;
    right: 0.7rem;
    display: grid;
    place-items: center;
    width: 2rem;
    height: 2rem;
    padding: 0;
    background: none;
  }

  .hide::before {
    position: absolute;
    inset: -0.35rem;
    content: '';
  }

  .hide svg {
    width: 1.35rem;
    height: 1.35rem;
    fill: none;
    stroke: var(--gold-ink);
    stroke-linejoin: round;
    stroke-width: 1.8;
  }

  /* Below the question, which is no longer than a line. */
  .answers {
    position: absolute;
    z-index: 1;
    inset: auto 1rem 0.6rem;
    display: flex;
    gap: 0.5rem;
  }

  .answers button {
    flex: 1;
    min-height: 2.75rem;
    padding: 0.3rem 0.6rem;
    background: var(--up);
    color: var(--text);
    font: 700 1.1rem/1.1 var(--font-display);
    transition:
      opacity 300ms ease-out,
      translate 300ms cubic-bezier(0.23, 1, 0.32, 1);

    @starting-style {
      opacity: 0;
      translate: 0 8px;
    }
  }

  /* Over the picture, as it should be when somebody has to decide, if that hides nothing. */
  .bare .answers {
    inset: auto 1rem calc(100% + 0.9rem);
    display: grid;
    justify-items: center;
    gap: 0.6rem;
  }

  .bare .answers button {
    min-width: min(20rem, 100%);
    padding: 0.4rem 2.5rem;
    background: var(--ribbon-full);
    font-size: 1.2rem;
  }

  @media (min-width: 72rem) {
    .says:not(.bare) .answers {
      inset: auto auto calc(100% + 0.9rem) 0;
      display: grid;
      justify-items: center;
      gap: 0.6rem;
      width: calc(var(--stage) - 1rem);
    }

    .says:not(.bare) .answers button {
      min-width: 18rem;
      padding: 0.4rem 2.5rem;
      background: var(--ribbon-full);
      font-size: 1.2rem;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    .answers button:hover {
      background: var(--go);
      color: var(--on-go);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .next .on {
      animation: none;
    }

    .answers button {
      transition-property: opacity;
    }
  }
</style>
