<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import type { Comparison, Progress } from '../engine/protocol'
  import { menuWords } from '../text/menu'
  import { count, duration, moment } from '../text/format'
  import Button from './Button.svelte'
  import Dialog from './Dialog.svelte'

  interface Props {
    state: Comparison & ({ file: string } | { accept: () => void })
    onclose: () => void
  }

  let { state, onclose }: Props = $props()

  const words = $derived(menuWords.save.versus)
  const manual = $derived('accept' in state)
  const sides = ['here', 'there'] as const

  /** What sets the two apart. Tells nothing that the player hasn't come across. */
  const rows = $derived.by(() => {
    const { here, there } = state
    const known = (of: 'generation' | 'parameters', from: number) =>
      Math.max(here[of], there[of]) > from
    const all: { of: keyof Progress; name: string; write: (value: number) => string }[] = [
      ...(known('generation', 1)
        ? [{ of: 'generation' as const, name: words.generation, write: count }]
        : []),
      ...(known('parameters', 0)
        ? [
            { of: 'parameters' as const, name: words.parameters, write: count },
            { of: 'version' as const, name: words.version, write: count },
          ]
        : []),
      { of: 'open', name: words.open, write: duration },
      { of: 'at', name: words.at, write: moment },
    ]
    return all
  })

  /** A generation is worth more than all the parameters before it. */
  const ahead = $derived.by(() => {
    const { here, there } = state
    const of = (['generation', 'parameters', 'version', 'open'] as const).find(
      (of) => here[of] !== there[of],
    )
    return of && (here[of] > there[of] ? 'here' : 'there')
  })
</script>

<Dialog heading={words.heading} {onclose} size="wide" long>
  {#snippet children(close)}
    <p>{'file' in state ? words.about(state.file) : words.replace}</p>
    <div class="sides">
      {#each sides as side (side)}
        <section aria-labelledby="versus-{side}">
          <h3 id="versus-{side}">
            {side === 'here' ? words.here : manual ? words.imported : words.there}
          </h3>
          <dl>
            {#each rows as { of, name, write } (of)}
              {const value = $derived(state[side][of])}
              {const other = $derived(state[side === 'here' ? 'there' : 'here'][of])}
              <div>
                <dt>{name}</dt>
                <dd class={{ more: value !== null && other !== null && value > other }}>
                  {value === null ? '—' : write(value)}
                </dd>
              </div>
            {/each}
          </dl>
          <Button
            solid={manual ? side === 'here' : ahead === side}
            onclick={() => {
              if ('file' in state) engine.settle(side)
              else if (side === 'there') state.accept()
              close()
            }}
          >
            {manual
              ? side === 'here'
                ? menuWords.save.file.later
                : menuWords.save.load
              : words.keep}
          </Button>
        </section>
      {/each}
    </div>
  {/snippet}
</Dialog>

<style>
  /* The player can pick a file with a very long name. */
  p,
  .sides {
    overflow-wrap: anywhere;
  }

  .sides {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(16rem, 100%), 1fr));
    gap: 1rem;
  }

  section {
    display: grid;
    gap: 0.75rem;
    padding: 0.9rem 1rem 1rem;
    border: calc(var(--line-width) * 1.5) solid var(--outline);
    border-radius: var(--radius);
  }

  h3 {
    font: 700 1.2rem/1.2 var(--font-display);
  }

  dl div {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 1rem;
    padding-block: 0.35rem;
    border-top: var(--line-width) solid var(--line);
  }

  dt {
    color: var(--text-soft);
  }

  dd {
    font-variant-numeric: tabular-nums;
    text-align: end;
  }

  .more {
    font-weight: 800;
  }
</style>
