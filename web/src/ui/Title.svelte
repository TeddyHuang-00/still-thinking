<script lang="ts">
  import { onMount } from 'svelte'
  import { engine } from '../engine/client.svelte'
  import { text } from '../text'
  import { album } from '../text/album'
  import { speech } from '../text/speech.svelte'
  import { isSecret, type Secret } from './feats'
  import { remembered } from './memory'

  /** Clicks after which the title gives an answer. */
  const PATIENCE = 10

  const word = remembered('word')
  const found = $derived(engine.feats?.got.filter(isSecret) ?? [])

  let clicks = 0
  let chosen = $state<Secret | undefined>(word.all()[0] as Secret | undefined)
  let fetched = $state(false)

  const title = $derived(
    chosen && fetched && found.includes(chosen)
      ? album.title(album.secrets[chosen].word)
      : text.title,
  )

  const fetch = () => speech.need('album').then(() => (fetched = true))
  onMount(() => {
    if (chosen) fetch().catch(() => {})
  })

  /** Every secret stamp has another word for the title. */
  async function ask() {
    if (++clicks >= PATIENCE) engine.achieve('thereYet')
    if (found.length === 0) return
    await fetch()
    // Once through all of them, and back to where it started.
    chosen = found[chosen ? found.indexOf(chosen) + 1 : 0]
    word.set(chosen ? [chosen] : [])
  }

  $effect(() => {
    document.title = `${title} - ${text.kind}`
  })
</script>

<h1>
  <button type="button" onclick={() => ask().catch(() => {})}>
    {#key title}
      <span>{title}</span><i aria-hidden="true"></i><i aria-hidden="true"></i><i aria-hidden="true"
      ></i>
    {/key}
  </button>
</h1>

<style>
  h1 {
    margin-right: auto;
    font-size: clamp(1.4rem, 0.8rem + 3vw, 2.75rem);
    font-weight: 900;
    letter-spacing: -0.02em;
  }

  h1:is(:lang(zh), :lang(ja), :lang(ko)) {
    letter-spacing: 0.02em;
  }

  button {
    display: inline-flex;
    align-items: baseline;
    padding: 0;
    border: 0;
    background: none;
    font: inherit;
    letter-spacing: inherit;
    text-align: start;
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
  }

  span {
    margin-right: 0.14em;
  }

  /* Thinks for a moment, and then lets the player do it. */
  i {
    width: 0.15em;
    aspect-ratio: 1;
    margin-left: 0.12em;
    background: currentColor;
    animation: think 1.4s ease-in-out 3;
  }

  i:nth-of-type(2) {
    animation-delay: 160ms;
  }

  i:nth-of-type(3) {
    animation-delay: 320ms;
  }

  @keyframes think {
    40% {
      opacity: 0.15;
    }
  }
</style>
