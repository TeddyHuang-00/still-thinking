<script lang="ts">
  let { disk }: { disk: number; tallest: number } = $props()
</script>

<!-- Two colours in turn, because the solution depends on it. -->
<span class={{ even: disk % 2 === 0 }}><b>{disk}</b></span>

<style>
  span {
    position: absolute;
    inset: 1px 0;
    display: grid;
    place-items: center;
    border-radius: 0.7rem / 50%;
    background: var(--host);
    box-shadow: inset 0 0 0 2px var(--stroke);
    color: var(--on-host);
  }

  .even {
    background: var(--second);
    color: var(--on-second);
  }

  b {
    font: 800 min(1rem, var(--disk-height) * 0.62) / 1.1 var(--font-body);
  }
</style>
