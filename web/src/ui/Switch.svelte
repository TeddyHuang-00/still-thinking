<script lang="ts">
  interface Props {
    label: string
    on: boolean
    onchange: (on: boolean) => void
  }

  let { label, on, onchange }: Props = $props()
</script>

<button type="button" role="switch" aria-checked={on} onclick={() => onchange(!on)}>
  {label}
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

  .track {
    flex: none;
    width: 3.1rem;
    height: 1.75rem;
    padding: 3px;
    border: var(--line-width) solid var(--text);
    border-radius: 1rem;
    background: var(--surface);
    transition: background-color 150ms ease;
  }

  .knob {
    display: block;
    width: 1.3rem;
    aspect-ratio: 1;
    border-radius: 50%;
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

  @media (prefers-reduced-motion: reduce) {
    .knob {
      transition: none;
    }
  }
</style>
