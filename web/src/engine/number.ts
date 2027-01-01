import type { Play } from './games'
import type { View } from './protocol'

/** Of the board that a game shows, counted from the first one ever. One that is over still counts. */
export function numberOf(view: View | undefined, game: Play): number | undefined {
  if (!view?.[game]) return
  if (game === 'password') return nth(view.password!.cracked, Boolean(view.password!.prize))
  if (game === 'reversi') return nth(view.reversi!.played, !view.reversi!.turn)
  if (game === 'life') return nth(view.life!.fields, view.life!.step === view.life!.steps)
  const desk = view[game]!
  return 'number' in desk ? desk.number : desk.board.number
}

const nth = (before: number, over: boolean) => before + (over ? 0 : 1)
