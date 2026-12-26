import type { Action, ExportReply, ImportReply, Request, Update, View } from './protocol'

export type Phase =
  | { name: 'loading' }
  | { name: 'playing' }
  | { name: 'elsewhere' }
  | { name: 'unreadable'; reason: string; text: string }
  | { name: 'crashed' }

/** The interface's side of the engine. */
class EngineClient {
  phase = $state.raw<Phase>({ name: 'loading' })
  view = $state.raw<View>()
  saving = $state(true)
  #worker?: Worker

  start() {
    this.#worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    this.#worker.onmessage = ({ data }: MessageEvent<Update>) => this.#receive(data)
    this.#worker.onerror = () => this.#crash()
  }

  act(action: Action) {
    this.#send({ type: 'act', action })
  }

  takeOver() {
    this.phase = { name: 'loading' }
    this.#send({ type: 'takeOver' })
  }

  startOver() {
    this.#send({ type: 'startOver' })
  }

  async exportSave(): Promise<string> {
    const { text } = await this.#ask<ExportReply>({ type: 'export' })
    return text
  }

  /** Replaces the current game. Resolves to an explanation if it can't. */
  async importSave(text: string): Promise<string | undefined> {
    const { error } = await this.#ask<ImportReply>({ type: 'import', text })
    return error
  }

  #receive(update: Update) {
    switch (update.type) {
      case 'view':
        this.view = update.view
        this.phase = { name: 'playing' }
        break
      case 'elsewhere':
        this.phase = { name: 'elsewhere' }
        break
      case 'unreadable':
        this.phase = { name: 'unreadable', reason: update.reason, text: update.text }
        break
      case 'notSaving':
        this.saving = false
        break
      case 'crashed':
        this.#crash()
        break
    }
  }

  #crash() {
    this.#worker?.terminate()
    this.phase = { name: 'crashed' }
  }

  #send(request: Request, transfer: Transferable[] = []) {
    this.#worker?.postMessage(request, transfer)
  }

  #ask<Reply>(request: Request): Promise<Reply> {
    const { port1, port2 } = new MessageChannel()
    return new Promise((resolve) => {
      port1.onmessage = ({ data }: MessageEvent<Reply>) => {
        port1.close()
        resolve(data)
      }
      this.#send(request, [port2])
    })
  }
}

export const engine = new EngineClient()
