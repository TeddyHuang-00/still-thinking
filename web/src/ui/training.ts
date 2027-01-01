import type { BuildView } from '../engine/protocol'
import { later } from '../text/later'

/** The training screen and terminal ask about the same offer. */
export function refundQuestion({ refund }: BuildView) {
  const words = later.progress
  return refund ? words.refund(words.price(refund.points), refund.repeat) : ''
}
