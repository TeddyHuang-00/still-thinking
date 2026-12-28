<script lang="ts">
  let { disk }: { disk: number; tallest: number } = $props()
</script>

<!-- Strips of card. Every other one is punched, because the solution depends on it, and the
others are folded over at both ends. -->
<span class={{ odd: disk % 2 === 1 }} style:--paint="var(--disk-{(disk - 1) % 8})">
  <i></i><b>{disk}</b>
</span>

<style>
  span {
    position: absolute;
    inset: 1px 0;
    display: grid;
    place-items: center;
    border-radius: 2px 3px 2px 3px;
    background: var(--grain), var(--paint);
    box-shadow: var(--tile-shadow);
    color: #fffdf6;
  }

  i {
    position: absolute;
    inset: 0 7px;
    background: radial-gradient(
        circle at 50% 50%,
        color-mix(in srgb, var(--paint), #000 48%) 2.2px,
        rgb(255 255 255 / 45%) 2.6px 3px,
        transparent 3.4px
      )
      center / 13px 100%;
  }

  .odd i {
    inset: 0;
    background:
      linear-gradient(90deg, rgb(255 255 255 / 24%) 9px, rgb(0 0 0 / 22%) 9px, transparent 13px),
      linear-gradient(-90deg, rgb(255 255 255 / 24%) 9px, rgb(0 0 0 / 22%) 9px, transparent 13px);
  }

  b {
    position: relative;
    padding-inline: 0.5em;
    background: var(--paint);
    font: 400 min(1.2rem, var(--disk-height) * 0.72) / 1.1 var(--font-display);
  }

  .odd b {
    background: none;
  }
</style>
