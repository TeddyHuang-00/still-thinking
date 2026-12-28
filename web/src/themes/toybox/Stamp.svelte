<script lang="ts">
  let { text }: { text: string } = $props()
</script>

<!-- A sign with a nail at each end -->
<span>{text}</span>

<style>
  span {
    padding: 0.18em 1.05em 0.26em;
    border-radius: 0.3em;
    background:
      radial-gradient(
        circle at 0.56em 50%,
        #fff3 0 0.04em,
        #4a2a16 0.05em 0.12em,
        transparent 0.14em
      ),
      radial-gradient(
        circle at calc(100% - 0.56em) 50%,
        #fff3 0 0.04em,
        #4a2a16 0.05em 0.12em,
        transparent 0.14em
      ),
      var(--maple);
    box-shadow:
      inset 0 2px 0 rgb(255 255 255 / 60%),
      inset 0 -4px 0 #b98a52,
      0 6px 10px rgb(30 12 2 / 50%);
    color: #43210d;
    font: 700 2rem/1.1 var(--font-display);
    text-shadow: 0 1px 0 rgb(255 255 255 / 50%);
    rotate: -3deg;
    transition:
      scale 320ms cubic-bezier(0.34, 1.4, 0.64, 1) var(--stamp-delay, 0ms),
      opacity 120ms ease-out var(--stamp-delay, 0ms);

    @starting-style {
      opacity: 0;
      scale: 0.7;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    span {
      transition-property: opacity;
    }
  }
</style>
