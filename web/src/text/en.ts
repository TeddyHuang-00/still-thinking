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
  save: {
    open: 'Backup',
    heading: 'Your save',
    about:
      'The game saves itself in this browser after every move. Copy the save to keep a backup or to carry on in another browser.',
    copy: 'Copy save',
    paste: 'Paste a save here',
    load: 'Replace my game with this',
    refused: (reason: string) => `Nothing was replaced: ${reason}.`,
    startOver: 'Start over…',
    confirm: 'Erase everything and start over',
    close: 'Close',
  },
  mines: {
    heading: (number: number) => `Minesweeper No. ${number}`,
    rules:
      'Dig every square that has no mine. A number tells you how many mines touch that square. You never have to guess.',
    fresh: 'Dig anywhere to begin. The first dig is always safe.',
    playing: (left: number) =>
      left === 1
        ? '1 mine left to flag'
        : left >= 0
          ? `${left} mines left to flag`
          : 'Too many flags',
    won: 'Every safe square is dug.',
    lost: 'That was a mine.',
    solved: (count: number) => (count === 1 ? '1 board solved' : `${count} boards solved`),
    stamp: 'Solved',
    size: 'Board size',
    sizes: { small: 'Small', medium: 'Medium', large: 'Large' },
    tool: 'Tool',
    tools: { dig: 'Dig', flag: 'Flag' },
    newBoard: 'New board',
    discard: {
      question: 'Discard this unfinished board?',
      confirm: 'Discard it',
      cancel: 'Keep playing',
    },
    help: {
      mouse: 'Right-click to flag. Click a number to dig around it once its mines are flagged.',
      touch: 'Hold to flag. Tap a number to dig around it once its mines are flagged.',
      keyboard: 'Arrow keys move, Enter digs, F flags and N starts a new board.',
    },
    board: (width: number, height: number) => `Minesweeper board, ${width} by ${height}`,
    square: (row: number, column: number, contents: string) =>
      `Row ${row}, column ${column}, ${contents}`,
    contents: {
      covered: 'covered',
      flag: 'flagged',
      mine: 'mine',
      exploded: 'the mine you dug',
      wrongFlag: 'flagged by mistake',
      open: (near: number) => (near === 0 ? 'clear' : `${near}`),
    },
  },
  copied: 'Copied',
  copyFailed: 'The browser blocked copying',
}

export type Text = typeof en
