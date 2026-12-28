<script lang="ts">
  import type { HTMLButtonAttributes } from 'svelte/elements'

  interface Props extends HTMLButtonAttributes {
    /** One solid button per view, for the action most people want. */
    solid?: boolean
    element?: HTMLButtonElement
  }

  let { solid = false, element = $bindable(), children, ...rest }: Props = $props()
</script>

<button type="button" class={['button', { solid }]} bind:this={element} {...rest}>
  {@render children?.()}
</button>

<style>
  button {
    min-height: 2.75rem;
    padding: 0.4rem 1rem;
    border: calc(var(--line-width) * 1.5) solid var(--outline);
    border-radius: var(--radius);
    background: transparent;
    font-weight: 600;
    line-height: 1.2;
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
    transition: scale 120ms ease-out;
  }

  .solid,
  [aria-pressed='true'] {
    background: var(--text);
    color: var(--background);
  }

  @media (prefers-reduced-motion: no-preference) {
    button:active {
      scale: 0.97;
    }
  }

  button:disabled {
    border-color: var(--line);
    color: var(--text-soft);
    cursor: default;
    scale: none;
  }

  .solid:disabled {
    background: var(--line);
    color: var(--text);
  }

  @media (hover: hover) and (pointer: fine) {
    button:not(.solid, [aria-pressed='true']):hover:enabled {
      background: color-mix(in srgb, var(--text) 9%, transparent);
    }

    .solid:hover:enabled {
      background: color-mix(in srgb, var(--text) 86%, var(--background));
    }
  }
</style>
