import { hosts, type Host, type HostId } from '../../cast/hosts'
import { appearance } from '../appearance.svelte'

/** Whom the player has picked. Themes with a host have an option for that, called `host`. */
export const chosen = () => appearance.option('host') as HostId
export const itsHost = (): Host => hosts[chosen()]
export const itsName = () => appearance.names.options!.host!.of![chosen()]!
