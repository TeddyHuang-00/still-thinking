import { iconOf } from '../../cast/art'
import { hostIds, type HostId } from '../../cast/hosts'
import type { Option } from '../options'

/** Whoever is there until the player picks somebody. */
export const hostOption = (first: HostId): Option => ({
  is: 'choice',
  of: hostIds,
  usual: () => first,
  pictures: (id) => iconOf(id as HostId),
  credit: {
    names: 'ZipZipPipe, 上善无形, 甶丶, 识知不失智 · CC BY-NC-SA 4.0',
    file: 'web/src/cast/art/LICENSE.md',
  },
})

/** How often they say something without being asked. */
export const talkOption: Option = {
  is: 'choice',
  of: ['chatty', 'usual', 'quiet'],
  usual: () => 'usual',
}
