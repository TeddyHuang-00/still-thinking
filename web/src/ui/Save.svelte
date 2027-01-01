<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import type { SaveProblem } from '../engine/protocol'
  import { text } from '../text'
  import { menuWords } from '../text/menu'
  import { clock, moment } from '../text/format'
  import Button from './Button.svelte'
  import CopyButton from './CopyButton.svelte'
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
  let fetched = $state(downloaded())

  async function fetch() {
    await download()
    fetched = downloaded()
  }

  async function load() {
    try {
      problem = await engine.importSave(pasted)
      if (!problem) ondone()
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) throw error
    }
  }

  async function read(event: Event & { currentTarget: HTMLInputElement }) {
    pasted = (await event.currentTarget.files?.[0]?.text()) ?? ''
    problem = undefined
    if (pasted) await load()
  }

  function startOver() {
    engine.startOver()
    ondone()
  }
</script>

{#if engine.saving}
  <p>{words.about} {file.is === 'none' ? words.file.why : ''}</p>
{:else}
  <p class="problem">{text.notSaving}</p>
{/if}

<div class={{ file: true, kept: file.is === 'kept' }}>
  {#if file.is === 'none'}
    <div class="row">
      {#if canLink()}
        <Button solid onclick={create}>{words.file.create}</Button>
        <Button onclick={choose}>{words.file.choose}</Button>
      {:else}
        <Button solid onclick={fetch}>{words.file.download}</Button>
        <label class="open">
          <input class="visually-hidden" type="file" accept=".txt,text/plain" onchange={read} />
          {words.file.open}
        </label>
      {/if}
    </div>
    {#if !canLink()}
      <p>{words.file.manual}</p>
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
    <Button onclick={startOver}>{words.confirm}</Button>
  {:else}
    <Button onclick={() => (confirming = true)}>{words.startOver}</Button>
  {/if}
</div>

<label for="pasted-save">{words.paste}</label>
<textarea
  id="pasted-save"
  rows="3"
  spellcheck="false"
  autocapitalize="none"
  aria-describedby="save-problem"
  bind:value={pasted}
  oninput={() => (problem = undefined)}></textarea>
<p id="save-problem" class="problem" role="alert">{problem ? words.refused(problem) : ''}</p>
<div class="row">
  <Button onclick={load} disabled={pasted.trim() === ''}>{words.load}</Button>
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

  /* A field for files that looks like the buttons beside it. */
  .open {
    display: grid;
    place-items: center;
    min-height: 2.75rem;
    margin: 0;
    padding: 0.4rem 1rem;
    border: calc(var(--line-width) * 1.5) solid var(--outline);
    border-radius: var(--radius);
    line-height: 1.2;
    cursor: pointer;
    touch-action: manipulation;
  }

  .open:has(:focus-visible) {
    outline: 3px solid var(--text);
    outline-offset: 2px;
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
