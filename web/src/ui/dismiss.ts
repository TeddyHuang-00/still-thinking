/**
 * Close this dialog and let the page open another one immediately. Browsers
 * dispatch cancel on Escape, then close in a later task, by which time the
 * player may have issued the same command again.
 */
export function dismissal(get: () => HTMLDialogElement | undefined, done: () => void) {
  let closed = false

  function end() {
    if (closed) return
    closed = true
    done()
  }

  function close() {
    get()?.close()
    end()
  }

  function oncancel(event: Event) {
    event.preventDefault()
    close()
  }

  return { close, oncancel, end }
}
