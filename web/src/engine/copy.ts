/**
 * Copies the save to a file of the player's, so that it outlives this browser. The file
 * may come back changed, for example by the same game on another computer. Then the
 * player decides which of the two goes on.
 */
import { pack, problemOf, unpack } from './pack'
import type { FileState, Progress, SaveProblem } from './protocol'
import type { Storage } from './storage'

/** What the copy needs to know of the game that is open. */
export interface Owner {
  /** Nothing if there is no game, because the browser has lost it. */
  save: () => string | undefined
  progress: () => Progress | undefined
  /** Reads a save without playing it. Throws a {@link SaveProblem}. */
  look: (save: string) => Promise<Progress>
  /** Goes on with another save. */
  use: (save: string) => Promise<void>
  tell: (state: FileState) => void
}

/** Browsers without a way to ask have asked already. */
async function isAllowed(handle: FileSystemFileHandle): Promise<boolean> {
  return ((await handle.queryPermission?.({ mode: 'readwrite' })) ?? 'granted') === 'granted'
}

export class Copy {
  readonly #storage: Storage
  readonly #owner: Owner
  #handle?: FileSystemFileHandle
  /** What the file may hold without anybody else having touched it. */
  #written: string[] = []
  /** What the file holds instead, until the player has decided. */
  #other?: string
  /** One thing after the other. */
  #busy: Promise<void> = Promise.resolve()

  constructor(
    storage: Storage,
    owner: Owner,
    private readonly signal?: AbortSignal,
  ) {
    this.#storage = storage
    this.#owner = owner
  }

  /** Finds the file of last time. */
  open = (recover = false) =>
    this.#after(async () => {
      this.#handle = await this.#storage.read('file')
      this.#written = (await this.#storage.read('written')) ?? []
      await this.#visit(recover)
    })

  /** Begins with a file that the player has picked, or has allowed again. */
  link = (handle: FileSystemFileHandle) =>
    this.#after(async () => {
      const known = this.#handle && (await this.#handle.isSameEntry(handle))
      // Two different files may contain the very same save. A reload during
      // the comparison must not carry permission from one to the other.
      if (!known && (this.#handle || this.#written.length)) await this.#forget(true)
      this.#other = undefined
      this.#handle = handle
      // A failed retry on an existing link must replace the permission prompt with
      // the usual lost-file controls. Only a new pick can be refused outright.
      const problem = known
        ? await this.#meet()
        : await this.#meet(true).catch((): 'unusable' => 'unusable')
      if (known || !problem) return this.#storage.keep('file', handle)
      // Never touches a file that is something else.
      this.#handle = undefined
      await this.#storage.forget('file')
      this.#owner.tell({ is: 'none', problem })
    })

  /** Leaves the file as it is from now on. */
  unlink = () => this.#after(() => this.#forget(true))

  async #forget(unlink: boolean) {
    if (unlink) await this.#storage.forget('file', 'written')
    else await this.#storage.forget('written')
    this.signal?.throwIfAborted()
    this.#written = []
    this.#other = undefined
    if (unlink) {
      this.#handle = undefined
      this.#owner.tell({ is: 'none' })
    }
  }

  /** Brings the file up to date. */
  refresh = () =>
    this.#after(async () => {
      if (!this.#other) await this.#visit()
    })

  /**
   * Finish old writes and forget which file contents were safe to overwrite
   * before installing a different game. Even a reload at the comparison must
   * ask the player again. A full reset also leaves the file behind.
   */
  async replace(kind: 'import' | 'startOver', install: () => void) {
    const change = this.#busy.then(async () => {
      this.signal?.throwIfAborted()
      await this.#forget(kind === 'startOver')
      install()
    })
    // A failed change belongs to the caller. Later file operations can still run.
    this.#busy = change.catch(() => {})
    await change
    if (kind === 'import') void this.refresh()
  }

  settle = (keep: 'here' | 'there') =>
    this.#after(async () => {
      const other = this.#other
      if (!this.#handle || !other) return
      this.#other = undefined
      if ((await this.#read()) !== other) {
        await this.#meet()
        return
      }
      if (keep === 'there') await this.#owner.use(await unpack(other))
      await this.#write(other)
    })

  #after(next: () => Promise<void>): Promise<void> {
    this.#busy = this.#busy
      .then(() => {
        if (!this.signal?.aborted) return next()
      })
      .catch((error) => {
        if (this.signal?.aborted) return
        console.warn(error)
        if (this.#handle) this.#owner.tell({ is: 'lost', file: this.#handle.name })
      })
    return this.#busy
  }

  async #visit(recover = false) {
    const handle = this.#handle
    if (!handle) return
    if (await isAllowed(handle)) await this.#meet(recover)
    else this.#owner.tell({ is: 'asleep', file: handle.name, handle })
  }

  async #read() {
    const file = await this.#handle!.getFile()
    return (await file.text()).trim()
  }

  /** Compares the file with the game, and writes only if nobody could lose anything. */
  async #meet(recover = false): Promise<SaveProblem | undefined> {
    const handle = this.#handle!
    const save = this.#owner.save()
    const found = await this.#read()
    if (found === '') return this.#write(found)
    if (save !== undefined && this.#written.includes(found)) return this.#write(found)
    let other: string
    let there: Progress
    try {
      other = await unpack(found)
      if (other === save) return this.#write(found)
      there = await this.#owner.look(other)
    } catch (error) {
      const problem = problemOf(error)
      this.#owner.tell({ is: 'lost', file: handle.name, problem })
      return problem
    }
    const here = this.#owner.progress()
    // A fresh board may yield to a chosen file or its own backup. After an
    // import even a board with zero moves belongs to the player's choice.
    const resume = recover || this.#written.length > 0
    if (!here || (resume && here.moves === 0 && there.moves > 0)) {
      await this.#owner.use(other)
      return this.#write(found)
    }
    this.#other = found
    this.#owner.tell({ is: 'differs', file: handle.name, here, there })
  }

  async #write(found: string): Promise<undefined> {
    const handle = this.#handle!
    const save = this.#owner.save()
    if (save === undefined) return
    const code = await pack(save)
    this.signal?.throwIfAborted()
    // The browser may close at any moment, before or after the file has changed.
    await this.#storage.keep('written', [found, code])
    // Packing and updating the database took time. A sync client may have got there first.
    if ((await this.#read()) !== found) {
      await this.#meet()
      return
    }
    this.#written = [found, code]
    this.signal?.throwIfAborted()
    const file = await handle.createWritable()
    try {
      this.signal?.throwIfAborted()
      await file.write(code)
      this.signal?.throwIfAborted()
      await file.close()
    } catch (error) {
      await file.abort().catch(() => {})
      throw error
    }
    this.#owner.tell({ is: 'kept', file: handle.name, at: Date.now() })
  }
}
