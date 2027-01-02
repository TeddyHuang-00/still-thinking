<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import { upgrades } from '../text/upgrades'
  import { shellWords as say } from '../text/shell'
  import { dismissal } from '../ui/dismiss'
  import { soldOn } from '../ui/shop'
  import { plain } from './choose'
  import { folders } from './folders'
  import { shortName } from './general'
  import type { Row } from './reply'
  import { shell } from './shell.svelte'

  /** Finds every command by what it does, and runs the chosen one. */
  let { onclose, ontype }: { onclose: () => void; ontype: () => void } = $props()

  const MOST = 9
  const id = $props.id()

  let dialog = $state<HTMLDialogElement>()
  const { close, oncancel, end } = dismissal(
    () => dialog,
    () => onclose(),
  )
  let list = $state<HTMLElement>()
  let wanted = $state('')
  let picked = $state(0)

  const all = $derived.by((): Row[] => {
    const { pages, page } = shell.around!
    const others = pages.filter((other) => other.id !== page)
    const offers = (engine.offers ?? []).filter(({ price, affordable }) => price && affordable)
    return [
      ...others.map(({ id, name }) => ({ run: `cd ${folders[id]}`, about: name })),
      ...offers
        .filter(({ upgrade }) => soldOn(upgrade) === page)
        .map(({ upgrade }) => ({
          run: `buy ${shortName(upgrade)}`,
          about: upgrades[upgrade].name,
        })),
      ...shell.known.map(({ name, about }) => ({ run: name, about: about! })),
    ]
  })
  const found = $derived.by(() => {
    const parts = plain(wanted).split(/\s+/)
    return all.filter(({ run, about }) =>
      parts.every((part) => plain(`${run} ${about}`).includes(part)),
    )
  })
  const at = $derived(Math.min(picked, Math.max(0, found.length - 1)))

  $effect(() => {
    dialog?.showModal()
    engine.pause()
  })

  $effect(() => {
    list?.children[at]?.scrollIntoView({ block: 'nearest' })
  })

  function use(row: Row | undefined) {
    if (!row) return
    close()
    void shell.take(row.run)
    if (shell.draft !== '') ontype()
  }

  function onkeydown(event: KeyboardEvent) {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key]
    if (step) {
      event.preventDefault()
      picked = (at + step + found.length) % Math.max(1, found.length)
    } else if (event.key === 'Enter' && !event.isComposing) {
      event.preventDefault()
      use(found[at])
    }
  }
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog
  bind:this={dialog}
  aria-label={say.palette}
  onclose={end}
  {oncancel}
  onclick={(event) => event.target === dialog && close()}
>
  <input
    bind:value={wanted}
    type="text"
    role="combobox"
    aria-expanded="true"
    aria-controls={id}
    aria-activedescendant={found.length > 0 ? `${id}-${at}` : undefined}
    aria-label={say.palette}
    placeholder={say.palette}
    autocomplete="off"
    autocapitalize="none"
    spellcheck="false"
    oninput={() => (picked = 0)}
    {onkeydown}
  />
  <ul {id} role="listbox" aria-label={say.suggestions} bind:this={list} style:--most={MOST}>
    {#each found as row, index (row.run)}
      <!-- svelte-ignore a11y_click_events_have_key_events -->
      <li
        id="{id}-{index}"
        role="option"
        aria-selected={index === at}
        onclick={() => use(row)}
        onpointermove={() => (picked = index)}
      >
        <span>{row.about}</span>
        <code>{row.run}</code>
      </li>
    {:else}
      <li class="none" role="option" aria-selected="false">{say.paletteEmpty}</li>
    {/each}
  </ul>
</dialog>

<style>
  dialog {
    width: min(36rem, 100vw - 1.5rem);
    margin: max(4rem, 12dvh) auto auto;
    padding: 0;
    overflow: hidden;
    border: 1px solid var(--outline);
    border-radius: calc(var(--radius) * 1.6);
    background: var(--surface);
    color: var(--text);
  }

  dialog::backdrop {
    background: color-mix(in srgb, var(--veil) 45%, transparent);
  }

  input {
    width: 100%;
    padding: 0.9rem 1.1rem;
    border: 0;
    border-bottom: 1px solid var(--line);
    outline: none;
    background: none;
    font-size: max(1em, 16px);
  }

  input::placeholder {
    color: var(--text-soft);
    opacity: 1;
  }

  ul {
    max-height: min(calc(var(--most) * 2.5rem + 0.8rem), 60dvh);
    padding: 0.4rem;
    overflow-y: auto;
    overscroll-behavior: contain;
    list-style: none;
  }

  li {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    min-height: 2.5rem;
    padding: 0.3rem 0.7rem;
    border-radius: var(--radius);
    cursor: pointer;
  }

  [aria-selected='true'] {
    background: color-mix(in srgb, var(--text) 11%, transparent);
  }

  code {
    flex: none;
    color: var(--text-soft);
    font: inherit;
    font-size: 0.85rem;
  }

  .none {
    color: var(--text-soft);
    cursor: default;
  }
</style>
