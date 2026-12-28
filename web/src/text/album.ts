import type { Album } from './en-album'
import { live } from './live.svelte'

/** The words for records. They are there once `speech.need('album')` is done. */
export const [album, setAlbum] = live<Album>()
