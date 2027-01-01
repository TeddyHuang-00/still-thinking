import type { BuildView } from '../engine/protocol'
import { later } from '../text/later'

/** The training screen and terminal ask about the same offer. */
export function trainingQuestion({ pending, tools }: BuildView) {
  const words = later.progress
  return words.question(words.price(pending), words.tools[tools])
}

export function refundQuestion({ refund }: BuildView) {
  const words = later.progress
  return refund ? words.refund(words.price(refund.points), refund.repeat) : ''
}
