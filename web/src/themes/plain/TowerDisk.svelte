<script lang="ts">
  let { disk }: { disk: number; tallest: number } = $props()
</script>

<span>{disk}</span>

<style>
  span {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    background: var(--tower-accent);
    color: var(--tower-on-accent);
    font-size: min(1rem, var(--disk-height) * 0.6);
  }
</style>
