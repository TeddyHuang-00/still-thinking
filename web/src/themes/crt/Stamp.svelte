<script lang="ts">
  let { text }: { text: string } = $props()
</script>

<span>* {text} *</span>

<style>
  span {
    display: inline-block;
    padding: 0.1em 0.8ch;
    border: 0.2rem solid var(--background);
    background: var(--accent);
    color: var(--background);
    font: 400 1.9rem/1.2 var(--font-body);
    text-shadow: none;
    text-transform: uppercase;
    transition: opacity 80ms var(--stamp-delay, 0ms);

    @starting-style {
      opacity: 0;
    }
  }
</style>
