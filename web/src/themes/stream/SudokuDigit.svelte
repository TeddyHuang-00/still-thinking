<script lang="ts">
  let { digit, given }: { digit: number; given: boolean } = $props()
</script>

<!-- What the player writes is in the colour of the host. -->
<span class={{ given }}>{digit}</span>

<style>
  span {
    color: var(--own, var(--host-ink));
    font: 800 calc(var(--cell) * 0.6) / 1 var(--font-body);
  }

  .given {
    color: var(--text);
  }
</style>
