<script lang="ts">
  let { disk }: { disk: number; tallest: number } = $props()
</script>

<!-- Two layers of paper. Every other one has dots, because the solution depends on it. -->
<span class={{ odd: disk % 2 === 1 }} style:--paint="var(--disk-{(disk - 1) % 8})">
  <i></i><b>{disk}</b>
</span>

<style>
  span {
    position: absolute;
    inset: 1px 0;
    display: grid;
    place-items: center;
    border-radius: 99px;
    background: var(--paint);
    box-shadow: var(--tile-shadow);
    color: #fffdf6;
  }

  i {
    position: absolute;
    inset: 18% 5px;
    border-radius: inherit;
    background: radial-gradient(circle, rgb(255 255 255 / 55%) 1.6px, transparent 2.1px) center /
      11px 9px;
  }

  .odd i {
    background: rgb(255 255 255 / 15%);
  }

  b {
    position: relative;
    padding-inline: 0.45em;
    border-radius: 99px;
    background: var(--paint);
    font: 600 min(1.05rem, var(--disk-height) * 0.64) / 1.1 var(--font-display);
  }

  .odd b {
    background: none;
  }
</style>
