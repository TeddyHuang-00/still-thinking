<script module lang="ts">
  import type { Upgrade } from '../engine/protocol'

  /** Names stay the same when counts, explanations or the language change. */
  export type Notes = Record<string, false | { label: string; about: string }>
  export const named = (notes: Notes): Chip[] =>
    Object.entries(notes).flatMap(([id, note]) => (note ? [{ id, ...note }] : []))

  /** A language change remounts the whole page. Keep the last choice for each list. */
  const expanded = new Map<string, string>()

  export interface Chip {
    id: string
    label: string
    /** One line, shown when the chip is pressed. */
    about?: string
    /** Has a tip that is shown instead. */
    tool?: Upgrade
    icon?: string
    /** A key that does the same */
    key?: string
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte'
  import { text } from '../text'
  import Advice from './Advice.svelte'
  import Icon from './Icon.svelte'
  import { arrive } from './motion'
  import { settle } from './settle'

  let { chips, label, group }: { chips: Chip[]; label: string; group: string } = $props()

  const id = $props.id()
  let order: string[] = []
  /** Those that stay keep their places, and newcomers queue up behind them. */
  const calm = $derived.by(() => {
    const ids = chips.map((chip) => chip.id)
    order = [...order.filter((id) => ids.includes(id)), ...ids.filter((id) => !order.includes(id))]
    return order.map((id) => chips.find((chip) => chip.id === id)!)
  })
  /** Once there have been any, their room stays. */
  let met = $state(false)
  $effect(() => {
    if (chips.length > 0) met = true
  })

  let chosen = $state(untrack(() => expanded.get(group)))
  const open = $derived(chips.find((chip) => chip.id === chosen))
  $effect(() => {
    if (open) expanded.set(group, open.id)
    else {
      expanded.delete(group)
      chosen = undefined
    }
  })
</script>

{#if chips.length > 0 || met}
  <div class="chips" in:arrive={{ from: 1 }}>
    <ul aria-label={label} {@attach settle}>
      {#each calm as chip (chip.id)}
        <li in:arrive>
          <button
            type="button"
            class={{ square: chip.icon }}
            aria-expanded={chip.id === chosen}
            aria-controls={id}
            aria-label={chip.icon && chip.label}
            title={chip.icon && chip.label}
            onclick={() => (chosen = chip.id === chosen ? undefined : chip.id)}
          >
            {#if chip.icon}<Icon path={chip.icon} />{:else}{chip.label}{/if}
          </button>
        </li>
      {/each}
    </ul>
    <p {id} role="status">
      {#if open}
        {#if open.icon}<strong>{text.lead(open.label)}</strong>{/if}{#if open.tool}<Advice
            tool={open.tool}
          />{:else}{open.about}{/if}
        {#if open.key}<kbd>{open.key}</kbd>{/if}
      {/if}
    </p>
  </div>
{/if}

<style>
  .chips {
    display: grid;
    gap: 0.5rem;
  }

  ul {
    display: flex;
    flex-wrap: wrap;
    align-content: start;
    gap: 0.4rem;
    padding: 0;
    list-style: none;
  }

  button {
    position: relative;
    min-height: 2.1rem;
    padding: 0.15rem 0.65rem;
    border: var(--line-width) solid var(--line);
    border-radius: var(--radius);
    background: none;
    font-size: 0.9rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
  }

  /* Chips are small, so they accept touches a little beyond their edge. */
  button::after {
    position: absolute;
    inset: -0.3rem -0.2rem;
    content: '';
  }

  .square {
    display: grid;
    place-items: center;
    min-width: 2.4rem;
    min-height: 2.4rem;
    padding: 0.25rem;
    color: var(--accent);
  }

  [aria-expanded='true'] {
    border-color: var(--text);
    background: color-mix(in srgb, var(--accent) 14%, var(--surface));
  }

  @media (hover: hover) and (pointer: fine) {
    button:hover {
      border-color: var(--text);
    }
  }

  p {
    color: var(--text-soft);
    font-size: 0.93rem;
  }

  p:empty {
    display: none;
  }

  strong {
    color: var(--text);
  }
</style>
