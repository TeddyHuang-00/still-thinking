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
    background: repeating-conic-gradient(var(--text) 0 25%, var(--surface) 0 50%) 0 0 / 4px 4px;
    color: var(--tower-accent);
  }

  .odd {
    background: var(--tower-accent);
    color: var(--tower-on-accent);
  }

  b {
    padding-inline: 0.3em;
    font: 400 min(1.3rem, var(--disk-height) * 0.8) / 1 var(--font-body);
  }

  span:not(.odd) b {
    background: var(--surface);
  }
</style>
