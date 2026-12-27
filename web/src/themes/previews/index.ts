import type { Component } from 'svelte'
import Book from './Book.svelte'
import Crt from './Crt.svelte'
import Terminal from './Terminal.svelte'

/** Small pictures of the themes that are offered, each in its own colours. */
export const previews = { book: Book, terminal: Terminal, crt: Crt } satisfies Record<
  string,
  Component
>

export type Offered = keyof typeof previews
