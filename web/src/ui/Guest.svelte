<script lang="ts">
  import type { Snippet } from 'svelte'
  import { untrack } from 'svelte'
  import type { Guest } from '../engine/games'
  import { text } from '../text'
  import { appearance } from '../themes/appearance.svelte'
  import Chips from './Chips.svelte'
  import HowTo from './HowTo.svelte'
  import { shortcut } from './keys'
  import { met } from './memory'
  import UsualDesk from './UsualDesk.svelte'

  /** The desk of a game that makes nothing, so there is nothing to sell and nobody to hire. */
  interface Props {
    game: Guest
    /** Of the board, counted from the first one ever. */
    number: number
    status: string
    /** The board itself. */
    surface: Snippet
    controls: Snippet
    /** Draws the picture on one of the three cards about the rules. */
    lesson: Snippet<[number]>
    chips?: { label: string; about: string }[]
    /** What can be switched here. */
    switches: Snippet
    /** What the player has found, where others have their shop, and what that is called. */
    found: Snippet
    finds: string
  }

  let {
    game,
    number,
    status,
    surface,
    controls,
    lesson,
    chips = [],
    switches,
    found,
    finds,
  }: Props = $props()

  const id = $props.id()
  const Layout = $derived(appearance.theme!.layout?.desk ?? UsualDesk)
  const notes = $derived(chips.map((chip) => ({ ...chip, id: chip.about })))

  let learning = $state(untrack(() => !met.has(game)))

  function learnt() {
    met.add(game)
    learning = false
  }
</script>

<svelte:window onkeydown={(event) => shortcut(event) === '?' && (learning = true)} />

{#snippet aside()}
  {@render switches()}
  <Chips chips={notes} label={text.games[game]} />
{/snippet}

{#snippet nobody()}{/snippet}

<div class="desk">
  <Layout
    {game}
    {id}
    name={text.games[game]}
    {number}
    place={text.place(game, number)}
    {status}
    bad={false}
    plugged={false}
    onlearn={() => (learning = true)}
    board={surface}
    {controls}
    notes={aside}
    bots={nobody}
    shop={found}
    found={finds}
  />
</div>

{#if learning}
  <HowTo {game} {lesson} onclose={learnt} />
{/if}

<style>
  .desk {
    --accent: var(--text);
    --on-accent: var(--background);

    display: contents;
  }
</style>
