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
    border: 1px solid var(--tower-accent);
    border-radius: 99rem;
    background: color-mix(in srgb, var(--tower-accent) 18%, var(--surface));
    font: 700 min(1rem, var(--disk-height) * 0.6) / 1 var(--font-body);
  }

  .odd {
    background: var(--tower-accent);
    color: var(--tower-on-accent);
  }
</style>
