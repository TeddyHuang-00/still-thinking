<script lang="ts">
  import type { Piece } from './reply'
  import { shell } from './shell.svelte'

  /** What a command has said. Lines of a list can be tapped. */
  let { reply }: { reply: Piece[] } = $props()
</script>

{#each reply as piece, at (at)}
  {#if piece.is === 'text'}
    <p class={{ soft: piece.soft }}>{piece.text}</p>
  {:else if piece.is === 'art'}
    <pre aria-hidden="true">{piece.text}</pre>
  {:else}
    <ul>
      {#each piece.rows as { run, name, about, note, soft }, at (at)}
        <li>
          <button type="button" class={{ soft }} onclick={() => shell.take(run)}>
            <b>{name ?? run}</b>
            <span>{about}</span>
            {#if note}<em>{note}</em>{/if}
          </button>
        </li>
      {/each}
    </ul>
  {/if}
{/each}

<style>
  p {
    max-width: none;
    overflow-wrap: anywhere;
    white-space: pre-wrap;
  }

  .soft {
    color: var(--text-soft);
  }

  pre {
    overflow: hidden;
    font: inherit;
    line-height: 1.2;
  }

  ul {
    display: grid;
    grid-template-columns: max-content 1fr auto;
    padding: 0;
    list-style: none;
  }

  li,
  button {
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: subgrid;
  }

  button {
    align-items: center;
    column-gap: 1.5ch;
    min-height: 1.5rem;
    padding: 0 0.25ch;
    border: 0;
    background: none;
    text-align: left;
    cursor: pointer;
    touch-action: manipulation;
  }

  b {
    color: var(--mines-accent);
    font-weight: inherit;
  }

  .soft b {
    color: inherit;
  }

  em {
    font-style: normal;
    font-variant-numeric: tabular-nums;
    text-align: right;
  }

  @media (max-width: 40rem) {
    ul {
      grid-template-columns: minmax(6ch, max-content) 1fr auto;
    }

    button {
      padding-block: 0.3rem;
    }
  }

  @media (hover: hover) and (pointer: fine) {
    button:hover {
      background: color-mix(in srgb, var(--text) 10%, transparent);
    }
  }
</style>
