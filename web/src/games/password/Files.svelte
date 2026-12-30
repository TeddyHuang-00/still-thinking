<script lang="ts">
  import { later } from '../../text/later'
  import { arrive } from '../../ui/motion'
  import { ahead, found, nameOf } from './files'

  /** Everything that was behind a lock, from whatever version. */
  let { cracked }: { cracked: number } = $props()

  const id = $props.id()
  const words = $derived(later.password)
  const files = $derived(found(cracked))
  const next = $derived(ahead(cracked))
</script>

<section aria-labelledby={id}>
  <h3 {id}>{words.files}</h3>
  {#if next}<p>{words.more(next)}</p>{/if}
  <ul>
    {#each files as file (file.number)}
      <li in:arrive={{ from: 1 }}>
        <code>{nameOf(file)}</code>
        <span>{words.file(file.degrees, words.skies[file.sky], file.read)}</span>
      </li>
    {/each}
  </ul>
</section>

<style>
  section {
    display: grid;
    gap: 0.5rem;
  }

  h3 {
    font: 700 1.15rem/1.2 var(--font-display);
  }

  /* The theme has written it above already. */
  :global(.titled) h3 {
    display: none;
  }

  p {
    color: var(--text-soft);
    font-size: 0.9rem;
  }

  ul {
    display: grid;
    gap: 0.6rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: grid;
    gap: 0.1rem;
    padding-bottom: 0.6rem;
    border-bottom: var(--line-width) solid var(--line);
  }

  li:last-child {
    border-bottom: 0;
  }

  code {
    color: var(--text-soft);
    font-size: 0.85rem;
  }

  span {
    font-variant-numeric: tabular-nums;
    font-weight: 600;
  }
</style>
