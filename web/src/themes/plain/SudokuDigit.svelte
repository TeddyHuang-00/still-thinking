<script lang="ts">
  let { digit, given }: { digit: number; given: boolean } = $props()
</script>

<span class={{ given }}>{digit}</span>

<style>
  span {
    font: 400 calc(var(--cell) * 0.55) / 1 var(--font-body);
  }

  .given {
    font-weight: 700;
    text-decoration: underline;
  }
</style>
