/** All wording outside themes. Another language is another file of this shape. */
export const en = {
  title: 'Back Page',
  loading: 'Opening your puzzles…',
  notSaving:
    'This browser window isn’t letting the game save. Your progress will be lost when you close it.',
  elsewhere: {
    heading: 'Already open in another tab',
    body: 'Only one tab can play at a time, so that your progress stays in step.',
    action: 'Play here instead',
  },
  unreadable: {
    heading: 'Your save couldn’t be opened',
    body: (reason: string) =>
      `The game reports: ${reason}. Nothing has been changed. Copy the save if you want to keep it, because a new game will replace it.`,
    copy: 'Copy the save',
    startOver: 'Start a new game',
  },
  crashed: {
    heading: 'The game stopped working',
    body: 'Your progress is saved up to the last move. Reload to carry on.',
    action: 'Reload',
  },
  copied: 'Copied',
  copyFailed: 'The browser blocked copying',
}

export type Text = typeof en
