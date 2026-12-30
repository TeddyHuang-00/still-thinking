<script lang="ts">
  import { later } from '../text/later'
  import Button from './Button.svelte'
  import Dialog from './Dialog.svelte'
  import { SOURCE } from './report'

  let { onclose }: { onclose: () => void } = $props()

  const words = $derived(later.edge)
</script>

<Dialog heading={words.heading} {onclose}>
  {#snippet children(close)}
    <div class="dots" aria-hidden="true"><i></i><i></i><i></i></div>
    <p>{words.body}</p>
    <p class="how">{words.how}</p>
    <div class="buttons">
      <Button onclick={() => window.open(SOURCE, '_blank', 'noopener')}>{words.open}</Button>
      <Button solid onclick={close}>{words.close}</Button>
    </div>
  {/snippet}
</Dialog>

<style>
  .dots {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 1rem;
    height: 7rem;
    border: var(--line-width) solid var(--box, var(--line));
    border-radius: var(--radius);
    background: var(--surface);
  }

  i {
    width: 1.1rem;
    aspect-ratio: 1;
    background: var(--text);
    animation: think 2.4s ease-in-out infinite;
  }

  i:nth-child(2) {
    animation-delay: 0.3s;
  }

  i:nth-child(3) {
    animation-delay: 0.6s;
  }

  .how {
    color: var(--text-soft);
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 0.75rem;
  }

  @keyframes think {
    0%,
    60%,
    100% {
      opacity: 0.25;
    }

    30% {
      opacity: 1;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    i {
      animation: none;
    }
  }
</style>
