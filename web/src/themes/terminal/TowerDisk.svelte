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
    border-radius: 99rem;
    background:
      linear-gradient(rgb(255 255 255 / 0.16), transparent 60%),
      color-mix(in srgb, var(--tower-accent) 22%, var(--surface));
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 0.35),
      inset 0 0 0 1px color-mix(in srgb, var(--tower-accent) 70%, transparent);
    font: 700 min(1rem, var(--disk-height) * 0.6) / 1 var(--font-body);
  }

  .odd {
    background: linear-gradient(rgb(255 255 255 / 0.3), transparent 60%), var(--tower-accent);
    color: var(--tower-on-accent);
  }
</style>
