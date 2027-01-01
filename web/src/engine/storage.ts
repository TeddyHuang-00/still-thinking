/** Keeps the save in IndexedDB, the only durable storage a worker can use. */

const STORE = 'saves'
/** Phones may cut a connection without a word, and then no answer ever comes. */
const PATIENCE_MS = 5000

/** Everything that is kept. */
interface Kept {
  current: string
  /** A file of the player's that gets a copy of every save. */
  file: FileSystemFileHandle
  /** What this browser has written there, or was about to write. */
  written: string[]
}

/** A stalled operation mustn't leave the game waiting forever. */
function timed<T>(work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout>
  const expired = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('The storage does not answer')), PATIENCE_MS)
  })
  return Promise.race([work, expired]).finally(() => clearTimeout(timer))
}

function settled<T>(request: IDBRequest<T>): Promise<T> {
  return timed(
    new Promise<T>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    }),
  )
}

/** Only then is it on the disk, and it fails if that is full. */
function finished(transaction: IDBTransaction): Promise<void> {
  return timed(
    new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve()
      transaction.onabort = () => reject(transaction.error)
    }),
  )
}

function connect(): Promise<IDBDatabase> {
  const request = indexedDB.open('still-thinking', 1)
  request.onupgradeneeded = () => request.result.createObjectStore(STORE)
  return settled(request)
}

export class Storage {
  #database: IDBDatabase
  #closed = false
  #waiting?: string
  #writing?: Promise<void>

  private constructor(database: IDBDatabase) {
    this.#database = database
  }

  static async open(): Promise<Storage> {
    return new Storage(await connect())
  }

  /**
   * Does something with the database. While a phone shows another app, it may take the
   * connection away, so what fails is tried once more with a new one.
   */
  async #use<Result>(work: (database: IDBDatabase) => Promise<Result>): Promise<Result> {
    const database = this.#database
    try {
      return await work(database)
    } catch (error) {
      // Something else may have noticed first, and has a new one already.
      if (database === this.#database && !this.#closed) {
        database.close()
        const replacement = await connect()
        if (this.#closed || this.#database !== database) replacement.close()
        else this.#database = replacement
      }
      if (this.#closed) throw error
      return work(this.#database)
    }
  }

  read<Key extends keyof Kept>(key: Key): Promise<Kept[Key] | undefined> {
    return this.#use(async (database) =>
      settled(database.transaction(STORE).objectStore(STORE).get(key)),
    )
  }

  keep<Key extends keyof Kept>(key: Key, value: Kept[Key]): Promise<void> {
    return this.#use(async (database) => {
      const transaction = database.transaction(STORE, 'readwrite')
      transaction.objectStore(STORE).put(value, key)
      await finished(transaction)
    })
  }

  forget(...keys: (keyof Kept)[]): Promise<void> {
    return this.#use(async (database) => {
      const transaction = database.transaction(STORE, 'readwrite')
      const store = transaction.objectStore(STORE)
      for (const key of keys) store.delete(key)
      await finished(transaction)
    })
  }

  /**
   * Saves as soon as possible. If saves arrive faster than the disk accepts
   * them, only the latest is written.
   */
  write(save: string): Promise<void> {
    this.#waiting = save
    this.#writing ??= this.#flush()
    return this.#writing
  }

  /** Writes nothing more, because another tab does. */
  close() {
    this.#closed = true
    this.#waiting = undefined
    this.#database.close()
  }

  async #flush(): Promise<void> {
    try {
      while (this.#waiting !== undefined) {
        const next = this.#waiting
        this.#waiting = undefined
        await this.keep('current', next)
      }
    } finally {
      this.#writing = undefined
    }
  }
}
