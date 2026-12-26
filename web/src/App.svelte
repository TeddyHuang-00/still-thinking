<script lang="ts">
  import { engine } from './engine/client.svelte'
  import Mines from './games/mines/Mines.svelte'
  import { text } from './text'
  import { appearance } from './themes/appearance.svelte'
  import Button from './ui/Button.svelte'
  import CopyButton from './ui/CopyButton.svelte'
  import Notice from './ui/Notice.svelte'
  import SaveDialog from './ui/SaveDialog.svelte'

  const phase = $derived(engine.phase)
  const otherMode = $derived(appearance.mode === 'light' ? 'dark' : 'light')

  let saving = $state(false)

  $effect(() => appearance.apply())
</script>

{#if appearance.theme}
  <div class="page">
    <header>
      <h1>{text.title}</h1>
      <div class="actions">
        {#if phase.name === 'playing'}
          <Button onclick={() => (saving = true)}>{text.save.open}</Button>
        {/if}
        <Button onclick={() => appearance.choose(otherMode)}>
          {appearance.theme.terms[otherMode]}
        </Button>
      </div>
    </header>

    {#if !engine.saving}
      <p class="warning" role="alert">{text.notSaving}</p>
    {/if}

    <main>
      {#if phase.name === 'loading'}
        <p class="loading">{text.loading}</p>
      {:else if phase.name === 'elsewhere'}
        <Notice heading={text.elsewhere.heading} body={text.elsewhere.body}>
          {#snippet actions()}
            <Button solid onclick={() => engine.takeOver()}>{text.elsewhere.action}</Button>
          {/snippet}
        </Notice>
      {:else if phase.name === 'unreadable'}
        <Notice heading={text.unreadable.heading} body={text.unreadable.body(phase.reason)}>
          {#snippet actions()}
            <CopyButton label={text.unreadable.copy} value={() => phase.text} />
            <Button onclick={() => engine.startOver()}>{text.unreadable.startOver}</Button>
          {/snippet}
        </Notice>
      {:else if phase.name === 'crashed'}
        <Notice heading={text.crashed.heading} body={text.crashed.body}>
          {#snippet actions()}
            <Button solid onclick={() => location.reload()}>{text.crashed.action}</Button>
          {/snippet}
        </Notice>
      {:else if engine.view}
        <Mines view={engine.view.mines} />
      {/if}
    </main>

    {#if saving}
      <SaveDialog onclose={() => (saving = false)} />
    {/if}
  </div>
{/if}

<style>
  .page {
    max-width: 66rem;
    margin-inline: auto;
    padding: 0.75rem 1rem 2rem;
  }

  header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem 0.75rem;
    padding-bottom: 0.75rem;
    border-bottom: calc(var(--frame-width) * 2) double var(--text);
  }

  h1 {
    margin-right: auto;
    font-size: clamp(1.4rem, 0.8rem + 3vw, 2.75rem);
    font-weight: 900;
    letter-spacing: -0.02em;
  }

  .actions {
    display: flex;
    gap: 0.5rem;
  }

  @media (max-width: 30rem) {
    .actions > :global(button) {
      padding-inline: 0.65rem;
    }
  }

  .warning {
    padding-block: 0.75rem;
    color: var(--danger);
    font-weight: 600;
  }

  /* Loading normally takes no time, so only mention it when it does. */
  .loading {
    padding-block: 2rem;
    animation: appear 200ms ease-out 600ms backwards;
  }

  @keyframes appear {
    from {
      opacity: 0;
    }
  }
</style>
