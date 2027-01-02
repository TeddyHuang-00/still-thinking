<script lang="ts">
  import { prefersReducedMotion } from 'svelte/motion'
  import type { Moment } from '../../cast/moments'
  import { accentOf } from '../../engine/games'
  import { upgrades } from '../../text/upgrades'
  import { count } from '../../text/format'
  import { studio } from '../../text/studio'
  import Icon from '../../ui/Icon.svelte'
  import { icons } from '../../ui/icons'
  import type { PageId } from '../../engine/games'
  import { gameOf } from '../../ui/shop'
  import { speech } from '../../text/speech.svelte'
  import { chosen, itsHost } from '../hosted/chosen'
  import { audience, viewers } from './audience.svelte'
  import Avatar from './Avatar.svelte'
  import Emote from './Emote.svelte'
  import { onlyEmotes, partsOf } from './emotes'
  import Name from './Name.svelte'
  import Poll from './Poll.svelte'
  import Window from './Window.svelte'

  let { page }: { page: PageId } = $props()

  const rule = studio.rules[Math.floor(Math.random() * studio.rules.length)]

  $effect(() => audience.listen(() => page, `${chosen()} ${speech.language}`))

  const reactions: [Moment, () => string][] = [
    ['poke', () => studio.poke],
    ['cheer', () => studio.cheer],
    ['ask', () => studio.ask],
  ]

  let list: HTMLElement
  let before = 0
  /**
   * All move up by as much as the new one needs, without being laid out again and again. If more
   * come at once, all of that adds up.
   */
  $effect(() => {
    void audience.messages
    const height = list.scrollHeight
    const last = list.lastElementChild as HTMLElement | null
    const id = Number(last?.dataset.id ?? -1)
    if (last && id > before && before > 0 && !prefersReducedMotion.current && height > 0) {
      const from = `0 ${last.offsetHeight + 7}px`
      list.animate([{ translate: from }, { translate: '0 0' }], {
        duration: 260,
        easing: 'cubic-bezier(0.23, 1, 0.32, 1)',
        composite: 'add',
      })
    }
    before = id
  })
</script>

<Window kind="chat" title={studio.chat}>
  {#snippet more()}{studio.watching(count(viewers()))}{/snippet}
  <div class="inside">
    <p class="rule"><Icon path={icons.minesFlags} />{rule}</p>
    <!-- Nobody has to read this, so it isn't announced. -->
    <div class="room">
      <Poll poll={audience.poll} />
      <div class="messages">
        <ul bind:this={list}>
          {#each audience.messages as message (message.id)}
            {#if 'upgrade' in message}
              {const game = $derived(gameOf(message.upgrade))}
              <li
                class="gift"
                data-id={message.id}
                style:--accent={accentOf(game)}
                style:--on-accent="var(--{game}-on-accent, var(--background))"
              >
                <strong>
                  <Icon path={icons[message.upgrade]} />{upgrades[message.upgrade].name}
                </strong>
                <span>{studio.gift(message.from, message.to)}</span>
              </li>
            {:else if 'notice' in message}
              <li class="told" data-id={message.id}>{message.notice}</li>
            {:else}
              <li data-id={message.id}>
                <Avatar who={message.who} rank={message.rank} face={message.face} />
                <span class={{ large: onlyEmotes(message.words) }}>
                  <Name who={message.who} rank={message.rank} />
                  {#each partsOf(message.words) as part, at (at)}{#if typeof part === 'string'}{part}{:else}<Emote
                        emote={part.emote}
                      />{/if}{/each}
                  {#if message.times}<b class="times">×{message.times}</b>{/if}
                </span>
              </li>
            {/if}
          {/each}
        </ul>
      </div>
    </div>
    <div class="reactions">
      {#each reactions as [moment, label], at (moment)}
        <button type="button" class="button" onclick={() => audience.write(moment, label())}>
          {#if at === 0}<svg viewBox="0 0 24 24" aria-hidden="true">
              <path d={itsHost().sign} />
            </svg>{/if}{label()}
        </button>
      {/each}
    </div>
  </div>
</Window>

<style>
  .inside {
    display: grid;
    grid-template: auto minmax(0, 1fr) auto / minmax(0, 1fr);
    gap: 0.5rem;
    min-height: 0;
    padding: 0.6rem;
    container: chat / size;
  }

  .rule {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    max-width: none;
    padding: 0.3rem 0.65rem;
    border-radius: 10px;
    background: var(--host-sky);
    font-size: 0.86rem;
    font-weight: 700;
  }

  .rule :global(svg) {
    flex: none;
    width: 1rem;
    height: 1rem;
  }

  .room {
    grid-row: 2;
    position: relative;
    min-height: 0;
  }

  .messages {
    position: absolute;
    inset: 0;
    overflow: hidden;
    contain: strict;
    /* Old ones leave at the top. */
    mask: linear-gradient(transparent, #000 1.6rem);
  }

  ul {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    display: grid;
    gap: 7px;
    margin: 0;
    padding: 3px;
    list-style: none;
  }

  li {
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
    font-size: 0.9rem;
    line-height: 1.35;
  }

  li > span {
    --size: 1.6rem;

    min-width: 0;
    padding-top: 0.36rem;
    overflow-wrap: anywhere;
  }

  li > .large {
    --size: 2.3rem;
    --lap: 0rem;

    align-self: center;
    padding-top: 0;
  }

  .times {
    font-variant-numeric: tabular-nums;
  }

  .told {
    justify-content: center;
    padding: 0.1rem 0.5rem;
    color: var(--text-soft);
    font-size: 0.82rem;
    font-weight: 700;
    text-align: center;
  }

  .gift {
    display: grid;
    gap: 0;
    border-radius: 11px;
    background: color-mix(in srgb, var(--accent) 14%, var(--surface));
    box-shadow: 0 0 0 2px var(--stroke);
    overflow: hidden;
  }

  .gift strong {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.22rem 0.6rem;
    background: var(--accent);
    color: var(--on-accent);
    font-weight: 800;
  }

  .gift strong :global(svg) {
    flex: none;
    width: 1rem;
    height: 1rem;
  }

  .gift span {
    padding: 0.2rem 0.6rem 0.3rem;
    font-size: 0.86rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .reactions {
    grid-row: 3;
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }

  .reactions button {
    display: flex;
    flex: 1 1 auto;
    align-items: center;
    justify-content: center;
    gap: 0.3rem;
    min-height: 2.3rem;
    padding: 0.2rem 0.6rem;
    font-size: 0.88rem;
    white-space: nowrap;
  }

  /* What they write is more important than the rules. */
  @container chat (height < 15rem) {
    .rule {
      display: none;
    }

    .room {
      grid-row: 1 / 3;
    }
  }

  /* All in one line, in every language */
  @container chat (width < 18rem) {
    .reactions {
      gap: 0.3rem;
    }

    .reactions button {
      gap: 0.2rem;
      padding-inline: 0.3rem;
      font-size: 0.84rem;
    }
  }

  .reactions svg {
    width: 0.9rem;
    height: 0.9rem;
    fill: currentColor;
  }
</style>
