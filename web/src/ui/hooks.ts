import type { GameId, Hook, HookEffect, HookEvent, HooksView } from '../engine/protocol'

/** Whether an event happens in some game. */
export const happensIn = (event: HookEvent) => event === 'win' || event === 'crew'

/** Whether an effect is meant for some game. */
export const isFor = (effect: HookEffect) => ['solve', 'work', 'surge'].includes(effect)

/** Whether an effect does anything for a game. Two of them never end. */
export const fits = (effect: HookEffect, game: GameId) =>
  effect !== 'solve' || (game !== 'merge' && game !== 'snake')

/** A hook out of what no other one does yet, if there is something left. */
export function freeHook(view: HooksView, open: GameId[]): Hook | undefined {
  const hooks = view.hooks.flatMap(({ hook }) => hook ?? [])
  const event = view.events.find((event) => !hooks.some((hook) => hook.event === event))
  const effect = view.effects.find((effect) => !hooks.some((hook) => hook.effect === effect))
  const to = effect && open.find((game) => fits(effect, game))
  return event && effect && to && { event, from: 'arrows', effect, to, on: true }
}
