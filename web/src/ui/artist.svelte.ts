import { devicePixelRatio } from 'svelte/reactivity/window'
import type { GameId } from '../engine/protocol'
import { appearance } from '../themes/appearance.svelte'
import type { Miniaturist } from './miniature'

/** Draws small boards of any game the way the theme does, once it is ready for that. */
export class Artist {
  #near = $state(false)
  #paint =
    $state.raw<
      (game: GameId, board: unknown, canvas: HTMLCanvasElement, size: number, at: number) => void
    >()

  /** Until then, a game that opens another board can keep its usual icon. */
  get ready() {
    return this.#paint !== undefined
  }

  /** Looks up the colours of the theme in some place. */
  readonly follow = (place: HTMLElement) => {
    // Load just before the row comes into view. Keep its artwork between visits.
    let needed = $state(false)
    const sight = new IntersectionObserver(
      (entries) => {
        this.#near = entries.at(-1)!.isIntersecting
        if (this.#near) needed = true
      },
      { rootMargin: '160px' },
    )
    sight.observe(place)
    $effect(() => {
      if (!needed) return
      const theme = appearance.theme!
      void appearance.signature
      let late = false
      Promise.all([import('./miniature'), theme.miniatures(), import('../games/pictures')])
        .then(async ([{ Colours, Miniaturist }, { miniatures }, { pictures }]) => {
          const colours = new Colours(place)
          const { display, body } = colours.fonts
          // Letters are drawn once, so their fonts have to be there. The usual ones will do, too.
          await Promise.all(
            [display, body].map((font) => document.fonts.load(`700 1rem ${font}`, '1')),
          ).catch(() => {})
          const known = new Map<GameId, Miniaturist>()
          const of = (game: GameId) => {
            const { read = (key: number) => key } = pictures[game]
            if (!known.has(game)) {
              known.set(game, new Miniaturist(theme, miniatures, game, read, colours))
            }
            return known.get(game)!
          }
          if (late) return
          this.#paint = (game, board, canvas, size, at) => {
            of(game).draw(canvas, pictures[game].picture(board), size, at)
          }
        })
        // Without a connection, there is nothing to see.
        .catch(() => {})
      return () => {
        late = true
        this.#paint = undefined
      }
    })
    return () => {
      sight.disconnect()
      this.#near = false
    }
  }

  /** Keeps a canvas up to date. `at` is the number of the bot, for boards that don't all look
   * the same. */
  draws = (game: GameId, at: number, board: () => unknown) => (canvas: HTMLCanvasElement) => {
    let width = $state(0)
    const sizes = new ResizeObserver(([entry]) => (width = entry!.contentRect.width))
    sizes.observe(canvas)
    $effect(() => {
      if (!this.#near || !this.#paint || !width) return
      const now = board()
      const size = Math.round(width * (devicePixelRatio.current ?? 1))
      if (now && size > 0) this.#paint(game, now, canvas, size, at)
    })
    return () => sizes.disconnect()
  }
}
