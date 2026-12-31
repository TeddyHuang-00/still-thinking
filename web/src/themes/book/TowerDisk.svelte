<script lang="ts">
  let { disk }: { disk: number; tallest: number } = $props()
</script>

<!-- Odd and even disks differ, because the solution depends on it. -->
<span class={{ odd: disk % 2 === 1 }}><b>{disk}</b></span>

<style>
  span {
    position: absolute;
    inset: 1px 0;
    display: grid;
    place-items: center;
    border: var(--line-width) solid var(--tower-accent);
    border-radius: var(--radius);
    background:
      repeating-linear-gradient(135deg in srgb, var(--tower-accent) 0 1.5px, transparent 1.5px 5px),
      var(--surface);
  }

  .odd {
    background: var(--tower-accent);
  }

  b {
    padding-inline: 0.4em;
    background: var(--surface);
    color: var(--text);
    font: 800 min(1rem, var(--disk-height) * 0.62) / 1.15 var(--font-display);
  }

  .odd b {
    background: none;
    color: var(--tower-on-accent);
  }
</style>
