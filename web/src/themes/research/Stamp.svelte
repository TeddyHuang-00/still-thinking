<script lang="ts">
  let { text }: { text: string } = $props()
</script>

<!-- The difference is significant. -->
<span><i aria-hidden="true">***</i>{text}</span>

<style>
  span {
    display: grid;
    justify-items: center;
    padding: 0.35em 1.1em 0.4em;
    border: 1px solid var(--outline);
    background: var(--background);
    color: var(--text);
    font: 500 1.5rem/1.2 var(--font-body);
    transition:
      translate 220ms cubic-bezier(0.23, 1, 0.32, 1) var(--stamp-delay, 0ms),
      opacity 120ms ease-out var(--stamp-delay, 0ms);

    @starting-style {
      opacity: 0;
      translate: 0 0.5rem;
    }
  }

  i {
    justify-self: stretch;
    padding-bottom: 0.3rem;
    font-style: normal;
    line-height: 0.7;
    text-align: center;
    background:
      linear-gradient(currentColor 0 0) bottom 6px left / 100% 1px no-repeat,
      linear-gradient(currentColor 0 0) bottom left / 1px 7px no-repeat,
      linear-gradient(currentColor 0 0) bottom right / 1px 7px no-repeat;
  }

  @media (prefers-reduced-motion: reduce) {
    span {
      transition-property: opacity;
    }
  }
</style>
