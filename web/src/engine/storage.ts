/** Keeps the save in IndexedDB, the only durable storage a worker can use. */

const STORE = 'saves'

/** Everything that is kept. */
interface Kept {
  current: string
  /** A file of the player's that gets a copy of every save. */
  file: FileSystemFileHandle
  /** What this browser has written there, or was about to write. */
  written: string[]
}

function settled<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export class Storage {
  #database: IDBDatabase
  #waiting?: string
  #writing = false

  private constructor(database: IDBDatabase) {
    this.#database = database
  }

  static async open(): Promise<Storage> {
    const request = indexedDB.open('still-thinking', 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    return new Storage(await settled(request))
  }

  read<Key extends keyof Kept>(key: Key): Promise<Kept[Key] | undefined> {
    return settled(this.#database.transaction(STORE).objectStore(STORE).get(key))
  }

  async keep<Key extends keyof Kept>(key: Key, value: Kept[Key]): Promise<void> {
    const store = this.#database.transaction(STORE, 'readwrite').objectStore(STORE)
    await settled(store.put(value, key))
  }

  async forget(key: keyof Kept): Promise<void> {
    const store = this.#database.transaction(STORE, 'readwrite').objectStore(STORE)
    await settled(store.delete(key))
  }

  /**
   * Saves as soon as possible. If saves arrive faster than the disk accepts
   * them, only the latest is written.
   */
  async write(save: string): Promise<void> {
    this.#waiting = save
    if (this.#writing) return
    this.#writing = true
    try {
      while (this.#waiting !== undefined) {
        const next = this.#waiting
        this.#waiting = undefined
        await this.keep('current', next)
      }
    } finally {
      this.#writing = false
    }
  }
}
