<script lang="ts">
  import type { Snippet } from 'svelte'

  let { heading, body, actions }: { heading: string; body: string; actions: Snippet } = $props()
</script>

<section role="alert">
  <h2>{heading}</h2>
  <p>{body}</p>
  <div>{@render actions()}</div>
</section>

<style>
  section {
    display: grid;
    justify-items: start;
    gap: 1rem;
    padding-block: 2rem;
  }

  h2 {
    font-size: 1.75rem;
  }

  div {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
  }
</style>
