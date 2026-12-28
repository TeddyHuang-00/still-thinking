<script lang="ts">
  let { digit, given }: { digit: number; given: boolean } = $props()
</script>

<!-- Printed on the film, or written on the contact sheet with a wax pencil -->
<span class={{ given }} style:--tilt="{((digit * 5) % 7) - 3}deg">{digit}</span>

<style>
  span {
    color: var(--pencil);
    font: 400 calc(var(--cell) * 0.86) / 1 var(--pen);
    translate: 0 4%;
    rotate: var(--tilt);
  }

  .given {
    color: var(--edge-print);
    font: 600 calc(var(--cell) * 0.66) / 1 var(--font-display);
    translate: 0;
    rotate: none;
  }
</style>
