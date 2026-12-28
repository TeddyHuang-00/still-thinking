<script lang="ts">
  let { disk }: { disk: number; tallest: number } = $props()
</script>

<!-- Odd and even disks differ, because the solution depends on it. -->
<span class={{ odd: disk % 2 === 1 }}>{disk}</span>

<style>
  span {
    position: absolute;
    inset: 1px 0;
    display: grid;
    place-items: center;
    border-radius: 5px;
    background: color-mix(in srgb, var(--tower-accent) 13%, var(--surface));
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--tower-accent) 60%, var(--surface));
    font: 600 min(0.95rem, var(--disk-height) * 0.6) / 1 var(--mono);
  }

  .odd {
    background: var(--tower-accent);
    box-shadow: none;
    color: var(--tower-on-accent);
  }
</style>
