import { plainly, type Word } from '../plain'

/** Before these marks goes a space at which no line may end, and after an opening quote. */
const marks: Word[] = [
  [/ (?=[?!:;»%])/g, '\u202f'],
  [/(?<=«) /g, '\u202f'],
]

/** Texts with ordinary spaces, as French sets them. */
export const spaced = <Part>(part: Part): Part => plainly(part, marks)
