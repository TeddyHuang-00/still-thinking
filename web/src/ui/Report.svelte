<script lang="ts" module>
  export type ReportTab = 'problem' | 'idea' | 'words'
</script>

<script lang="ts">
  import { untrack } from 'svelte'
  import { engine } from '../engine/client.svelte'
  import { text } from '../text'
  import { menuWords } from '../text/menu'
  import { languages, speech, tagOf } from '../text/speech.svelte'
  import Button from './Button.svelte'
  import CopyButton from './CopyButton.svelte'
  import Dialog from './Dialog.svelte'
  import { ideaLinkOf, linkOf, saveOf, setupOf, versionOf, wordsLinkOf } from './report'
  import Switch from './Switch.svelte'
  import Tabs from './Tabs.svelte'

  interface Props {
    page: string
    /** What to begin with */
    first?: ReportTab
    onclose: () => void
  }

  let { page, first = 'problem', onclose }: Props = $props()

  let tab = $state(untrack(() => first))
  const words = $derived(menuWords.report)
  const { phase } = engine
  const where = $derived(phase.name === 'playing' ? page : `${page} (${phase.name})`)
  const reason = phase.name === 'crashed' ? `, ${phase.reason}` : ''
  const version = versionOf(document)
  const setup = setupOf(speech.language) + reason
  const language = `${languages[speech.language]} (${tagOf(speech.language)})`

  // Prepare a save only for a bug report. A game we couldn't open might
  // contain more than just game data, so never attach it by default.
  const available = phase.name !== 'loading' && phase.name !== 'elsewhere'
  let include = $state(phase.name === 'playing')
  let save = $state<string>()
  $effect(() => {
    if (tab !== 'problem' || !include || save !== undefined) return
    let active = true
    saveOf(phase).then((found) => {
      if (active) save = found
    })
    return () => {
      active = false
    }
  })
  const attachment = $derived(include ? save : '')
  const problem = $derived(
    attachment === undefined
      ? undefined
      : linkOf({ page: where, version, setup, save: attachment }),
  )
  const link = $derived.by(() => {
    if (tab === 'problem') return problem
    const about = { page: where, version }
    const href = tab === 'idea' ? ideaLinkOf(about) : wordsLinkOf({ language, ...about })
    return { href, short: true }
  })

  function go() {
    if (!link) return
    window.open(link.href, '_blank', 'noopener')
  }
</script>

{#snippet facts()}
  <dt>{words.where}</dt>
  <dd>{where}</dd>
  <dt>{words.version}</dt>
  <!-- As short as GitHub writes them. The form gets all of it. -->
  <dd>{version.slice(0, 7)}</dd>
{/snippet}

<Dialog heading={text.menu.report} {onclose} long>
  {#snippet children(close)}
    <Tabs
      label={text.menu.report}
      tabs={words.tabs}
      value={tab}
      onchoose={(chosen) => (tab = chosen)}
    />
    <!-- All of them take their room, so that nothing moves when another one is read. -->
    <div class="all">
      <div class={{ off: tab !== 'problem' }}>
        <p>{words.problem}</p>
        <dl>
          {@render facts()}
          <dt>{words.setup}</dt>
          <dd class="setup">{setup}</dd>
        </dl>
        {#if available}
          {#if save === ''}
            <p role="status">{words.unavailable}</p>
          {:else}
            <Switch label={words.include} on={include} onchange={(on) => (include = on)} />
          {/if}
        {/if}
        {#if problem && !problem.short}
          <p>{words.long}</p>
          <CopyButton label={menuWords.save.copy} value={() => save!} />
        {/if}
      </div>
      <div class={{ off: tab !== 'idea' }}>
        <p>{words.idea}</p>
        <dl>{@render facts()}</dl>
      </div>
      <div class={{ off: tab !== 'words' }}>
        <p>{words.words}</p>
        <dl>
          <dt>{words.language}</dt>
          <dd>{languages[speech.language]}</dd>
          {@render facts()}
        </dl>
      </div>
    </div>
    <div class="go">
      <Button
        solid
        disabled={!link}
        onclick={() => {
          go()
          close()
        }}
      >
        {words.go}
      </Button>
    </div>
  {/snippet}
</Dialog>

<style>
  .all {
    display: grid;
  }

  .all > div {
    display: grid;
    grid-area: 1 / 1;
    align-content: start;
    gap: 1rem;
    min-width: 0;
  }

  .off {
    visibility: hidden;
  }

  dl {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.35rem 1rem;
    padding-block: 0.6rem;
    border-block: var(--line-width) solid var(--line);
  }

  dt {
    color: var(--text-soft);
  }

  dd {
    min-width: 0;
    font-weight: 600;
  }

  .setup {
    font-size: 0.85rem;
    font-weight: 400;
    overflow-wrap: anywhere;
  }

  .go {
    display: grid;
    justify-items: end;
  }
</style>
