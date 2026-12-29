<script lang="ts">
  import { SOURCE } from './report'

  /** One of many, who are easier to find by their faces than by their names. */
  interface Props {
    legend: string
    options: Record<string, string>
    pictures: (option: string) => string
    credit?: { names: string; file: string }
    value: string
    onchoose: (value: string) => void
  }

  let { legend, options, pictures, credit, value, onchoose }: Props = $props()
  const name = $props.id()
</script>

<fieldset class="portraits">
  <legend>{legend}</legend>
  <div>
    {#each Object.entries(options) as [option, label] (option)}
      <label>
        <input
          class="visually-hidden"
          type="radio"
          {name}
          value={option}
          checked={option === value}
          onchange={() => onchoose(option)}
        />
        <img src={pictures(option)} alt="" width="72" height="72" loading="lazy" />
        <span>{label}</span>
      </label>
    {/each}
  </div>
  {#if credit}
    <a href="{SOURCE}/blob/main/{credit.file}" target="_blank" rel="noopener">{credit.names}</a>
  {/if}
</fieldset>

<style>
  fieldset {
    grid-column: 1 / -1;
    min-width: 0;
    padding: 0;
    border: 0;
  }

  legend {
    padding: 0 0 0.35rem;
    color: var(--text-soft);
    font-size: 0.9rem;
  }

  a {
    display: block;
    width: fit-content;
    margin-top: 0.6rem;
    color: var(--text-soft);
    font-size: 0.8rem;
  }

  div {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(4.7rem, 1fr));
    gap: 0.6rem 0.4rem;
  }

  label {
    display: grid;
    justify-items: center;
    gap: 0.25rem;
    min-width: 0;
    font-size: 0.85rem;
    font-weight: 600;
    line-height: 1.2;
    text-align: center;
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
  }

  img {
    width: 3.75rem;
    height: 3.75rem;
    border-radius: 50%;
    background: var(--surface);
    box-shadow: 0 0 0 var(--line-width) var(--line);
    transition: box-shadow 120ms ease;
  }

  label:has(:checked) img {
    box-shadow:
      0 0 0 2px var(--background),
      0 0 0 5px var(--text);
  }

  label:has(:focus-visible) img {
    outline: 3px solid var(--text);
    outline-offset: 7px;
  }

  @media (hover: hover) and (pointer: fine) {
    label:not(:has(:checked)):hover img {
      box-shadow: 0 0 0 3px var(--text-soft);
    }
  }
</style>
