<script lang="ts">
  let { disk }: { disk: number; tallest: number } = $props()
</script>

<!-- Turned rings. Every other one has stripes, because the solution depends on it. -->
<span class={{ even: disk % 2 === 0 }} style:--paint="var(--disk-{(disk - 1) % 8})">
  <b>{disk}</b>
</span>

<style>
  span {
    position: absolute;
    inset: 1px 0;
    display: grid;
    place-items: center;
    border-radius: 0.6rem / 45%;
    background:
      linear-gradient(
        rgb(255 255 255 / 10%),
        rgb(255 255 255 / 42%) 22%,
        rgb(255 255 255 / 0%) 46%,
        rgb(0 0 0 / 8%) 66%,
        rgb(0 0 0 / 36%)
      ),
      linear-gradient(90deg, rgb(0 0 0 / 24%), transparent 12% 82%, rgb(0 0 0 / 34%)),
      var(--stripes, linear-gradient(transparent 0 0)), var(--paint);
    box-shadow: 0 2px 3px rgb(40 18 4 / 45%);
    color: #fffaf0;
  }

  .even {
    --stripes: linear-gradient(
      transparent 24%,
      rgb(255 246 224 / 78%) 24% 34%,
      transparent 34% 66%,
      rgb(255 246 224 / 78%) 66% 76%,
      transparent 76%
    );
  }

  b {
    padding-inline: 0.5em;
    border-radius: 99px;
    background: color-mix(in srgb, var(--paint) 82%, #1d0d04);
    font: 700 min(1.05rem, var(--disk-height) * 0.64) / 1.1 var(--font-display);
  }
</style>
