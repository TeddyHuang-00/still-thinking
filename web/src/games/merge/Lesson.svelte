<script lang="ts">
  import { appearance } from '../../themes/appearance.svelte'

  /** Which of the three cards about the rules to draw. */
  let { card }: { card: number } = $props()

  const Skin = $derived(appearance.theme!.skins.mergeTile)
</script>

{#snippet tile(power: number, faint = false)}
  <span class={['tile', { faint }]}><Skin {power} /></span>
{/snippet}

<div>
  {#if card === 0}
    <span class="slide">
      {@render tile(1, true)}<i>→</i>{@render tile(1)}
      {@render tile(3, true)}<i>→</i>{@render tile(3)}
    </span>
  {:else if card === 1}
    {@render tile(3)}{@render tile(3)}<i>→</i>{@render tile(4)}
  {:else}
    <span class="pay">
      {@render tile(4)}<b style:--share="0.2"></b>
      {@render tile(5)}<b style:--share="0.45"></b>
      {@render tile(6)}<b style:--share="1"></b>
    </span>
  {/if}
</div>

<style>
  div {
    --cell: 1.9rem;

    display: flex;
    align-items: center;
    gap: 0.3rem;
  }

  .tile {
    position: relative;
    width: var(--cell);
    height: var(--cell);
  }

  .faint {
    opacity: 0.4;
  }

  i {
    font-style: normal;
    font-weight: 800;
  }

  .slide {
    display: grid;
    grid-template-columns: auto 2rem auto;
    align-items: center;
    gap: 0.4rem;
    text-align: center;
  }

  .pay {
    --cell: 1.6rem;

    display: grid;
    grid-template-columns: auto 4.5rem;
    align-items: center;
    gap: 0.25rem 0.5rem;
  }

  b {
    width: calc(100% * var(--share));
    height: 0.8rem;
    background: var(--accent);
  }

  @media (min-width: 40rem) {
    div {
      --cell: 2.7rem;

      gap: 0.4rem;
    }

    .pay {
      --cell: 2.2rem;

      grid-template-columns: auto 6rem;
    }
  }
</style>
