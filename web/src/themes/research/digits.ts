/** The strokes of handwritten digits, on squares of 28 by 28 like those of a well-known set. */
export const strokes: Record<number, string[]> = {
  1: ['M15 5L13 23'],
  2: ['M8 9C9 4 19 4 19 10C19 15 9 19 8 22C12 20 16 23 21 21'],
  3: ['M9 6C14 3 20 6 17 10C16 12 13 13 12 13C18 13 21 18 17 21C14 24 9 23 7 20'],
  4: ['M10 5C9 9 8 12 7 15C12 15 16 15 21 14', 'M18 5C17 12 16 18 16 23'],
  5: ['M20 5C16 6 13 5 11 5C10 8 9 11 9 12C14 10 20 13 18 18C17 22 11 24 7 21'],
  6: ['M17 4C11 7 8 13 8 18C8 24 17 24 18 19C19 14 11 13 9 18'],
  7: ['M7 7C12 6 16 7 21 6C17 12 14 17 13 23', 'M11 14L19 13'],
  8: ['M18 7C14 3 8 6 11 10C13 13 19 15 18 20C16 24 8 23 9 18C10 14 18 12 18 7'],
  9: ['M18 9C16 4 8 6 9 11C10 15 17 14 18 9C18 14 17 19 15 23'],
}

/** How many ways there are to write each of them. */
export const HANDS = 6

/** Every pixel of a digit is this large in its picture, which keeps the edges sharp. */
const LARGE = 6

const pictures = new Map<string, string>()

/** A picture of a handwritten digit: white where the pen was, and nothing elsewhere. */
export function written(digit: number, hand: number): string {
  const key = `${digit} ${hand}`
  const known = pictures.get(key)
  if (known) return known

  const paper = document.createElement('canvas')
  paper.width = paper.height = 28
  const pen = paper.getContext('2d')!
  pen.translate(14, 14)
  // Some lean over more than others, and press harder.
  pen.transform(
    1 + ((hand % 3) - 1) * 0.06,
    0,
    -0.04 - (hand % 4) * 0.07,
    1 - (hand % 2) * 0.05,
    0,
    0,
  )
  pen.translate(-14, -14)
  pen.lineCap = pen.lineJoin = 'round'
  pen.strokeStyle = 'white'
  pen.lineWidth = 2.6 + ((hand * 5) % 3) * 0.3
  for (const stroke of strokes[digit]!) pen.stroke(new Path2D(stroke))

  const large = document.createElement('canvas')
  large.width = large.height = 28 * LARGE
  const context = large.getContext('2d')!
  context.imageSmoothingEnabled = false
  context.drawImage(paper, 0, 0, large.width, large.height)
  const picture = large.toDataURL()
  pictures.set(key, picture)
  return picture
}
