<script lang="ts">
  let { disk }: { disk: number; tallest: number } = $props()
</script>

<!-- Tins for reels of film, seen from the side. Every other one is black, because the
     solution depends on it. -->
<span class={{ even: disk % 2 === 0 }} style:--tape="var(--tape-{(disk - 1) % 8})">
  <b>{disk}</b>
</span>

<style>
  span {
    position: absolute;
    inset: 1px 0;
    display: grid;
    place-items: center;
    border-radius: 0.28rem / 34%;
    background:
      linear-gradient(90deg, rgb(0 0 0 / 34%), transparent 7% 91%, rgb(0 0 0 / 40%)),
      linear-gradient(
        transparent 40%,
        rgb(0 0 0 / 55%) 40% 45%,
        rgb(255 255 255 / 55%) 45% 50%,
        transparent 50%
      ),
      var(--tin);
    box-shadow: 0 1px 2px rgb(0 0 0 / 55%);
  }

  .even {
    --tin: var(--tin-black);
  }

  b {
    display: grid;
    place-items: center;
    align-self: stretch;
    min-width: 2.1em;
    padding-inline: 0.45em;
    background: var(--tape);
    color: #22211f;
    font: 600 min(1.15rem, var(--disk-height) * 0.72) / 1 var(--font-display);
  }
</style>
