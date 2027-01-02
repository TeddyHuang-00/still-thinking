<script lang="ts">
  import type { Snippet } from 'svelte'
  import { onMount, untrack } from 'svelte'
  import { on } from 'svelte/events'
  import { engine } from '../engine/client.svelte'
  import type { Guest } from '../engine/games'
  import { numberOf } from '../engine/number'
  import { text } from '../text'
  import { appearance } from '../themes/appearance.svelte'
  import { hasAssistance } from './assistance'
  import NoHelp from './NoHelp.svelte'
  import Chips, { named, type Notes } from './Chips.svelte'
  import HowTo from './HowTo.svelte'
  import { shortcut } from './keys'
  import { met } from './memory'
  import Shop from './Shop.svelte'
  import Tip from './Tip.svelte'
  import UsualDesk from './UsualDesk.svelte'

  /** The desk of a game that makes nothing, so there is nobody to hire. */
  interface Props {
    game: Guest
    status: string
    /** The board itself. */
    surface: Snippet
    controls: Snippet
    /** Draws the picture on one of the three cards about the rules. */
    lesson: Snippet<[number]>
    chips?: Notes
    /** What can be switched here. */
    switches: Snippet
    /** Who else there is, where others have their bots, and what that is called. */
    others?: Snippet
    company?: string
  }

  let {
    game,
    status,
    surface,
    controls,
    lesson,
    chips = {},
    switches,
    others = nobody,
    company,
  }: Props = $props()

  const id = $props.id()
  const Layout = $derived(appearance.theme!.layout?.desk ?? UsualDesk)
  const number = $derived(numberOf(engine.view, game)!)

  let learning = $state(untrack(() => !met.has(game)))

  function learnt() {
    met.add(game)
    learning = false
  }
  onMount(() => on(window, 'rules', () => (learning = true)))
</script>

<svelte:window onkeydown={(event) => shortcut(event) === 'help' && (learning = true)} />

{#snippet aside()}
  <Tip {game} />
  {#if hasAssistance(game)}<NoHelp {game} />{/if}
  {@render switches()}
  <Chips group={game} chips={named(chips)} label={text.games[game]} />
{/snippet}

{#snippet nobody()}{/snippet}

{#snippet shop()}<Shop {game} />{/snippet}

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
    bots={others}
    {shop}
    {company}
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
