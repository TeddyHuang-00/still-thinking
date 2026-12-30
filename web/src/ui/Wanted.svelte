<script lang="ts">
  import type { GameId, PasswordView } from '../engine/protocol'
  import { later } from '../text/later'
  import Icon from './Icon.svelte'
  import { pageIcons } from './icons'
  import { boardHere, visit } from './turn'

  /** Tells whether the password needs a board of this game, and leads to it. It is always there,
   * since it changes too often to come and go. */
  let { game, view }: { game: GameId; view: PasswordView } = $props()

  const at = $derived(view.slots.indexOf(game))
  const is = $derived(at < 0 || !view.won ? 'idle' : view.won[at] ? 'won' : 'playing')

  function goBack() {
    const slot = () => document.querySelector<HTMLElement>(`[data-at="${at}"] .window`) ?? undefined
    visit('password', is === 'idle' ? undefined : boardHere(), slot)
  }
</script>

<button type="button" class={is} onclick={goBack}>
  <Icon path={pageIcons.password} />
  <span>{later.password.wants[is]}</span>
</button>

<style>
  button {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    width: 100%;
    min-height: 2.75rem;
    padding: 0;
    border: 0;
    background: none;
    color: var(--text-soft);
    font-size: 0.9rem;
    line-height: 1.25;
    text-align: start;
    cursor: pointer;
    touch-action: manipulation;
    transition: color 200ms ease;
  }

  button :global(svg) {
    flex: none;
    width: 1.4rem;
    height: 1.4rem;
  }

  .playing {
    color: var(--text);
    font-weight: 600;
  }
</style>
