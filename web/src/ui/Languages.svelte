<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import { restart } from '../renew'
  import { text } from '../text'
  import { menuWords } from '../text/menu'
  import { languages, speech, tagOf, type Language } from '../text/speech.svelte'
  import Button from './Button.svelte'
  import Dialog from './Dialog.svelte'

  let { onclose, onsuggest }: { onclose: () => void; onsuggest: () => void } = $props()

  let pending = $state<Language>()
  async function pick(language: Language, close: () => void) {
    pending = language
    if (await speech.choose(language)) close()
    if (pending === language) pending = undefined
  }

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
            aria-busy={pending === language}
            onclick={() => pick(language, close)}
          >
            {name}
          </button>
        </li>
      {/each}
    </ul>
    {#if pending}
      <p role="status">{text.loading}</p>
    {:else if speech.failed}
      <p role="alert">{text.missing.body}</p>
      {#if engine.saving}<Button onclick={restart}>{text.missing.action}</Button>{/if}
    {/if}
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
