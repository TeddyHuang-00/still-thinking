<script lang="ts">
  import type { Snippet } from 'svelte'
  import { engine } from '../engine/client.svelte'
  import { accentOf, isGame, type Play } from '../engine/games'
  import { text } from '../text'
  import { upgrades } from '../text/upgrades'
  import Advice from './Advice.svelte'
  import Button from './Button.svelte'
  import Dialog from './Dialog.svelte'
  import Icon from './Icon.svelte'
  import { icons } from './icons'
  import { howTo, keyOf, toolsOf } from './keys'

  interface Props {
    game: Play
    /** Draws the picture on one of the three cards. */
    lesson: Snippet<[number]>
    onclose: () => void
  }

  let { game, lesson, onclose }: Props = $props()

  const words = $derived(howTo(game))
  const tools = $derived(toolsOf(game))
</script>

{#snippet controls(rows: [string, string][], kind: string)}
  {#each rows as [press, does], at (at)}
    <div class={kind}>
      <dt><kbd>{press}</kbd></dt>
      <dd>{does}</dd>
    </div>
  {/each}
{/snippet}

<Dialog heading={text.games[game]} {onclose} size="wide">
  {#snippet children(close)}
    <ol style:--accent={accentOf(game)}>
      {#each words.cards as caption, at (at)}
        <li>
          <div class="picture" aria-hidden="true">{@render lesson(at)}</div>
          <p>{caption}</p>
        </li>
      {/each}
    </ol>
    {#if isGame(game) && engine.isTwisted(game)}
      {const { name, about } = $derived(text.twists[game])}
      <p class="twist" style:--accent="var(--{game}-accent)">
        <strong>{text.lead(text.chips.twist(name, about).label)}</strong>{about}
      </p>
    {/if}
    <dl>
      {@render controls(words.mouse, 'mouse')}
      {@render controls(words.keys, 'mouse')}
      {@render controls(words.touch, 'touch')}
    </dl>
    {#if tools.length > 0}
      <h3>{text.howTo.tools}</h3>
      <ul class="tools" style:--accent="var(--{game}-accent)">
        {#each tools as upgrade (upgrade)}
          {const { name } = $derived(upgrades[upgrade])}
          {const key = $derived(keyOf(game, upgrade))}
          <li>
            <Icon path={icons[upgrade]} />
            <p>
              <strong>{text.lead(name)}</strong><Advice tool={upgrade} />
              {#if key}<kbd class="mouse">{key}</kbd>{/if}
            </p>
          </li>
        {/each}
      </ul>
    {/if}
    <div class="close"><Button solid onclick={close}>{text.howTo.close}</Button></div>
  {/snippet}
</Dialog>

<style>
  /* A long caption or shortcut description shouldn't widen the dialog and hide the way out. */
  ol,
  dl,
  .twist,
  .tools {
    overflow-wrap: anywhere;
  }

  ol {
    display: grid;
    gap: 0.75rem;
    padding: 0;
    list-style: none;
  }

  ol li {
    display: grid;
    grid-template-columns: 8.5rem 1fr;
    align-items: center;
    gap: 0.9rem;
  }

  .picture {
    display: grid;
    place-items: center;
    height: 6.5rem;
    border: var(--line-width) solid var(--box, var(--line));
    border-radius: var(--radius);
    background: var(--surface);
    overflow: hidden;
  }

  ol p {
    hyphens: auto;
    font-weight: 600;
    line-height: 1.35;
  }

  /* Within reach, however many tools there are. */
  .close {
    position: sticky;
    /* Above the highlighted squares in a lesson. */
    z-index: 2;
    bottom: 0;
    display: grid;
    margin: 0 -1.25rem -1.25rem;
    padding: 0.75rem 1.25rem 1.25rem;
    background: linear-gradient(transparent, var(--background) 0.75rem);
    /* Its end may fall between two pixels. */
    box-shadow: 0 1px var(--background);
  }

  h3 {
    padding-top: 0.75rem;
    border-top: var(--line-width) solid var(--line);
    font: 700 1.15rem/1.2 var(--font-display);
  }

  .tools {
    display: grid;
    gap: 0.6rem 1.5rem;
    padding: 0 0 0.5rem;
    list-style: none;
  }

  .tools li {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.7rem;
    font-size: 0.95rem;
    line-height: 1.35;
  }

  .tools :global(svg) {
    color: var(--accent);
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

  dt kbd {
    white-space: normal;
    text-wrap: balance;
  }

  dd {
    hyphens: auto;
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

  /* On very narrow phones the caption needs the full width below the example. */
  @media (max-width: 22.5rem), (min-width: 40rem) {
    ol li {
      grid-template-columns: 1fr;
      align-content: start;
      gap: 0.6rem;
    }
  }

  @media (min-width: 40rem) {
    ol {
      grid-template-columns: repeat(3, 1fr);
      gap: 1rem;
    }

    .tools {
      grid-template-columns: 1fr 1fr;
    }

    .picture {
      height: 9rem;
    }
  }
</style>
