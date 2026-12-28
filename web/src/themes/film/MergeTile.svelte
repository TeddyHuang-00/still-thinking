<script lang="ts">
  let { power }: { power?: number } = $props()

  const label = $derived(power ? String(2 ** power) : '★')
  /** Eleven patches up to 2048, and then all over again on black. */
  const patch = $derived(power ? ((power - 1) % 11) + 1 : 'wild')
  const late = $derived((power ?? 0) > 11)
</script>

<!-- Instant prints, each of one patch from a colour chart -->
<span
  class={{ late, wild: !power }}
  style:--patch="var(--patch-{patch})"
  style:--on-patch="var(--on-patch-{patch})"
  style:--digits={label.length}
>
  <b>{label}</b>
</span>

<style>
  span {
    position: absolute;
    inset: 0;
    display: grid;
    padding: 6% 6% 15%;
    border-radius: 3px;
    background: var(--print);
    box-shadow:
      inset 0 0 0 1px var(--print-edge),
      0 1px 2px rgb(0 0 0 / 55%);
  }

  b {
    display: grid;
    place-items: center;
    background: linear-gradient(160deg, rgb(255 255 255 / 16%), transparent 55%), var(--patch);
    box-shadow: inset 0 0 0 1px rgb(0 0 0 / 22%);
    color: var(--on-patch);
    font: 600 calc(var(--cell) * min(0.56, 1.7 / var(--digits))) / 1 var(--font-display);
  }

  .late {
    background: #1a1715;
    box-shadow:
      inset 0 0 0 1px #55504a,
      0 1px 2px rgb(0 0 0 / 55%);
  }

  .wild b {
    background: var(--patch-wild);
    text-shadow: 0 1px 3px rgb(0 0 0 / 70%);
  }
</style>
