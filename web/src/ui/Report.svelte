<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import { text } from '../text'
  import { menuWords } from '../text/menu'
  import { speech } from '../text/speech.svelte'
  import Button from './Button.svelte'
  import Dialog from './Dialog.svelte'
  import { linkOf, saveOf, setupOf, versionOf } from './report'

  let { page, onclose }: { page: string; onclose: () => void } = $props()

  const words = $derived(menuWords.report)
  const { phase } = engine
  const where = $derived(phase.name === 'playing' ? page : `${page} (${phase.name})`)
  const reason = phase.name === 'crashed' ? `, ${phase.reason}` : ''
  const version = versionOf(document)
  const setup = setupOf(speech.language) + reason

  // Fetched right away, because browsers only let a click open another page.
  let save = $state<string>()
  $effect(() => {
    saveOf(phase).then((found) => (save = found))
  })
  const link = $derived(
    save === undefined ? undefined : linkOf({ page: where, version, setup, save }),
  )

  function go() {
    if (!link) return
    if (!link.short) navigator.clipboard.writeText(save!).catch(() => {})
    window.open(link.href, '_blank', 'noopener')
  }
</script>

<Dialog heading={text.menu.report} {onclose} long>
  {#snippet children(close)}
    <p>{words.about}</p>
    <dl>
      <dt>{words.where}</dt>
      <dd>{where}</dd>
      <dt>{words.version}</dt>
      <!-- As short as GitHub writes them. The form gets all of it. -->
      <dd>{version.slice(0, 7)}</dd>
      <dt>{words.setup}</dt>
      <dd class="setup">{setup}</dd>
    </dl>
    {#if link && !link.short}<p><strong>{words.long}</strong></p>{/if}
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
