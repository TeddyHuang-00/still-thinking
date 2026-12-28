<script lang="ts">
  let { power }: { power?: number } = $props()

  const label = $derived(power ? String(2 ** power) : '*')
  /** Every tile has a colour of its own, which comes back stronger after eight. */
  const inks = ['tower', 'pipes', 'mines', 'arrows', 'snake', 'merge', 'nonogram', 'sudoku']
  const ink = $derived(inks[((power ?? 1) - 1) % inks.length])
  const solid = $derived((power ?? 0) > inks.length)
</script>

<span
  class={{ solid, wild: !power }}
  style:--ink="var(--{ink}-accent)"
  style:--on="var(--{ink}-on-accent)"
  style:--digits={label.length}
>
  {label}
</span>

<style>
  span {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    border-radius: 6px;
    background: color-mix(in srgb, var(--ink) 9%, var(--surface));
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--ink) 45%, var(--surface));
    color: var(--ink);
    font: 600 calc(var(--cell) * min(0.38, 1.35 / var(--digits))) / 1 var(--mono);
  }

  .solid {
    background: var(--ink);
    color: var(--on);
  }

  /* It stands for anything. */
  .wild {
    background: var(--text);
    color: var(--background);
    font-size: calc(var(--cell) * 0.6);
  }
</style>
