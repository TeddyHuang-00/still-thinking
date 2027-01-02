<script lang="ts">
  import { engine } from '../engine/client.svelte'
  import { menuWords } from '../text/menu'
  import Button from './Button.svelte'
  import KeyCapture from './KeyCapture.svelte'
  import { assigned, directions, label, vim, type Pairs, type Slot } from './bindings'
  import { actionName, preset, sections, type Row } from './key-rows'
  import { currentBindings } from './keys'

  const words = $derived(menuWords.bindings)
  const layout = $derived(currentBindings())
  const active = $derived(preset(layout))
  const visible = $derived(sections())
  let previous = $state.raw<Pairs>()
  let editing = $state.raw<{ id: string; slot: Slot; anchor: HTMLButtonElement }>()

  function apply(bind: Pairs) {
    editing = undefined
    previous = [...layout]
    engine.act({ bind })
  }

  function chooseVim() {
    if (active !== 'vim') apply(vim)
    engine.achieve('vimMode')
  }

  function undo() {
    if (!previous) return
    engine.act({ bind: previous })
    previous = undefined
  }

  function shown(row: Row, slot: Slot, at: number) {
    if (row.usual?.[at] && !layout.has(slot.id)) return row.usual[at]
    const key = label(assigned(layout, slot)) || '–'
    return row.digits && layout.has(slot.id) ? slot.action + '→' + key : key
  }
</script>

<div class="bindings">
  <div class="presets">
    <Button aria-pressed={active === 'standard'} onclick={() => active !== 'standard' && apply([])}>
      {words.standard}
    </Button>
    <Button aria-pressed={active === 'vim'} onclick={chooseVim}>Vim</Button>
    {#if active === 'custom'}<strong>{words.custom}</strong>{/if}
    <div class="undo">
      <Button disabled={!previous} onclick={undo}>{words.undo}</Button>
    </div>
  </div>
  <p class="soft">{words.note} {words.vim}</p>
  <div class="lists">
    {#each visible as section (section.id)}
      <section class="keys" style:--accent={section.accent}>
        <h3>{section.name}</h3>
        {#if section.id === 'move'}
          <div class="headings" aria-hidden="true">
            {#each directions as direction (direction)}
              <span>{words[direction]}</span>
            {/each}
          </div>
        {/if}
        {#each section.rows as row (row.slots[0]?.id)}
          {const id = $derived(section.id + '.' + row.slots[0]?.id)}
          <div class="entry">
            <span>
              {row.name}{#if row.digits && section.id !== 'tower' && row.slots.length > 1}
                · 1–{row.slots.length}{/if}
            </span>
            <div class={['caps', { move: section.id === 'move' }]}>
              {#each row.slots as slot, i (slot.id)}
                {const selected = $derived(editing?.id === id && editing.slot.id === slot.id)}
                {const key = $derived(shown(row, slot, i))}
                {const name = $derived(
                  [section.name, actionName(row, slot), key === '–' ? words.empty : key].join(
                    ' · ',
                  ),
                )}
                {#if i > 0}{' '}{/if}<button
                  type="button"
                  title={name}
                  aria-label={name}
                  aria-expanded={selected}
                  data-binding={slot.id}
                  onclick={(event) =>
                    (editing = selected ? undefined : { id, slot, anchor: event.currentTarget })}
                >
                  {selected ? '…' : key}
                </button>
              {/each}
            </div>
          </div>
          {#if editing?.id === id}
            {#key editing.slot.id}
              <KeyCapture
                slot={editing.slot}
                anchor={editing.anchor}
                {layout}
                {visible}
                save={apply}
                cancel={() => (editing = undefined)}
              />
            {/key}
          {/if}
        {/each}
      </section>
    {/each}
  </div>
</div>

<style>
  .bindings {
    display: grid;
    gap: 0.75rem;
    overflow-wrap: anywhere;
    font-size: 0.9375rem;
  }
  .presets,
  .entry,
  .caps {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 0.4rem;
  }
  .presets {
    gap: 0.6rem;
  }
  .undo {
    margin-left: auto;
  }
  .lists {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 17rem), 1fr));
    gap: 1.25rem 1.5rem;
    margin-block: 0.25rem;
  }
  .keys {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-content: start;
    gap: 0.35rem;
    padding-left: 0.75rem;
    border-left: 4px solid var(--accent);
    --cap: 2.55rem;
  }
  h3 {
    font: 700 1.05rem/1.25 var(--font-body);
    margin-bottom: 0.15rem;
  }
  .entry {
    justify-content: space-between;
    line-height: 1.3;
  }
  .entry > span {
    flex: 1 1 4.25rem;
  }
  .caps {
    margin-left: auto;
    justify-content: flex-end;
    gap: 0.32rem;
  }
  .headings,
  .move {
    display: grid;
    margin-left: auto;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 0.32rem;
    width: min(100%, calc(var(--cap) * 4 + 0.96rem));
  }
  .headings {
    text-align: center;
    color: var(--text-soft);
    font-size: 0.8rem;
    line-height: 1.25;
  }
  button {
    border: var(--line-width) solid var(--outline);
    border-radius: var(--radius);
    min-width: 2.25rem;
    min-height: 2.1rem;
    padding: 0.2rem 0.45rem;
    background: transparent;
    color: var(--text);
    font-weight: 700;
    font-size: 0.9375rem;
    cursor: pointer;
    line-height: 1.2;
  }
  .move button {
    min-width: 0;
    padding-inline: 0.1rem;
  }
  @media (hover: hover) {
    button:hover {
      background: color-mix(in srgb, var(--text) 9%, transparent);
    }
  }
  button[aria-expanded='true'] {
    background: var(--text);
    color: var(--background);
  }
</style>
