/** The parts of the menu. */
export type MenuTab = 'look' | 'sound' | 'keys' | 'save' | 'about'

/** Opens where it was left. */
export const menu = $state<{ tab: MenuTab; keyboard: boolean }>({ tab: 'look', keyboard: false })
