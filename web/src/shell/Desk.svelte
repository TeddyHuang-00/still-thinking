<script lang="ts">
  import type { Snippet } from 'svelte'
  import type { ClassValue } from 'svelte/elements'
  import type { Play } from '../engine/games'
  import { text } from '../text'
  import type { DeskProps } from '../themes/types'
  import Rulers from './Rulers.svelte'

  /** Every part of a game in a pane of its own. The frame decides how panes look. */
  let {
    game,
    id,
    name,
    place,
    status,
    bad,
    plugged,
    onlearn,
    board,
    controls,
    notes,
    bots,
    shop,
    company,
  }: DeskProps = $props()

  /** What there is instead of agents. Panes have the same names in every language. */
  const others: Partial<Record<Play, string>> = { reversi: 'opponent', life: 'crew' }
</script>

{#snippet pane(name: string, content: Snippet, more?: ClassValue, title = name)}
  <div class={['pane', name, more]}>
    <span class="title" aria-hidden="true">{title}</span>
    <div class="in">{@render content()}</div>
  </div>
{/snippet}

<section aria-labelledby={id}>
  <!-- Only a box of its own on wide screens, where bots stay right under the
       board, however long the columns beside it are. -->
  <div class="middle">
    <div class="pane board">
      <div class="title">
        <h2 {id}>{name} <small>{place}</small></h2>
        <button
          type="button"
          class="help"
          aria-label={text.howTo.open}
          title={text.howTo.open}
          onclick={onlearn}
        >
          <span>?</span>
        </button>
      </div>
      <p role="status" class={{ bad }}>{status}</p>
      <div class="surface"><Rulers {game}>{@render board()}</Rulers></div>
    </div>
    {@render pane('agents', bots, { plugged, titled: company }, others[game])}
  </div>
  {@render pane('controls', controls)}
  {@render pane('notes', notes)}
  {@render pane('shop', shop)}
</section>

<style>
  section {
    --around-board: 24rem;

    display: grid;
    align-items: start;
    gap: var(--gap);
    min-width: 0;
  }

  .middle {
    display: contents;
  }

  .pane {
    position: relative;
    min-width: 0;
  }

  /* Nothing to see yet, but what is said there will be heard. */
  .pane:has(> .in):not(:has(> .in > :not(:empty))) {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  .shop {
    order: 1;
  }

  .agents {
    order: 2;
  }

  .plugged {
    --current: var(--snake-accent);
  }

  h2 {
    overflow: hidden;
    font-size: 1rem;
    font-weight: 700;
    line-height: 1.4;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    color: var(--text-soft);
    font-size: 1em;
    font-weight: 400;
    font-variant-numeric: tabular-nums;
  }

  /* Always on its own line, or the board would move when the text changes. */
  p {
    min-height: 1.5em;
    max-width: none;
    font-variant-numeric: tabular-nums;
    text-align: center;
  }

  .bad {
    color: var(--danger);
  }

  .surface {
    position: relative;
  }

  .in {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-content: start;
    gap: 0.75rem;
  }

  /* What has nothing to say takes no place either. */
  .in > :global(:empty) {
    position: absolute;
  }

  .help {
    position: relative;
    flex: none;
    width: 1.6rem;
    height: 1.6rem;
    margin-left: auto;
    padding: 0;
    border: 0;
    background: none;
    color: var(--text-soft);
    font-weight: 700;
    line-height: 1;
    cursor: pointer;
    touch-action: manipulation;
  }

  .help::after {
    position: absolute;
    inset: -0.6rem;
    content: '';
  }

  @media (hover: hover) and (pointer: fine) {
    .help:hover {
      color: var(--text);
    }
  }

  @media (min-width: 48rem) {
    section {
      --around-board: 20rem;

      grid-template:
        'board shop' auto
        'controls shop' auto
        'notes shop' auto
        'agents shop' 1fr
        / 1fr 20rem;
    }

    .board {
      grid-area: board;
    }

    .controls {
      grid-area: controls;
    }

    .notes {
      grid-area: notes;
    }

    .agents {
      grid-area: agents;
    }

    .shop {
      grid-area: shop;
    }
  }

  @media (min-width: 72rem) {
    section {
      --around-board: 17rem;

      grid-template:
        'controls middle shop' auto
        'notes middle shop' 1fr
        / 17rem 1fr 22rem;
    }

    .middle {
      display: grid;
      grid-area: middle;
      gap: var(--gap);
      min-width: 0;
    }

    .middle > .pane {
      grid-area: auto;
    }
  }
</style>
