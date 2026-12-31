import type { Rank } from '../../text/en/studio'
import { bot } from '../../ui/icons'

/** What is beside the name of those who aren't just anybody, in 24 by 24 */
export const badges: Record<Rank, string> = {
  mod: 'M12 3l8 3v5c0 5-3.4 8.4-8 10-4.6-1.6-8-5-8-10V6z',
  bot,
  member: 'M12 3l2.7 5.7 6.3.8-4.6 4.3 1.2 6.2-5.6-3.1L6.4 20l1.2-6.2L3 9.5l6.3-.8z',
  fresh:
    'M12 21v-9M12 13C12 8.5 8.5 6 4 6c0 4.5 3.5 7 8 7zM12 11c0-4 3-6.5 8-6.5 0 4.5-3.5 6.5-8 6.5z',
}

/** The player goes by the sign of the game: three squares, waiting like the dots of a chat. */
export const waiting = 'M3 12h4.5v4.5H3zM9.75 7.5h4.5V12h-4.5zM16.5 12H21v4.5h-4.5z'
