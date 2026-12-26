<script lang="ts">
  import type { Absence, Stock } from '../engine/protocol'
  import { text } from '../text'
  import Button from './Button.svelte'
  import Dialog from './Dialog.svelte'

  let { absence, onclose }: { absence: Absence; onclose: () => void } = $props()

  const words = text.away
  const changed = $derived(
    (Object.keys(absence.earned) as (keyof Stock)[]).filter((name) => absence.earned[name] > 0),
  )
</script>

<Dialog heading={words.heading} {onclose}>
  {#snippet children(close)}
    <p>{words.about(absence.seconds, absence.worked)}</p>
    <dl>
      {#each changed as name (name)}
        <div>
          <dt>{text.stock[name]}</dt>
          <dd>+{text.amount(absence.earned[name])}</dd>
        </div>
      {/each}
    </dl>
    <Button solid onclick={close}>{words.close}</Button>
  {/snippet}
</Dialog>

<style>
  dl {
    margin-block: 0.5rem;
    border-block: calc(var(--line-width) * 1.5) solid var(--text);
  }

  div {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    padding-block: 0.4rem;
  }

  div + div {
    border-top: var(--line-width) solid var(--line);
  }

  dd {
    font-size: 1.3rem;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
  }
</style>
