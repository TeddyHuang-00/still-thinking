<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import { games } from '../engine/games'
  import { text } from '../text'
  import { sound } from '../sound/sound.svelte'
  import { languages, speech } from '../text/speech.svelte'
  import { appearance } from '../themes/appearance.svelte'
  import type { Mode } from '../themes/types'
  import Choice from './Choice.svelte'
  import Dialog from './Dialog.svelte'
  import { keysOf } from './keys'
  import { SOURCE } from './report'
  import Save from './Save.svelte'
  import Slider from './Slider.svelte'

  let { onclose, oncompare }: { onclose: () => void; oncompare: () => void } = $props()

  const words = text.menu
  /** Phones whose silent mode goes for pages as well. */
  const hushes = 'audioSession' in navigator && matchMedia('(pointer: coarse)').matches
  const looks = $derived({ light: appearance.terms.light, dark: appearance.terms.dark })
  const known = $derived(games.filter((game) => engine.isOpen(game)))

  /** Moving one of them while all is off brings back only that one. */
  function loud(change: { music?: number; effects?: number }) {
    const { on } = sound.volumes
    sound.set({ ...(!on && { music: 0, effects: 0 }), ...change, on: true })
  }

  function look(mode: Mode) {
    if (mode === 'dark') engine.achieve('darkRoom')
    appearance.choose(mode)
  }
</script>

{#snippet keys(name: string, rows: [string, string][], accent: string)}
  <div class="keys" style:--accent={accent}>
    <h4>{name}</h4>
    <dl>
      {#each rows as [press, does] (press)}
        <div>
          <dt><kbd>{press}</kbd></dt>
          <dd>{does}</dd>
        </div>
      {/each}
    </dl>
  </div>
{/snippet}

<Dialog heading={words.open} {onclose} size="wide" long>
  {#snippet children(close)}
    <div class="choices">
      <Choice
        legend={words.language}
        options={languages}
        value={speech.language}
        onchoose={(language) => speech.choose(language)}
      />
      <Choice legend={words.look} options={looks} value={appearance.mode} onchoose={look} />
    </div>

    <div class="sound" role="group" aria-label={words.sound}>
      <Slider
        label={words.music}
        value={sound.volumes.on ? sound.volumes.music : 0}
        onchange={(music) => loud({ music })}
      />
      <Slider
        label={words.effects}
        value={sound.volumes.on ? sound.volumes.effects : 0}
        onchange={(effects) => loud({ effects })}
        onrelease={() => sound.play('buy')}
      />
      {#if hushes}<p class="silent">{words.silent}</p>{/if}
    </div>

    <section class="shortcuts" aria-labelledby="menu-keys">
      <h3 id="menu-keys">{words.keys}</h3>
      <div class="lists">
        {@render keys(words.anywhere, words.global, 'var(--text)')}
        {#each known as game (game)}
          {@render keys(text.games[game], keysOf(game), `var(--${game}-accent)`)}
        {/each}
      </div>
    </section>

    <section aria-labelledby="menu-save">
      <h3 id="menu-save">{text.save.heading}</h3>
      <Save
        ondone={close}
        oncompare={() => {
          close()
          oncompare()
        }}
      />
    </section>

    <section aria-labelledby="menu-about">
      <h3 id="menu-about">{words.about}</h3>
      <p>{words.story}</p>
      <p>{words.privacy}</p>
      <p>{words.source} <a href={SOURCE} target="_blank" rel="noopener">{words.code}</a></p>
    </section>
  {/snippet}
</Dialog>

<style>
  .choices {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem 2rem;
  }

  .sound {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
    gap: 0.75rem 2rem;
  }

  .silent {
    grid-column: 1 / -1;
    font-size: 0.875rem;
  }

  section {
    display: grid;
    gap: 0.75rem;
    margin-top: 0.5rem;
    padding-top: 1rem;
    border-top: var(--line-width) solid var(--line);
  }

  h3 {
    font: 700 1.25rem/1.2 var(--font-display);
  }

  .lists {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(12.5rem, 1fr));
    gap: 1rem 1.5rem;
  }

  .keys {
    display: grid;
    align-content: start;
    gap: 0.45rem;
    padding-left: 0.7rem;
    border-left: 4px solid var(--accent);
  }

  h4 {
    font: 700 1rem/1.2 var(--font-body);
  }

  dl {
    display: grid;
    gap: 0.3rem;
  }

  dl div {
    display: grid;
    grid-template-columns: 4.6rem 1fr;
    align-items: baseline;
    gap: 0.5rem;
    line-height: 1.3;
  }

  dd {
    color: var(--text-soft);
  }

  @media (hover: none), (pointer: coarse) {
    .shortcuts {
      display: none;
    }
  }
</style>
