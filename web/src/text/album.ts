import type { Album } from './en-album'

/** The words for records. They are there once `speech.need('album')` is done. */
export let album: Album

export function setAlbum(words: Album) {
  album = words
}
