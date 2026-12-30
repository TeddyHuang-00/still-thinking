<script lang="ts" generics="Value extends string">
  import type { Upgrade } from '../engine/protocol'
  import { arrive } from './motion'
  import { from } from './where.svelte'

  interface Props {
    legend: string
    /** The tool that this belongs to, so that its tip can say where this is. */
    tool?: Upgrade
    options: Partial<Record<Value, string>>
    value: Value
    onchoose: (value: Value) => void
  }

  let { legend, tool, options, value, onchoose }: Props = $props()
  const name = $props.id()
  let group: HTMLElement
  /** Roughly how wide the options are, in digits. Chinese is twice as wide. */
  const wide = $derived(
    Array.from(Object.values<string>(options as Record<string, string>).join('')).reduce(
      (sum, letter) => sum + (letter > '\u2e80' ? 2 : 1),
      0,
    ),
  )

  const many = $derived(Object.keys(options).length)

  function choose(option: Value) {
    onchoose(option)
    // The owner may refuse or delay the choice, so show what it has decided.
    group.querySelector<HTMLInputElement>(`[value="${value}"]`)!.checked = true
  }
</script>

<fieldset class="choice" {@attach from(tool)}>
  <legend>{legend}</legend>
  <div bind:this={group} class={{ four: many === 4, five: many === 5 }} style:--wide="{wide}ch">
    {#each Object.entries(options) as [option, label] (option)}
      <label in:arrive>
        <input
          class="visually-hidden"
          type="radio"
          {name}
          value={option}
          checked={option === value}
          onchange={() => choose(option as Value)}
        />
        {label}
      </label>
    {/each}
  </div>
</fieldset>

<style>
  fieldset {
    min-width: 0;
    padding: 0;
    border: 0;
  }

  legend {
    padding: 0 0 0.35rem;
    color: var(--text-soft);
    font-size: 0.9rem;
  }

  /* The gaps show the colour behind, which draws lines between the options even
     where they need a second row. The options leave the corners alone. */
  div {
    display: flex;
    flex-wrap: wrap;
    gap: var(--line-width);
    border: calc(var(--line-width) * 1.5) solid var(--outline);
    border-radius: var(--radius);
    background: var(--outline);
    overflow: hidden;
  }

  div:has(:focus-visible) {
    outline: 3px solid var(--text);
    outline-offset: 2px;
  }

  label {
    position: relative;
    display: grid;
    flex: 1;
    place-items: center;
    min-height: 2.6rem;
    padding: 0.3rem 0.5rem;
    background: var(--background);
    font-weight: 600;
    white-space: nowrap;
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
  }

  /* All four in a row, or two and two. One alone in the last row looks lost. */
  .four label {
    flex-basis: clamp(0%, (var(--wide) + 4.5rem - 100%) * 999, 40%);
  }

  /* Three and two */
  .five label {
    flex-basis: clamp(0%, (var(--wide) + 5.6rem - 100%) * 999, 30%);
  }

  label:has(:checked) {
    background: var(--text);
    color: var(--background);
  }

  @media (hover: hover) and (pointer: fine) {
    label:not(:has(:checked)):hover {
      background: color-mix(in srgb, var(--text) 9%, var(--background));
    }
  }
</style>
