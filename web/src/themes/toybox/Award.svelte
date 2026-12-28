<script lang="ts">
  let { face, got }: { face: string; got: boolean } = $props()

  const length = $derived(Math.max(2, [...face].length))
</script>

<!-- A medal of wood with a painted rim -->
<span class={{ got }} style:--length={length}><b>{face}</b></span>

<style>
  span {
    display: grid;
    place-items: center;
    box-sizing: border-box;
    width: 5.5rem;
    height: 6.5rem;
    background: radial-gradient(
        circle,
        transparent 2.35rem,
        var(--line) 2.4rem 2.5rem,
        transparent 2.55rem
      )
      center / 5.5rem 5.5rem no-repeat;
  }

  .got {
    position: relative;
    isolation: isolate;
    background: none;
  }

  .got::before,
  .got::after {
    position: absolute;
    z-index: -1;
    width: 5rem;
    height: 5rem;
    border-radius: 50%;
    content: '';
  }

  .got::before {
    background:
      linear-gradient(150deg, rgb(255 255 255 / 30%), transparent 45%, rgb(0 0 0 / 14%)),
      var(--thin-grain), var(--ink);
    box-shadow:
      inset 0 2px 0 rgb(255 255 255 / 35%),
      inset 0 -3px 0 rgb(0 0 0 / 28%),
      0 3px 5px rgb(40 18 4 / 45%);
  }

  .got::after {
    scale: 0.77;
    background: var(--medal);
    box-shadow:
      inset 0 3px 4px rgb(40 18 4 / 45%),
      0 1px 0 rgb(255 255 255 / 40%);
  }

  b {
    color: var(--text-soft);
    font: 700 min(1.75rem, 4rem / var(--length)) / 1 var(--font-display);
    white-space: nowrap;
  }

  .got b {
    color: #43210d;
  }
</style>
