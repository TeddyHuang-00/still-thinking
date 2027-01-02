<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import type { Comparison, SaveProblem } from '../engine/protocol'
  import { text } from '../text'
  import { menuWords } from '../text/menu'
  import { clock, moment } from '../text/format'
  import Button from './Button.svelte'
  import CopyButton from './CopyButton.svelte'
  import Versus from './Versus.svelte'
  import { allow, canLink, choose, create, download, downloaded } from './file'

  interface Props {
    /** Called once another game has begun. */
    ondone: () => void
    /** Shows both games when the file holds another one. */
    oncompare: () => void
  }

  let { ondone, oncompare }: Props = $props()

  const words = $derived(menuWords.save)
  const { file } = $derived(engine)
  let pasted = $state('')
  let problem = $state<SaveProblem>()
  let confirming = $state(false)
  let busy = $state(false)
  let preview = $state<Comparison>()
  let picker = $state<HTMLInputElement>()
  let fetched = $state(downloaded())

  async function fetch() {
    await download()
    fetched = downloaded()
  }

  async function review(file?: File) {
    if (busy) return
    busy = true
    confirming = false
    problem = undefined
    try {
      if (file) pasted = await file.text()
      const reply = await engine.previewSave(pasted)
      if ('problem' in reply) problem = reply.problem
      else preview = reply
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) problem = 'notASave'
    } finally {
      busy = false
    }
  }

  async function load(reset = false) {
    if (busy) return
    confirming = false
    busy = true
    try {
      problem = await (reset ? engine.startOver() : engine.importSave(pasted))
      if (!problem) ondone()
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) throw error
    } finally {
      busy = false
    }
  }

  function read(event: Event & { currentTarget: HTMLInputElement }) {
    const file = event.currentTarget.files?.[0]
    event.currentTarget.value = ''
    if (file) void review(file)
  }
</script>

{#if engine.saving}
  <p>{words.about} {file.is === 'none' ? words.file.why : ''}</p>
{:else}
  <p class="problem">{text.notSaving}</p>
{/if}

<div class={{ file: true, kept: file.is === 'kept' }}>
  {#if file.is === 'none'}
    {#if !canLink()}<p>{words.file.manual}</p>{/if}
    <div class="row">
      {#if canLink()}
        <Button solid onclick={create}>{words.file.create}</Button>
        <Button onclick={choose}>{words.file.choose}</Button>
      {:else}
        <Button solid onclick={fetch}>{words.file.download}</Button>
        <input hidden bind:this={picker} type="file" accept=".txt,text/plain" onchange={read} />
        <Button disabled={busy} onclick={() => picker?.click()}>{words.file.open}</Button>
      {/if}
    </div>
    {#if !canLink()}
      <p>{words.file.restoreHere}</p>
      {#if fetched}<p role="status">{words.file.last(moment(fetched))}</p>{/if}
    {/if}
    {#if file.problem}<p class="problem" role="alert">{words.file.refused(file.problem)}</p>{/if}
  {:else}
    <p role="status">
      {#if file.is === 'kept'}
        {words.file.kept(file.file, clock(file.at))}
      {:else}
        {words.file[file.is](file.file)}
      {/if}
    </p>
    <div class="row">
      {#if file.is === 'asleep'}
        <Button solid onclick={() => allow(file.handle)}>{words.file.allow}</Button>
      {:else if file.is === 'differs'}
        <Button solid onclick={oncompare}>{words.file.compare}</Button>
      {:else if file.is === 'lost'}
        <Button solid onclick={create}>{words.file.create}</Button>
        <Button onclick={choose}>{words.file.choose}</Button>
      {/if}
      <Button onclick={() => engine.unlink()}>{words.file.stop}</Button>
    </div>
  {/if}
</div>

<div class="row">
  <CopyButton
    label={words.copy}
    value={() => engine.exportSave()}
    oncopied={() => engine.achieve('backup')}
  />
  {#if confirming}
    <Button onclick={() => load(true)}>{words.confirm}</Button>
  {:else}
    <Button disabled={busy} onclick={() => (confirming = true)}>{words.startOver}</Button>
  {/if}
</div>

{#if preview}
  <Versus state={{ ...preview, accept: load }} onclose={() => (preview = undefined)} />
{/if}

<label for="pasted-save">{words.paste}</label>
<textarea
  id="pasted-save"
  disabled={busy}
  rows="3"
  spellcheck="false"
  autocapitalize="none"
  aria-describedby="save-problem"
  bind:value={pasted}
  oninput={() => (problem = undefined)}></textarea>
<p id="save-problem" class="problem" role="alert">{problem ? words.refused(problem) : ''}</p>
<div class="row">
  <Button onclick={() => review()} disabled={busy || pasted.trim() === ''}>
    {busy ? text.loading : words.review}
  </Button>
</div>

<style>
  .row {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 0.75rem;
  }

  .file {
    display: grid;
    overflow-wrap: anywhere;
    gap: 0.75rem;
    padding: 0.8rem 0.9rem;
    border: calc(var(--line-width) * 1.5) solid var(--box, var(--line));
    border-radius: var(--radius);
  }

  .kept {
    border-color: var(--text);
  }

  .file .row {
    justify-content: flex-start;
  }

  label {
    margin-top: 0.25rem;
    font-weight: 600;
  }

  textarea {
    width: 100%;
    padding: 0.5rem 0.65rem;
    border: calc(var(--line-width) * 1.5) solid var(--outline);
    border-radius: var(--radius);
    background: var(--surface);
    resize: vertical;
  }

  .problem {
    color: var(--danger);
    font-weight: 600;
  }

  .problem:empty {
    display: none;
  }
</style>
