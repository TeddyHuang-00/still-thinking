/** Places on two kinds of film. Only those that a page shows are fetched. */
const files = import.meta.glob<string>('./photos/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
})

const places = ['sea', 'hills', 'city', 'lake', 'dunes', 'stars'] as const

export const PHOTOS = places.length

/** Where the photo with some number was taken. They come round again. */
export const photo = (number: number, film: string) =>
  files[`./photos/${places[number % PHOTOS]!}-${film}.webp`]!

/** All of them on one kind of film. */
export const roll = (film: string) => places.map((_, at) => photo(at, film))
