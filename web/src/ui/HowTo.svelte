<script lang="ts">
  import type { Snippet } from 'svelte'
  import { engine } from '../engine/client.svelte'
  import type { GameId } from '../engine/protocol'
  import { text } from '../text'
  import Button from './Button.svelte'
  import Dialog from './Dialog.svelte'

  interface Props {
    game: GameId
    /** Draws the picture on one of the three cards. */
    lesson: Snippet<[number]>
    onclose: () => void
  }

  let { game, lesson, onclose }: Props = $props()

  const words = $derived(text.howTo[game])
</script>

{#snippet controls(rows: [string, string][], kind: string)}
  {#each rows as [press, does] (press)}
    <div class={kind}>
      <dt><kbd>{press}</kbd></dt>
      <dd>{does}</dd>
    </div>
  {/each}
{/snippet}

<Dialog heading={text.games[game]} {onclose} wide>
  {#snippet children(close)}
    <ol style:--accent="var(--{game}-accent)">
      {#each words.cards as caption, at (at)}
        <li>
          <div class="picture" aria-hidden="true">{@render lesson(at)}</div>
          <p>{caption}</p>
        </li>
      {/each}
    </ol>
    {#if engine.isTwisted(game)}
      {const { name, about } = $derived(text.twists[game])}
      <p class="twist" style:--accent="var(--{game}-accent)">
        <strong>{text.chips.twist(name, about).label}.</strong>
        {about}
      </p>
    {/if}
    <dl>
      {@render controls(words.mouse, 'mouse')}
      {@render controls(words.keys, 'mouse')}
      {@render controls(words.touch, 'touch')}
    </dl>
    <Button solid onclick={close}>{text.howTo.close}</Button>
  {/snippet}
</Dialog>

<style>
  ol {
    display: grid;
    gap: 0.75rem;
    padding: 0;
    list-style: none;
  }

  li {
    display: grid;
    grid-template-columns: 8.5rem 1fr;
    align-items: center;
    gap: 0.9rem;
  }

  .picture {
    display: grid;
    place-items: center;
    height: 6.5rem;
    border: var(--line-width) solid var(--line);
    border-radius: var(--radius);
    background: var(--surface);
  }

  li p {
    font-weight: 600;
    line-height: 1.35;
  }

  .twist {
    padding: 0.5rem 0.75rem;
    border-left: 4px solid var(--accent);
    background: color-mix(in srgb, var(--accent) 10%, transparent);
  }

  dl {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1.1rem;
    padding-block: 0.25rem;
  }

  dl div {
    display: flex;
    align-items: baseline;
    gap: 0.4rem;
  }

  dd {
    color: var(--text-soft);
  }

  .touch {
    display: none;
  }

  @media (hover: none), (pointer: coarse) {
    .touch {
      display: flex;
    }

    .mouse {
      display: none;
    }
  }

  @media (min-width: 40rem) {
    ol {
      grid-template-columns: repeat(3, 1fr);
      gap: 1rem;
    }

    li {
      grid-template-columns: 1fr;
      align-content: start;
      gap: 0.6rem;
    }

    .picture {
      height: 9rem;
    }
  }
</style>
