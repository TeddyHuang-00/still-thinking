<script lang="ts">
  import { menuWords } from '../text/menu'
  import { amount } from '../text/format'
  import { notations, numbers } from '../text/notation.svelte'

  const words = $derived(menuWords)
  /** One that every player meets soon, and one that shows the difference. */
  const samples = [1.23e6, 4.56e19]
</script>

<fieldset>
  <legend>{words.numbers}</legend>
  <div>
    {#each notations as notation (notation)}
      <label>
        <input
          class="visually-hidden"
          type="radio"
          name="notation"
          value={notation}
          checked={numbers.notation === notation}
          onchange={() => numbers.choose(notation)}
        />
        <b>{words.notations[notation]}</b>
        {#each samples as sample (sample)}<span>{amount(sample, notation)}</span>{/each}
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

  /* The gaps show the colour behind, which draws lines between the options. */
  div {
    display: grid;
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
    grid-template-columns: 1.4fr 1fr 1fr;
    align-items: baseline;
    align-content: center;
    gap: 0.1rem 0.5rem;
    min-height: 2.6rem;
    padding: 0.4rem 0.75rem;
    background: var(--background);
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
  }

  span {
    font-size: 0.9rem;
    font-variant-numeric: tabular-nums;
    text-align: end;
    white-space: nowrap;
  }

  b {
    font-weight: 600;
  }

  label:has(:checked) {
    background: var(--text);
    color: var(--background);
  }

  /* Side by side, each with its samples below the name. */
  @media (min-width: 48rem) {
    div {
      grid-template-columns: repeat(5, 1fr);
    }

    label {
      grid-template-columns: 1fr;
      padding: 0.5rem 0.4rem;
      text-align: center;
    }

    span {
      text-align: center;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    label:not(:has(:checked)):hover {
      background: color-mix(in srgb, var(--text) 9%, var(--background));
    }
  }
</style>
