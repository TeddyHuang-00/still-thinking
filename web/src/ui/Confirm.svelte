<script lang="ts">
  import { tick, type Snippet } from 'svelte'
  import Button from './Button.svelte'

  interface Props {
    question: string
    confirm: string
    cancel: string
    /** Whether the question is showing in place of the usual controls. */
    asking: boolean
    onconfirm: () => void
    oncancel: () => void
    /** The usual controls. */
    children: Snippet
  }

  let { question, confirm, cancel, asking, onconfirm, oncancel, children }: Props = $props()

  const id = $props.id()
  let safe = $state<HTMLButtonElement>()

  // Remember focus before the original controls become inert. The question
  // can also have been opened from a board with a keyboard shortcut.
  let origin: Element | null
  $effect.pre(() => {
    if (asking) origin = document.activeElement
  })

  $effect(() => safe?.focus())

  async function decline() {
    const back = origin
    oncancel()
    await tick()
    if (document.activeElement === document.body && back instanceof HTMLElement) back.focus()
  }
</script>

<svelte:window
  onkeydown={(event) => asking && event.key === 'Escape' && !event.defaultPrevented && decline()}
/>

<!-- The question replaces the controls without moving the page. -->
<div class="swap">
  <div class={{ hidden: asking }} inert={asking}>{@render children()}</div>
  {#if asking}
    <div class="question" role="group" aria-labelledby={id}>
      <p {id}>{question}</p>
      <Button bind:element={safe} onclick={decline}>{cancel}</Button>
      <Button solid onclick={onconfirm}>{confirm}</Button>
    </div>
  {/if}
</div>

<style>
  .swap {
    display: grid;
  }

  .swap > div {
    grid-area: 1 / 1;
    min-width: 0;
  }

  .hidden {
    visibility: hidden;
  }

  .question {
    display: flex;
    flex-wrap: wrap;
    place-content: center;
    gap: 0.6rem;
  }

  p {
    width: 100%;
    white-space: pre-line;
    font-weight: 600;
    text-align: center;
  }

  @media (min-width: 72rem) {
    .question {
      place-content: start;
    }

    p {
      text-align: start;
    }
  }
</style>
