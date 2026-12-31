<script lang="ts">
  import { pageIcons } from '../../ui/icons'
  import { itsHost } from '../hosted/chosen'
  import { isSign, type Emote, type Sign } from './emotes'
  import Portrait from './Portrait.svelte'

  /** A small picture among the words. */
  let { emote }: { emote: Emote } = $props()

  const MINE =
    'M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM12 3v4.5M12 16.5V21M3 12h4.5M16.5 12H21M5.6 5.6l3.2 3.2M15.2 15.2l3.2 3.2M18.4 5.6l-3.2 3.2M8.8 15.2l-3.2 3.2'

  const signs: Record<Sign, () => string> = {
    sign: () => itsHost().sign,
    mine: () => MINE,
    flag: () => pageIcons.mines,
  }
</script>

{#if isSign(emote)}
  <svg class={emote} viewBox="0 0 24 24" aria-hidden="true"><path d={signs[emote]()} /></svg>
{:else}
  <span><Portrait face={emote} /></span>
{/if}

<style>
  span {
    --face-ring: none;
    --face-corner: 32%;

    display: inline-block;
  }

  span,
  svg {
    /* Words around it stay as close as without it. */
    margin: calc(-1 * var(--lap, 0.25rem)) 0.15rem calc(-1 * var(--lap, 0.25rem)) 0;
    vertical-align: middle;
  }

  svg {
    width: var(--size);
    height: var(--size);
    padding: 0.1rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .sign {
    fill: var(--host);
    stroke: none;
  }

  .flag {
    color: var(--host);
  }
</style>
