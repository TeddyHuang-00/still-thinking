/** Whether the player has asked for as few bytes as possible. */
export const isSparing = () =>
  (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true
