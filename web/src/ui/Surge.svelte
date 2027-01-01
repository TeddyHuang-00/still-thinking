<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import { games } from '../engine/games'
  import type { GameId, PowerView } from '../engine/protocol'
  import { text } from '../text'
  import Drain from './Drain.svelte'
  import Icon from './Icon.svelte'
  import { icons } from './icons'
  import { shortcut, toolKeys } from './keys'
  import { arrive } from './motion'

  interface Props {
    game: GameId
    surge: NonNullable<PowerView['surge']>
  }

  let { game, surge }: Props = $props()

  type Choice = Props['surge']['choices'][number]

  const id = $props.id()
  const words = $derived(text.power)
  const { left, lasts } = $derived(surge.running[games.indexOf(game)]!)
  const allowed = (choice: Choice) => choice.affordable && left + choice.seconds <= surge.holds

  function start(choice: Choice) {
    if (allowed(choice)) {
      engine.act({ surge: { game, length: choice.length } })
    }
  }
</script>

<svelte:window
  onkeydown={(event) =>
    !event.repeat && shortcut(event) === toolKeys.surge && start(surge.choices[0])}
/>

<div class="surge" role="group" aria-labelledby={id} in:arrive={{ from: 1 }}>
  <p>
    {#if left > 0}<span class="left"><Drain {left} {lasts} /></span>{/if}
    <Icon path={icons.surge!} />
    <strong {id}>{words.surge(surge.pay)}</strong>
    <span class="note">{left > 0 ? words.left(left) : words.forCharge}</span>
  </p>
  <div class="choices">
    {#each surge.choices as choice (choice.length)}
      <button type="button" aria-disabled={!allowed(choice)} onclick={() => start(choice)}>
        <strong>{words.length(choice.seconds)}</strong>
        <span>{words.price(choice.price)}<i class="visually-hidden">{words.charge}</i></span>
      </button>
    {/each}
  </div>
</div>

<style>
  .surge {
    --accent: var(--snake-accent);

    overflow: hidden;
    border: calc(var(--line-width) * 1.5) solid var(--accent);
    border-radius: var(--radius);
    background: var(--surface);
  }

  p {
    position: relative;
    display: flex;
    align-items: center;
    gap: 0.6rem;
    padding: 0.4rem 0.75rem;
  }

  p > :global(*) {
    position: relative;
  }

  p > :global(svg) {
    color: var(--accent);
  }

  .note {
    margin-left: auto;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .left {
    position: absolute;
    inset: 0;
    display: grid;
  }

  .left > :global(span) {
    background: color-mix(in srgb, var(--accent) 24%, transparent);
  }

  /* The gaps show the colour behind, which draws the lines. */
  .choices {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: var(--line-width);
    padding-top: var(--line-width);
    background: var(--line);
  }

  button {
    display: grid;
    place-content: center;
    justify-items: center;
    min-width: 0;
    min-height: 3rem;
    padding: 0.3rem;
    border: 0;
    background: var(--surface);
    line-height: 1.25;
    white-space: nowrap;
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    transition: background-color 120ms ease-out;
  }

  button span {
    font-size: 0.9rem;
    font-variant-numeric: tabular-nums;
  }

  button:focus-visible {
    outline-offset: -3px;
  }

  /* Out of reach, but still legible. */
  [aria-disabled='true'] {
    color: var(--text-soft);
    cursor: default;
  }

  button:not([aria-disabled='true']):active {
    background: color-mix(in srgb, var(--accent) 24%, var(--surface));
  }

  @media (hover: hover) and (pointer: fine) {
    button:not([aria-disabled='true']):hover:not(:active) {
      background: color-mix(in srgb, var(--accent) 10%, var(--surface));
    }
  }
</style>
