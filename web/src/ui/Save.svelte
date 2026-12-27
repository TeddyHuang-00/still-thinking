<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import type { SaveProblem } from '../engine/protocol'
  import { text } from '../text'
  import Button from './Button.svelte'
  import CopyButton from './CopyButton.svelte'

  /** Called once another game has begun. */
  let { ondone }: { ondone: () => void } = $props()

  const words = text.save
  let pasted = $state('')
  let problem = $state<SaveProblem>()
  let confirming = $state(false)

  function copy() {
    engine.achieve('backup')
    return engine.exportSave()
  }

  async function load() {
    problem = await engine.importSave(pasted)
    if (!problem) ondone()
  }

  function startOver() {
    engine.startOver()
    ondone()
  }
</script>

<p>{words.about}</p>
<div class="row">
  <CopyButton label={words.copy} value={copy} />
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

  label {
    margin-top: 0.25rem;
    font-weight: 600;
  }

  textarea {
    width: 100%;
    padding: 0.5rem 0.65rem;
    border: calc(var(--line-width) * 1.5) solid var(--text);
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
