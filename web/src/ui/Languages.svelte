<script lang="ts">
  import { text } from '../text'
  import { menuWords } from '../text/menu'
  import { languages, speech, tagOf, unchecked, type Language } from '../text/speech.svelte'
  import Button from './Button.svelte'
  import Dialog from './Dialog.svelte'

  let { onclose, onsuggest }: { onclose: () => void; onsuggest: () => void } = $props()

  const all = Object.entries(languages) as [Language, string][]
</script>

<!-- For somebody who can't read any of the rest, so there is hardly anything else in here. -->
<Dialog heading={text.menu.language} {onclose} long>
  {#snippet children(close)}
    <ul>
      {#each all as [language, name] (language)}
        <li>
          <button
            type="button"
            lang={tagOf(language)}
            aria-current={language === speech.language ? 'true' : undefined}
            onclick={() => {
              close()
              speech.choose(language).catch(() => {})
            }}
          >
            <span>{name}</span>
            {#if unchecked[language]}<small>{unchecked[language]}</small>{/if}
          </button>
        </li>
      {/each}
    </ul>
    <div class="suggest"><Button onclick={onsuggest}>{menuWords.report.suggest}</Button></div>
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

  li button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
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

  small {
    padding: 0.1rem 0.4rem;
    border: var(--line-width) solid;
    border-radius: var(--radius);
    font-size: 0.75rem;
    line-height: 1.3;
  }

  [aria-current] {
    background: var(--text);
    color: var(--background);
  }

  .suggest {
    display: grid;
    justify-items: end;
    padding-top: 1rem;
    border-top: var(--line-width) solid var(--line);
  }

  @media (hover: hover) and (pointer: fine) {
    li button:not([aria-current]):hover {
      background: color-mix(in srgb, var(--text) 9%, var(--background));
    }
  }

  @media (prefers-reduced-motion: no-preference) {
    li button:active {
      scale: 0.985;
    }
  }
</style>
