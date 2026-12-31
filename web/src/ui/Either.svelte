<script lang="ts">
  /** One of several labels, with room for the longest, so that no button changes its size. */
  let { labels, at }: { labels: string[]; at: number } = $props()
</script>

<span>
  {#each labels as label, index (index)}
    <span class={{ shown: index === at }}>{label}</span>
  {/each}
</span>

<style>
  span {
    display: grid;
    align-items: center;
    justify-items: var(--lean, center);
  }

  span > span {
    grid-area: 1 / 1;
    visibility: hidden;
  }

  .shown {
    visibility: visible;
  }
</style>
