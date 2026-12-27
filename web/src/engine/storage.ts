/** Keeps the save in IndexedDB, the only durable storage a worker can use. */

const STORE = 'saves'
const KEY = 'current'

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

  read(): Promise<string | undefined> {
    return settled(this.#database.transaction(STORE).objectStore(STORE).get(KEY))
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
        const store = this.#database.transaction(STORE, 'readwrite').objectStore(STORE)
        await settled(store.put(next, KEY))
      }
    } finally {
      this.#writing = false
    }
  }
}
