<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import type { PowerView } from '../engine/protocol'
  import { text } from '../text'
  import Drain from './Drain.svelte'
  import Icon from './Icon.svelte'
  import { icons } from './icons'
  import { shortcut } from './keys'
  import { arrive } from './motion'

  let { surge }: { surge: NonNullable<PowerView['surge']> } = $props()

  const words = text.power
  const running = $derived(surge.left > 0)

  function start() {
    if (surge.affordable && !running) engine.act({ type: 'surge' })
  }
</script>

<svelte:window onkeydown={(event) => !event.repeat && shortcut(event) === 'c' && start()} />

<button
  type="button"
  class={{ running }}
  aria-disabled={running || !surge.affordable}
  onclick={start}
  in:arrive={{ from: 1 }}
>
  {#if running}<div class="left"><Drain left={surge.left} lasts={surge.lasts} /></div>{/if}
  <Icon path={icons.surge!} />
  <strong>{words.surge(surge.pay)}</strong>
  <span class="price">{running ? words.left(surge.left) : words.price(surge.price)}</span>
</button>

<style>
  button {
    --accent: var(--snake-accent);

    position: relative;
    display: flex;
    align-items: center;
    gap: 0.6rem;
    width: 100%;
    min-height: 2.75rem;
    padding: 0.4rem 0.75rem;
    overflow: hidden;
    border: calc(var(--line-width) * 1.5) solid var(--accent);
    border-radius: var(--radius);
    background: var(--surface);
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    transition:
      scale 120ms ease-out,
      opacity 150ms ease;
  }

  button > :global(*) {
    position: relative;
  }

  button > :global(svg) {
    color: var(--accent);
  }

  .price {
    margin-left: auto;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  /* Out of reach, but still legible. */
  [aria-disabled='true']:not(.running) {
    border-color: var(--line);
    cursor: default;
  }

  .left {
    position: absolute;
    inset: 0;
    display: grid;
  }

  .left > :global(span) {
    background: color-mix(in srgb, var(--accent) 24%, transparent);
  }

  @media (prefers-reduced-motion: no-preference) {
    button:not([aria-disabled='true']):active {
      scale: 0.98;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    button:not([aria-disabled='true']):hover {
      background: color-mix(in srgb, var(--accent) 10%, var(--surface));
    }
  }
</style>
