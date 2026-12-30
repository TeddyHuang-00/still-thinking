<script lang="ts">
  import { untrack } from 'svelte'
  import { engine } from '../engine/client.svelte'
  import { newsSince, toldTo, type News } from '../releases/news'
  import { menuWords } from '../text/menu'
  import { day } from '../text/format'
  import { speech } from '../text/speech.svelte'
  import { RANDOM, type Offered } from '../themes'
  import { appearance } from '../themes/appearance.svelte'
  import Button from './Button.svelte'
  import Dialog from './Dialog.svelte'
  // Has to be there before anything can fail to arrive.
  import './Fetching.svelte'
  import { arrive } from './motion'
  import { reached } from './reached'

  /** Whatever came after some version, one by one or as one long list. */
  let {
    since,
    list = false,
    onclose,
  }: { since: number; list?: boolean; onclose: () => void } = $props()

  const words = $derived(menuWords.news)

  let fetched = $state.raw<News[]>()
  // Without a connection, it can wait until the next visit.
  newsSince(untrack(() => since)).then(
    (news) => (fetched = news),
    () => {},
  )
  $effect(() => {
    engine.count(true)
    return () => engine.count(false)
  })

  // Decided once, or pages would come and go while they are read.
  let news = $state.raw<News[]>()
  $effect(() => {
    if (!fetched || !engine.records || news) return
    news = toldTo(reached(engine.records), fetched)
    if (news.length === 0) onclose()
  })
  const items = $derived(
    news?.flatMap(({ name, items }) => items.map((item) => ({ name, ...item }))) ?? [],
  )
  let at = $state(0)

  /** What to go back to after trying another theme. */
  const before = appearance.theme!.id as Offered
  const { random } = appearance
  const back = () => (random ? appearance.wear(RANDOM, before) : appearance.wear(before))
  const wears = (theme: Offered) => appearance.theme!.id === theme
</script>

{#snippet trial(theme: Offered)}
  <Button
    onclick={() => (wears(theme) ? back() : appearance.wear(theme))}
    disabled={before === theme}
  >
    {wears(theme) && before !== theme ? words.back : words.tryIt}
  </Button>
{/snippet}

{#if news && items.length > 0}
  <Dialog heading={words.heading} {onclose} long={list} size={list ? 'wide' : 'usual'}>
    {#snippet children(close)}
      {#if list}
        {#each news as { name, date, items } (name.en)}
          <section>
            <header>
              <h3>{name[speech.language]}</h3>
              <time datetime={date}>{day(date)}</time>
            </header>
            {#each items as { Picture, theme, words } (words.en.heading)}
              {const { heading, body } = $derived(words[speech.language])}
              <article>
                <div class="picture"><Picture /></div>
                <div>
                  <h4>{heading}</h4>
                  <p>{body}</p>
                </div>
                {#if theme}{@render trial(theme)}{/if}
              </article>
            {/each}
          </section>
        {/each}
      {:else}
        {const { name, Picture, theme, words: said } = $derived(items[at]!)}
        {const { heading, body } = $derived(said[speech.language])}
        {#key at}
          <div class="page" in:arrive={{ from: 0.97 }}>
            <div class="picture"><Picture /></div>
            <div>
              <small>{name[speech.language]}</small>
              <h3>{heading}</h3>
            </div>
            <p>{body}</p>
          </div>
        {/key}
        <div class="buttons">
          {#if items.length > 1}<small>{words.page(at + 1, items.length)}</small>{/if}
          {#if theme}{@render trial(theme)}{/if}
          {#if at < items.length - 1}
            <Button solid onclick={() => at++}>{words.next}</Button>
          {:else}
            <Button solid onclick={close}>{words.done}</Button>
          {/if}
        </div>
      {/if}
    {/snippet}
  </Dialog>
{/if}

<style>
  .picture {
    container-type: inline-size;
    aspect-ratio: 16 / 10;
    overflow: hidden;
    border: var(--line-width) solid var(--box, var(--line));
    border-radius: var(--radius);
  }

  .page {
    display: grid;
    gap: 0.6rem;
  }

  h3 {
    font: 700 1.35rem/1.2 var(--font-display);
  }

  /* Buttons stay where they are, however much there is to say. */
  .page p {
    min-height: 3em;
  }

  .buttons > small {
    margin-right: auto;
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 0.75rem;
  }

  small,
  time {
    color: var(--text-soft);
    font-size: 0.9rem;
    font-variant-numeric: tabular-nums;
  }

  section {
    display: grid;
    gap: 1rem;
  }

  section + section {
    margin-top: 0.75rem;
    padding-top: 1rem;
    border-top: var(--line-width) solid var(--line);
  }

  header {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    justify-content: space-between;
    gap: 0 1rem;
  }

  article {
    display: grid;
    grid-template-columns: 9rem 1fr auto;
    align-items: center;
    gap: 1rem;
  }

  h4 {
    font: 700 1.1rem/1.25 var(--font-display);
  }

  @media (max-width: 40rem) {
    article {
      grid-template-columns: 6rem 1fr;
      gap: 0.75rem;
    }

    article > :global(button) {
      grid-column: 2;
      justify-self: start;
    }
  }
</style>
