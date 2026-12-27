<script lang="ts">
  interface Props {
    label: string
    /** From 0 to 1. */
    value: number
    onchange: (value: number) => void
    /** Once the player has let go. */
    onrelease?: () => void
  }

  let { label, value, onchange, onrelease }: Props = $props()
</script>

<label>
  <span>{label}</span>
  <input
    type="range"
    min="0"
    max="1"
    step="0.05"
    {value}
    aria-valuetext={`${Math.round(value * 100)}%`}
    style:--part={value}
    oninput={({ currentTarget }) => onchange(currentTarget.valueAsNumber)}
    onchange={onrelease}
  />
</label>

<style>
  label {
    display: grid;
    color: var(--text-soft);
    font-size: 0.9rem;
  }

  input {
    --knob: 1.4rem;

    width: 100%;
    height: 2.75rem;
    margin: 0;
    appearance: none;
    background: none;
    cursor: pointer;
  }

  /* The part up to the knob is filled. */
  input::-webkit-slider-runnable-track {
    height: 0.5rem;
    border: calc(var(--line-width) * 1.5) solid var(--text);
    border-radius: var(--radius);
    background: linear-gradient(var(--text) 0 0) no-repeat 0 0 /
      calc(var(--part) * (100% - var(--knob)) + var(--knob) / 2) 100%;
  }

  input::-moz-range-track {
    box-sizing: border-box;
    height: 0.5rem;
    border: calc(var(--line-width) * 1.5) solid var(--text);
    border-radius: var(--radius);
  }

  input::-moz-range-progress {
    height: 0.5rem;
    background: var(--text);
  }

  /* The knob is round, unless the theme has no round corners. */
  input::-webkit-slider-thumb {
    box-sizing: border-box;
    width: var(--knob);
    height: var(--knob);
    margin-top: calc((0.5rem - var(--knob)) / 2 - var(--line-width) * 1.5);
    appearance: none;
    border: calc(var(--line-width) * 1.5) solid var(--text);
    border-radius: calc(var(--radius) * 99);
    background: var(--background);
  }

  input::-moz-range-thumb {
    box-sizing: border-box;
    width: var(--knob);
    height: var(--knob);
    border: calc(var(--line-width) * 1.5) solid var(--text);
    border-radius: calc(var(--radius) * 99);
    background: var(--background);
  }
</style>
