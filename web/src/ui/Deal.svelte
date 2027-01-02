<script lang="ts">
  import type { HTMLButtonAttributes } from 'svelte/elements'
  import { madeBy } from '../engine/games'
  import type { Stock } from '../engine/protocol'
  import { text } from '../text'
  import Icon from './Icon.svelte'
  import { flash } from './motion'

  interface Props extends HTMLButtonAttributes {
    name: string
    /** What it belongs to, for those who can't see what is around it */
    of?: string
    /** Whether it has a picture, which may arrive later than everything else */
    tool?: boolean
    icon?: string
    price: [stock: keyof Stock, amount: number][]
    effect?: string
    /** A few words under the price, and first those that matter more */
    extra?: [strong: string | false, note: string]
    dear: boolean
    queued?: boolean
    /** Lights up when this goes up. */
    level: number
  }

  let {
    name,
    of,
    tool = false,
    icon = '',
    price,
    effect,
    extra = [false, ''],
    dear,
    queued = false,
    level,
    ...rest
  }: Props = $props()

  /** The game that makes most of what it costs, or only the first. */
  const currency = $derived(price[0] && madeBy[price[0][0]])
</script>

<!-- Something that can be bought, and looks the same everywhere. -->
<button
  type="button"
  class={['sale', { tool, dear, queued }]}
  style:--currency="var(--{currency}-accent, var(--text))"
  style:--on-currency="var(--{currency}-on-accent, var(--background))"
  {...rest}
>
  {#key level}<span class="flash" in:flash></span>{/key}
  {#if tool}
    <span class="icon"><Icon path={icon} /></span>
  {/if}
  <span class={['above', { mixed: price.length > 1 }]}>
    <span class="name">
      {name}{#if of}<span class="visually-hidden"> {of}</span>{/if}
    </span>
    <span class="price">
      {#each price as [stock, amount] (stock)}
        <b style:--accent="var(--{madeBy[stock]}-accent)">
          {text.price(amount)}
          {text.within(text.stock[stock], amount)}
        </b>
      {:else}
        <b>{text.shop.free}</b>
      {/each}
    </span>
  </span>
  {#if effect}
    <span class="below">
      <span class="effect">{effect}</span>
      {#if extra.some(Boolean)}
        <span class="extra">
          {#if extra[0]}<strong>{extra[0]}</strong>{/if}
          {extra[1]}
        </span>
      {/if}
    </span>
  {/if}
</button>

<style>
  button {
    position: relative;
    isolation: isolate;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.1rem 0.75rem;
    width: 100%;
    padding: 0.55rem 0.4rem;
    border: 0;
    background: none;
    line-height: 1.3;
    text-align: start;
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    transition: scale 120ms ease-out;
  }

  .tool {
    grid-template-columns: auto minmax(0, 1fr);
  }

  .flash {
    position: absolute;
    z-index: -1;
    inset: 0;
    background: color-mix(in srgb, var(--accent) 35%, transparent);
    opacity: 0;
  }

  .icon {
    display: grid;
    grid-row: span 2;
    place-items: center;
    width: 2.5rem;
    border-radius: var(--radius);
    background: var(--accent);
    color: var(--on-accent);
  }

  .above,
  .below {
    display: flex;
    justify-content: space-between;
    column-gap: 0.75rem;
  }

  /* The price goes below a name whose longest word leaves no room for it. */
  .above {
    flex-wrap: wrap;
  }

  .name {
    flex: 1;
    min-width: min-content;
    font-weight: 700;
  }

  .price {
    margin-inline-start: auto;
    font-variant-numeric: tabular-nums;
    text-align: end;
    white-space: nowrap;
  }

  /* Several of them have a line of their own, and more if they need it. */
  .mixed .name {
    flex-basis: 100%;
  }

  .mixed .price {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
    margin-inline-start: 0;
    padding-block: 0.1rem 0.2rem;
  }

  b {
    padding: 0.1rem 0.4rem;
    border-radius: var(--radius);
    background: color-mix(in srgb, var(--accent) 14%, var(--surface));
    box-shadow: inset 0 0 0 var(--line-width) var(--accent);
    font-weight: 700;
  }

  .effect,
  .extra {
    color: var(--text-soft);
    font-size: 0.9rem;
  }

  /* What it does has all the width that the note at the end leaves, whatever the price. */
  .effect {
    min-width: 0;
  }

  .extra {
    flex: none;
    font-variant-numeric: tabular-nums;
    text-align: end;
    white-space: nowrap;
  }

  /* Stays focusable, so that keyboards don't lose their place. */
  button[aria-disabled='true'] {
    cursor: default;
  }

  .dear .icon {
    background: none;
    box-shadow: inset 0 0 0 var(--line-width) var(--line);
    color: var(--text-soft);
  }

  .dear .name {
    color: var(--text-soft);
    font-weight: 600;
  }

  .dear b {
    background: none;
    box-shadow: none;
    color: var(--text-soft);
    font-weight: 500;
  }

  .queued .icon {
    box-shadow: inset 0 0 0 calc(var(--line-width) * 2) var(--accent);
    color: var(--accent);
  }

  .extra strong {
    margin-inline-end: 0.25rem;
    color: var(--text);
  }

  @media (max-width: 22rem) {
    button {
      column-gap: 0.5rem;
    }

    .price {
      font-size: 0.8rem;
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    button[aria-disabled='false']:active {
      scale: 0.985;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    button:not([aria-disabled='true']):hover {
      background: color-mix(in srgb, var(--text) 7%, transparent);
    }
  }
</style>
