import { host } from '../../cast/host.svelte'
import type { Talk } from '../../cast/manners'
import type { Moment } from '../../cast/moments'
import { speech } from '../../text/speech.svelte'
import type { PageId } from '../../ui/Nav.svelte'
import { appearance } from '../appearance.svelte'
import { chosen } from './chosen'

/** Has the host there for as long as a component is, and listening to the game. Begins with some words. */
export function attend(page: () => PageId, opening: Moment, leave = () => {}) {
  $effect(() => {
    // Without a connection, nobody comes, and the game goes on.
    host.take(chosen(), speech.language, opening).catch(() => {})
    return leave
  })
  $effect(() => {
    host.talk = appearance.option('talk') as Talk
  })
  $effect(() => host.listen(page))
}
