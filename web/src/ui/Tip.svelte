<script lang="ts">
  import type { Play } from '../engine/games'
  import { text } from '../text'
  import { upgrades } from '../text/upgrades'
  import Advice from './Advice.svelte'
  import Icon from './Icon.svelte'
  import { icons } from './icons'
  import { keyOf } from './keys'
  import { gameOf } from './shop'
  import { tips } from './tips.svelte'

  let { game }: { game: Play } = $props()

  const upgrade = $derived(tips.current && gameOf(tips.current) === game ? tips.current : undefined)
  const key = $derived(upgrade && keyOf(game, upgrade))
  const sold = $derived(upgrade && upgrades[upgrade])
</script>

<div role="status">
  {#if upgrade && sold}
    {#key upgrade}
      <div class="tip" data-tip={upgrade}>
        <Icon path={icons[upgrade]} />
        <p>
          <strong>{text.lead(sold.name)}</strong><Advice tool={upgrade} />
          {#if key}<kbd>{key}</kbd>{/if}
        </p>
        <button type="button" onclick={() => tips.dismiss()}>{text.tip.close}</button>
      </div>
    {/key}
  {/if}
</div>

<style>
  .tip {
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: 0.75rem;
    padding: 0.6rem 0.75rem;
    border-left: 4px solid var(--accent);
    background: color-mix(in srgb, var(--accent) 12%, var(--surface));
    transition:
      opacity 200ms ease-out,
      translate 200ms cubic-bezier(0.23, 1, 0.32, 1);

    @starting-style {
      opacity: 0;
      translate: 0 0.4rem;
    }
  }

  .tip > :global(svg) {
    color: var(--accent);
  }

  p {
    font-size: 0.95rem;
    line-height: 1.35;
  }

  button {
    min-height: 2.5rem;
    padding: 0.2rem 0.5rem;
    border: 0;
    background: none;
    font-weight: 700;
    text-decoration: underline;
    text-underline-offset: 0.2em;
    white-space: nowrap;
    cursor: pointer;
    touch-action: manipulation;
  }

  @media (hover: none), (pointer: coarse) {
    kbd {
      display: none;
    }
  }

  @media (min-width: 72rem) {
    .tip {
      grid-template-columns: auto 1fr;
      align-items: start;
    }

    button {
      grid-column: 2;
      justify-self: start;
      min-height: 2rem;
      padding-inline: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .tip {
      transition: opacity 200ms ease-out;
      translate: none;
    }
  }
</style>
