<script lang="ts">
  import type { ReversiView } from '../../engine/protocol'
  import { text } from '../../text'
  import { later } from '../../text/later'
  import Amounts from '../../ui/Amounts.svelte'
  import Either from '../../ui/Either.svelte'

  /** Who sits on the other side: the version before this one. */
  let { view, version }: { view: ReversiView; version: number } = $props()

  const id = $props.id()
  const words = $derived(later.reversi)
</script>

<section aria-labelledby={id}>
  <h3 {id}>{words.opponent}</h3>
  <strong><i class="them" aria-hidden="true"></i>{text.steps.edition(version)}</strong>
  <p>{words.styles[view.theirs]}</p>
  <div class="worth">
    <Either labels={[words.worth, words.prize(version)]} at={view.prize ? 1 : 0} />
    <Amounts of={view.prize ?? view.worth} />
  </div>
  <p>{words.about}</p>
  <p class="tally">{words.tally(view.won, view.played)}</p>
</section>

<style>
  section {
    display: grid;
    gap: 0.6rem;
  }

  h3 {
    font: 700 1.15rem/1.2 var(--font-display);
  }

  /* The theme has written it above already. */
  :global(.titled) h3 {
    display: none;
  }

  strong {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    font-size: 1.1rem;
    font-weight: 700;
  }

  .them {
    width: 1.5rem;
    height: 1.5rem;
  }

  .them::before {
    display: block;
    height: 100%;
    border: var(--disc-rim, calc(var(--line-width) * 1.5)) solid var(--disc-edge, var(--text));
    border-radius: 50%;
    background: var(--material, none), var(--pale, var(--surface));
    box-shadow: var(--disc-shadow, none);
    content: '';
  }

  p {
    font-size: 0.95rem;
  }

  .worth {
    --lean: start;

    display: grid;
    gap: 0.4rem;
    padding-block: 0.6rem;
    border-block: var(--line-width) solid var(--line);
  }

  .worth > :global(span) {
    font-weight: 600;
  }

  .tally {
    padding-top: 0.6rem;
    border-top: var(--line-width) solid var(--line);
    font-variant-numeric: tabular-nums;
    font-weight: 600;
  }
</style>
