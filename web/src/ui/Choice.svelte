<script lang="ts" generics="Value extends string">
  interface Props {
    legend: string
    options: Record<Value, string>
    value: Value
    onchoose: (value: Value) => void
  }

  let { legend, options, value, onchoose }: Props = $props()
  const name = $props.id()
  let group: HTMLElement

  function choose(option: Value) {
    onchoose(option)
    // The owner may refuse or delay the choice, so show what it has decided.
    group.querySelector<HTMLInputElement>(`[value="${value}"]`)!.checked = true
  }
</script>

<fieldset>
  <legend>{legend}</legend>
  <div bind:this={group}>
    {#each Object.entries(options) as [option, label] (option)}
      <label>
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

  div {
    display: flex;
    border: calc(var(--line-width) * 1.5) solid var(--text);
    border-radius: var(--radius);
  }

  label {
    position: relative;
    display: grid;
    flex: 1;
    place-items: center;
    min-height: 2.6rem;
    padding: 0.3rem 0.6rem;
    font-weight: 600;
    white-space: nowrap;
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
  }

  label + label {
    border-left: var(--line-width) solid var(--text);
  }

  label:has(:checked) {
    background: var(--text);
    color: var(--background);
  }

  label:has(:focus-visible) {
    z-index: 1;
    outline: 3px solid var(--text);
    outline-offset: 2px;
  }

  @media (hover: hover) and (pointer: fine) {
    label:not(:has(:checked)):hover {
      background: color-mix(in srgb, var(--text) 9%, transparent);
    }
  }
</style>
