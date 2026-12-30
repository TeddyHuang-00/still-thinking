<script lang="ts">
  let { disk }: { disk: number; tallest: number } = $props()
</script>

<!-- Enamel and gold in turn, because the solution depends on it. -->
<span class={{ even: disk % 2 === 0 }}><b>{disk}</b></span>

<style>
  span {
    position: absolute;
    inset: 1px 0;
    display: grid;
    place-items: center;
    border-radius: 3px;
    background: var(--sheen), var(--host);
    box-shadow: inset 0 0 0 1px var(--rim);
    outline: 1px solid rgb(255 255 255 / 38%);
    outline-offset: -4px;
    color: var(--on-host);
  }

  .even {
    background: var(--sheen), var(--gold);
    color: var(--on-second);
  }

  b {
    font: 700 min(1.25rem, var(--disk-height) * 0.78) / 1 var(--font-display);
  }
</style>
