<script lang="ts">
  let { power }: { power?: number } = $props()
</script>

<span>{power ? 2 ** power : '★'}</span>

<style>
  span {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    background: var(--merge-accent);
    color: var(--merge-on-accent);
    font-size: calc(var(--cell) * 0.22);
  }
</style>
