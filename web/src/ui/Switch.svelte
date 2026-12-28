<script lang="ts">
  interface Props {
    label: string
    /** A few more words, in small type. */
    note?: string
    on: boolean
    /** Whether something else decides. */
    fixed?: boolean
    onchange: (on: boolean) => void
  }

  let { label, note, on, fixed = false, onchange }: Props = $props()
</script>

<button
  type="button"
  class="switch"
  role="switch"
  aria-checked={on}
  aria-disabled={fixed}
  onclick={() => !fixed && onchange(!on)}
>
  <span>
    {label}
    {#if note}<small>{note}</small>{/if}
  </span>
  <span class="track"><span class="knob"></span></span>
</button>

<style>
  button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    width: 100%;
    min-height: 2.75rem;
    padding: 0;
    border: 0;
    background: none;
    font-weight: 600;
    text-align: start;
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
  }

  small {
    display: block;
    color: var(--text-soft);
    font-size: 0.85rem;
    font-weight: 400;
    font-variant-numeric: tabular-nums;
  }

  .track {
    display: flex;
    flex: none;
    align-items: center;
    width: 3.1rem;
    height: 1.75rem;
    padding: 0 0.19rem;
    border: var(--line-width) solid var(--outline);
    /* Round, unless the theme has no round corners. */
    border-radius: calc(var(--radius) * 99);
    background: var(--surface);
    transition: background-color 150ms ease;
  }

  .knob {
    flex: none;
    width: 1.3rem;
    aspect-ratio: 1;
    border-radius: calc(var(--radius) * 99);
    background: var(--text);
    transition: translate 150ms cubic-bezier(0.23, 1, 0.32, 1);
  }

  [aria-checked='true'] .track {
    background: var(--accent);
  }

  [aria-checked='true'] .knob {
    background: var(--on-accent);
    translate: 1.35rem 0;
  }

  [aria-disabled='true'] {
    cursor: default;
  }

  [aria-disabled='true'] .track {
    opacity: 0.6;
  }

  @media (prefers-reduced-motion: reduce) {
    .knob {
      transition: none;
    }
  }
</style>
