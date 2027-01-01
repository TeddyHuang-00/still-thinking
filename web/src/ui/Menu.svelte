<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import { accentOf, games, guests } from '../engine/games'
  import { text } from '../text'
  import { menuWords } from '../text/menu'
  import { latest, newest } from '../releases/news'
  import { sound } from '../sound/sound.svelte'
  import { day } from '../text/format'
  import { speech } from '../text/speech.svelte'
  import { appearance } from '../themes/appearance.svelte'
  import { RANDOM, type Choice as Look } from '../themes'
  import { previews } from '../themes/previews'
  import { windows } from '../windows'
  import Button from './Button.svelte'
  import Choice from './Choice.svelte'
  import Dialog from './Dialog.svelte'
  // Has to be there before anything can fail to arrive.
  import './Fetching.svelte'
  import Load from './Load.svelte'
  import { keysOf } from './keys'
  import { menu, type MenuTab } from './menu.svelte'
  import { SOURCE, versionOf } from './report'
  import Notations from './Notations.svelte'
  import Save from './Save.svelte'
  import Slider from './Slider.svelte'
  import Switch from './Switch.svelte'
  import Tabs from './Tabs.svelte'
  import ThemeOptions from './ThemeOptions.svelte'
  import { update } from './update.svelte'

  interface Props {
    onclose: () => void
    oncompare: () => void
    onnews: () => void
    /** Where phones have no room for a button of its own. */
    onreport: () => void
  }

  let { onclose, oncompare, onnews, onreport }: Props = $props()

  const words = $derived(menuWords)
  const commit = versionOf(document)
  /** Without a keyboard, its keys are of no use. */
  const touch = matchMedia('(hover: none), (pointer: coarse)').matches
  const tabs = $derived.by((): Partial<Record<MenuTab, string>> => {
    const tabs: Partial<typeof words.tabs> = { ...words.tabs }
    if (touch || engine.phase.name !== 'playing') delete tabs.keys
    if (engine.phase.name !== 'playing') delete tabs.save
    return tabs
  })
  const selected = $derived(menu.tab in tabs ? menu.tab : 'look')
  const fileNeedsHelp = $derived(!['none', 'kept'].includes(engine.file.is))
  /** Phones whose silent mode goes for pages as well. */
  const hushes = 'audioSession' in navigator && matchMedia('(pointer: coarse)').matches
  /** Its palettes, but for those that are still a secret. */
  const looks = $derived.by(() => {
    const { palettes } = appearance.theme!
    const known = Object.entries(palettes).filter(
      ([, { secret }]) => !secret || engine.feats?.got.includes(secret),
    )
    return Object.fromEntries(known.map(([id]) => [id, appearance.names.palettes[id] ?? id]))
  })
  const known = $derived([...games, ...guests].filter((game) => engine.isOpen(game)))

  /** Moving one of them while all is off brings back only that one. */
  function loud(change: { music?: number; effects?: number }) {
    const { on } = sound.volumes
    sound.set({ ...(!on && { music: 0, effects: 0 }), ...change, on: true })
  }

  let themes = $state<HTMLFieldSetElement>()
  const worn = $derived(appearance.random ? RANDOM : appearance.theme!.id)

  async function wear(choice: Look) {
    await appearance.wear(choice)
    // It may have stayed on its way.
    const button = themes?.querySelector<HTMLInputElement>(`[value='${worn}']`)
    if (button) button.checked = true
  }

  function look(mode: string) {
    if (mode === 'dark') engine.achieve('darkRoom')
    appearance.choose(mode)
  }
</script>

{#snippet keys(name: string, rows: [string, string][], accent: string)}
  <div class="keys" style:--accent={accent}>
    <h3>{name}</h3>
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

<Dialog heading={text.menu.open} {onclose} size="wide" long steady clear={selected === 'look'}>
  {#snippet top()}
    <Tabs
      label={text.menu.open}
      {tabs}
      value={selected}
      hints={fileNeedsHelp ? ['save'] : []}
      onchoose={(tab) => (menu.tab = tab)}
    />
  {/snippet}
  {#snippet children(close)}
    {#if update.ready}
      <div class="update">
        <p>{text.update.body}</p>
        <Button solid onclick={() => update.load()}>{text.update.action}</Button>
      </div>
    {/if}

    {#if selected === 'look'}
      <fieldset class="themes" bind:this={themes}>
        <legend>{words.theme}</legend>
        {#each Object.entries(previews) as [id, Preview] (id)}
          <label>
            <input
              class="visually-hidden"
              type="radio"
              name="theme"
              value={id}
              checked={id === worn}
              onchange={() => wear(id as Look)}
            />
            <span class="picture"><Preview /></span>
            {words.themes[id as Look]}
          </label>
        {/each}
      </fieldset>
      <ThemeOptions>
        {#if Object.keys(looks).length > 1}
          <Choice legend={words.look} options={looks} value={appearance.mode} onchoose={look} />
        {/if}
      </ThemeOptions>
      <Notations />
    {:else if selected === 'sound'}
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
        <div class="whole">
          <!-- The same phones silence every page that is out of sight. -->
          {#if hushes}
            <p>{words.silent}</p>
          {:else}
            <Switch
              label={words.background}
              note={words.backgroundNote}
              on={sound.volumes.background}
              onchange={(background) => sound.set({ background })}
            />
          {/if}
        </div>
      </div>
    {:else if selected === 'keys'}
      <div class="lists">
        {@render keys(words.anywhere, words.global, 'var(--text)')}
        {#each known as game (game)}
          {@render keys(text.games[game], keysOf(game), accentOf(game))}
        {/each}
      </div>
    {:else if selected === 'save'}
      <Save
        ondone={close}
        oncompare={() => {
          close()
          oncompare()
        }}
      />
    {:else}
      <p>{words.story}</p>
      {#if engine.build}
        <section>
          <Load load={windows.share}>
            {#snippet children({ default: Share })}<Share />{/snippet}
          </Load>
        </section>
      {/if}
      <section>
        <p>{words.privacy}</p>
        <p>
          {words.source}
          <a class="source" href={SOURCE} target="_blank" rel="noopener">{words.code}</a>
        </p>
        <div class="version">
          <div>
            <strong>{words.version(latest)}</strong>
            {#await newest() then { name, date }}
              <span>{name[speech.language]}</span>
              <small>
                <time datetime={date}>{day(date)}</time>
                {#if commit !== 'unknown'}
                  {const short = commit.slice(0, 7)}
                  <a
                    class="source"
                    href="{SOURCE}/commit/{commit}"
                    target="_blank"
                    rel="noopener"
                    aria-label={words.commit(short)}
                  >
                    {short}
                  </a>
                {/if}
              </small>
            {:catch}{commit.slice(0, 7)}{/await}
          </div>
          <div class="ways">
            <Button onclick={onnews}>{words.news.all}</Button>
            <Button onclick={onreport}>{text.menu.report}</Button>
          </div>
        </div>
      </section>
    {/if}
  {/snippet}
</Dialog>

<style>
  .update {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem 1.5rem;
  }

  .ways {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .themes {
    display: grid;
    /* Four in a row, or three on a phone. */
    grid-template-columns: repeat(auto-fill, minmax(max(6rem, 22%), 1fr));
    gap: 0.75rem;
    padding: 0;
    border: 0;
  }

  legend {
    padding: 0 0 0.35rem;
    color: var(--text-soft);
    font-size: 0.9rem;
  }

  .themes label {
    display: block;
    font-weight: 600;
    text-align: center;
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
  }

  .picture {
    display: block;
    margin-bottom: 0.35rem;
    container-type: inline-size;
    aspect-ratio: 16 / 10;
    overflow: hidden;
    border-radius: var(--radius);
    outline: var(--line-width) solid var(--line);
  }

  :checked + .picture {
    outline: 3px solid var(--text);
    outline-offset: 2px;
  }

  label:has(:focus-visible) .picture {
    outline: 3px dashed var(--text);
    outline-offset: 4px;
  }

  .sound {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(13rem, 1fr));
    gap: 0.75rem 2rem;
  }

  .whole {
    grid-column: 1 / -1;
  }

  .whole p {
    font-size: 0.875rem;
  }

  section {
    display: grid;
    gap: 0.75rem;
    margin-top: 0.5rem;
    padding-top: 1rem;
    border-top: var(--line-width) solid var(--line);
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

  .version {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem 1.5rem;
  }

  .version span {
    margin-left: 0.35rem;
  }

  .version small {
    display: flex;
    gap: 0.75rem;
    align-items: baseline;
    min-height: 2.2rem;
    color: var(--text-soft);
    font-size: 0.875rem;
  }

  /* Easy to hit with a thumb. */
  .source {
    display: inline-block;
    padding-block: 0.4rem;
  }

  h3 {
    font: 700 1rem/1.2 var(--font-body);
  }

  dl {
    display: grid;
    grid-template-columns: minmax(4.6rem, max-content) 1fr;
    gap: 0.3rem 0.5rem;
  }

  dl div {
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: subgrid;
    align-items: baseline;
    line-height: 1.3;
  }

  dd {
    color: var(--text-soft);
  }
</style>
