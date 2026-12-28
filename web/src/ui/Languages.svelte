<script lang="ts">
  import { text } from '../text'
  import { languages, speech, tags, type Language } from '../text/speech.svelte'
  import Dialog from './Dialog.svelte'

  let { onclose }: { onclose: () => void } = $props()

  const all = Object.entries(languages) as [Language, string][]
</script>

<!-- For somebody who can't read any of the rest, so there is nothing else in here. -->
<Dialog heading={text.menu.language} {onclose} long>
  {#snippet children(close)}
    <ul>
      {#each all as [language, name] (language)}
        <li>
          <button
            type="button"
            lang={tags[language]}
            aria-current={language === speech.language ? 'true' : undefined}
            onclick={() => {
              close()
              speech.choose(language).catch(() => {})
            }}
          >
            {name}
          </button>
        </li>
      {/each}
    </ul>
  {/snippet}
</Dialog>

<style>
  ul {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(11rem, 1fr));
    gap: 0.6rem;
    padding: 0;
    list-style: none;
  }

  button {
    width: 100%;
    min-height: 3.25rem;
    padding: 0.5rem 1rem;
    border: calc(var(--line-width) * 1.5) solid var(--outline);
    border-radius: var(--radius);
    background: var(--background);
    font-size: 1.1rem;
    font-weight: 600;
    text-align: start;
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
  }

  [aria-current] {
    background: var(--text);
    color: var(--background);
  }

  @media (hover: hover) and (pointer: fine) {
    button:not([aria-current]):hover {
      background: color-mix(in srgb, var(--text) 9%, var(--background));
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    button:active {
      scale: 0.985;
    }
  }
</style>
