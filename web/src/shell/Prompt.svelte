<script lang="ts">
  import type { Snippet } from 'svelte'
  import { shellWords as say } from '../text/shell'
  import { keyName, keystroke } from '../ui/keys'
  import { shell } from './shell.svelte'

  interface Props {
    /** Stands before what is typed. */
    mark: Snippet
    /** After the player has pressed Escape with nothing left to clear. */
    onleave?: () => void
    /** Whether the hint is on the screen already. */
    told?: boolean
  }

  let { mark, onleave, told = false }: Props = $props()

  let field = $state<HTMLInputElement>()

  // The path, font and suggested commands all change how much room is left.
  let room = $state(0)
  let needed = $state(0)
  const first = $derived(!told && shell.entries.length === 0)
  const hint = $derived(needed > 0 && needed < room ? say.welcome : say.typeHelp)

  export function focus() {
    field?.focus()
  }

  function onkeydown(event: KeyboardEvent) {
    const { key } = event
    if (event.isComposing) return
    if (key === 'Enter') {
      event.preventDefault()
      void shell.run()
    } else if (key === 'Tab' && !event.shiftKey && shell.draft !== '') {
      event.preventDefault()
      shell.complete()
    } else if (key === 'ArrowUp') {
      event.preventDefault()
      shell.recall(1)
    } else if (key === 'ArrowDown') {
      event.preventDefault()
      shell.recall(-1)
    } else if (key === 'Escape') {
      if (shell.draft === '') {
        field?.blur()
        onleave?.()
      }
      shell.draft = ''
    } else if (
      event.ctrlKey &&
      keyName(event) === 'c' &&
      field?.selectionStart === field?.selectionEnd
    ) {
      event.preventDefault()
      shell.draft = ''
    } else if (event.ctrlKey && keyName(event) === 'l') {
      event.preventDefault()
      void shell.run('clear')
    }
  }

  /** Two keys that no game uses lead here. */
  function find(event: KeyboardEvent) {
    const key = keystroke(event)
    if (key !== '/' && key !== '`') return
    event.preventDefault()
    focus()
  }

  function take(suggestion: string) {
    void shell.take(suggestion)
    // Something has to follow, so the keyboard should be there.
    if (shell.draft !== '') focus()
  }
</script>

<svelte:window onkeydown={find} />

<div class="prompt">
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
  <div class="line" onclick={focus}>
    {@render mark()}
    <span class="field" bind:clientWidth={room}>
      {#if first}
        <span class="mirror" aria-hidden="true" bind:offsetWidth={needed}>{say.welcome}</span>
      {/if}
      <!-- The letters again, unseen, to know where the block after them belongs. -->
      <span class="mirror" aria-hidden="true">
        {shell.draft}<i data-letter={first && !shell.draft ? hint[0] : ''}></i>
      </span>
      <input
        bind:this={field}
        bind:value={shell.draft}
        type="text"
        aria-label={say.prompt}
        placeholder={first ? hint : undefined}
        autocomplete="off"
        autocapitalize="none"
        autocorrect="off"
        spellcheck="false"
        enterkeyhint="go"
        {onkeydown}
      />
    </span>
  </div>
  <div class="suggestions" role="group" aria-label={say.suggestions}>
    {#each shell.suggestions as suggestion (suggestion)}
      <button type="button" onclick={() => take(suggestion)}>
        {suggestion.trim().split(/\s+/).at(-1)}
      </button>
    {/each}
  </div>
</div>

<style>
  .prompt {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.35rem 1rem;
    min-width: 0;
  }

  .line {
    display: flex;
    flex: 1 1 14rem;
    align-items: center;
    gap: 1ch;
    min-width: 0;
    cursor: text;
  }

  .field {
    position: relative;
    display: flex;
    flex: 1;
    align-items: center;
    min-width: 0;
    overflow: hidden;
  }

  /* Phones zoom in on anything smaller. */
  @media (pointer: coarse) {
    .field {
      font-size: max(1em, 16px);
    }
  }

  input {
    width: 100%;
    min-width: 0;
    padding: 0.25rem 0;
    border: 0;
    outline: none;
    background: none;
    caret-color: var(--text);
  }

  input::placeholder {
    color: var(--text-soft);
    opacity: 1;
  }

  .mirror {
    position: absolute;
    visibility: hidden;
    white-space: pre;
  }

  /* A block waits where the next letter goes, until there is a real cursor. */
  i {
    display: inline-block;
    min-width: 1ch;
    height: 1.2em;
    font-style: normal;
    outline: 1px solid var(--text-soft);
    outline-offset: -1px;
    vertical-align: text-bottom;
    visibility: visible;
  }

  /* Even a Japanese hint can start with a narrow Latin command. */
  i::before {
    visibility: hidden;
    content: attr(data-letter);
  }

  .field:focus-within i {
    visibility: hidden;
  }

  :global([data-cursor='bar']) i {
    outline: none;
    box-shadow: inset 2px 0 var(--text-soft);
  }

  :global([data-cursor='underscore']) i {
    outline: none;
    box-shadow: inset 0 -2px var(--text-soft);
  }

  @supports (caret-shape: block) {
    input {
      caret-shape: block;
    }

    :global([data-cursor='bar']) input {
      caret-shape: bar;
    }

    :global([data-cursor='underscore']) input {
      caret-shape: underscore;
    }
  }

  .suggestions {
    display: flex;
    gap: 0.4rem;
    min-width: 0;
    overflow: auto hidden;
    scrollbar-width: none;
  }

  .suggestions button {
    flex: none;
    padding: 0.2rem 0.6rem;
    border: var(--line-width) solid var(--line);
    border-radius: var(--radius);
    background: none;
    color: var(--text-soft);
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
  }

  @media (hover: hover) and (pointer: fine) {
    .suggestions button:hover {
      border-color: var(--text-soft);
      color: var(--text);
    }
  }

  @media (pointer: coarse) {
    .suggestions button {
      padding: 0.45rem 0.75rem;
    }
  }

  @media (max-width: 47.99rem) {
    .suggestions {
      flex-basis: 100%;
    }
  }
</style>
