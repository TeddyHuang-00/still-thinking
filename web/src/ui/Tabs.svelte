<script lang="ts" generics="Id extends string">
  interface Props {
    label: string
    tabs: Partial<Record<Id, string>>
    value: Id
    /** Those that need a look. */
    hints?: Id[]
    onchoose: (tab: Id) => void
  }

  let { label, tabs, value, hints = [], onchoose }: Props = $props()
</script>

<div class="tabs" role="group" aria-label={label}>
  {#each Object.entries<string | undefined>(tabs) as [id, name] (id)}
    <button
      type="button"
      class={{ hint: hints.includes(id as Id) }}
      aria-pressed={value === id}
      onclick={() => onchoose(id as Id)}
    >
      {name}
    </button>
  {/each}
</div>

<style>
  .tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
  }

  button {
    position: relative;
    min-height: 2.75rem;
    padding: 0.4rem 0.9rem;
    border: 0;
    border-bottom: 4px solid transparent;
    background: none;
    color: var(--text-soft);
    font-size: inherit;
    font-weight: 700;
    white-space: nowrap;
    cursor: pointer;
    touch-action: manipulation;
    user-select: none;
    -webkit-user-select: none;
  }

  [aria-pressed='true'] {
    border-color: var(--text);
    color: var(--text);
  }

  .hint::after {
    content: '';
    position: absolute;
    top: 0.45rem;
    right: 0.3rem;
    width: 0.5rem;
    aspect-ratio: 1;
    border-radius: 50%;
    background: var(--danger);
  }

  /* Keep a single row where the tab names fit. */
  @media (max-width: 30rem) {
    .tabs {
      gap: 0;
      font-size: clamp(0.8rem, 4.4vw, 1rem);
    }

    .tabs:is(:lang(es), :lang(fr), :lang(ru)) {
      font-size: clamp(0.75rem, 3.9vw, 1rem);
    }

    button {
      flex: auto;
      padding-inline: 0.3rem;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    button:hover {
      color: var(--text);
    }
  }
</style>
