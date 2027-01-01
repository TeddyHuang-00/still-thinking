<script lang="ts" generics="Value extends string">
  import type { Upgrade } from '../engine/protocol'
  import { text } from '../text'
  import { arrive } from './motion'
  import { from } from './where.svelte'

  interface Props {
    legend: string
    /** The tool that this belongs to, so that its tip can say where this is. */
    tool?: Upgrade
    options: Partial<Record<Value, string>>
    value: Value
    /** A spent tool stays visible until the next board refills it. */
    disabled?: Value | undefined
    /** What the next board gets, if that may be something else than what this one has. */
    next?: Value
    /** With `now`, the player doesn't want to wait for the next board. */
    onchoose: (value: Value, now: boolean) => void
  }

  let { legend, tool, options, value, disabled, next, onchoose }: Props = $props()
  const coming = $derived(next ?? value)
  const waits = $derived(coming !== value)
  const upcoming = $derived(text.next.board(options[coming] ?? legend))
  /** Whether another tap on this one means that the player can't wait. */
  const again = (option: string) => waits && option === coming
  /** What was tapped last, for as long as the owner hasn't answered with something new. */
  let tapped = $derived.by((): Value | undefined => void coming)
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

  /** Some browsers only click on an option that isn't chosen yet. */
  function onkeyup(event: KeyboardEvent, option: string) {
    if (event.key !== ' ' || !again(option)) return
    event.preventDefault()
    onchoose(coming, true)
  }

  function onclick(option: Value) {
    // The answer to the last tap may still be on its way. Then this is another choice, even
    // where the page looks as if it were a second tap.
    if (tapped !== undefined && tapped !== option) choose(option)
    else if (again(option)) onchoose(coming, true)
  }

  function choose(option: Value) {
    tapped = option
    onchoose(option, false)
    // The owner may refuse or delay the choice, so show what it has decided.
    const input = group.querySelector<HTMLInputElement>(`[value="${coming}"]`)
    if (input) input.checked = true
  }
</script>

<fieldset
  class={['choice', { ahead: next !== undefined }]}
  aria-label={waits ? `${legend} · ${upcoming}` : undefined}
  {@attach from(tool)}
>
  <legend>{waits ? upcoming : legend}</legend>
  <div bind:this={group} class={{ four: many === 4, five: many === 5 }} style:--wide="{wide}ch">
    {#each Object.entries(options) as [option, label] (option)}
      <label in:arrive>
        <!-- A second tap changes nothing, so there is only a click. -->
        <input
          class="visually-hidden"
          type="radio"
          {name}
          value={option}
          checked={option === coming}
          disabled={option === disabled}
          aria-label={again(option) ? `${text.next.now} ${label}` : undefined}
          onclick={() => onclick(option as Value)}
          onkeyup={(event) => onkeyup(event, option)}
          onchange={() => choose(option as Value)}
        />
        <span class={{ away: again(option), here: waits && option === value }}>{label}</span>
        {#if next !== undefined}
          <span class={{ away: !again(option) }} aria-hidden="true">{text.next.now}</span>
        {/if}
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

  /* Both texts take their room, so that nothing moves when they swap. */
  span {
    grid-area: 1 / 1;
  }

  .away {
    visibility: hidden;
  }

  /* The one on the desk, while another one waits */
  .here {
    text-decoration: underline 0.12em;
    text-underline-offset: 0.3em;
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

  label:has(:disabled) {
    color: var(--text-soft);
    cursor: not-allowed;
  }

  label:has(:checked) {
    background: var(--text);
    color: var(--background);
  }

  @media (hover: hover) and (pointer: fine) {
    label:not(:has(:checked, :disabled)):hover {
      background: color-mix(in srgb, var(--text) 9%, var(--background));
    }
  }
</style>
